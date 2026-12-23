from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from accounts.views import AuthView

from .models import VehicleVariant
from .serializers import CatalogOptions, CatalogQuery, VariantSerializer


def catalog(request):
    params = CatalogQuery(data=request.query_params)
    params.is_valid(raise_exception=True)
    filters = dict(params.validated_data)
    terms = filters.pop("q", "").split()
    rows = VehicleVariant.objects.all()
    for field, value in filters.items():
        rows = rows.filter(**{field if field == "year" else field + "__iexact": value})
    for term in terms:
        query = Q()
        for field in ("make", "model", "code", "year", "engine", "trim", "body_type", "generation",
                      "fuel", "transmission", "drivetrain"):
            query |= Q(**{field + "__icontains": term})
        rows = rows.filter(query)
    return rows


class VariantList(AuthView):
    @extend_schema(parameters=[CatalogQuery], responses=VariantSerializer(many=True))
    def get(self, request):
        return Response(VariantSerializer(catalog(request), many=True).data)


class VariantOptions(AuthView):
    @extend_schema(parameters=[CatalogQuery], responses=CatalogOptions)
    def get(self, request):
        fields = CatalogOptions().fields
        rows = list(catalog(request).values(*fields))
        return Response({field: sorted({row[field] for row in rows}) for field in fields})


class VariantDetail(AuthView):
    @extend_schema(responses=VariantSerializer)
    def get(self, request, pk):
        return Response(VariantSerializer(get_object_or_404(VehicleVariant, pk=pk)).data)
