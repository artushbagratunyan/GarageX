"""Local COCO instance segmentation. No network access during inference."""

from functools import lru_cache
from pathlib import Path
from threading import BoundedSemaphore

from PIL import Image

MODEL = Path(__file__).resolve().parents[1] / ".models" / "yolo11m-seg.onnx"
SLOTS = BoundedSemaphore(1)
SIZE = (640, 480)


class ModelUnavailable(Exception):
    pass


@lru_cache(maxsize=1)
def session():
    if not MODEL.is_file():
        raise ModelUnavailable("Vehicle model missing. Ask the operator to run install_garage_model.")
    try:
        import onnxruntime as ort

        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        options.inter_op_num_threads = 1
        return ort.InferenceSession(str(MODEL), options, providers=["CPUExecutionProvider"])
    except Exception as exc:
        raise ModelUnavailable("Cannot load the vehicle model. Check ONNX Runtime and the model installation.") from exc


def overlap(a, b):
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    area = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1])
    return w * h / max(1, area - w * h)


def detect(image):
    with SLOTS:
        try:
            return _predict(image, session())
        except ModelUnavailable:
            raise
        except Exception as exc:
            raise ModelUnavailable("Local segmentation failed. Retry or check the ONNX Runtime installation.") from exc


def refine(image, scores):
    """Snap the uncertain mask boundary to local luminance edges (guided filter)."""
    import numpy as np

    radius = max(2, max(image.size) // 100)
    width = 2 * radius + 1

    def mean(values):
        for axis in (1, 0):
            pad = [(0, 0), (0, 0)]
            pad[axis] = (radius + 1, radius)
            summed = np.pad(values, pad, mode="edge").cumsum(axis=axis)
            values = (summed[width:] - summed[:-width] if axis == 0
                      else summed[:, width:] - summed[:, :-width]) / width
        return values

    guide = np.asarray(image.convert("L"), dtype=np.float32) / 255
    rough = np.clip((scores + 1.4) / 3, 0, 1)
    light, opacity = mean(guide), mean(rough)
    variance = mean(guide * guide) - light * light
    slope = (mean(guide * rough) - light * opacity) / (variance + 0.0025)
    refined = mean(slope) * guide + mean(opacity - slope * light)
    alpha = np.clip((refined * 0.92 + rough * 0.08 - 0.435) * 5.5, 0, 1)
    return (alpha * 255).astype("uint8")


def _predict(image, runtime):
    import numpy as np

    scale = min(SIZE[0] / image.width, SIZE[1] / image.height)
    width, height = max(1, round(image.width * scale)), max(1, round(image.height * scale))
    x, y = (SIZE[0] - width) // 2, (SIZE[1] - height) // 2
    frame = Image.new("RGB", SIZE, (114, 114, 114))
    frame.paste(image.resize((width, height), Image.Resampling.BILINEAR), (x, y))
    tensor = np.asarray(frame, dtype=np.float32).transpose(2, 0, 1)[None] / 255
    raw, prototypes = runtime.run(None, {"images": tensor})
    rows = raw[0].T
    # Center, size, 80 COCO class scores (car = 2), 32 instance coefficients.
    rows = rows[(rows[:, 6] >= 0.23) & (rows[:, 4:84].argmax(axis=1) == 2)]
    results, boxes = [], []
    for row in rows[rows[:, 6].argsort()[::-1]]:
        cx, cy, w, h = row[:4]
        box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
        if any(overlap(box, prior) > 0.5 for prior in boxes):
            continue
        logits = row[84:] @ prototypes[0].reshape(32, -1)
        logits = logits.reshape(prototypes.shape[-2:])
        # Limit prototype activation to this instance, leaving margin for mirrors.
        mask = Image.fromarray(logits).resize(SIZE, Image.Resampling.BILINEAR)
        bounds = tuple(round(float(v)) + pad for v, pad in zip(box, (-4, -4, 4, 4)))
        isolated = Image.new("F", SIZE, -20)
        isolated.paste(mask.crop(bounds), bounds[:2])
        region = isolated.crop((x, y, x + width, y + height))
        scores = np.asarray(region.resize(image.size, Image.Resampling.BILINEAR))
        alpha = refine(image, scores)
        if (alpha > 127).mean() < 0.001:
            continue
        results.append((float(row[6]), Image.fromarray(alpha)))
        boxes.append(box)
        if len(results) == 8:
            break
    return results
