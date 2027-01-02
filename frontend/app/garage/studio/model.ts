import {
  Box3, Group, Material, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Texture, Vector3,
  type Object3D,
} from "three";
import type { Finish, Paint, ViewerAsset } from "./types";

// Used by both the live studio and the offline transparent WebP renderer.
export const showroom = {
  fov: 23, blur: .025, ambient: .58,
  lights: [
    { position: [3, 6, 4], color: 0xfff5ed, power: 1.02 },
    { position: [-4, 3, -3], color: 0xd8e5ff, power: 1.45 },
    { position: [5, 2, -4], color: 0xe4edff, power: .48 },
  ],
} as const;

export function showroomEye(asset: ViewerAsset, height: number) {
  const target = new Vector3(...(asset.cameraTarget ?? [0, height * .49, 0]));
  const eye = asset.cameraPosition ? new Vector3(...asset.cameraPosition).sub(target) : undefined;
  return { target, eye, direction: (eye?.clone() ?? new Vector3(...asset.camera)).normalize() };
}

const finishes: Record<Finish, { roughness: number; metalness: number; clearcoat: number; clearcoatRoughness: number }> = {
  glossy: { roughness: 0.29, metalness: 0.19, clearcoat: 0.75, clearcoatRoughness: 0.16 },
  metallic: { roughness: 0.32, metalness: 0.72, clearcoat: 0.56, clearcoatRoughness: 0.2 },
  matte: { roughness: 0.81, metalness: 0.06, clearcoat: 0, clearcoatRoughness: 0.85 },
};

// Materials may be shared across differently named meshes in the source file.
function paintCopy(source: MeshStandardMaterial) {
  if (source instanceof MeshPhysicalMaterial) return source.clone();
  const material = new MeshPhysicalMaterial();
  MeshStandardMaterial.prototype.copy.call(material, source);
  material.defines = { ...material.defines, PHYSICAL: "" };
  return material;
}

export function prepareVehicle(source: Object3D, asset: ViewerAsset) {
  const model = new Group();
  const instance = source.clone(true);
  const body = new Map<MeshStandardMaterial, MeshPhysicalMaterial>();
  const targets = new Map(Object.entries(asset.groups.paint ?? {}));
  const graphics = asset.groups.graphics ?? {};
  const wheelSlots = new Map(Object.entries(asset.groups.wheels ?? {}));
  const wheels = new Set<Mesh>();
  const overlays = new Map<Mesh, MeshStandardMaterial>();
  const missing = new Set([...targets].flatMap(([name, slots]) => slots.map(s => JSON.stringify([name, s]))));
  instance.traverse(node => {
    if (!(node instanceof Mesh)) return;
    if (node.material instanceof MeshStandardMaterial && graphics[node.name]?.includes(node.material.name)) {
      overlays.set(node, node.material);
    }
    const bind = (material: Material) => {
      if (wheelSlots.get(node.name)?.includes(material.name)) wheels.add(node);
      if (!(material instanceof MeshStandardMaterial) || !targets.get(node.name)?.includes(material.name)) return material;
      missing.delete(JSON.stringify([node.name, material.name]));
      if (!body.has(material)) body.set(material, paintCopy(material));
      return body.get(material)!;
    };
    node.material = Array.isArray(node.material) ? node.material.map(bind) : bind(node.material);
  });

  model.add(instance);
  model.rotation.set(...asset.rotation);
  const bounds = new Box3().setFromObject(model, true);
  const size = bounds.getSize(new Vector3());
  const longest = Math.max(...size.toArray());
  if (!Number.isFinite(longest) || longest <= 0 || bounds.isEmpty()) {
    body.forEach(material => material.dispose());
    throw new Error("Invalid model bounds");
  }
  const scale = 4.8 * asset.scale / longest;
  const origin = new Vector3(...(asset.position ?? [0, 0, 0]));
  let floor = bounds.min.y;
  if (asset.ground === "wheels") {
    const contacts = new Box3();
    wheels.forEach(mesh => contacts.expandByObject(mesh, true));
    floor = contacts.min.y;
    // A missing wheel binding or geometry below the tread means the export needs review.
    if (!Number.isFinite(floor) || (floor - bounds.min.y) * scale > .002) {
      body.forEach(material => material.dispose());
      throw new Error("Invalid wheel contacts");
    }
  }
  const center = bounds.getCenter(new Vector3());
  model.scale.setScalar(scale);
  model.position.set(-center.x, -floor, -center.z).multiplyScalar(scale).add(origin);
  model.position.y += asset.groundOffset ?? 0;
  model.updateMatrixWorld();
  const canToggle = asset.capabilities.includes("m_performance");
  const canPaint = asset.capabilities.includes("paint") && body.size > 0 && !missing.size
    && (!canToggle || (overlays.size === 1 && Object.keys(graphics).length === 1));
  const solid = body.values().next().value;

  return {
    model, origin, size: size.multiplyScalar(scale), canPaint,
    applyPaint(paint: Paint) {
      if (!canPaint) return;
      body.forEach(material => {
        material.color.set(paint.color);
        Object.assign(material, finishes[paint.finish]);
      });
      // Keep the UV-mapped surface in place. Never alter the GLB's texture or
      // touch another mesh that happens to share its original material.
      if (canToggle && solid) overlays.forEach((original, mesh) => {
        mesh.material = paint.appearance === "m_performance" ? original : solid;
      });
    },
    dispose() { body.forEach(material => material.dispose()); },
  };
}

export type VehicleInstance = ReturnType<typeof prepareVehicle>;

// The offline renderer and the interactive showroom use the same perspective.
// Vary focal length across displays instead of moving the near wheel toward the lens.
export const SHOWROOM_DISTANCE = 9;

export function projectedBounds(instance: VehicleInstance, direction: Vector3, target: Vector3) {
  const right = new Vector3().crossVectors(new Vector3(0,1,0), direction).normalize();
  const up = new Vector3().crossVectors(direction, right);
  const point = new Vector3();
  let left = Infinity, rightEdge = -Infinity, halfHeight = 0;
  instance.model.traverseVisible(node => {
    if (!(node instanceof Mesh)) return;
    const positions = node.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld).sub(target);
      const depth = SHOWROOM_DISTANCE - point.dot(direction);
      const x = point.dot(right) / depth;
      left = Math.min(left,x);
      rightEdge = Math.max(rightEdge,x);
      halfHeight = Math.max(halfHeight,Math.abs(point.dot(up))/depth);
    }
  });
  return { left, right: rightEdge, halfHeight };
}

// Each GLTFLoader parse owns its resources. Only immutable HTTP responses are cached.
export function releaseSource(source: Object3D) {
  const resources = new Set<Material | Texture | Mesh["geometry"]>();
  source.traverse(node => {
    if (!(node instanceof Mesh)) return;
    resources.add(node.geometry);
    const materials: Material[] = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      resources.add(material);
      for (const field of Object.values(material)) if (field instanceof Texture) resources.add(field);
    }
  });
  resources.forEach(resource => {
    resource.dispose();
    if (resource instanceof Texture && typeof ImageBitmap !== "undefined"
        && resource.source.data instanceof ImageBitmap) resource.source.data.close();
  });
}
