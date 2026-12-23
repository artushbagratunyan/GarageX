import json
from pathlib import Path
from unittest import skipUnless

from django.contrib import admin
from django.core.exceptions import ValidationError
from django.core.management import call_command
from PIL import Image
from rest_framework.test import APITestCase

from accounts.models import User
from garage.models import GarageVehicle

from vehicles.models import VehicleVariant
from vehicles.registry import M4, asset_for, validate_asset

PUBLIC = Path(__file__).resolve().parents[2] / "frontend" / "public"


class CatalogTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("import_catalog")
        cls.staff = User.objects.create_superuser(username="catalog", email="catalog@example.org")

    def setUp(self):
        self.client.force_login(self.staff)

    def test_cascade_and_search(self):
        options = "/api/vehicles/options/"
        makes = self.client.get(options).json()["make"]
        self.assertTrue({
            "BMW", "Mercedes-Benz", "Audi", "Porsche", "Toyota", "Nissan", "Honda", "Lexus",
            "Ford", "Chevrolet", "Volkswagen", "Hyundai", "Kia", "Tesla",
        }.issubset(makes))
        params = {"make": "honda", "model": "Civic"}
        self.assertEqual(self.client.get(options, params).json()["generation"], ["FK8", "FL5"])
        params["generation"] = "FK8"
        self.assertEqual(self.client.get(options, params).json()["year"], [2018, 2019])
        params["year"] = 2018
        self.assertEqual(len(self.client.get(options, params).json()["engine"]), 2)
        rows = self.client.get("/api/vehicles/variants/", params | {"q": "Type 306"}).json()
        self.assertEqual([r["code"] for r in rows], ["honda-civic-fk8-2018-306"])
        self.assertEqual(self.client.get(options, {"year": "invalid"}).status_code, 400)
        self.assertEqual(self.client.get(options, {"q": "tesla"}).json()["engine"], ["Rear electric motor"])
        self.client.logout()
        for url in (options, "/api/vehicles/variants/"):
            self.assertEqual(self.client.get(url).status_code, 401)

    def test_asset_contract_and_repeat_import(self):
        variant = VehicleVariant.objects.get(code="bmw-m4-g82-2021-competition")
        variant.asset_config = M4 | {"id": "revised-m4"}
        variant.full_clean()
        variant.save()
        call_command("import_catalog")
        variant.refresh_from_db()
        self.assertEqual(asset_for(variant)["id"], "revised-m4")
        variant.asset_config = M4 | {"path": "/models/bmw-m4-g82/competition.gltf"}
        variant.full_clean()
        for bad in ({"path": "https://example.org/vehicle.glb"}, {"path": "/models/../private.glb"},
                    {"path": "/models/bmw/file.obj"}, {"groups": {}}, {"camera": [0, 0, 0]},
                    {"credit": {}}, {"original": None}, {"scale": -1},
                    {"groups": M4["groups"] | {"paint": M4["groups"]["glass"]}}):
            variant.asset_config = M4 | bad
            with self.assertRaises(ValidationError):
                variant.full_clean()
            self.assertIsNone(asset_for(variant))
        variant.asset_config = None
        variant.image = "/catalog/../bad.jpg"
        with self.assertRaises(ValidationError):
            variant.full_clean()

    @skipUnless(PUBLIC.is_dir(), "Public assets are deployed separately in Docker")
    def test_shipped_images_and_model_material_bindings(self):
        for path in VehicleVariant.objects.exclude(image="").values_list("image", flat=True).distinct():
            with Image.open(PUBLIC / path.lstrip("/")) as preview:
                preview.verify()
        validate_asset(M4)
        content = (PUBLIC / M4["path"].lstrip("/")).read_bytes()
        self.assertEqual(content[:4], b"glTF")
        self.assertEqual(int.from_bytes(content[8:12], "little"), len(content))
        gltf = json.loads(content[20:20 + int.from_bytes(content[12:16], "little")])
        slots = {
            (node["name"], gltf["materials"][part["material"]]["name"])
            for node in gltf["nodes"] if "mesh" in node
            for part in gltf["meshes"][node["mesh"]]["primitives"] if "material" in part
        }
        for meshes in M4["groups"].values():
            for mesh, materials in meshes.items():
                for material in materials:
                    self.assertIn((mesh, material), slots)

    def test_staff_can_manage_catalog_but_not_another_garage(self):
        variant = VehicleVariant.objects.first()
        self.assertIn(VehicleVariant, admin.site._registry)
        url = f"/admin/vehicles/vehiclevariant/{variant.pk}/change/"
        self.assertEqual(self.client.get(url).status_code, 200)
        other = User.objects.create_user("private")
        car = GarageVehicle.objects.create(owner=other, variant=variant)
        result = self.client.get("/admin/garage/garagevehicle/")
        self.assertEqual(result.context["cl"].result_count, 0)
        result = self.client.get(f"/admin/garage/garagevehicle/{car.pk}/change/")
        self.assertEqual(result.status_code, 302)
