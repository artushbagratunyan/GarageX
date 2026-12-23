from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models

from .registry import validate_asset


class VehicleVariant(models.Model):
    code = models.SlugField(unique=True)
    make = models.CharField(max_length=70)
    model = models.CharField(max_length=70)
    year = models.PositiveSmallIntegerField(validators=[MinValueValidator(1000), MaxValueValidator(9999)])
    generation = models.CharField(max_length=70, blank=True)
    body_type = models.CharField(max_length=50, blank=True)
    trim = models.CharField(max_length=70, blank=True)
    drivetrain = models.CharField(max_length=50, blank=True)
    engine = models.CharField(max_length=100, blank=True)
    fuel = models.CharField(max_length=50, blank=True)
    transmission = models.CharField(max_length=70, blank=True)
    image = models.CharField(max_length=160, blank=True, validators=[RegexValidator(
        r"\A/(catalog|models)/(?:[\w-]+/)*[\w-]+\.(?:webp|png|jpe?g|avif)\Z",
        "Use a local image under /catalog/ or /models/.",
    )])
    source = models.URLField(max_length=400, blank=True)
    asset_config = models.JSONField(blank=True, null=True, help_text=(
        "Reviewed model manifest. Leave blank for the built-in mapping. See docs/vehicle-assets.md."
    ))

    def clean(self):
        if self.asset_config is not None:
            try:
                validate_asset(self.asset_config, self.code)
            except ValidationError as exc:
                raise ValidationError({"asset_config": exc.messages}) from exc

    def __str__(self):
        return f"{self.year} {self.make} {self.model} ({self.code})"

    class Meta:
        ordering = ["make", "model", "-year", "code"]
