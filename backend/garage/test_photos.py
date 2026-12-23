import base64
from datetime import timedelta
from io import BytesIO, StringIO
from pathlib import Path
from unittest import skipUnless
from unittest.mock import patch

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient, APITestCase

from accounts.models import User

from garage import imaging, segmentation
from garage.models import GaragePhoto

BASE = "/api/garage/photos/"
CARS = "/api/garage/vehicles/"
ASSETS = Path(__file__).resolve().parents[2] / "frontend" / "public"


def file(data):
    return SimpleUploadedFile("upload.png", data, content_type="image/png")


def mask():
    image = Image.new("RGBA", (128, 96))
    image.paste("white", (32, 32, 80, 80))
    return imaging.png(image)


def pair():
    image = Image.new("RGB", (1600, 540), "#aaaaaa")
    for i, name in enumerate(("gr86", "brz")):
        with Image.open(ASSETS / "catalog" / (name + ".webp")) as car:
            car.thumbnail((800, 540))
            image.paste(car, (800 * i, 0))
    return imaging.png(image)


class PhotoTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient(enforce_csrf_checks=True)
        self.a = User.objects.create_user("garage-a")
        self.b = User.objects.create_user("garage-b")
        self.client.force_login(self.a)
        self.raw = imaging.png(Image.new("RGB", (128, 96), "red"))

    def send(self, path, fields=None, method="post"):
        token = self.client.get("/api/auth/csrf/").json()["csrfToken"]
        encoding = "json" if path.startswith(CARS) else "multipart"
        return getattr(self.client, method)(path, fields, format=encoding, HTTP_X_CSRFTOKEN=token)

    def upload(self, data=None):
        response = self.send(BASE, {"image": file(data or self.raw)})
        self.assertEqual(response.status_code, 201, response.data)
        return BASE + response.data["id"] + "/"

    def test_formats_limits_metadata_and_orientation(self):
        self.assertEqual(self.client.post(BASE, {"image": file(self.raw)}).status_code, 403)
        for bad in (b"corrupt", self.raw[:45], imaging.png(Image.new("RGB", (63, 120))),
                    imaging.png(Image.new("RGB", (8193, 64)))):
            self.assertEqual(self.send(BASE, {"image": file(bad)}).status_code, 400)
        with patch.object(imaging, "MAX_BYTES", 10):
            self.assertEqual(self.send(BASE, {"image": file(self.raw)}).status_code, 400)
        for fmt in ["JPEG", "WEBP", "PNG"]:
            buffer = BytesIO()
            metadata = Image.Exif()
            metadata[274] = 6
            metadata[315] = "strip me"
            Image.new("RGB", (240, 180)).save(buffer, fmt, exif=metadata)
            url = self.upload(buffer.getvalue())
            with Image.open(BytesIO(self.client.get(url + "original/").content)) as result:
                self.assertEqual(result.size, (180, 240))
                self.assertFalse(result.getexif())

    def test_photo_ownership_confirmation_replacement_deletion(self):
        url = self.upload()
        data = {"make": "Custom", "model": "Coupe", "photo_id": url.split("/")[-2]}
        self.assertIn("photo_id", self.send(CARS, data).data["errors"])
        self.assertEqual(self.client.post(url + "process/").status_code, 403)
        for invalid in [self.raw, mask()[:32], imaging.png(Image.new("RGBA", (128, 96), "white"))]:
            self.assertEqual(self.send(url + "confirm/", {"mask": file(invalid)}).status_code, 400)
        self.assertEqual(self.send(url + "confirm/", {"mask": file(mask())}).status_code, 200)
        result = self.client.get(url + "cutout/")
        self.assertIn("no-store", result["Cache-Control"])
        with Image.open(BytesIO(result.content)) as png:
            self.assertEqual(png.getpixel((0, 0)), (0, 0, 0, 0))
            self.assertEqual(png.getpixel((50, 50)), (255, 0, 0, 255))
        self.client.force_login(self.b)
        for kind in ("original", "cutout"):
            self.assertEqual(self.client.get(url + kind + "/").status_code, 404)
        self.assertEqual(self.send(url + "process/").status_code, 404)
        self.assertEqual(self.send(url + "confirm/", {"mask": file(mask())}).status_code, 404)
        self.assertEqual(self.send(url, method="delete").status_code, 404)
        self.assertEqual(self.send(CARS, data).status_code, 400)
        self.client.force_login(self.a)
        car = self.send(CARS, data)
        self.assertEqual(car.status_code, 201, car.data)
        self.assertEqual(car.data["photo"], data["photo_id"])
        car_url = CARS + str(car.data["id"]) + "/"
        self.assertEqual(self.send(CARS, data).status_code, 400)
        self.assertEqual(self.send(url, method="delete").status_code, 404)
        self.client.force_login(self.b)
        self.assertEqual(self.send(url + "reprocess/").status_code, 404)
        self.client.force_login(self.a)
        new = self.send(url + "reprocess/").data["id"]
        self.assertEqual(self.client.get(url + "cutout/").status_code, 200)
        self.send(BASE + new + "/confirm/", {"mask": file(mask())})
        result = self.send(car_url, {"photo_id": new}, "patch")
        self.assertEqual(result.data["photo"], new)
        self.assertEqual(self.client.get(url + "original/").status_code, 404)
        self.send(car_url, method="delete")
        self.assertFalse(GaragePhoto.objects.exists())

    def test_private_source_relative_plate(self):
        draft = self.upload()
        self.send(draft + "confirm/", {"mask": file(mask())})
        photo = draft.split("/")[-2]
        frame = {"source": photo, "x": 0, "y": 0, "scale": 1.1,
                 "corners": [[.3,.4],[.52,.39],[.5,.52],[.29,.55]]}
        data = {"photo_id": photo, "make": "Test", "model": "Car", "studio": frame,
                "plate_country": "AM", "plate_text": "77OM077"}
        result = self.send(CARS, data)
        self.assertEqual(result.status_code, 201, result.data)
        url = CARS + str(result.data["id"]) + "/"
        self.assertEqual(self.client.get(url).data["studio"], frame)
        for points in ([], [[.4,.4]]*4, [[0,0],[1,0],[1,1],[0,1]],
                       [[0,0],[.3,.4],[.2,.2],[0,.3]], [[.3,.4],[.5,.6],[.4,.4],[.3,.6]],
                       [[-1,0],[1,0],[1,1],[0,1]], [[.3,.4],[.4,.4],[.5,.4],[.6,.4]]):
            bad = self.send(url, {"studio": frame | {"corners": points}}, "patch")
            self.assertEqual(bad.status_code, 400)
        self.client.force_login(self.b)
        other = self.upload()
        self.send(other + "confirm/", {"mask": file(mask())})
        self.assertEqual(self.send(url, {"studio": frame}, "patch").status_code, 404)
        self.assertEqual(self.send(CARS, data | {"photo_id": other.split("/")[-2]}).status_code, 400)
        second_id = other.split("/")[-2]
        second = frame | {"source": second_id, "scale": .85, "x": .4,
                          "corners": [[.4, .45], [.55, .45], [.55, .55], [.4, .55]]}
        result = self.send(CARS, data | {"photo_id": second_id, "plate_text": "00xy099", "studio": second})
        self.assertEqual(result.status_code, 201, result.data)
        only_b = self.client.get(CARS).data
        self.assertEqual([(v["plate_text"], v["studio"]) for v in only_b], [("00XY099", second)])
        self.client.force_login(self.a)
        only_a = self.client.get(CARS).data
        self.assertEqual([(v["plate_text"], v["studio"]) for v in only_a], [("77OM077", frame)])
        self.assertEqual(self.client.get(url).data["studio"], frame)
        new = self.upload()
        self.send(new + "confirm/", {"mask": file(mask())})
        changed = self.send(url, {"photo_id": new.split("/")[-2]}, "patch")
        self.assertIsNone(changed.data["studio"])
        self.assertEqual(self.send(url, {"studio": frame}, "patch").status_code, 400)

    def test_discard_expiry_and_model_unavailable(self):
        url = self.upload()
        segmentation.session.cache_clear()
        with patch.object(segmentation, "MODEL", Path("no-model-here")):
            response = self.send(url + "process/")
            self.assertEqual(response.status_code, 503)
            self.assertIn("missing", response.data["errors"]["image"][0])
            self.assertEqual(self.client.get("/api/vehicles/variants/").status_code, 200)
        self.assertEqual(self.send(url, method="delete").status_code, 204)
        url = self.upload()
        GaragePhoto.objects.update(created_at=timezone.now() - timedelta(hours=25))
        self.assertEqual(self.client.get(url + "original/").status_code, 404)
        call_command("purge_garage_drafts", stdout=StringIO())
        self.assertFalse(GaragePhoto.objects.exists())

    @skipUnless(segmentation.MODEL.is_file() and ASSETS.is_dir(), "Requires local model and licensed fixtures")
    def test_real_segmentation_retry_and_target_selection(self):
        single = self.upload((ASSETS / "catalog/gr86.webp").read_bytes())
        response = self.send(single + "process/")
        self.assertEqual(len(response.data["candidates"]), 1)
        for url, index in [(single, 0), (self.upload(pair()), 1)]:
            results = self.send(url + "process/").data["candidates"]
            self.assertEqual(len(results), index + 1)
            alpha = base64.b64decode(results[index]["mask"].split(",")[1])
            self.assertEqual(self.send(url + "confirm/", {"mask": file(alpha)}).status_code, 200)
            with Image.open(BytesIO(self.client.get(url + "cutout/").content)) as image:
                self.assertEqual(image.getpixel((0, 0))[3], 0)
                self.assertEqual(image.getpixel((1200, 220) if index else (600, 400))[3], 255)
                if index:
                    self.assertEqual(image.getpixel((400, 220))[3], 0)
                else:
                    for wheel in ((100, 435), (535, 555)):
                        self.assertEqual(image.getpixel(wheel)[3], 255)
        scene = self.upload((ASSETS / "images/maintenance.webp").read_bytes())
        self.assertEqual(self.send(scene + "process/").data["candidates"], [])
