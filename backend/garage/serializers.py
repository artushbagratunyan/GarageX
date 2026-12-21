from rest_framework import serializers

from vehicles.models import VehicleVariant
from vehicles.serializers import IDENTITY, VariantSerializer

from .models import GaragePhoto, GarageVehicle


US_STATES = (
    "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE "
    "NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC"
).split()


class VehicleSerializer(serializers.ModelSerializer):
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
            "id", "active", "variant", "variant_id", "photo", "photo_id", "nickname", "color", "odometer_km",
            "plate_country", "plate_state", "plate_text", *IDENTITY,
        )
        read_only_fields = ("id", "active", "variant", "photo")

    def validate(self, attrs):
        if set(self.initial_data) - (set(self.fields) - set(self.Meta.read_only_fields)):
            raise serializers.ValidationError("Only editable vehicle fields are accepted.")

        def value(name):
            return attrs.get(name, getattr(self.instance, name, ""))

        errors = {}
        country = value("plate_country")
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
