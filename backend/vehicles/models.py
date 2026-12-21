from django.db import models


class VehicleVariant(models.Model):
    code = models.SlugField(unique=True)
    make = models.CharField(max_length=70)
    model = models.CharField(max_length=70)
    year = models.PositiveSmallIntegerField()
    generation = models.CharField(max_length=70, blank=True)
    engine = models.CharField(max_length=100, blank=True)
    fuel = models.CharField(max_length=50, blank=True)
    transmission = models.CharField(max_length=70, blank=True)
    image = models.CharField(max_length=160)
    source = models.URLField(max_length=400)

    class Meta:
        ordering = ["make", "model", "-year", "code"]
