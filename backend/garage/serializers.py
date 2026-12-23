import re
from io import BytesIO

from PIL import Image
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from customization.serializers import CustomizationSerializer
from vehicles.models import VehicleVariant
from vehicles.registry import asset_for
from vehicles.serializers import IDENTITY, VariantSerializer

from .models import GaragePhoto, GarageVehicle


US_STATES = (
    "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE "
    "NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC"
).split()


def validate_studio(data, photo, variant):
    def number(n, low, high):
        return type(n) in (float, int) and low <= n <= high

    if not isinstance(data, dict) or set(data) != {"source", "scale", "x", "y", "corners"}:
        return "Expected a source, scale, x, y and corners."
    if data["source"] != (str(photo.pk) if photo else f"catalog-{variant.pk}"):
        return "The vehicle image changed. Reopen the editor."
    if not (number(data["scale"], .65, 1.25) and number(data["x"], -1, 1) and number(data["y"], -1, 1)):
        return "Invalid image scale or position."
    points = data["corners"]
    if points is None:
        return
    if not photo or not isinstance(points, list) or len(points) != 4 or not all(
        isinstance(p, list) and len(p) == 2 and all(number(v, 0, 1) for v in p) for p in points
    ):
        return "Choose four corners on the current private photo."
    for i, (x, y) in enumerate(points):
        a, b = points[(i + 1) % 4]
        c, d = points[(i + 2) % 4]
        if (a - x) * (d - y) - (b - y) * (c - x) <= 0.00001:
            return "Use four distinct clockwise corners without crossed edges."
    with Image.open(BytesIO(photo.cutout)) as cutout:
        center = [sum(axis) / 4 for axis in zip(*points)]
        for x, y in [*points, center]:
            if cutout.getpixel((round(x * (cutout.width - 1)), round(y * (cutout.height - 1))))[3] < 32:
                return "Keep all plate corners on the visible car."


class VehicleSerializer(serializers.ModelSerializer):
    customization = serializers.SerializerMethodField()
    photo = serializers.UUIDField(source="photo.pk", read_only=True, allow_null=True)
    photo_id = serializers.UUIDField(write_only=True, required=False)
    variant = VariantSerializer(read_only=True)
    variant_id = serializers.PrimaryKeyRelatedField(
        queryset=VehicleVariant.objects.all(), source="variant", required=False, write_only=True,
    )
    plate_country = serializers.ChoiceField(choices=["AM", "RU", "US"], allow_blank=True, required=False)
    plate_state = serializers.ChoiceField(choices=US_STATES, allow_blank=True, required=False)
    year = serializers.IntegerField(min_value=1000, max_value=9999, required=False, allow_null=True)
    odometer_km = serializers.IntegerField(min_value=0, max_value=2147483647, required=False, allow_null=True)

    class Meta:
        model = GarageVehicle
        fields = (
            "id", "active", "variant", "variant_id", "photo", "photo_id", "customization",
            "nickname", "color", "odometer_km",
            "plate_country", "plate_state", "plate_text", "studio", *IDENTITY,
        )
        read_only_fields = ("id", "active", "variant", "photo", "customization")

    @extend_schema_field(CustomizationSerializer(allow_null=True))
    def get_customization(self, car):
        current = getattr(car, "customization", None)
        asset = asset_for(car.variant)
        if current and asset and "paint" in asset["capabilities"] and current.asset_id == asset["id"]:
            return CustomizationSerializer(current).data
        return None

    def validate(self, attrs):
        if set(self.initial_data) - (set(self.fields) - set(self.Meta.read_only_fields)):
            raise serializers.ValidationError("Only editable vehicle fields are accepted.")

        def value(name):
            return attrs.get(name, getattr(self.instance, name, ""))

        errors = {}
        country = value("plate_country")
        plate = value("plate_text")
        unchanged = self.instance and self.instance.plate_country == country and self.instance.plate_text == plate
        if country == "AM" and plate and not unchanged:
            if re.fullmatch(r"[0-9]{2} *[A-Za-z]{2} *[0-9]{3}", plate):
                attrs["plate_text"] = plate.replace(" ", "").upper()
            else:
                errors["plate_text"] = "Use two digits, two Latin letters and three digits (35 AA 555)."
        if country and not value("plate_text"):
            errors["plate_text"] = "Enter the plate text or remove the plate."
        if value("plate_text") and not country:
            errors["plate_country"] = "Choose a country."
        if country == "US" and not value("plate_state"):
            errors["plate_state"] = "Choose a US state."
        if country != "US" and value("plate_state"):
            errors["plate_state"] = "A state is only used with US plates."
        if value("variant"):
            if "photo_id" in attrs or (self.instance and not self.instance.variant_id):
                errors["variant_id"] = "Choose a catalog variant or an uploaded car."
            if set(attrs).intersection(IDENTITY):
                errors["variant_id"] = "Catalog specifications come from the selected variant."
        else:
            if "photo_id" in attrs:
                photos = GaragePhoto.objects.select_for_update().only("pk").exclude(pk__in=GaragePhoto.expired())
                self.replacement = photos.filter(
                    owner=self.context["owner"], pk=attrs.pop("photo_id"), vehicle=None, cutout__isnull=False
                ).first()
                if not self.replacement:
                    errors["photo_id"] = "Select an available, confirmed photo."
            elif not self.instance or not hasattr(self.instance, "photo"):
                errors["photo_id"] = "Choose a catalog variant or confirm your photo first."
            for key in ("make", "model"):
                if not value(key):
                    errors[key] = "Enter the vehicle " + key + "."
        replacement = getattr(self, "replacement", None)
        if "studio" not in attrs and (replacement or (self.instance and value("variant") != self.instance.variant)):
            attrs["studio"] = None
        if not errors and attrs.get("studio") is not None:
            photo = replacement or getattr(self.instance, "photo", None)
            if photo and photo.owner_id != self.context["owner"].pk:
                errors["studio"] = "Choose an image from this vehicle."
            elif problem := validate_studio(attrs["studio"], photo, value("variant")):
                errors["studio"] = problem
        if errors:
            raise serializers.ValidationError(errors)
        return attrs

    def save(self, **kwargs):
        car = super().save(**kwargs)
        if replacement := getattr(self, "replacement", None):
            GaragePhoto.objects.filter(vehicle=car).delete()
            replacement.vehicle = car
            replacement.save(update_fields=["vehicle"])
        return car
