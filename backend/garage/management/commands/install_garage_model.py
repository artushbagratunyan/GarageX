import hashlib
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

from django.core.management.base import BaseCommand, CommandError

from garage.segmentation import MODEL

URL = "https://huggingface.co/unileon-robotics/YOLO11-ONNX/resolve/0e2a3f195ae62a25bc038ee9665b8e4ac5b98793/yolo11m-seg.onnx"
SHA256 = "6ddbf8620ea851da85a1036d1aeaa189cb42028266d215c0cf8c4de72668a617"


def verified(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest() == SHA256


class Command(BaseCommand):
    help = "Download and verify YOLO11m-seg (AGPL-3.0) for local CPU inference."

    def handle(self, **options):
        MODEL.parent.mkdir(exist_ok=True)
        if MODEL.is_file() and verified(MODEL):
            self.stdout.write("Verified existing YOLO11m-seg model.")
            return
        with NamedTemporaryFile(dir=MODEL.parent, delete=False) as temp:
            path = Path(temp.name)
        try:
            with path.open("wb") as temp, urlopen(URL, timeout=120) as response:
                while block := response.read(1024 * 1024):
                    temp.write(block)
            if not verified(path):
                raise CommandError("Model checksum mismatch. No changes made.")
            path.chmod(0o644)
            path.replace(MODEL)
        finally:
            path.unlink(missing_ok=True)
        self.stdout.write("Installed YOLO11m-seg. Restart the API.")
