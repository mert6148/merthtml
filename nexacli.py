#!/usr/bin/env python3
"""Command-line client for Nexa/NexaDB using nexaclient.NexaClient."""

from __future__ import annotations

import argparse
import getpass
import importlib
import json
import os
import sys
from collections.abc import Mapping
from typing import Any, TextIO


DEFAULT_HOST = "localhost"
DEFAULT_PORT = 6970


class NexaCLIError(RuntimeError):
    """A user-facing Nexa CLI error."""


def load_nexa_client() -> type[Any]:
    try:
        module = importlib.import_module("nexaclient")
    except ImportError as exc:
        raise NexaCLIError(
            "nexaclient is not installed. Install the NexaDB Python client "
            "and try again."
        ) from exc

    client_type = getattr(module, "NexaClient", None)
    if client_type is None:
        raise NexaCLIError(
            "The nexaclient module does not provide NexaClient."
        )
    return client_type


def parse_json(text: str, label: str) -> Any:
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise NexaCLIError(f"{label} must be valid JSON: {exc.msg}") from exc


def read_json_argument(value: str | None, file_path: str | None, label: str) -> Any:
    if value is not None and file_path is not None:
        raise NexaCLIError(f"use only one of {label} arguments")

    if file_path is not None:
        try:
            with open(file_path, "r", encoding="utf-8") as source:
                return json.load(source)
        except OSError as exc:
            raise NexaCLIError(f"cannot read {file_path}: {exc}") from exc
        except json.JSONDecodeError as exc:
            raise NexaCLIError(f"{file_path} must contain valid JSON: {exc.msg}") from exc

    if value is None:
        return None
    return parse_json(value, label)


def require_mapping(value: Any, label: str) -> Mapping[str, Any]:
    if not isinstance(value, Mapping):
        raise NexaCLIError(f"{label} must be a JSON object")
    return value


class NexaCLI:
    def __init__(
        self,
        *,
        host: str,
        port: int,
        username: str,
        password: str,
        client_type: type[Any] | None = None,
    ) -> None:
        self.client_type = client_type or load_nexa_client()
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.db: Any | None = None

    def __enter__(self) -> "NexaCLI":
        self.db = self.client_type(
            host=self.host,
            port=self.port,
            username=self.username,
            password=self.password,
        )
        enter = getattr(self.db, "__enter__", None)
        if enter is not None:
            entered = enter()
            if entered is not None:
                self.db = entered
        return self

    def __exit__(self, *exc_info: object) -> None:
        if self.db is None:
            return
        exit_method = getattr(self.db, "__exit__", None)
        if exit_method is not None:
            exit_method(*exc_info)
            return
        close = getattr(self.db, "close", None)
        if close is not None:
            close()

    def require_db(self) -> Any:
        if self.db is None:
            raise NexaCLIError("client is not connected")
        return self.db

    def create(self, collection: str, document: Mapping[str, Any]) -> Any:
        return self.require_db().create(collection, dict(document))

    def get(self, collection: str, document_id: str) -> Any:
        return self.require_db().get(collection, document_id)

    def update(
        self,
        collection: str,
        document_id: str,
        document: Mapping[str, Any],
    ) -> Any:
        return self.require_db().update(collection, document_id, dict(document))

    def delete(self, collection: str, document_id: str) -> Any:
        return self.require_db().delete(collection, document_id)

    def query(self, collection: str, query: Mapping[str, Any]) -> Any:
        return self.require_db().query(collection, dict(query))


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="nexacli",
        description="Create, read, update, query and delete NexaDB documents.",
    )
    parser.add_argument("--host", default=os.getenv("NEXA_HOST", DEFAULT_HOST))
    parser.add_argument("--port", type=int, default=int(os.getenv("NEXA_PORT", str(DEFAULT_PORT))))
    parser.add_argument("--username", default=os.getenv("NEXA_USERNAME", "root"))
    parser.add_argument("--password", default=os.getenv("NEXA_PASSWORD"))
    parser.add_argument("--password-env", default="NEXA_PASSWORD")

    commands = parser.add_subparsers(dest="command", required=True)

    create = commands.add_parser("create", help="Create a document.")
    create.add_argument("collection")
    add_json_arguments(create, "document")

    get = commands.add_parser("get", help="Get a document.")
    get.add_argument("collection")
    get.add_argument("document_id")

    update = commands.add_parser("update", help="Update a document.")
    update.add_argument("collection")
    update.add_argument("document_id")
    add_json_arguments(update, "document")

    delete = commands.add_parser("delete", help="Delete a document.")
    delete.add_argument("collection")
    delete.add_argument("document_id")

    query = commands.add_parser("query", help="Query documents.")
    query.add_argument("collection")
    add_json_arguments(query, "query")

    return parser


def add_json_arguments(parser: argparse.ArgumentParser, label: str) -> None:
    parser.add_argument(label, nargs="?")
    parser.add_argument("--file", dest=f"{label}_file")


def resolve_password(args: argparse.Namespace) -> str:
    if args.password is not None:
        return args.password

    password = os.getenv(args.password_env)
    if password:
        return password

    if sys.stdin.isatty():
        return getpass.getpass("Nexa password: ")

    raise NexaCLIError(
        "password is required; use --password, a password environment "
        f"variable ({args.password_env}), or an interactive terminal"
    )


def execute_command(cli: NexaCLI, args: argparse.Namespace) -> Any:
    if args.command == "create":
        document = read_json_argument(
            args.document,
            getattr(args, "document_file"),
            "document",
        )
        return cli.create(args.collection, require_mapping(document, "document"))

    if args.command == "get":
        return cli.get(args.collection, args.document_id)

    if args.command == "update":
        document = read_json_argument(
            args.document,
            getattr(args, "document_file"),
            "document",
        )
        return cli.update(
            args.collection,
            args.document_id,
            require_mapping(document, "document"),
        )

    if args.command == "delete":
        return cli.delete(args.collection, args.document_id)

    if args.command == "query":
        query = read_json_argument(
            args.query,
            getattr(args, "query_file"),
            "query",
        )
        return cli.query(args.collection, require_mapping(query, "query"))

    raise NexaCLIError(f"unknown command: {args.command}")


def output_json(value: Any, stream: TextIO) -> None:
    json.dump(value, stream, ensure_ascii=False, indent=2, default=str)
    stream.write("\n")


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    try:
        if args.port < 1 or args.port > 65535:
            raise NexaCLIError("port must be between 1 and 65535")
        if not args.username:
            raise NexaCLIError("username must not be empty")

        password = resolve_password(args)
        with NexaCLI(
            host=args.host,
            port=args.port,
            username=args.username,
            password=password,
        ) as cli:
            result = execute_command(cli, args)
        output_json(result, sys.stdout)
        return 0
    except NexaCLIError as exc:
        parser.error(str(exc))
    except (OSError, ConnectionError) as exc:
        print(f"NexaCLI error: {exc}", file=sys.stderr)
        return 1
    except Exception as exc:
        print(f"NexaCLI error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
