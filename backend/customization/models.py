from django.db import models


class VehicleCustomization(models.Model):
    class Appearance(models.TextChoices):
        SOLID = "solid", "Solid color"
        M_PERFORMANCE = "m_performance", "M Performance livery"

    class Finish(models.TextChoices):
        GLOSSY = "glossy"
        METALLIC = "metallic"
        MATTE = "matte"

    vehicle = models.OneToOneField(
        "garage.GarageVehicle", related_name="customization", on_delete=models.CASCADE,
    )
    asset_id = models.SlugField(max_length=100)
    color = models.CharField(max_length=7)
    finish = models.CharField(max_length=12, choices=Finish)
    appearance = models.CharField(max_length=16, choices=Appearance, default=Appearance.SOLID)
