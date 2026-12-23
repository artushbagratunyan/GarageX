from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from accounts.models import User
from accounts.views import AuthView

from .models import GarageVehicle
from .serializers import VehicleSerializer


def owned(user, *, lock=False):
    if lock:
        # Lock the parent even when this garage is empty. Serialize active-car changes.
        User.objects.select_for_update().get(pk=user.pk)
    return GarageVehicle.objects.filter(owner=user).select_related("variant", "photo", "customization").defer(
        "photo__original", "photo__cutout",
    )


class VehicleList(AuthView):
    @extend_schema(responses=VehicleSerializer(many=True))
    def get(self, request):
        return Response(VehicleSerializer(owned(request.user), many=True).data)

    @extend_schema(request=VehicleSerializer, responses={201: VehicleSerializer})
    @transaction.atomic
    def post(self, request):
        cars = owned(request.user, lock=True)
        serializer = VehicleSerializer(data=request.data, context={"owner": request.user})
        serializer.is_valid(raise_exception=True)
        cars.filter(active=True).update(active=False)
        serializer.save(owner=request.user, active=True)
        return Response(serializer.data, status=201)


class VehicleDetail(AuthView):
    @extend_schema(responses=VehicleSerializer)
    def get(self, request, pk):
        car = get_object_or_404(owned(request.user), pk=pk)
        return Response(VehicleSerializer(car).data)

    @extend_schema(request=VehicleSerializer, responses=VehicleSerializer)
    @transaction.atomic
    def patch(self, request, pk):
        car = get_object_or_404(owned(request.user, lock=True), pk=pk)
        serializer = VehicleSerializer(car, data=request.data, partial=True, context={"owner": request.user})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @extend_schema(responses={204: None})
    @transaction.atomic
    def delete(self, request, pk):
        cars = owned(request.user, lock=True)
        car = get_object_or_404(cars, pk=pk)
        car.delete()
        if car.active:
            remaining = cars.first()
            if remaining:
                remaining.active = True
                remaining.save(update_fields=["active"])
        return Response(status=204)


class Activate(AuthView):
    @extend_schema(request=None, responses=VehicleSerializer)
    @transaction.atomic
    def post(self, request, pk):
        cars = owned(request.user, lock=True)
        car = get_object_or_404(cars, pk=pk)
        cars.filter(active=True).update(active=False)
        car.active = True
        car.save(update_fields=["active"])
        return Response(VehicleSerializer(car).data)
