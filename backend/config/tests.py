from django.test import override_settings
from rest_framework.test import APITestCase


class HealthTests(APITestCase):
    def test_public_health_contract(self):
        with self.assertNumQueries(0):
            response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/json")
        self.assertEqual(response.json(), {"status": "ok", "service": "GarageX API"})

    def test_rejects_writes(self):
        self.assertEqual(self.client.post("/api/health/").status_code, 405)

    @override_settings(CORS_ALLOWED_ORIGINS=["http://localhost:3000"])
    def test_only_allows_configured_browser_origins(self):
        header = "Access-Control-Allow-Origin"
        allowed = self.client.get("/api/health/", HTTP_ORIGIN="http://localhost:3000")
        self.assertEqual(allowed[header], "http://localhost:3000")
        other = self.client.get("/api/health/", HTTP_ORIGIN="https://example.org")
        self.assertNotIn(header, other)
