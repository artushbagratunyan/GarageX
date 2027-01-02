from django.urls import path

from customization.views import SaveCustomization

from . import photos, views

urlpatterns = [
    path("photos/", photos.Upload.as_view()),
    path("photos/<uuid:pk>/", photos.Discard.as_view()),
    path("photos/<uuid:pk>/original/", photos.Preview.as_view()),
    path("photos/<uuid:pk>/cutout/", photos.Preview.as_view(asset="cutout")),
    path("photos/<uuid:pk>/process/", photos.Process.as_view()),
    path("photos/<uuid:pk>/confirm/", photos.Confirm.as_view()),
    path("photos/<uuid:pk>/reprocess/", photos.Reprocess.as_view()),
    path("vehicles/", views.VehicleList.as_view()),
    path("vehicles/<int:pk>/", views.VehicleDetail.as_view()),
    path("vehicles/<int:pk>/activate/", views.Activate.as_view()),
    path("vehicles/<int:pk>/customizations/", SaveCustomization.as_view()),
]
