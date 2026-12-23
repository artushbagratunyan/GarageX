from django.conf import settings
from django.contrib import admin
from django.core.exceptions import ValidationError
from django.forms import ModelForm

from .models import VehicleVariant
from .registry import asset_for


class VariantForm(ModelForm):
    class Meta:
        model = VehicleVariant
        fields = "__all__"

    def clean(self):
        data = super().clean()
        public = settings.BASE_DIR.parent / "frontend" / "public"
        # A split Docker deployment publishes the frontend separately.
        if public.is_dir():
            config = data.get("asset_config")
            model = config.get("path") if isinstance(config, dict) else None
            for field, path in (("image", data.get("image")), ("asset_config", model)):
                if isinstance(path, str) and path:
                    target = (public / path.lstrip("/")).resolve()
                    if not target.is_relative_to(public.resolve()) or not target.is_file():
                        self.add_error(field, ValidationError("File missing under frontend/public."))
        return data


@admin.register(VehicleVariant)
class VariantAdmin(admin.ModelAdmin):
    form = VariantForm
    list_display = ("make", "model", "generation", "year", "trim", "engine", "transmission", "has_model")
    list_filter = ("make", "body_type", "fuel", "year")
    search_fields = ("code", "make", "model", "generation", "trim", "engine")

    @admin.display(boolean=True, description="3D")
    def has_model(self, obj):
        return bool(asset_for(obj))

    def get_readonly_fields(self, request, obj=None):
        return ("code",) if obj else ()
