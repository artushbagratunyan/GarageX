from rest_framework import serializers

from .models import VehicleVariant
from .registry import REFERENCES, asset_for

IDENTITY = ("make", "model", "year", "generation", "engine", "fuel", "transmission")


class CatalogQuery(serializers.Serializer):
    q = serializers.CharField(max_length=100, required=False, allow_blank=True)
    make = serializers.CharField(max_length=70, required=False)
    model = serializers.CharField(max_length=70, required=False)
    generation = serializers.CharField(max_length=70, required=False, allow_blank=True)
    year = serializers.IntegerField(min_value=1000, max_value=9999, required=False)
    engine = serializers.CharField(max_length=100, required=False, allow_blank=True)
    body_type = serializers.CharField(max_length=50, required=False, allow_blank=True)


class CatalogOptions(serializers.Serializer):
    make = serializers.ListField(child=serializers.CharField())
    model = serializers.ListField(child=serializers.CharField())
    generation = serializers.ListField(child=serializers.CharField())
    year = serializers.ListField(child=serializers.IntegerField())
    engine = serializers.ListField(child=serializers.CharField())
    body_type = serializers.ListField(child=serializers.CharField())


class VariantSerializer(serializers.ModelSerializer):
    asset = serializers.SerializerMethodField()

    image_credit = serializers.SerializerMethodField()

    def get_image_credit(self, variant) -> dict | None:
        reference = REFERENCES.get(variant.code)
        if reference and variant.image == reference["image"]:
            return {key: value for key, value in reference.items() if key != "image"}
        return None

    def get_asset(self, variant) -> dict | None:
        return asset_for(variant)

    class Meta:
        model = VehicleVariant
        fields = ("id", "code", *IDENTITY, "body_type", "trim", "drivetrain", "image", "source", "asset", "image_credit")
