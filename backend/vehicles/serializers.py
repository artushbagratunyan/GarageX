from rest_framework import serializers

from django.core.exceptions import ValidationError

from .models import VehicleVariant, validate_performance
from .registry import ASSETS, REFERENCES, RENDERS, RETIRED_CODES, asset_for

IDENTITY = ("make", "model", "year", "generation", "engine", "fuel", "transmission")


class CatalogQuery(serializers.Serializer):
    q = serializers.CharField(max_length=100, required=False, allow_blank=True)
    make = serializers.CharField(max_length=70, required=False)
    model = serializers.CharField(max_length=70, required=False)
    generation = serializers.CharField(max_length=70, required=False, allow_blank=True)
    year = serializers.IntegerField(min_value=1000, max_value=9999, required=False)
    engine = serializers.CharField(max_length=100, required=False, allow_blank=True)
    body_type = serializers.CharField(max_length=50, required=False, allow_blank=True)
    trim = serializers.CharField(max_length=70, required=False, allow_blank=True)
    fuel = serializers.CharField(max_length=50, required=False, allow_blank=True)


class CatalogOptions(serializers.Serializer):
    make = serializers.ListField(child=serializers.CharField())
    model = serializers.ListField(child=serializers.CharField())
    generation = serializers.ListField(child=serializers.CharField())
    year = serializers.ListField(child=serializers.IntegerField())
    engine = serializers.ListField(child=serializers.CharField())
    body_type = serializers.ListField(child=serializers.CharField())
    trim = serializers.ListField(child=serializers.CharField())
    fuel = serializers.ListField(child=serializers.CharField())


class VariantSerializer(serializers.ModelSerializer):
    asset = serializers.SerializerMethodField()
    performance = serializers.SerializerMethodField()
    studio_preview = serializers.SerializerMethodField()

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Preserve saved garage details and any custom photo, but omit retired stock art.
        if instance.code in RETIRED_CODES and instance.image == f"/studio/renders/{instance.code}.webp":
            data["image"] = ""
        return data

    def get_studio_preview(self, variant) -> dict | None:
        reference = REFERENCES.get(variant.code, {})
        render = RENDERS.get(variant.code)
        if render and variant.image in (reference.get("image"), render["image"], "/models/bmw-m4-g82/preview.webp"):
            asset = ASSETS.get(variant.code)
            if asset and asset.get("version") == render["version"] and (
                variant.asset_config is None or asset_for(variant) == asset
            ):
                return render
        if reference.get("image") == variant.image:
            return {"image": variant.image.replace("/catalog/", "/studio/")}
        if variant.image in ("/catalog/gr86.webp", "/catalog/brz.webp"):
            return {"image": variant.image.replace("/catalog/", "/studio/")}
        return None

    def get_performance(self, variant) -> dict | None:
        if variant.performance:
            try:
                validate_performance(variant.performance)
            except ValidationError:
                return None
            return variant.performance
        return None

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
        fields = ("id", "code", *IDENTITY, "body_type", "trim", "drivetrain", "image", "source",
                  "asset", "image_credit", "performance", "studio_preview")
