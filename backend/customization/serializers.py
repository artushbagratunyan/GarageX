from rest_framework import serializers

from .models import VehicleCustomization


class CustomizationSerializer(serializers.ModelSerializer):
    color = serializers.RegexField(r"\A#[A-Fa-f0-9]{6}\Z", trim_whitespace=False, max_length=7)

    class Meta:
        model = VehicleCustomization
        fields = ("asset_id", "color", "finish", "appearance")

    def validate_color(self, value):
        return value.upper()

    def validate(self, attrs):
        if set(self.initial_data) - set(self.fields):
            raise serializers.ValidationError("Only the asset ID, color, finish and appearance are accepted.")
        return attrs
