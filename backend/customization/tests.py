from django.core.management import call_command
from rest_framework.test import APIClient, APITestCase

from accounts.models import User
from customization.models import VehicleCustomization
from vehicles.models import VehicleVariant


class PaintTests(APITestCase):
    base = "/api/garage/vehicles/"

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.driver = User.objects.create_user("driver")
        self.other = User.objects.create_user("other")
        self.client.force_login(self.driver)
        call_command("import_catalog")
        self.variant = VehicleVariant.objects.get(code="bmw-m4-g82-2021-competition")
        self.paint = {"asset_id": "bmw-m4-g82-competition", "color": "#123ABC",
                      "finish": "metallic", "appearance": "solid"}

    def send(self, method, url, data):
        token = self.client.get("/api/auth/csrf/").json()["csrfToken"]
        return getattr(self.client, method)(url, data, format="json", HTTP_X_CSRFTOKEN=token)

    def car(self, variant=None):
        response = self.send("post", self.base, {"variant_id": (variant or self.variant).pk, "color": "White"})
        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data["customization"])
        return f"{self.base}{response.data['id']}/"

    def test_owner_and_vehicle_isolation(self):
        first = self.car()
        second = self.car()
        url = first + "customizations/"
        self.assertEqual(self.client.put(url, self.paint, format="json").status_code, 403)
        self.assertEqual(self.send("put", url, self.paint | {"color": "#123abc"}).data, self.paint)
        self.assertIsNone(self.client.get(second).data["customization"])
        second_paint = self.paint | {"color": "#232323", "finish": "matte", "appearance": "m_performance"}
        self.assertEqual(self.send("put", second + "customizations/", second_paint).data, second_paint)
        self.client.logout()
        self.assertEqual(self.send("put", url, self.paint).status_code, 401)
        self.client.force_login(self.other)
        self.assertEqual(self.send("put", url, second_paint).status_code, 404)
        self.car()
        self.assertIsNone(self.client.get(self.base).data[0]["customization"])
        self.client.force_login(self.driver)
        self.assertEqual(self.client.get(first).data["customization"], self.paint)
        self.assertEqual(self.client.get(first).data["color"], "White")
        self.assertEqual(self.client.get(second).data["customization"], second_paint)
        self.send("delete", second, {})
        self.assertEqual(VehicleCustomization.objects.count(), 1)

    def test_e39_and_w211_revisions_preserve_saved_paint_and_identity(self):
        for code in ("bmw-5-e39-2002-530i", "mercedes-e-class-w211-2005-e320"):
            with self.subTest(code=code):
                variant = VehicleVariant.objects.get(code=code)
                current = self.client.get("/api/vehicles/variants/", {"q": variant.generation}).json()
                self.assertEqual([row["code"] for row in current if row["code"] == code], [code])
                asset = next(row["asset"] for row in current if row["code"] == code)
                self.assertEqual(asset["id"], code)
                self.assertEqual(asset["capabilities"], ["paint"])
                # Existing owners saved the same stable ID against an earlier revision.
                variant.asset_config = asset | {"version": "previous"}
                variant.save(update_fields=["asset_config"])
                url = self.car(variant)
                paint = self.paint | {"asset_id": code}
                self.assertEqual(self.send("put", url + "customizations/", paint).data, paint)
                variant.asset_config = None
                variant.save(update_fields=["asset_config"])
                restored = self.client.get(url).data
                self.assertEqual(restored["variant"]["asset"]["version"], asset["version"])
                self.assertEqual(restored["customization"], paint)
                self.client.force_login(self.other)
                self.assertEqual(self.client.get(url).status_code, 404)
                self.client.force_login(self.driver)

    def test_invalid_input_never_overwrites_saved_state(self):
        car = self.car()
        url = car + "customizations/"
        self.assertEqual(self.send("put", url, self.paint).status_code, 200)
        for bad in ({"color": "#fff"}, {"color": "112233"}, {"color": "#zzzzzz"},
                    {"color": "#000000FF"}, {"color": "#abcdef "}, {"finish": "foil"},
                    {"asset_id": "stale"}, {"owner": self.other.pk}, {"vehicle": 1}, {"appearance": "wrap"}):
            self.assertEqual(self.send("put", url, self.paint | bad).status_code, 400)
        self.assertEqual(self.send("put", url, {}).status_code, 400)
        self.assertEqual(self.send("patch", car, {"customization": self.paint}).status_code, 400)
        self.assertEqual(self.client.get(car).data["customization"], self.paint)

    def test_existing_m4_migration_preserves_paint_and_graphics(self):
        from importlib import import_module

        from django.apps import apps
        from django.db import connection

        car = self.car()
        self.send("put", car + "customizations/", self.paint)
        migration = import_module("customization.migrations.0002_paint_appearance")
        with connection.schema_editor() as editor:
            migration.retain_m4_graphics(apps, editor)
        self.assertEqual(self.client.get(car).data["customization"], self.paint | {"appearance": "m_performance"})

    def test_appearance_defaults_legacy_clients_and_asset_support(self):
        from vehicles.registry import M4

        car = self.car()
        url = car + "customizations/"
        legacy = {k: v for k, v in self.paint.items() if k != "appearance"}
        self.assertEqual(self.send("put", url, legacy).data, self.paint)
        decorated = self.paint | {"appearance": "m_performance"}
        self.assertEqual(self.send("put", url, decorated).data, decorated)
        self.assertEqual(self.send("put", url, legacy).data, decorated)
        self.assertEqual(self.client.get(car).data["customization"], decorated)
        self.variant.asset_config = M4 | {"capabilities": ["paint"], "id": "plain"}
        self.variant.save()
        self.assertEqual(self.send("put", url, decorated | {"asset_id": "plain"}).status_code, 400)
        self.assertEqual(self.send("put", url, legacy | {"asset_id": "plain"}).data["appearance"], "solid")

    def test_incompatible_variant(self):
        car = self.car()
        url = car + "customizations/"
        self.send("put", url, self.paint)
        variant = VehicleVariant.objects.get(code="us-2022-brz-manual")
        result = self.send("patch", car, {"variant_id": variant.pk})
        self.assertIsNone(result.data["customization"])
        self.assertIsNone(result.data["variant"]["asset"])
        self.assertEqual(self.send("put", url, self.paint).status_code, 400)
        self.assertIsNone(self.client.get(car).data["customization"])
