"""Only reviewed, locally hosted assets can be associated with a variant."""

import math
import re

from django.core.exceptions import ValidationError
from django.core.validators import URLValidator

M4 = {
    "id": "bmw-m4-g82-competition",
    "path": "/models/bmw-m4-g82/competition.glb",
    "scale": 1,
    "rotation": [0, 0, 0],
    "camera": [1, 0.106, 0.72],
    "original": {"color": "#F5F5F5", "finish": "glossy"},
    "groups": {
        "paint": {
            "BodyUpper": ["Mesheszx1Mtl"],
            "BodyLower": ["Mesheszx1Mtl"],
            "AeroPanels": ["Meshesbody151Mtl"],
        },
        "glass": {"Glass": ["Mesheswindows1Mtl"]},
        "wheels": {"WheelRims": ["Meshesm8rim1Mtl"], "Tyres": ["Meshesm8rim0011Mtl"]},
        "brakes": {"BrakeCalipers": ["Caliper1Mtl"]},
        "graphics": {"FactoryLivery": ["Mesheslivery1Mtl"]},
    },
    # Coordinates in the fitted, ground-aligned model frame (+Z nose).
    "attachments": {
        "plateFront": {"node": "root", "position": [0, 0.478, 2.404], "rotation": [-0.112, 0, 0]},
        "plateRear": {"node": "root", "position": [0, 0.808, -2.273], "rotation": [0.24, 3.14159265, 0]},
    },
    "capabilities": ["paint", "m_performance"],
    "credit": {
        "title": "BMW M4 Competition M Package",
        "author": "𝙎𝙍𝙏 𝙋𝙚𝙧𝙛𝙤𝙢𝙖𝙣𝙘𝙚™",
        "url": "https://github.com/lukaizj/car-mod-saas/blob/main/public/models/ATTRIBUTION.md",
        "license": "CC BY 4.0",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
    },
}

# Exact variant codes only. A similar model name or a user-supplied label is insufficient.
ASSETS = {"bmw-m4-g82-2021-competition": M4}


def validate_asset(asset):
    """Validate the same static manifest contract used by the viewer and paint API."""
    def require(condition, field):
        if not condition:
            raise ValidationError(f"Invalid model manifest field: {field}.")

    def vector(value):
        return isinstance(value, list) and len(value) == 3 and all(
            type(n) in (int, float) and -1000 <= n <= 1000 and math.isfinite(n) for n in value
        )

    def label(value):
        return isinstance(value, str) and bool(value.strip())

    require(isinstance(asset, dict) and asset.keys() == M4.keys(), "keys")
    require(label(asset["id"]) and re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", asset["id"]), "id")
    require(label(asset["path"]) and re.fullmatch(
        r"/models/(?:[\w-]+/)+[\w-]+\.(?:glb|gltf)", asset["path"]
    ), "path")
    require(type(asset["scale"]) in (int, float) and 0.1 <= asset["scale"] <= 10, "scale")
    require(vector(asset["rotation"]), "rotation")
    require(vector(asset["camera"]) and any(asset["camera"]), "camera")
    paint = asset["original"]
    require(isinstance(paint, dict) and paint.keys() == {"color", "finish"}
            and re.fullmatch(r"#[a-fA-F0-9]{6}", str(paint["color"]))
            and paint["finish"] in ("glossy", "metallic", "matte"), "original")
    require(isinstance(asset["groups"], dict), "groups")
    protected = set()
    paint_slots = set()
    for group, meshes in asset["groups"].items():
        require(label(group) and isinstance(meshes, dict), "groups")
        for mesh, slots in meshes.items():
            require(label(mesh) and isinstance(slots, list) and slots and all(map(label, slots)), group)
            target = paint_slots if group == "paint" else protected
            target.update((mesh, slot) for slot in slots)
    require(paint_slots.isdisjoint(protected), "overlapping paint and protected materials")
    require(asset["capabilities"] in ([], ["paint"], ["paint", "m_performance"]), "capabilities")
    if "paint" in asset["capabilities"]:
        require(asset["groups"].get("paint"), "groups.paint")
    if "m_performance" in asset["capabilities"]:
        require(asset["groups"].get("graphics") == M4["groups"]["graphics"], "groups.graphics")
    require(isinstance(asset["attachments"], dict), "attachments")
    for point in asset["attachments"].values():
        require(isinstance(point, dict) and label(point.get("node"))
                and vector(point.get("position")) and vector(point.get("rotation")), "attachments")
    credit = asset["credit"]
    require(isinstance(credit, dict) and credit.keys() == M4["credit"].keys()
            and all(map(label, credit.values())), "credit")
    for field in ("url", "license_url"):
        URLValidator(schemes=["https"])(credit[field])


def asset_for(variant):
    if not variant:
        return None
    if variant.asset_config is None:
        return ASSETS.get(variant.code)
    try:
        validate_asset(variant.asset_config)
    except ValidationError:
        return None
    return variant.asset_config
