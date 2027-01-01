"""Only reviewed, locally hosted assets can be associated with a variant."""

import json
import math
import re
from pathlib import Path

from django.core.exceptions import ValidationError
from django.core.validators import URLValidator

# Exact variant codes only. A similar model name or a user-supplied label is insufficient.
# Older imports may still have these rows referenced by saved garage vehicles.
RETIRED_CODES = frozenset({"mercedes-s-class-w140-1997-s600"})
DIRECTORY = Path(__file__).parent
REFERENCES = json.loads((DIRECTORY / "references.json").read_text(encoding="utf-8"))
ASSETS = {}
STUDIES = json.loads((DIRECTORY / "studies.json").read_text(encoding="utf-8"))
RENDERS = json.loads((DIRECTORY / "renders.json").read_text(encoding="utf-8"))
for entry in json.loads((DIRECTORY / "studio_assets.json").read_text(encoding="utf-8")) + STUDIES:
    for variant_code in entry.pop("codes"):
        if variant_code in ASSETS:
            raise ValueError(f"Duplicate model mapping for {variant_code}")
        ASSETS[variant_code] = {"id": variant_code, **entry}
M4 = ASSETS["bmw-m4-g82-2021-competition"]


REQUIRED = {"id", "path", "scale", "rotation", "camera", "original", "groups",
            "attachments", "capabilities", "credit"}
OPTIONAL = {"position", "ground", "cameraTarget", "cameraPosition", "available",
            "version", "groundOffset", "fov", "minZoom", "maxZoom", "lighting", "prototype", "unfinished"}


def validate_asset(asset, code=None):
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

    if asset == {"available": False} and asset["available"] is False:
        return
    require(isinstance(asset, dict) and REQUIRED <= asset.keys() <= REQUIRED | OPTIONAL, "keys")
    require(isinstance(asset.get("available", True), bool), "available")
    require(isinstance(asset.get("prototype", False), bool), "prototype")
    require(isinstance(asset.get("unfinished", False), bool), "unfinished")
    require(label(asset["id"]) and re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", asset["id"]), "id")
    require(label(asset["path"]) and re.fullmatch(
        r"/models/(?:[\w-]+/)+[\w-]+\.(?:glb|gltf)", asset["path"]
    ), "path")
    require(type(asset["scale"]) in (int, float) and 0.1 <= asset["scale"] <= 10, "scale")
    for key, low, high in (
        ("groundOffset", -.03, .03), ("fov", 15, 55), ("minZoom", .25, 1),
        ("maxZoom", 1, 6), ("lighting", .4, 1.6),
    ):
        if key in asset:
            require(type(asset[key]) in (int, float) and low <= asset[key] <= high, key)
    if "version" in asset:
        require(label(asset["version"]) and re.fullmatch(r"[\w.-]{1,48}", asset["version"]), "version")
    if code is not None:
        for field in ("path", "id"):
            owners = {owner for owner, entry in ASSETS.items()
                      if entry[field].casefold() == asset[field].casefold()}
            require(not owners or code in owners, "reserved model")
    require(vector(asset["rotation"]), "rotation")
    require(vector(asset.get("position", [0, 0, 0])), "position")
    require(asset.get("ground", "bounds") in ("wheels", "bounds"), "ground")
    require(vector(asset["camera"]) and asset["camera"][1] >= 0
            and (asset["camera"][0] or asset["camera"][2]), "camera")
    target = asset.get("cameraTarget")
    if "cameraTarget" in asset:
        require(vector(target) and 0 <= target[1] <= 4.8 * asset["scale"]
                and max(abs(target[0]), abs(target[2])) <= 2.4 * asset["scale"], "cameraTarget")
    if "cameraPosition" in asset:
        eye = asset["cameraPosition"]
        require(vector(eye) and "cameraTarget" in asset and eye[1] >= target[1]
                and (eye[0] != target[0] or eye[2] != target[2]), "cameraPosition")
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
    if asset.get("ground") == "wheels":
        require(asset["groups"].get("wheels"), "groups.wheels")
    require(asset["capabilities"] in ([], ["paint"], ["paint", "m_performance"]), "capabilities")
    if "paint" in asset["capabilities"]:
        require(asset["groups"].get("paint"), "groups.paint")
    if "m_performance" in asset["capabilities"]:
        require(asset["groups"].get("graphics") == M4["groups"]["graphics"], "groups.graphics")
    require(isinstance(asset["attachments"], dict), "attachments")
    for name, point in asset["attachments"].items():
        require(isinstance(point, dict) and point.keys() <= {"node", "position", "rotation", "scale"}
                and label(point.get("node"))
                and vector(point.get("position")) and vector(point.get("rotation")), "attachments")
        require(type(point.get("scale", 1)) in (int, float) and 0.1 <= point.get("scale", 1) <= 10,
                "attachment scale")
        if name in ("plateFront", "plateRear"):
            require(point["node"] == "root" and max(map(abs, point["position"])) <= 5 * asset["scale"],
                    "plate mount")
    credit = asset["credit"]
    require(isinstance(credit, dict) and credit.keys() == M4["credit"].keys()
            and all(map(label, credit.values())), "credit")
    for field in ("url", "license_url"):
        URLValidator(schemes=["https"])(credit[field])


def asset_for(variant):
    if not variant or variant.code in RETIRED_CODES:
        return None
    config = variant.asset_config if variant.asset_config is not None else ASSETS.get(variant.code)
    if config is None:
        return None
    try:
        validate_asset(config, variant.code)
    except ValidationError:
        return None
    return config if config.get("available", True) else None
