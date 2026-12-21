from django.core.management.base import BaseCommand

from garage.models import GaragePhoto


class Command(BaseCommand):
    help = "Remove unattached garage photo drafts after 24 hours."

    def handle(self, **options):
        count, _ = GaragePhoto.expired().delete()
        self.stdout.write(f"Removed {count} abandoned garage drafts.")
