from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthResponse(serializers.Serializer):
    status = serializers.ChoiceField(choices=["ok"])
    service = serializers.ChoiceField(choices=["GarageX API"])


class HealthView(APIView):
    """Check API liveness independently of the database."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(responses={200: HealthResponse})
    def get(self, request):
        return Response({"status": "ok", "service": "GarageX API"})
