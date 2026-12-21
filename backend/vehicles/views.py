from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from accounts.views import AuthView

from .models import VehicleVariant
from .serializers import VariantSerializer


class VariantList(AuthView):
    @extend_schema(responses=VariantSerializer(many=True))
    def get(self, request):
        return Response(VariantSerializer(VehicleVariant.objects.all(), many=True).data)


class VariantDetail(AuthView):
    @extend_schema(responses=VariantSerializer)
    def get(self, request, pk):
        return Response(VariantSerializer(get_object_or_404(VehicleVariant, pk=pk)).data)
