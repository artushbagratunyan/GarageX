from django.core.management import call_command
from rest_framework.test import APIClient, APITestCase

from accounts.models import User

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
        self.assertEqual(len(self.variants), 4)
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

    def test_optional_plates_and_mileage(self):
        url = self.add(odometer_km=0)
        for invalid in ({"odometer_km": -1}, {"odometer_km": 1.2}, {"plate_country": "FR"},
                        {"plate_country": "US", "plate_text": "001"}, {"plate_state": "NY"}):
            self.assertEqual(self.write(url, invalid, "patch").status_code, 400)
        for country in ("RU", "AM", "US", ""):
            data = {"plate_country": country, "plate_text": "001" if country else "",
                    "plate_state": "NY" if country == "US" else ""}
            result = self.write(url, data, "patch")
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.data["plate_text"], data["plate_text"])
