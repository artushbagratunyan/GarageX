from django.urls import include, path

from .health import HealthView

urlpatterns = [
    path("api/health/", HealthView.as_view(), name="health"),
    path("api/auth/", include("accounts.urls")),
    path("api/garage/", include("garage.urls")),
    path("api/vehicles/", include("vehicles.urls")),
]
