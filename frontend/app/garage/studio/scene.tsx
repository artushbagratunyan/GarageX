import { ContactShadows } from "@react-three/drei/core/ContactShadows";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, NoColorSpace, PerspectiveCamera, PMREMGenerator, ShaderMaterial, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { addReflection } from "./floor";
import { drawPlate, type Plate } from "./plate";
import type { VehicleInstance } from "./model";
import type { Paint, ViewerAsset } from "./types";

const angles = {
  front: [0, .095, 1], rear: [0, .095, -1],
  left: [1, .085, 0], right: [-1, .085, 0], quarter: [1, .18, .92],
} as const;
export type View = keyof typeof angles;
export type Commands = { view: (side: View) => void; reset: () => void; zoom: (closer: boolean) => void; orbit: (angle: number) => void };

function GarageEnvironment({ compact, instance }: { compact: boolean; instance: VehicleInstance }) {
  const { origin, size } = instance;
  const length = Math.max(size.x, size.z);
  const { get, gl, camera } = useThree();
  useLayoutEffect(() => {
    const scene = get().scene;
    const room = new RoomEnvironment();
    const pmrem = new PMREMGenerator(gl);
    const target = pmrem.fromScene(room, 0.025);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.58;
    room.dispose();
    pmrem.dispose();
    return () => { scene.environment = null; target.dispose(); };
  }, [gl, get]);
  useLayoutEffect(() => {
    if (!compact && gl.extensions.has("EXT_color_buffer_float")) return addReflection(get().scene, camera, origin, length);
  }, [get, camera, gl, compact, origin, length]);
  return <>
    <directionalLight position={[3, 6, 4]} color="#fff5ed" intensity={1.02} />
    <directionalLight position={[-4, 3, -3]} color="#d8e5ff" intensity={1.45} />
    <directionalLight position={[5, 2, -4]} color="#e4edff" intensity={.48} />
    <ContactShadows position={[origin.x, origin.y - .001, origin.z]} scale={length * 1.5} resolution={compact ? 256 : 512}
      opacity={0.9} blur={1.22} far={length * .22} frames={1} />
  </>;
}

type SceneProps = {
  instance: VehicleInstance;
  asset: ViewerAsset;
  paint: Paint;
  plate?: Plate;
  reduced: boolean;
  commands: RefObject<Commands | null>;
};

