"""Offline export for the bundled, licensed catalog photographs only."""
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from PIL import Image

from garage.segmentation import detect
from vehicles.registry import REFERENCES


class Command(BaseCommand):
    help = "Generate separate transparent studio images from the credited catalog originals."

    def add_arguments(self, parser):
        parser.add_argument("--replace", action="store_true")

    def handle(self, **options):
        public = Path(__file__).resolve().parents[4] / "frontend" / "public"
        for path in sorted({entry["image"] for entry in REFERENCES.values()}):
            target = public / "studio" / Path(path).name
            if target.is_file() and not options["replace"]:
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(public / path.lstrip("/")) as image:
                candidates = detect(image.convert("RGB"))
                if not candidates:
                    raise CommandError(f"No car recognized in {path}")
                # Other cars can be present at the edge of the frame.
                def coverage(pair):
                    return sum(i * count for i, count in enumerate(pair[1].histogram()))

                _, alpha = max(candidates, key=coverage)
                out = image.convert("RGBA")
                out.putalpha(alpha)
                out.save(target, quality=95, method=5)
                self.stdout.write(target.name)
