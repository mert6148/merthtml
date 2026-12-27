"""Manage Azure DNS zones and records for a website.

Authentication uses Azure Identity's DefaultAzureCredential chain. Set
AZURE_SUBSCRIPTION_ID in the server environment; never expose this tool directly
to unauthenticated website visitors.
"""

from __future__ import annotations

import argparse
import ipaddress
import json
import os
import re
import sys
from collections.abc import Mapping, Sequence
from typing import Any


RECORD_TYPES = ("A", "AAAA", "CNAME", "MX", "NS", "PTR", "SRV", "TXT")
MAX_TTL = 2_147_483_647
_DOMAIN_LABEL = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$")


class DnsConfigurationError(ValueError):
    """Raised when DNS configuration or record data is invalid."""


try:
    from azure.core.exceptions import AzureError
except (ImportError, OSError, PermissionError):
    CLI_ERRORS = (DnsConfigurationError, RuntimeError, OSError)
else:
    CLI_ERRORS = (DnsConfigurationError, RuntimeError, OSError, AzureError)


def _normalize_domain(value: str, field_name: str) -> str:
    if not isinstance(value, str):
        raise DnsConfigurationError(f"{field_name} must be a string.")

    domain = value.strip().rstrip(".")
    if not domain or len(domain) > 253:
        raise DnsConfigurationError(f"{field_name} must be a valid DNS name.")

    try:
        ascii_domain = domain.encode("idna").decode("ascii").lower()
    except UnicodeError as exc:
        raise DnsConfigurationError(f"{field_name} must be a valid DNS name.") from exc

    labels = ascii_domain.split(".")
    if any(not _DOMAIN_LABEL.fullmatch(label) for label in labels):
        raise DnsConfigurationError(f"{field_name} must be a valid DNS name.")

    return ascii_domain


def _normalize_record_name(value: str) -> str:
    if not isinstance(value, str):
        raise DnsConfigurationError("record_name must be a string.")

    name = value.strip().rstrip(".")
    if name == "@":
        return name
    labels = name.split(".")
    normalized_labels: list[str] = []
    for index, label in enumerate(labels):
        if label == "*" and index == 0:
            normalized_labels.append(label)
            continue
        if label.startswith("_") and _DOMAIN_LABEL.fullmatch(label[1:].lower()):
            normalized_labels.append(label.lower())
            continue
        normalized_labels.append(_normalize_domain(label, "record_name"))
    normalized_name = ".".join(normalized_labels)
    if len(normalized_name) > 253:
        raise DnsConfigurationError("record_name must be a valid DNS name.")
    return normalized_name


def _validate_record_values(record_type: str, values: Sequence[Any]) -> list[Any]:
    if record_type not in RECORD_TYPES:
        raise DnsConfigurationError(
            f"Unsupported record type. Choose one of: {', '.join(RECORD_TYPES)}."
        )
    if isinstance(values, (str, bytes)) or not isinstance(values, Sequence) or not values:
        raise DnsConfigurationError("values must be a non-empty JSON array.")

    normalized: list[Any] = []
    for value in values:
        if record_type in {"A", "AAAA"}:
            if not isinstance(value, str):
                raise DnsConfigurationError(f"{record_type} record values must be strings.")
            try:
                address = ipaddress.ip_address(value)
            except (ValueError, TypeError) as exc:
                raise DnsConfigurationError(f"{record_type} records require valid IP addresses.") from exc
            expected_version = 4 if record_type == "A" else 6
            if address.version != expected_version:
                raise DnsConfigurationError(f"{record_type} records require IPv{expected_version} addresses.")
            normalized.append(str(address))
        elif record_type in {"CNAME", "MX", "NS", "PTR", "SRV"}:
            if not isinstance(value, Mapping):
                raise DnsConfigurationError(
                    f"{record_type} values must be JSON objects."
                )
            item = dict(value)
            if record_type == "CNAME":
                if len(values) != 1:
                    raise DnsConfigurationError("CNAME records require exactly one target.")
                item = {"cname": _normalize_domain(item.get("cname"), "cname")}
            elif record_type == "MX":
                preference = item.get("preference")
                if isinstance(preference, bool) or not isinstance(preference, int) or not 0 <= preference <= 65535:
                    raise DnsConfigurationError("MX preference must be an integer from 0 to 65535.")
                item = {
                    "preference": preference,
                    "exchange": _normalize_domain(item.get("exchange"), "exchange"),
                }
            elif record_type == "NS":
                item = {"nsdname": _normalize_domain(item.get("nsdname"), "nsdname")}
            elif record_type == "PTR":
                item = {"ptrdname": _normalize_domain(item.get("ptrdname"), "ptrdname")}
            else:
                for field in ("priority", "weight", "port"):
                    number = item.get(field)
                    if isinstance(number, bool) or not isinstance(number, int) or not 0 <= number <= 65535:
                        raise DnsConfigurationError(f"SRV {field} must be an integer from 0 to 65535.")
                item = {
                    "priority": item["priority"],
                    "weight": item["weight"],
                    "port": item["port"],
                    "target": _normalize_domain(item.get("target"), "target"),
                }
            normalized.append(item)
        elif record_type == "TXT":
            if not isinstance(value, str) or not value or len(value.encode("utf-8")) > 255:
                raise DnsConfigurationError("TXT values must contain 1-255 UTF-8 bytes.")
            if any(character in value for character in "\r\n\x00"):
                raise DnsConfigurationError("TXT values cannot contain line breaks or NUL characters.")
            normalized.append(value)

    return normalized


