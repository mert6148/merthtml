import argparse
import subprocess
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
ARTISAN_FILE = PROJECT_ROOT / "artisan"
SEEDER_SCRIPT = PROJECT_ROOT / "database" / "scanner" / "scanner.py"


def run_command(command: list[str], working_directory: Path) -> int:
    try:
        return subprocess.run(command, cwd=working_directory, check=False).returncode
    except FileNotFoundError as error:
        print(f"Command could not be started: {error}", file=sys.stderr)
        return 127


def run_tests(php_executable: str, test_filter: str | None, coverage: bool) -> int:
    if not ARTISAN_FILE.is_file():
        print(f"Laravel artisan file not found: {ARTISAN_FILE}", file=sys.stderr)
        return 2

    command = [php_executable, "artisan", "test"]
    if test_filter:
        command.extend(["--filter", test_filter])
    if coverage:
        command.append("--coverage")

    return run_command(command, PROJECT_ROOT)


def run_seeder(php_executable: str, confirm: bool) -> int:
    if not SEEDER_SCRIPT.is_file():
        print(f"Seeder command file not found: {SEEDER_SCRIPT}", file=sys.stderr)
        return 2

    command = [
        sys.executable,
        str(SEEDER_SCRIPT),
        "--php",
        php_executable,
        "--confirm" if confirm else "--dry-run",
    ]
    return run_command(command, PROJECT_ROOT)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Run Laravel tests or safely preview the tourism database seeder."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    test_command = commands.add_parser("test", help="Run the Laravel PHPUnit suite.")
    test_command.add_argument(
        "--php",
        default="php",
        help="PHP executable or full path to it (default: php from PATH).",
    )
    test_command.add_argument(
        "--filter",
        help="Run tests matching a PHPUnit filter.",
    )
    test_command.add_argument(
        "--coverage",
        action="store_true",
        help="Collect code coverage while running tests.",
    )

    seed_command = commands.add_parser(
        "seed",
        help="Preview the seeder by default; pass --confirm to write to the database.",
    )
    seed_command.add_argument(
        "--php",
        default="php",
        help="PHP executable or full path to it (default: php from PATH).",
    )
    seed_mode = seed_command.add_mutually_exclusive_group()
    seed_mode.add_argument(
        "--dry-run",
        action="store_true",
        help="Show the Artisan command without changing the database (default).",
    )
    seed_mode.add_argument(
        "--confirm",
        action="store_true",
        help="Run the seeder and write tourism data to the configured database.",
    )

    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    if args.command == "test":
        return run_tests(args.php, args.filter, args.coverage)

    if args.command == "seed":
        return run_seeder(args.php, args.confirm)

    return 2


if __name__ == "__main__":
    raise SystemExit(main())
