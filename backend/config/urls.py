from django.contrib import admin
from django.urls import include, path

from .health import HealthView

admin.site.site_header = "GarageX Administration"
admin.site.site_title = "GarageX Admin"
admin.site.index_title = "GarageX Management Dashboard"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", HealthView.as_view(), name="health"),
    path("api/auth/", include("accounts.urls")),
    path("api/garage/", include("garage.urls")),
    path("api/vehicles/", include("vehicles.urls")),
]