def _build_record_set(record_type: str, values: Sequence[Any], ttl: int) -> Any:
    try:
        from azure.mgmt.dns.models import (
            ARecord,
            AAAARecord,
            CnameRecord,
            MxRecord,
            NsRecord,
            PtrRecord,
            RecordSet,
            SrvRecord,
            TxtRecord,
        )
    except ImportError as exc:
        raise RuntimeError(
            "Azure DNS support is not installed. Run: "
            "python -m pip install azure-identity azure-mgmt-dns"
        ) from exc

    model_types = {
        "A": ("a_records", ARecord, "ipv4_address"),
        "AAAA": ("aaaa_records", AAAARecord, "ipv6_address"),
        "CNAME": ("cname_record", CnameRecord, "cname"),
        "MX": ("mx_records", MxRecord, None),
        "NS": ("ns_records", NsRecord, "nsdname"),
        "PTR": ("ptr_records", PtrRecord, "ptrdname"),
        "SRV": ("srv_records", SrvRecord, None),
        "TXT": ("txt_records", TxtRecord, "value"),
    }
    collection_name, model_type, value_field = model_types[record_type]

    if value_field is not None:
        records = [
            model_type(**{value_field: [value] if record_type == "TXT" else value})
            for value in values
        ]
    else:
        records = [model_type(**value) for value in values]

    return RecordSet(ttl=ttl, **{collection_name: records})


def _serialize(model: Any) -> Any:
    if hasattr(model, "as_dict"):
        return model.as_dict()
    if isinstance(model, Mapping):
        return dict(model)
    if hasattr(model, "__dict__"):
        return {
            key: _serialize(value)
            for key, value in vars(model).items()
            if not key.startswith("_") and value is not None
        }
    return model


def create_client(subscription_id: str | None = None) -> Any:
    """Create an Azure DNS client only when an operation is requested."""
    resolved_subscription_id = subscription_id or os.getenv("AZURE_SUBSCRIPTION_ID")
    if not resolved_subscription_id or not resolved_subscription_id.strip():
        raise DnsConfigurationError(
            "Set AZURE_SUBSCRIPTION_ID or pass --subscription-id."
        )

    try:
        from azure.identity import DefaultAzureCredential
        from azure.mgmt.dns import DnsManagementClient
    except ImportError as exc:
        raise RuntimeError(
            "Azure DNS support is not installed. Run: "
            "python -m pip install azure-identity azure-mgmt-dns"
        ) from exc

    credential = DefaultAzureCredential()
    return DnsManagementClient(
        credential=credential,
        subscription_id=resolved_subscription_id.strip(),
    )


class AzureDnsService:
    """Small service layer suitable for calling from an authenticated backend."""

    def __init__(self, client: Any) -> None:
        self.client = client

    def list_zones(self, resource_group: str) -> list[dict[str, Any]]:
        if not resource_group.strip():
            raise DnsConfigurationError("resource_group cannot be empty.")
        return [
            _serialize(zone)
            for zone in self.client.zones.list_by_resource_group(resource_group)
        ]

    def list_records(
        self,
        resource_group: str,
        zone_name: str,
        record_type: str | None = None,
    ) -> list[dict[str, Any]]:
        if not resource_group.strip():
            raise DnsConfigurationError("resource_group cannot be empty.")
        zone = _normalize_domain(zone_name, "zone_name")
        if record_type is not None and record_type not in RECORD_TYPES:
            raise DnsConfigurationError("Unsupported DNS record type.")

        records = self.client.record_sets.list_by_dns_zone(resource_group, zone)
        serialized = [_serialize(record) for record in records]
        if record_type is not None:
            serialized = [
                record
                for record in serialized
                if str(record.get("type", "")).rsplit("/", 1)[-1].upper() == record_type
            ]
        return serialized

    def get_record(
        self,
        resource_group: str,
        zone_name: str,
        record_name: str,
        record_type: str,
    ) -> dict[str, Any]:
        if not resource_group.strip():
            raise DnsConfigurationError("resource_group cannot be empty.")
        zone = _normalize_domain(zone_name, "zone_name")
        name = _normalize_record_name(record_name)
        if record_type not in RECORD_TYPES:
            raise DnsConfigurationError("Unsupported DNS record type.")
        record = self.client.record_sets.get(
            resource_group, zone, name, record_type
        )
        return _serialize(record)

    def upsert_record(
        self,
        resource_group: str,
        zone_name: str,
        record_name: str,
        record_type: str,
        values: Sequence[Any],
        ttl: int = 3600,
        *,
        apply: bool = False,
    ) -> dict[str, Any]:
        if not resource_group.strip():
            raise DnsConfigurationError("resource_group cannot be empty.")
        zone = _normalize_domain(zone_name, "zone_name")
        name = _normalize_record_name(record_name)
        if isinstance(ttl, bool) or not isinstance(ttl, int) or not 1 <= ttl <= MAX_TTL:
            raise DnsConfigurationError(f"ttl must be an integer from 1 to {MAX_TTL}.")
        if record_type == "CNAME" and name == "@":
            raise DnsConfigurationError("CNAME records cannot be placed at the zone apex.")

        normalized_values = _validate_record_values(record_type, values)
        record_set = _build_record_set(record_type, normalized_values, ttl)

        if not apply:
            return {
                "dry_run": True,
                "resource_group": resource_group,
                "zone_name": zone,
                "record_name": name,
                "record_type": record_type,
                "record": _serialize(record_set),
            }

        updated = self.client.record_sets.create_or_update(
            resource_group, zone, name, record_type, record_set
        )
        return {"dry_run": False, "record": _serialize(updated)}

    def delete_record(
        self,
        resource_group: str,
        zone_name: str,
        record_name: str,
        record_type: str,
        *,
        apply: bool = False,
    ) -> dict[str, Any]:
        if not resource_group.strip():
            raise DnsConfigurationError("resource_group cannot be empty.")
        zone = _normalize_domain(zone_name, "zone_name")
        name = _normalize_record_name(record_name)
        if record_type not in RECORD_TYPES:
            raise DnsConfigurationError("Unsupported DNS record type.")

        if not apply:
            return {
                "dry_run": True,
                "resource_group": resource_group,
                "zone_name": zone,
                "record_name": name,
                "record_type": record_type,
            }

        self.client.record_sets.delete(resource_group, zone, name, record_type)
        return {"dry_run": False, "deleted": True, "record_name": name}


