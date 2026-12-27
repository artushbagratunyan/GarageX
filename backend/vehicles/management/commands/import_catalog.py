import csv
import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from vehicles.models import VehicleVariant
from vehicles.registry import REFERENCES, RENDERS


# US market, MY2022. See docs/CATALOG.md for evidence and image rights.
STARTER = (
    ("Toyota", "GR86", "2022_Toyota_GR86_Premium_in_Track_bRed,_front_right_(NYIAS_2022).jpg"),
    ("Subaru", "BRZ", "2022_Subaru_BRZ_Limited_in_Crystal_Black_Silica,_front_right_(NYIAS_2022).jpg"),
)


class Command(BaseCommand):
    help = "Insert or refresh the GarageX catalog by stable variant code."

    def upsert(self, code, values):
        # Preserve per-installation previews, sources and 3D manifests on re-import.
        specs = {key: value for key, value in values.items() if key not in ("image", "source", "performance")}
        variant, _ = VehicleVariant.objects.update_or_create(code=code, defaults=specs, create_defaults=values)
        if not variant.image and not variant.source and values.get("image"):
            variant.image = values["image"]
            variant.source = values.get("source", "")
            variant.save(update_fields=["image", "source"])
        if variant.performance is None and values.get("performance"):
            variant.performance = values["performance"]
            variant.save(update_fields=["performance"])
        variant.full_clean()

    @transaction.atomic
    def handle(self, **options):
        for make, model, filename in STARTER:
            for gearbox in ("manual", "automatic"):
                self.upsert(
                    code=f"us-2022-{model.lower()}-{gearbox}",
                    values={
                        "make": make, "model": model, "year": 2022,
                        "generation": "Second generation", "engine": "2.4 L flat-four",
                        "body_type": "Coupe", "drivetrain": "RWD",
                        "fuel": "Gasoline", "transmission": f"6-speed {gearbox}",
                        "image": f"/catalog/{model.lower()}.webp",
                        "source": "https://commons.wikimedia.org/wiki/File:" + filename,
                        "performance": {
                            "source": "https://pressroom.toyota.com/toyota-announces-pricing-on-all-new-2022-gr86/",
                            "power_hp": 228, "torque_lb_ft": 184,
                        } if model == "GR86" else None,
                    },
                )

        catalog = Path(__file__).resolve().parents[2] / "variants.csv"
        with catalog.open(encoding="utf-8", newline="") as rows:
            for row in csv.DictReader(rows):
                code = row.pop("code")
                if reference := REFERENCES.get(code):
                    row.update(image=reference["image"], source=reference["source"])
                self.upsert(code, row)

        for row in json.loads(catalog.with_name("armenia.json").read_text(encoding="utf8")):
            code = row.pop("code")
            dimensions = row.pop("dimensions_mm")
            row["performance"].update(zip(("length_mm", "width_mm", "height_mm", "wheelbase_mm"),
                                          dimensions, strict=True))
            if code in REFERENCES:
                # The XV70 already has a stable identity and its own transmission and photo.
                variant = VehicleVariant.objects.get(code=code)
                if variant.performance is None:
                    variant.performance = row["performance"]
                    variant.full_clean()
                    variant.save(update_fields=["performance"])
                continue
            row["image"] = RENDERS[code]["image"]
            self.upsert(code, row)
