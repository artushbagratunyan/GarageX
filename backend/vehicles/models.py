from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator, URLValidator
from django.db import models

from .registry import RETIRED_CODES, validate_asset


def validate_performance(value):
    fields = {"displacement_cc", "power_hp", "torque_nm", "torque_lb_ft", "weight_kg",
              "zero_to_100_kmh_s", "zero_to_60_mph_s", "top_speed_kmh", "engine_kw", "motor_kw",
              "system_kw", "battery_kwh", "range_km", "kwh_per_100_km", "ac_kw", "dc_kw",
              "length_mm", "width_mm", "height_mm", "wheelbase_mm"}
    if not isinstance(value, dict) or not value.keys() <= fields | {"source", "range_cycle", "connector"} or not (
        value.keys() & fields and isinstance(value.get("source"), str)
    ):
        raise ValidationError("Include a specification and its source URL. See docs/wave5-vehicle-assets.md.")
    URLValidator(schemes=["https"])(value["source"])
    if ("range_cycle" in value) != ("range_km" in value):
        raise ValidationError("Include both electric range and its measurement cycle.")
    for key in {"range_cycle", "connector"} & value.keys():
        if not isinstance(value[key], str) or not value[key].strip() or len(value[key]) > 60:
            raise ValidationError(f"Invalid {key}.")
    for key in fields & value.keys():
        if type(value[key]) not in (int, float) or not 0 < value[key] <= 100000:
            raise ValidationError(f"Supply a positive number for {key}.")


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
        r"\A/(catalog|models|studio)/(?:[\w-]+/)*[\w-]+\.(?:webp|png|jpe?g|avif)\Z",
        "Use a local image under /catalog/, /studio/ or /models/.",
    )])
    source = models.URLField(max_length=400, blank=True)
    performance = models.JSONField(blank=True, null=True, validators=[validate_performance],
                                   help_text="Optional sourced specifications. See docs/wave5-vehicle-assets.md.")
    asset_config = models.JSONField(blank=True, null=True, help_text=(
        "Reviewed model manifest. Leave blank for the built-in mapping. See docs/vehicle-assets.md."
    ))

    @classmethod
    def catalog(cls):
        return cls.objects.exclude(code__in=RETIRED_CODES)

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
