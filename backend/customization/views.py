from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from accounts.views import AuthView
from garage.views import owned
from vehicles.registry import asset_for

from .models import VehicleCustomization
from .serializers import CustomizationSerializer


class SaveCustomization(AuthView):
    @extend_schema(request=CustomizationSerializer, responses=CustomizationSerializer)
    @transaction.atomic
    def put(self, request, pk):
        vehicle = get_object_or_404(owned(request.user, lock=True), pk=pk)
        serializer = CustomizationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        asset = asset_for(vehicle.variant)
        if not asset or "paint" not in asset["capabilities"]:
            raise ValidationError({"asset_id": ["This vehicle does not support body paint."]})
        if serializer.validated_data["asset_id"] != asset["id"]:
            raise ValidationError({"asset_id": ["Vehicle model changed. Reload the garage."]})
        if (serializer.validated_data.get("appearance") == VehicleCustomization.Appearance.M_PERFORMANCE
                and "m_performance" not in asset["capabilities"]):
            raise ValidationError({"appearance": ["This model does not support M Performance graphics."]})
        # Older clients send paint only. Leave an existing appearance intact for the same asset.
        previous = getattr(vehicle, "customization", None)
        if previous and previous.asset_id != asset["id"]:
            serializer.validated_data.setdefault("appearance", VehicleCustomization.Appearance.SOLID)
        saved, _ = VehicleCustomization.objects.update_or_create(
            vehicle=vehicle, defaults=serializer.validated_data,
        )
        return Response(CustomizationSerializer(saved).data)
