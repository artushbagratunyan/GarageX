import hashlib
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
from vehicles.registry import ASSETS, M4, REFERENCES, asset_for, validate_asset
from vehicles.serializers import VariantSerializer

PUBLIC = Path(__file__).resolve().parents[2] / "frontend" / "public"
S600 = "mercedes-s-class-w140-1997-s600"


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

    def test_prefixes_outrank_incidental_matches(self):
        for query, make in (("por", "Porsche"), ("bm", "BMW"), ("mer", "Mercedes-Benz"),
                            ("w211", "Mercedes-Benz"), ("e39", "BMW")):
            hits = self.client.get("/api/vehicles/variants/", {"q": query}).json()
            self.assertEqual(hits[0]["make"], make)
            if query == "por":
                self.assertEqual(hits[1]["make"], "Porsche")
                self.assertIn("audi-rs7-c8-2020", [item["code"] for item in hits[2:]])

    def test_regional_search_and_powertrain_filters(self):
        options = "/api/vehicles/options/"
        for query, model in (("Avante", "Elantra"), ("Li Xiang", "L7"), ("Li Auto", "L7"),
                             ("li-xiang 2023", "L7")):
            self.assertEqual(self.client.get(options, {"q": query}).json()["model"], [model])
        for query, generation in (("Golf 4", "IV"), ("Golf 8", "VIII")):
            self.assertEqual(self.client.get(options, {"q": query}).json()["generation"], [generation])
        for fuel in ("Petrol", "Diesel", "CNG", "LPG", "HEV", "PHEV", "BEV", "EREV"):
            vehicle = VehicleVariant.objects.create(code="test-" + fuel, year=2020, make="Test",
                                                    model=fuel, fuel=fuel)
            vehicle.full_clean()
            self.assertIn(fuel, self.client.get(options, {"fuel": fuel}).json()["model"])
        for name, legacy in (("Petrol", "Gasoline"), ("BEV", "Electricity")):
            self.assertIn(legacy, self.client.get(options, {"q": name}).json()["fuel"])
            self.assertIn(legacy, self.client.get(options, {"fuel": name}).json()["fuel"])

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
        self.assertEqual(set(REFERENCES), set(VehicleVariant.objects.filter(image__startswith="/catalog/")
                                             .exclude(code__startswith="us-").values_list("code", flat=True)))
        self.assertEqual(len(ASSETS), 42)
        self.assertEqual(len({a["path"] for a in ASSETS.values()}), 40)
        # The shared W211 study has a separate unfinished artist version in local review.
        w211 = ASSETS["mercedes-e-class-w211-2005-e320"]
        self.assertNotEqual(bool(w211.get("prototype")), bool(w211.get("unfinished")))
        expected_studies = 23 if w211.get("prototype") else 22
        self.assertEqual(sum(bool(a.get("prototype")) for a in ASSETS.values()), expected_studies)
        self.assertFalse(ASSETS["tesla-model-3-2021"].get("prototype"))
        self.assertNotIn("tesla-model-3-highland-2024", ASSETS)
        for row in VariantSerializer(VehicleVariant.objects.all(), many=True).data:
            preview = row["studio_preview"]
            self.assertIsNotNone(preview, row["code"])
            path = PUBLIC / preview["image"].lstrip("/")
            for file in (path, PUBLIC / "studio/thumbs" / path.name):
                with Image.open(file) as image:
                    self.assertEqual(image.getchannel("A").getextrema(), (0, 255), str(file))
            if row["asset"]:
                self.assertEqual(preview["version"], row["asset"]["version"])
                self.assertEqual(len(preview["mount"]), 4)
        self.assertEqual(len({a["id"] for a in ASSETS.values()}), len(ASSETS))
        for code, asset in ASSETS.items():
            with self.subTest(code=code):
                validate_asset(asset, code)
                self.assertEqual(asset_for(VehicleVariant.objects.get(code=code)), asset)
                self.assert_model_bindings(asset)

    @skipUnless(PUBLIC.is_dir(), "Public assets are deployed separately in Docker")
    def test_cutouts_keep_source_coordinates_and_gt3_wing(self):
        paths = {r["image"] for r in REFERENCES.values()} | {"/catalog/gr86.webp", "/catalog/brz.webp"}
        for path in paths:
            with self.subTest(path=path), Image.open(PUBLIC / path.lstrip("/")) as original, Image.open(
                PUBLIC / "studio" / Path(path).name
            ) as cutout:
                self.assertEqual(original.size, cutout.size)
                alpha = cutout.getchannel("A")
                self.assertEqual(alpha.getextrema(), (0, 255))
                if "gt3-rs" in path:
                    self.assertEqual(alpha.getpixel((180, 116)), 255)
                    self.assertEqual(alpha.getpixel((180, 164)), 0)
                    self.assertEqual(alpha.getpixel((466, 167)), 255)

    def assert_model_bindings(self, asset):
        content = (PUBLIC / asset["path"].lstrip("/")).read_bytes()
        self.assertEqual(content[:4], b"glTF")
        self.assertEqual(int.from_bytes(content[8:12], "little"), len(content))
        gltf = json.loads(content[20:20 + int.from_bytes(content[12:16], "little")])
        slots = {
            (node["name"], gltf["materials"][part["material"]]["name"])
            for node in gltf["nodes"] if "mesh" in node
            for part in gltf["meshes"][node["mesh"]]["primitives"] if "material" in part
        }
        self.assertTrue(all("uri" not in entry for key in ("images", "buffers") for entry in gltf.get(key, [])))
        self.assertEqual(hashlib.sha256(content).hexdigest()[:10], asset["version"])
        if asset.get("prototype"):
            self.assertTrue(gltf["asset"]["extras"]["prototype"])
            self.assertEqual(gltf["asset"]["extras"]["creator"], "GarageX")
        else:
            self.assertIn("CC-BY-4.0", gltf["asset"]["extras"]["license"])
            credits = (PUBLIC / asset["path"].lstrip("/")).with_name("CREDITS.txt").read_text(encoding="utf-8")
            self.assertIn("creativecommons.org/licenses/by/4.0", credits)
            self.assertIn(asset["credit"]["url"].rstrip("/").split("/")[-1][-32:], credits)
        for meshes in asset["groups"].values():
            for mesh, materials in meshes.items():
                for material in materials:
                    self.assertIn((mesh, material), slots)

    def test_studies_have_unique_geometry_and_no_generation_substitution(self):
        studies = [a for a in ASSETS.values() if a.get("prototype")]
        self.assertEqual(len(studies), len({a["version"] for a in studies}))
        for asset in studies:
            if asset["id"] == S600:
                self.assertTrue({"Cabin", "Seat"} <= asset["groups"]["interior"].keys())
            else:
                self.assertTrue({"Cabin", "Headrests", "Seats", "Steering"} <= asset["groups"].keys())
        self.assertTrue(ASSETS["mercedes-e-class-w124-1994-e320"]["unfinished"])
        self.assertTrue(ASSETS["audi-r8-4s-2016"]["unfinished"])
        for code in ("tesla-model-3-highland-2024", "bmw-m3-g80-2021-competition"):
            vehicle = VehicleVariant.objects.get(code=code)
            vehicle.asset_config = ASSETS["tesla-model-3-2021"]
            self.assertIsNone(asset_for(vehicle))

    def test_s600_long_wheelbase_selection_and_preview(self):
        params = {"make": "Mercedes-Benz", "model": "S-Class", "generation": "W140", "year": 1997}
        options = self.client.get("/api/vehicles/options/", params).json()
        self.assertEqual(options["trim"], ["S600 LWB"])
        self.assertEqual(options["engine"], ["6.0 L V12"])
        rows = self.client.get("/api/vehicles/variants/", params | {"q": "S600"}).json()
        self.assertEqual([row["code"] for row in rows], [S600])
        car = rows[0]
        self.assertEqual((car["body_type"], car["drivetrain"], car["transmission"]),
                         ("Sedan", "RWD", "5-speed automatic"))
        specs = car["performance"]
        self.assertEqual([specs[k] for k in ("length_mm", "width_mm", "height_mm", "wheelbase_mm")],
                         [5213, 1886, 1482, 3140])
        self.assertEqual((specs["displacement_cc"], specs["power_hp"]), (5987, 389))
        asset = car["asset"]
        self.assertEqual(asset["id"], S600)
        self.assertTrue(asset["prototype"])
        self.assertEqual(asset["capabilities"], ["paint"])
        self.assertEqual(set(asset["groups"]["paint"]), {"Paint"})
        self.assertTrue({"Lens", "Reflector", "Tail", "Amber"} <= asset["groups"]["lights"].keys())
        self.assertTrue({"Trim", "Mirror", "Wiper"} <= asset["groups"]["trim"].keys())
        self.assertEqual(len(asset["groups"]["wheels"]), 4)
        self.assertEqual(set(asset["attachments"]), {"plateFront", "plateRear"})
        self.assertEqual(car["studio_preview"]["image"], car["image"])
        self.assertEqual(car["studio_preview"]["version"], asset["version"])

    def test_release_controls_and_safe_import(self):
        car = VehicleVariant.objects.get(code="bmw-m3-g80-2021-competition")
        car.asset_config = M4
        with self.assertRaises(ValidationError):
            car.full_clean()
        self.assertIsNone(asset_for(car))
        car.asset_config = {"available": False}
        car.image = car.source = ""
        car.save()
        call_command("import_catalog")
        car.refresh_from_db()
        self.assertEqual(car.image, REFERENCES[car.code]["image"])
        car.image = "/catalog/custom.webp"
        car.save()
        call_command("import_catalog")
        car.refresh_from_db()
        self.assertEqual(car.image, "/catalog/custom.webp")
        self.assertIsNone(self.client.get(f"/api/vehicles/variants/{car.pk}/").json()["image_credit"])
        variant = VehicleVariant.objects.get(code="bmw-m4-g82-2021-competition")
        variant.asset_config = {"available": False}
        variant.full_clean()
        self.assertIsNone(asset_for(variant))
        for change in ({"position": [0, 0]}, {"ground": "air"}, {"cameraTarget": [0, -1, 0]},
                       {"cameraPosition": [1, 1, 1]}, {"available": 0}, {"camera": [0, 1, 0]},
                       {"fov": 90}, {"minZoom": 2}, {"maxZoom": False}, {"version": "../"},
                       {"groundOffset": .5}, {"lighting": "bright"},
                       {"attachments": {"plateRear": M4["attachments"]["plateRear"] | {"scale": 0}}}):
            with self.subTest(change=change), self.assertRaises(ValidationError):
                validate_asset(M4 | change)

    def test_sourced_metrics_and_invalid_overrides(self):
        car = VehicleVariant.objects.get(code="us-2022-gr86-manual")
        self.assertEqual(car.performance["power_hp"], 228)
        url = f"/api/vehicles/variants/{car.pk}/"
        original = car.performance.copy()
        car.performance.pop("power_hp")
        car.save()
        call_command("import_catalog")
        car.refresh_from_db()
        self.assertNotIn("power_hp", car.performance)
        self.assertEqual(self.client.get(url).json()["performance"], car.performance)
        for bad in ({"weight_kg": -2}, {"source": "javascript:void(0)"}, {"power_hp": True},
                    {"secret": 1}, {"top_speed_kmh": "unknown"}):
            car.performance = original | bad
            with self.assertRaises(ValidationError):
                car.full_clean()
            car.save()
            self.assertIsNone(self.client.get(url).json()["performance"])

    def test_armenian_priority_profiles(self):
        for code, year, trim, generation in (("mercedes-e-class-w211-2005-e320", 2005, "E320", "W211"),
                                             ("bmw-5-e39-2002-530i", 2002, "530i", "E39")):
            params = {"year": year, "generation": generation, "trim": trim, "body_type": "Sedan"}
            self.assertEqual([row["code"] for row in self.client.get("/api/vehicles/variants/", params).json()], [code])
            self.assertEqual(self.client.get("/api/vehicles/variants/", params | {"body_type": "SUV"}).json(), [])
        car = VehicleVariant.objects.get(code="deepal-s07-2025")
        self.assertEqual((car.fuel, car.performance["range_cycle"]), ("BEV", "WLTP"))
        car.engine = ""
        car.full_clean()
        car.performance.pop("range_cycle")
        with self.assertRaises(ValidationError):
            car.full_clean()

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
