from io import BytesIO

from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, inline_serializer
from PIL import Image
from rest_framework import serializers
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from accounts.views import AuthView

from . import imaging, segmentation
from .models import GaragePhoto


class PhotoId(serializers.Serializer):
    id = serializers.UUIDField()


class PhotoUpload(serializers.Serializer):
    image = serializers.FileField()


class PhotoMask(serializers.Serializer):
    mask = serializers.FileField()


class Candidate(serializers.Serializer):
    mask = serializers.CharField()
    confidence = serializers.FloatField()


def available(user):
    return GaragePhoto.objects.filter(owner=user).exclude(pk__in=GaragePhoto.expired())


def draft(user, pk, *, lock=False):
    photos = available(user).filter(vehicle=None).defer("cutout")
    if lock:
        photos = photos.select_for_update()
    return get_object_or_404(photos, pk=pk)


def create_draft(user, original):
    GaragePhoto.expired().filter(owner=user).delete()
    photo = GaragePhoto.objects.create(owner=user, original=original)
    return Response(PhotoId(photo).data, status=201)


class PhotoView(AuthView):
    throttle_scope = "garage_photo"


class Upload(PhotoView):
    parser_classes = [MultiPartParser]

    @extend_schema(request=PhotoUpload, responses={201: PhotoId})
    def post(self, request):
        upload = PhotoUpload(data=request.data)
        upload.is_valid(raise_exception=True)
        image = imaging.decode(upload.validated_data["image"])
        return create_draft(request.user, imaging.png(image))


class Discard(AuthView):
    @extend_schema(responses={204: None})
    @transaction.atomic
    def delete(self, request, pk):
        draft(request.user, pk, lock=True).delete()
        return Response(status=204)


class Reprocess(PhotoView):
    @extend_schema(request=None, responses={201: PhotoId})
    def post(self, request, pk):
        # Never mutate a saved asset until the replacement is confirmed and saved.
        source = get_object_or_404(available(request.user).only("original"), pk=pk, vehicle__isnull=False)
        return create_draft(request.user, source.original)


class Process(PhotoView):
    @extend_schema(request=None, responses={
        200: inline_serializer("PhotoCandidates", {"candidates": Candidate(many=True)}),
        503: OpenApiTypes.OBJECT,
    })
    def post(self, request, pk):
        photo = draft(request.user, pk)
        with Image.open(BytesIO(photo.original)) as original:
            try:
                results = segmentation.detect(original)
            except segmentation.ModelUnavailable as error:
                return Response({"errors": {"image": [str(error)]}}, status=503)
            return Response({"candidates": [imaging.candidate(*item) for item in results]})


class Confirm(PhotoView):
    parser_classes = [MultiPartParser]

    @extend_schema(request=PhotoMask, responses=PhotoId)
    @transaction.atomic
    def post(self, request, pk):
        fields = PhotoMask(data=request.data)
        fields.is_valid(raise_exception=True)
        photo = draft(request.user, pk, lock=True)
        with Image.open(BytesIO(photo.original)) as original:
            photo.cutout = imaging.cutout(original, fields.validated_data["mask"])
        photo.save(update_fields=["cutout"])
        return Response(PhotoId(photo).data)


class Preview(AuthView):
    asset = "original"

    @extend_schema(responses={(200, "image/png"): OpenApiTypes.BINARY})
    def get(self, request, pk):
        photos = available(request.user).only(self.asset).exclude(**{self.asset: None})
        photo = get_object_or_404(photos, pk=pk)
        return HttpResponse(bytes(getattr(photo, self.asset)), content_type="image/png")
