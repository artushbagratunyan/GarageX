from rest_framework import serializers

from .models import VehicleVariant

IDENTITY = ("make", "model", "year", "generation", "engine", "fuel", "transmission")


class VariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = VehicleVariant
        fields = ("id", *IDENTITY, "image", "source")
