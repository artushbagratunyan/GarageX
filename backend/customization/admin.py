from django.contrib import admin

from garage.admin import PrivateRecords

from .models import VehicleCustomization


@admin.register(VehicleCustomization)
class CustomizationAdmin(PrivateRecords):
    owner_lookup = "vehicle__owner"
    fields = list_display = ("vehicle", "asset_id", "color", "finish", "appearance")
