"""Create local development settings once, without printing any secrets."""

from pathlib import Path
from secrets import token_hex

root = Path(__file__).resolve().parents[1]
template = (root / ".env.example").read_text(encoding="utf-8")
for name in ("POSTGRES_PASSWORD", "DJANGO_SECRET_KEY"):
    template = template.replace(f"{name}=\n", f"{name}={token_hex(32)}\n")

try:
    with (root / ".env").open("x", encoding="utf-8") as settings:
        settings.write(template)
except FileExistsError:
    print("Keeping the existing .env file.")
else:
    print("Created .env with local development credentials.")
