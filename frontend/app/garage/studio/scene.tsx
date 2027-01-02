import { ContactShadows } from "@react-three/drei/core/ContactShadows";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, NoColorSpace, PerspectiveCamera, PMREMGenerator, ShaderMaterial, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { addReflection } from "./floor";
import { createAutoOrbit } from "./auto-orbit";
import { showroomScale } from "./photo-geometry";
import { drawPlate, plateFaceDepth, plateSize, type Plate } from "./plate";
import { projectedBounds, showroom, showroomEye, SHOWROOM_DISTANCE, type VehicleInstance } from "./model";
import type { Paint, ViewerAsset } from "./types";

const angles = {
  front: [0, .095, 1], rear: [0, .095, -1],
  left: [1, .085, 0], right: [-1, .085, 0], quarter: [1, .18, .92],
  backQuarter: [1, .18, -.92],
} as const;
export type View = keyof typeof angles | "default";
export type Commands = { view: (side: View) => void; reset: () => void; zoom: (closer: boolean) => void; orbit: (angle: number) => void };

function GarageEnvironment({ compact, instance, lighting = 1 }: {
  compact: boolean; instance: VehicleInstance; lighting?: number;
}) {
  const { origin, size } = instance;
  const length = Math.max(size.x, size.z);
  const { get, gl, camera } = useThree();
  useLayoutEffect(() => {
    const scene = get().scene;
    const room = new RoomEnvironment();
    const pmrem = new PMREMGenerator(gl);
    const target = pmrem.fromScene(room, showroom.blur);
    scene.environment = target.texture;
    scene.environmentIntensity = showroom.ambient * lighting;
    room.dispose();
    pmrem.dispose();
    return () => { scene.environment = null; target.dispose(); };
  }, [gl, get, lighting]);
  useLayoutEffect(() => {
    if (!compact && gl.extensions.has("EXT_color_buffer_float")) return addReflection(get().scene, camera, origin, length);
  }, [get, camera, gl, compact, origin, length]);
  return <>
    {showroom.lights.map(light => <directionalLight key={light.color} position={[...light.position]}
      color={light.color} intensity={light.power * lighting} />)}
    <ContactShadows position={[origin.x, origin.y - .001, origin.z]} scale={length * 1.5} resolution={compact ? 256 : 512}
      opacity={0.9} blur={1.22} far={length * .22} frames={1} />
  </>;
}

