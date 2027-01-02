"""Run an isolated development cluster with the Windows PostgreSQL 18 tools."""

import argparse
import os
from pathlib import Path
import subprocess
from tempfile import NamedTemporaryFile

import environ
import psycopg
from psycopg import sql


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["start", "stop"])
    parser.add_argument(
        "--bin", type=Path, default=Path(r"C:\Program Files\PostgreSQL\18\bin")
    )
    args = parser.parse_args()
    data = Path(os.environ["LOCALAPPDATA"]) / "GarageX" / "pg18"
    ctl = [args.bin / "pg_ctl.exe", "-D", data]
    if args.command == "stop":
        subprocess.run([*ctl, "stop", "-m", "fast", "-w"], check=True)
        return

    env = environ.Env()
    env.read_env(Path(__file__).resolve().parents[1] / ".env")
    if env("DATABASE_URL", default="") or env("POSTGRES_HOST") != "127.0.0.1":
        parser.error("Use the local POSTGRES_* settings from .env.example.")
    user = env("POSTGRES_USER")
    password = env("POSTGRES_PASSWORD")
    database = env("POSTGRES_DB")
    port = env.int("POSTGRES_PORT")
    if not password:
        parser.error("Set a local POSTGRES_PASSWORD first.")

    if not (data / "PG_VERSION").exists():
        data.parent.mkdir(parents=True, exist_ok=True)
        # Close before initdb opens the file on Windows. Delete on context exit.
        with NamedTemporaryFile(mode="w", encoding="utf-8", delete_on_close=False) as pw:
            pw.write(password)
            pw.close()
            subprocess.run(
                [
                    args.bin / "initdb.exe", "-D", data, "--username", user,
                    "--pwfile", pw.name, "--auth=scram-sha-256",
                    "--encoding=UTF8", "--locale=C",
                ],
                check=True,
            )

    if subprocess.run([*ctl, "status"], stdout=subprocess.DEVNULL).returncode:
        subprocess.run(
            [
                *ctl, "start", "-w", "-l", data / "server.log",
                "-o", f"-h 127.0.0.1 -p {port}",
            ],
            check=True,
        )
    else:
        running_port = (data / "postmaster.pid").read_text().splitlines()[3]
        if running_port != str(port):
            parser.error("Stop the GarageX cluster before changing POSTGRES_PORT.")

    with psycopg.connect(
        host="127.0.0.1", port=port, user=user, password=password,
        dbname="postgres", autocommit=True,
    ) as conn:
        if not conn.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s", (database,)
        ).fetchone():
            conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(database)))
    print(f"GarageX PostgreSQL is ready at 127.0.0.1:{port}.")


if __name__ == "__main__":
    main()
