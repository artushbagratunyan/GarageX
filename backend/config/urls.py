from django.urls import path

from .health import HealthView

urlpatterns = [
    path("api/health/", HealthView.as_view(), name="health"),
]
