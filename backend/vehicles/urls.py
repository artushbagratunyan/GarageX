from django.urls import path

from . import views

urlpatterns = [
    path("options/", views.VariantOptions.as_view()),
    path("variants/", views.VariantList.as_view()),
    path("variants/<int:pk>/", views.VariantDetail.as_view()),
]
