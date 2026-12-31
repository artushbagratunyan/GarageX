from django.core.management import call_command
from rest_framework.test import APIClient, APITestCase

from accounts.models import User
from garage.models import GarageVehicle

BASE = "/api/garage/vehicles/"


class GarageTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.a = User.objects.create_user("owner-a")
        self.b = User.objects.create_user("owner-b")
        self.client.force_login(self.a)
        call_command("import_catalog")
        self.catalog = "/api/vehicles/variants/"
        self.variants = self.client.get(self.catalog).data
        self.details = {"variant_id": self.variants[0]["id"]}

    def test_catalog_immutable_and_shared(self):
        call_command("import_catalog")
        self.assertEqual(self.client.get(self.catalog).data, self.variants)
        codes = {item["code"] for item in self.variants}
        self.assertEqual(len(codes), 60)
        for model in ("brz", "gr86"):
            for gearbox in ("manual", "automatic"):
                self.assertIn(f"us-2022-{model}-{gearbox}", codes)
        self.assertEqual(sum(bool(item["asset"]) for item in self.variants), 42)
        self.assertTrue(all(item["image"] for item in self.variants))
        detail = self.catalog + str(self.details["variant_id"]) + "/"
        self.assertEqual(self.client.get(detail).data, self.variants[0])
        self.assertEqual(self.write(detail, {"make": "Other"}, "patch").status_code, 405)
        for data in ({"variant_id": -1}, self.details | {"year": 2001}, {}):
            self.assertEqual(self.write(data=data).status_code, 400)
        first = self.add(color="Red")
        self.client.force_login(self.b)
        second = self.add(color="Gray")
        self.write(second, {"color": "Blue"}, "patch")
        self.assertEqual(self.client.get(second).data["color"], "Blue")
        self.client.force_login(self.a)
        self.assertEqual(self.client.get(first).data["color"], "Red")
        self.assertEqual(self.client.get(first).data["variant"], self.variants[0])
        self.write(first, method="delete")
        self.assertEqual(self.client.get(detail).data, self.variants[0])

    def write(self, url=BASE, data=None, method="post"):
        token = self.client.get("/api/auth/csrf/").json()["csrfToken"]
        return getattr(self.client, method)(url, data, format="json", HTTP_X_CSRFTOKEN=token)

    def add(self, **changes):
        result = self.write(data=self.details | changes)
        self.assertEqual(result.status_code, 201, result.data)
        return BASE + str(result.data["id"]) + "/"

    def test_empty_ownership_and_csrf(self):
        self.assertEqual(self.client.get(BASE).data, [])
        self.assertEqual(self.client.post(BASE, self.details).status_code, 403)
        self.assertEqual(self.write(data=self.details | {"owner": self.b.pk}).status_code, 400)
        url = self.add()
        self.client.force_login(self.b)
        self.assertEqual(self.client.get(BASE).data, [])
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.write(url, {"nickname": "new"}, "patch").status_code, 404)
        self.assertEqual(self.write(url + "activate/").status_code, 404)
        self.assertEqual(self.write(url, method="delete").status_code, 404)
        self.client.logout()
        self.assertEqual(self.client.get(BASE).status_code, 401)

    def test_active_persistence_edit_and_fallback(self):
        first = self.add()
        second = self.add(nickname="Two")
        self.assertTrue(self.client.get(second).data["active"])
        self.assertEqual(self.write(first + "activate/").status_code, 200)
        self.client.logout()
        self.client.force_login(self.a)
        self.assertTrue(self.client.get(first).data["active"])
        self.assertFalse(self.client.get(second).data["active"])
        self.assertEqual(self.write(first, {"color": "Blue"}, "patch").data["color"], "Blue")
        self.assertEqual(self.write(first, method="delete").status_code, 204)
        self.assertTrue(self.client.get(second).data["active"])
        self.write(second, method="delete")
        self.assertEqual(self.client.get(BASE).data, [])

    def test_plates_never_enter_shared_preview_or_cached_responses(self):
        variant = next(v for v in self.variants if v["code"] == "bmw-m4-g82-2021-competition")
        first = self.add(variant_id=variant["id"], plate_country="AM", plate_text="35AA555")
        self.client.force_login(self.b)
        second = self.add(variant_id=variant["id"], plate_country="AM", plate_text="00OM007")
        for owner, own, other, plate, hidden in (
            (self.a, first, second, "35AA555", "00OM007"),
            (self.b, second, first, "00OM007", "35AA555"),
        ):
            self.client.force_login(owner)
            for path in (own, BASE):
                private = self.client.get(path)
                self.assertEqual(private.status_code, 200)
                self.assertIn("no-store", private["Cache-Control"])
                self.assertIn("private", private["Cache-Control"])
                self.assertIn(plate.encode(), private.content)
                self.assertNotIn(hidden.encode(), private.content)
            self.assertEqual(self.client.get(other).status_code, 404)
            self.assertEqual(self.client.get(own).data["variant"], variant)
            self.assertEqual(self.client.get(self.catalog).data, self.variants)

    def test_plate_format_legacy_and_private_studio(self):
        url = self.add(plate_country="AM", plate_text="35 aa 555")
        saved = self.client.get(url).data
        self.assertEqual(saved["plate_text"], "35AA555")
        self.assertNotIn("plate_text", saved["variant"])
        for text in ("55ԱԱ555", "123", "aa35001", "12AB0000", "12AB-12", "１２AB123"):
            self.assertEqual(self.write(url, {"plate_text": text}, "patch").status_code, 400)
        self.assertEqual(self.client.get(url).data["plate_text"], "35AA555")
        GarageVehicle.objects.filter(pk=saved["id"]).update(plate_text="legacy-plate")
        legacy = self.write(url, {"plate_text": "legacy-plate", "color": "red"}, "patch")
        self.assertEqual(legacy.data["plate_text"], "legacy-plate")
        frame = {"source": f"catalog-{saved['variant']['id']}", "scale": 1.1, "x": -.3, "y": .1, "corners": None}
        result = self.write(url, {"plate_text": "00om007", "studio": frame}, "patch")
        self.assertEqual(result.data["plate_text"], "00OM007")
        self.assertEqual(self.client.get(url).data["studio"], frame)
        for invalid in ({"scale": False}, {"x": -2}, {"y": "NaN"}, {"scale": 4}, {"source": "wrong"},
                        {"corners": [[0,0],[1,0],[1,1],[0,1]]}):
            self.assertEqual(self.write(url, {"studio": frame | invalid}, "patch").status_code, 400)
        self.client.force_login(self.b)
        self.assertEqual(self.write(url, {"plate_text": "77OM077", "studio": frame}, "patch").status_code, 404)
        self.client.force_login(self.a)
        self.assertEqual(self.client.get(url).data["plate_text"], "00OM007")
        changed = self.write(url, {"variant_id": self.variants[-1]["id"]}, "patch")
        self.assertIsNone(changed.data["studio"])

    def test_optional_plates_and_mileage(self):
        url = self.add(odometer_km=0)
        for invalid in ({"odometer_km": -1}, {"odometer_km": 1.2}, {"plate_country": "FR"},
                        {"plate_country": "US", "plate_text": "001"}, {"plate_state": "NY"}):
            self.assertEqual(self.write(url, invalid, "patch").status_code, 400)
        for country in ("RU", "AM", "US", ""):
            data = {"plate_country": country, "plate_text": "00AA001" if country == "AM" else "001" if country else "",
                    "plate_state": "NY" if country == "US" else ""}
            result = self.write(url, data, "patch")
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.data["plate_text"], data["plate_text"])
