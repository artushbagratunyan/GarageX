from django.contrib import admin

from .models import GaragePhoto, GarageVehicle


class PrivateRecords(admin.ModelAdmin):
    """Only the owner can inspect metadata. All mutations go through the garage API."""
    owner_lookup = "owner"

    def get_queryset(self, request):
        return super().get_queryset(request).filter(**{self.owner_lookup: request.user})

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(GarageVehicle)
class GarageVehicleAdmin(PrivateRecords):
    fields = list_display = ("id", "variant", "make", "model", "year", "active")


@admin.register(GaragePhoto)
class GaragePhotoAdmin(PrivateRecords):
    fields = list_display = ("id", "vehicle", "created_at")

    def get_queryset(self, request):
        return super().get_queryset(request).defer("original", "cutout")