def _add_resource_arguments(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--resource-group", required=True, help="Azure resource group.")
    parser.add_argument("--zone", required=True, help="DNS zone, for example example.com.")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Inspect and manage DNS records in an Azure DNS zone."
    )
    parser.add_argument(
        "--subscription-id",
        default=os.getenv("AZURE_SUBSCRIPTION_ID"),
        help="Azure subscription ID (defaults to AZURE_SUBSCRIPTION_ID).",
    )
    commands = parser.add_subparsers(dest="command", required=True)

    zones = commands.add_parser("zones", help="List zones in a resource group.")
    zones.add_argument("--resource-group", required=True)

    records = commands.add_parser("records", help="List records in a DNS zone.")
    _add_resource_arguments(records)
    records.add_argument("--type", choices=RECORD_TYPES, dest="record_type")

    get_record = commands.add_parser("get", help="Read one DNS record set.")
    _add_resource_arguments(get_record)
    get_record.add_argument("--name", required=True, help="Relative record name or @.")
    get_record.add_argument("--type", choices=RECORD_TYPES, required=True, dest="record_type")

    upsert = commands.add_parser("upsert", help="Create or replace a DNS record set.")
    _add_resource_arguments(upsert)
    upsert.add_argument("--name", required=True, help="Relative record name or @.")
    upsert.add_argument("--type", choices=RECORD_TYPES, required=True, dest="record_type")
    upsert.add_argument(
        "--values",
        required=True,
        help="Record values as a JSON array; MX/NS/PTR/SRV values are JSON objects.",
    )
    upsert.add_argument("--ttl", type=int, default=3600)
    upsert.add_argument(
        "--apply",
        action="store_true",
        help="Apply the change. Without this flag the command only previews it.",
    )

    delete = commands.add_parser("delete", help="Delete a DNS record set.")
    _add_resource_arguments(delete)
    delete.add_argument("--name", required=True, help="Relative record name or @.")
    delete.add_argument("--type", choices=RECORD_TYPES, required=True, dest="record_type")
    delete.add_argument(
        "--apply",
        action="store_true",
        help="Apply the deletion. Without this flag the command only previews it.",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        values = None
        if args.command == "upsert":
            try:
                values = json.loads(args.values)
            except json.JSONDecodeError as exc:
                raise DnsConfigurationError("--values must be valid JSON.") from exc
            if not isinstance(values, list):
                raise DnsConfigurationError("--values must be a JSON array.")

        client = create_client(args.subscription_id)
        service = AzureDnsService(client)

        if args.command == "zones":
            result = service.list_zones(args.resource_group)
        elif args.command == "records":
            result = service.list_records(
                args.resource_group, args.zone, args.record_type
            )
        elif args.command == "get":
            result = service.get_record(
                args.resource_group, args.zone, args.name, args.record_type
            )
        elif args.command == "upsert":
            result = service.upsert_record(
                args.resource_group,
                args.zone,
                args.name,
                args.record_type,
                values or [],
                args.ttl,
                apply=args.apply,
            )
        else:
            result = service.delete_record(
                args.resource_group,
                args.zone,
                args.name,
                args.record_type,
                apply=args.apply,
            )
    except CLI_ERRORS as exc:
        print(f"DNS error: {exc}", file=sys.stderr)
        return 2

    print(json.dumps(result, indent=2, ensure_ascii=False, default=str))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