// Filter the printed artwork in its encoded space so thin dark ink survives
// minification. Decode once for the renderer, including the linear floor pass.
const printVertex = `
  varying vec2 printUV;
  void main() {
    printUV = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const printFragment = `
  uniform sampler2D artwork;
  varying vec2 printUV;
  void main() {
    vec4 ink = texture2D(artwork, printUV);
    if (ink.a < .4) discard;
    float contrast = smoothstep(.0, .25, fwidth(printUV.x) * 90.);
    ink.rgb = mix(ink.rgb, smoothstep(vec3(.14), vec3(.98), ink.rgb), contrast * .68);
    gl_FragColor = vec4(sRGBTransferEOTF(ink).rgb * .92, 1.);
    #include <colorspace_fragment>
  }`;

function MountedPlates({ asset, plate }: { asset: ViewerAsset; plate: Plate }) {
  const invalidate = useThree(state => state.invalidate);
  const renderer = useThree(state => state.gl);
  const { plate_country, plate_text, plate_state } = plate;
  const mounts = [asset.attachments.plateFront, asset.attachments.plateRear].filter(m => m?.node === "root");
  const faces = useRef<(Mesh | null)[]>([]);
  useLayoutEffect(() => {
    const canvas = document.createElement("canvas");
    drawPlate(canvas, { plate_country, plate_text, plate_state }, false,
      renderer.capabilities.maxTextureSize >= 2880 ? 2 : 1);
    const map = new CanvasTexture(canvas);
    map.colorSpace = NoColorSpace;
    map.minFilter = LinearMipmapLinearFilter;
    map.magFilter = LinearFilter;
    map.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    for (const face of faces.current) {
      if (face?.material instanceof ShaderMaterial) face.material.uniforms.artwork = { value: map };
    }
    invalidate();
    return () => map.dispose();
  }, [plate_country, plate_text, plate_state, asset, invalidate, renderer]);
  const width = plate_country === "US" ? .376 : .556;
  const height = plate_country === "AM" ? width / 3 : plate_country === "RU" ? .122 : .177;
  return mounts.map(({ position, rotation, scale = 1 }, i) => <group key={i} position={position} rotation={rotation} scale={scale}>
    <mesh position={[0,0,-.009]}>
      <boxGeometry args={[width+.012, height+.012, .024]} />
      <meshStandardMaterial color="#141414" roughness={.65} />
    </mesh>
    <mesh ref={node => { faces.current[i] = node; }} position={[0,0,.004]}>
      <planeGeometry args={[width, height]} />
      <shaderMaterial vertexShader={printVertex} fragmentShader={printFragment} toneMapped={false} />
    </mesh>
  </group>);
}

// Fit the actual projected silhouette. A bounding sphere leaves excessive space on wide displays.
function fit(instance: VehicleInstance, direction: Vector3, target: Vector3, aspect: number, tangent: number) {
  const right = new Vector3().crossVectors(new Vector3(0,1,0), direction).normalize();
  const up = new Vector3().crossVectors(direction, right);
  const point = new Vector3();
  const horizontal = tangent * aspect;
  let safe = 0, distance = 0;
  const profiles: Float32Array[] = [];
  instance.model.traverseVisible(node => {
    if (!(node instanceof Mesh)) return;
    const positions = node.geometry.attributes.position;
    const profile = new Float32Array(positions.count * 2);
    profiles.push(profile);
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld).sub(target);
      const x = profile[2*i] = point.dot(right);
      const z = profile[2*i+1] = point.dot(direction);
      safe = Math.max(safe, z + Math.abs(x) / (horizontal * .9), z + Math.abs(point.dot(up)) / (tangent * .86));
      distance = Math.max(distance, z + Math.abs(x) / (horizontal * .8));
    }
  });
  // A three-quarter silhouette extends farther to one side of the orbit
  // target. Fit its actual projected span, keeping both edges inside the frame.
  for (let pass = 0; pass < 4; pass++) {
    distance = Math.max(distance, safe);
    let left = Infinity, rightEdge = -Infinity;
    for (const profile of profiles) for (let i = 0; i < profile.length; i += 2) {
      const x = profile[i] / (distance - profile[i+1]);
      left = Math.min(left, x);
      rightEdge = Math.max(rightEdge, x);
    }
    const ratio = (rightEdge - left) / (2 * horizontal * .742);
    if (Math.abs(ratio - 1) < .001 || (ratio < 1 && distance === safe)) break;
    distance *= 1 + .85 * (ratio - 1);
  }
  return Math.max(distance, safe);
}

export function VehicleScene({ instance, asset, paint, plate, reduced, commands: commandsRef }: SceneProps) {
  const { get, size, gl, invalidate } = useThree();
  const orbit = useRef<OrbitControls | null>(null);
  const previous = useRef<{ instance: VehicleInstance; offset: Vector3 } | null>(null);
  const compact = size.width < 700;

  useLayoutEffect(() => {
    instance.applyPaint(paint);
    invalidate();
  }, [instance, paint, invalidate]);

  useLayoutEffect(() => {
    const camera = get().camera;
    if (!(camera instanceof PerspectiveCamera)) return;
    const { x, y, z } = instance.size;
    const target = asset.cameraTarget ? new Vector3(...asset.cameraTarget) : new Vector3(0, y * .49, 0);
    const radius = Math.hypot(x / 2 + Math.abs(target.x), Math.max(y - target.y, target.y), z / 2 + Math.abs(target.z));
    const tangent = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const controls = new OrbitControls(camera, gl.domElement);
    orbit.current = controls;
    controls.target.copy(target).add(instance.origin);
    const eye = asset.cameraPosition ? new Vector3(...asset.cameraPosition).sub(target) : undefined;
    const direction = (eye?.clone() ?? new Vector3(...asset.camera)).normalize();
    function fitted(axis: Vector3) {
      return Math.max(radius * 1.3, fit(instance, axis, controls.target, size.width / size.height, tangent));
    }
    const distance = Math.max(eye?.length() ?? 0, fitted(direction));
    camera.near = Math.min(.05, radius * .04);
    camera.far = Math.max(240, distance * 4);
    camera.updateProjectionMatrix();
    controls.enablePan = false;
    controls.enableDamping = !reduced;
    controls.dampingFactor = 0.13;
    controls.minDistance = radius * 1.15;
    controls.maxDistance = distance * 3;
    controls.minPolarAngle = 0.24;
    controls.maxPolarAngle = Math.PI / 2 - 0.025;
    controls.rotateSpeed = 0.68;
    controls.addEventListener("change", invalidateFrame);
    function invalidateFrame() { invalidate(); }
    function place(axis: Vector3, length: number) {
      controls.enableDamping = false;
      controls.update();
      camera.position.copy(axis).setLength(length).add(controls.target);
      controls.update();
      controls.enableDamping = !reduced;
      invalidate();
    }
    // Preserve the inspection angle and relative zoom as the editor or fullscreen changes size.
    if (previous.current?.instance === instance) {
      camera.position.copy(previous.current.offset).multiplyScalar(distance).add(controls.target);
      controls.update();
      invalidate();
    } else place(direction, distance);
    commandsRef.current = {
      reset: () => place(direction, distance),
      view: side => {
        const axis = new Vector3(...angles[side]).normalize();
        place(axis, fitted(axis));
      },
      zoom: closer => closer ? controls.dollyIn(0.86) : controls.dollyOut(0.86),
      orbit: angle => controls.rotateLeft(angle),
    };
    return () => {
      previous.current = {
        instance, offset: camera.position.clone().sub(controls.target).divideScalar(distance),
      };
      controls.removeEventListener("change", invalidateFrame);
      controls.dispose();
      orbit.current = null;
      commandsRef.current = null;
    };
  }, [get, instance, asset, commandsRef, gl, invalidate, reduced, size.width, size.height]);

  useFrame((_, delta) => {
    if (!orbit.current) return;
    orbit.current.update(Math.min(delta, 0.05));
  });

  return <>
    <GarageEnvironment compact={compact} instance={instance} />
    <primitive object={instance.model} dispose={null} />
    {plate?.plate_country && plate.plate_text && <group position={instance.origin}><MountedPlates asset={asset} plate={plate} /></group>}
  </>;
}
