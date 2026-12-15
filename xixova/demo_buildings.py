"""Validate the local 3D building viewer registry and its model assets."""
from __future__ import annotations

import hashlib
import json
import re
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "xixova" / "data" / "demo_buildings.json"


def load_demo_buildings() -> dict:
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    buildings = registry.get("buildings", [])
    if registry.get("schema") != 1 or not buildings:
        raise ValueError("El registro debe usar schema 1 y declarar edificios.")
    ids = [item.get("id") for item in buildings]
    if any(not item for item in ids) or len(ids) != len(set(ids)):
        raise ValueError("Cada edificio necesita un id único.")
    if registry.get("defaultBuilding") not in ids:
        raise ValueError("El edificio predeterminado no existe en el registro.")
    return registry


def _glb_names(path: Path) -> list[str]:
    with path.open("rb") as handle:
        header = handle.read(20)
        if len(header) != 20 or header[:4] != b"glTF" or struct.unpack_from("<I", header, 4)[0] != 2:
            raise ValueError(f"GLB inválido: {path}")
        json_length, chunk_type = struct.unpack_from("<II", header, 12)
        if chunk_type != 0x4E4F534A:
            raise ValueError(f"Falta el bloque JSON del GLB: {path}")
        document = json.loads(handle.read(json_length))
    return [node.get("name", "") for node in document.get("nodes", [])]


def validate_demo_buildings(root: Path = ROOT) -> dict:
    registry = load_demo_buildings()
    for building in registry["buildings"]:
        label = building["id"]
        if not re.fullmatch(r"[a-z][a-z0-9_-]*", label):
            raise ValueError(f"ID de edificio inválido: {label}")
        if not isinstance(building.get("floors"), int) or building["floors"] < 1:
            raise ValueError(f"{label}: número de pisos inválido")
        if building.get("visualExperience") not in {"v2", "standard", "coastal"}:
            raise ValueError(f"{label}: perfil visual desconocido")
        environment = building.get("environment")
        if building.get("visualExperience") == "coastal" and not environment:
            raise ValueError(f"{label}: falta el entorno costero")
        if environment:
            url = environment.get("url", "")
            if not re.fullmatch(r"building/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+\.(png|jpg|webp)", url):
                raise ValueError(f"{label}: ruta de entorno inválida")
            path = root / "xixova" / "maquette_web" / "public" / url
            if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != environment.get("sha256"):
                raise ValueError(f"{label}: falta el entorno o el SHA-256 no coincide")
        for level, model in building["models"].items():
            url = model["url"]
            if not re.fullmatch(r"building/[a-zA-Z0-9_-]+\.glb", url):
                raise ValueError(f"{label}/{level}: ruta de GLB inválida")
            path = root / "xixova" / "maquette_web" / "public" / url
            if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != model["sha256"]:
                raise ValueError(f"{label}/{level}: falta el modelo o el SHA-256 no coincide")
            proxy_names = [name for name in _glb_names(path) if name.startswith("UNIT_")]
            if len(proxy_names) != len(set(proxy_names)):
                raise ValueError(f"{label}/{level}: proxies duplicados")
    return registry
