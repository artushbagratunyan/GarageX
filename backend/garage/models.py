import uuid
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone


class GarageVehicle(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    variant = models.ForeignKey("vehicles.VehicleVariant", null=True, blank=True, on_delete=models.PROTECT)
    active = models.BooleanField(default=False)
    nickname = models.CharField(max_length=70, blank=True)
    color = models.CharField(max_length=50, blank=True)
    odometer_km = models.PositiveIntegerField(null=True, blank=True)
    plate_country = models.CharField(max_length=2, blank=True)
    plate_state = models.CharField(max_length=2, blank=True)
    plate_text = models.CharField(max_length=24, blank=True)
    studio = models.JSONField(null=True, blank=True)
    make = models.CharField(max_length=70, blank=True)
    model = models.CharField(max_length=70, blank=True)
    year = models.PositiveSmallIntegerField(null=True, blank=True)
    generation = models.CharField(max_length=70, blank=True)
    engine = models.CharField(max_length=100, blank=True)
    fuel = models.CharField(max_length=50, blank=True)
    transmission = models.CharField(max_length=70, blank=True)

    class Meta:
        ordering = ["pk"]
        constraints = [
            models.UniqueConstraint(
                fields=["owner"], condition=models.Q(active=True), name="garage_one_active"
            )
        ]


class GaragePhoto(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    vehicle = models.OneToOneField(
        GarageVehicle, related_name="photo", null=True, on_delete=models.CASCADE
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    original = models.BinaryField()
    cutout = models.BinaryField(null=True)

    @classmethod
    def expired(cls):
        return cls.objects.filter(vehicle=None, created_at__lt=timezone.now() - timedelta(hours=24))
