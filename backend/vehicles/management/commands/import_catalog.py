from django.core.management.base import BaseCommand
from django.db import transaction

from vehicles.models import VehicleVariant


# US market, MY2022. See docs/CATALOG.md for evidence and image rights.
STARTER = (
    ("Toyota", "GR86", "2022_Toyota_GR86_Premium_in_Track_bRed,_front_right_(NYIAS_2022).jpg"),
    ("Subaru", "BRZ", "2022_Subaru_BRZ_Limited_in_Crystal_Black_Silica,_front_right_(NYIAS_2022).jpg"),
)


class Command(BaseCommand):
    help = "Insert or refresh the GarageX starter variants by stable code."

    @transaction.atomic
    def handle(self, **options):
        for make, model, filename in STARTER:
            for gearbox in ("manual", "automatic"):
                VehicleVariant.objects.update_or_create(
                    code=f"us-2022-{model.lower()}-{gearbox}",
                    defaults={
                        "make": make, "model": model, "year": 2022,
                        "generation": "Second generation", "engine": "2.4 L flat-four",
                        "fuel": "Gasoline", "transmission": f"6-speed {gearbox}",
                        "image": f"/catalog/{model.lower()}.webp",
                        "source": "https://commons.wikimedia.org/wiki/File:" + filename,
                    },
                )
