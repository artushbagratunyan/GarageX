import re

from django.db.models import Case, Q, When
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from accounts.views import AuthView

from .models import VehicleVariant
from .serializers import CatalogOptions, CatalogQuery, VariantSerializer


# Keep manufacturer names and stored fuel labels stable on existing garage records.
FUEL_NAMES = (("Petrol", "Gasoline"), ("BEV", "Electricity"))


def fuel_query(value):
    for first, second in FUEL_NAMES:
        if value.casefold() in (first.casefold(), second.casefold()):
            return Q(fuel__iexact=first) | Q(fuel__iexact=second)
    return Q(fuel__iexact=value)


def catalog(request):
    params = CatalogQuery(data=request.query_params)
    params.is_valid(raise_exception=True)
    filters = dict(params.validated_data)
    search = filters.pop("q", "")
    search = re.sub(r"\bAvante\b", "Elantra", search, flags=re.I)
    rows = VehicleVariant.catalog()
    li_auto = r"\bLi[\s-]+(?:Xiang|Auto)\b"
    if re.search(li_auto, search, re.I):
        rows = rows.filter(make__iexact="Li Auto")
        search = re.sub(li_auto, " ", search, flags=re.I)
    if "fuel" in filters:
        rows = rows.filter(fuel_query(filters.pop("fuel")))
    for roman, number in (("IV", 4), ("VIII", 8)):
        pattern = rf"\bGolf\s*{number}\b"
        if re.search(pattern, search, re.I):
            rows = rows.filter(model__iexact="Golf", generation=roman)
            search = re.sub(pattern, " ", search, flags=re.I)
    for field, value in filters.items():
        rows = rows.filter(**{field if field == "year" else field + "__iexact": value})
    ranks = []
    for term in search.split():
        query = fuel_query(term)
        for field in ("make", "model", "code", "year", "engine", "trim", "body_type", "generation",
                      "fuel", "transmission", "drivetrain"):
            query |= Q(**{field + "__icontains": term})
        rows = rows.filter(query)
        ranks.append(Case(
            When(Q(make__iexact=term) | Q(model__iexact=term) | Q(generation__iexact=term), then=0),
            When(make__istartswith=term, then=1),
            When(model__istartswith=term, then=2),
            When(generation__istartswith=term, then=3),
            default=4,
        ))
    if ranks:
        rows = rows.order_by(sum(ranks), *VehicleVariant._meta.ordering)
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
        return Response(VariantSerializer(get_object_or_404(VehicleVariant.catalog(), pk=pk)).data)
