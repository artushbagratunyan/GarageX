import base64
from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

MAX_BYTES = 12 * 1024 * 1024


def png(image):
    buffer = BytesIO()
    image.save(buffer, format="PNG", compress_level=3)
    return buffer.getvalue()


def decode(upload, *, mask_size=None):
    field = "mask" if mask_size else "image"
    formats = ["PNG"] if mask_size else ["JPEG", "PNG", "WEBP"]
    if upload.size > MAX_BYTES:
        raise ValidationError({field: ["Choose a file of 12 MiB or less."]})
    try:
        with Image.open(upload, formats=formats) as image:
            if getattr(image, "n_frames", 1) != 1:
                raise ValidationError({field: ["Choose a still image instead of an animation."]})
            if mask_size:
                if image.size != mask_size or "A" not in image.getbands():
                    raise ValidationError({field: ["Use an alpha PNG matching the original dimensions."]})
                alpha = image.getchannel("A")
                if alpha.getextrema() != (0, 255):
                    raise ValidationError({field: ["Keep some opaque vehicle pixels and some transparent background."]})
                return alpha
            if min(image.size) < 64 or max(image.size) > 8192 or image.width * image.height > 20_000_000:
                raise ValidationError({field: ["Use 64–8192 pixels per side and at most 20 megapixels."]})
            image.load()
            corrected = ImageOps.exif_transpose(image)
            corrected.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
            # Fresh pixels only. Flatten input transparency to discard hidden colors.
            clean = Image.new("RGB", corrected.size, "#777777")
            rgba = corrected.convert("RGBA")
            clean.paste(rgba, mask=rgba.getchannel("A"))
            return clean
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError, SyntaxError, EOFError, OverflowError) as exc:
        raise ValidationError({field: [f"Choose a readable {' or '.join(formats)} file within the image limits."]}) from exc


def candidate(score, alpha):
    overlay = Image.new("RGB", alpha.size, "white")
    overlay.putalpha(alpha)
    return {
        "confidence": round(score, 3),
        "mask": "data:image/png;base64," + base64.b64encode(png(overlay)).decode("ascii"),
    }


def cutout(original, mask):
    alpha = decode(mask, mask_size=original.size)
    result = Image.new("RGB", original.size)
    result.paste(original, mask=alpha.point(lambda value: 255 if value else 0))
    result.putalpha(alpha)
    return png(result)