type SceneProps = {
  matchedRender: boolean;
  instance: VehicleInstance;
  asset: ViewerAsset;
  paint: Paint;
  plate?: Plate;
  reduced: boolean;
  playing: boolean;
  still?: RefObject<HTMLCanvasElement | null>;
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
  const { width, height } = plateSize(plate_country);
  const face = plateFaceDepth(plate_country);
  const backing = face - .001;
  return mounts.map(({ position, rotation, scale = 1 }, i) => <group key={i} position={position} rotation={rotation} scale={scale}>
    <mesh position={[0,0,(backing - .021) / 2]}>
      <boxGeometry args={[width+.012, height+.012, backing + .021]} />
      <meshStandardMaterial color="#141414" roughness={.65} />
    </mesh>
    <mesh ref={node => { faces.current[i] = node; }} position={[0,0,face]}>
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

function copyFrame(source: HTMLCanvasElement, output: HTMLCanvasElement) {
  if (output.width !== source.width) output.width = source.width;
  if (output.height !== source.height) output.height = source.height;
  const context = output.getContext("2d");
  if (!context) return;
  context.globalCompositeOperation = "copy";
  context.drawImage(source, 0, 0);
  output.dataset.ready = "true";
}

export function VehicleScene({ instance, asset, matchedRender, paint, plate, reduced, playing, commands: commandsRef, still }: SceneProps) {
  const { get, size, gl, invalidate } = useThree();
  const orbit = useRef<OrbitControls | null>(null);
  const playback = useRef<ReturnType<typeof createAutoOrbit> | null>(null);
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
    const { target, eye, direction } = showroomEye(asset, y);
    const radius = Math.hypot(x / 2 + Math.abs(target.x), Math.max(y - target.y, target.y), z / 2 + Math.abs(target.z));
    const tangent = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const controls = new OrbitControls(camera, gl.domElement);
    orbit.current = controls;
    controls.target.copy(target).add(instance.origin);
    const aspect = size.width / size.height;
    const match = !eye && matchedRender && radius * 1.3 < SHOWROOM_DISTANCE;
    const bounds = match ? projectedBounds(instance,direction,controls.target) : undefined;
    const zoom = bounds ? showroomScale(2*tangent*aspect,2*tangent,bounds.left,bounds.right,bounds.halfHeight) : 1;
    camera.zoom = zoom;
    function fitted(axis: Vector3) {
      return Math.max(radius * 1.3, fit(instance, axis, controls.target, aspect, tangent / zoom));
    }
    const distance = match ? SHOWROOM_DISTANCE : Math.max(eye?.length() ?? 0, fitted(direction));
    camera.near = Math.min(.05, radius * .04);
    camera.far = Math.max(240, distance * 4);
    camera.updateProjectionMatrix();
    controls.enablePan = false;
    controls.enableDamping = !reduced;
    controls.dampingFactor = 0.13;
    controls.minDistance = Math.max(radius * 1.15, distance / (asset.maxZoom ?? 6));
    controls.maxDistance = distance / (asset.minZoom ?? 1 / 3);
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
    const player = createAutoOrbit(controls, reduced, invalidate);
    playback.current = player;
    // The fit depends only on this vehicle and viewport. Cache scalar distances,
    // never frames, so revisiting a preset needn't traverse every vertex.
    const distances = new Map<View, number>();
    commandsRef.current = {
      reset: () => {
        player.setPlaying(false);
        place(direction, distance);
      },
      view: side => {
        player.setPlaying(false);
        if (side === "default") return place(direction, distance);
        const axis = new Vector3(...angles[side]).normalize();
        const length = distances.get(side) ?? fitted(axis);
        distances.set(side, length);
        place(axis, length);
      },
      zoom: closer => {
        player.interrupt();
        if (closer) controls.dollyIn(0.86);
        else controls.dollyOut(0.86);
      },
      orbit: angle => {
        player.interrupt();
        controls.rotateLeft(angle);
      },
    };
    return () => {
      previous.current = {
        instance, offset: camera.position.clone().sub(controls.target).divideScalar(distance),
      };
      controls.removeEventListener("change", invalidateFrame);
      player.dispose();
      playback.current = null;
      controls.dispose();
      orbit.current = null;
      commandsRef.current = null;
    };
  }, [get, instance, asset, matchedRender, commandsRef, gl, invalidate, reduced, size.width, size.height]);

  useLayoutEffect(() => {
    if (orbit.current) orbit.current.enabled = !still;
    playback.current?.setPlaying(playing && !still);
    invalidate();
  }, [playing, still, invalidate, size.width, size.height, reduced, instance, asset, matchedRender]);

  useFrame((_, delta) => {
    if (!still) playback.current?.step(delta);
  });

  // Copy before the browser discards the drawing buffer. Repaint on demand
  // (e.g. a viewport change or confirmed plate), never into shared caches.
  useFrame(({ scene, camera }) => {
    gl.render(scene, camera);
    const output = still?.current;
    if (!output) return;
    copyFrame(gl.domElement, output);
  }, 1);

  return <>
    <GarageEnvironment compact={compact} instance={instance} lighting={asset.lighting} />
    <primitive object={instance.model} dispose={null} />
    {plate?.plate_country && plate.plate_text && <group position={instance.origin}>
      <group position-y={asset.groundOffset ?? 0}><MountedPlates asset={asset} plate={plate} /></group>
    </group>}
  </>;
}
