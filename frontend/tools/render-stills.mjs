// Offline use via render_stills.py in headless Chrome. Project the same plate
// plane onto the lossless canvas coordinate system before encoding the WebP.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { prepareVehicle, releaseSource, showroom, showroomEye, SHOWROOM_DISTANCE } from "/model.js";

const renderer = new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setSize(1344,820);
renderer.toneMapping = T.ACESFilmicToneMapping;
const room = new RoomEnvironment();
const env = new T.PMREMGenerator(renderer).fromScene(room,showroom.blur);
room.dispose();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export async function render(asset) {
  const source = (await loader.loadAsync(asset.path)).scene;
  const instance = prepareVehicle(source,asset);
  instance.applyPaint(asset.original);
  const scene = new T.Scene();
  scene.add(instance.model);
  scene.environment = env.texture;
  const intensity = asset.lighting ?? 1;
  scene.environmentIntensity = showroom.ambient * intensity;
  for (const {position,color,power} of showroom.lights) {
    const light = new T.DirectionalLight(color,power*intensity);
    light.position.set(...position);
    scene.add(light);
  }
  const camera = new T.PerspectiveCamera(asset.fov??showroom.fov,1344/820,.05,240);
  const {direction,target} = showroomEye(asset, instance.size.y);
  target.add(instance.origin);
  camera.position.copy(target).addScaledVector(direction,SHOWROOM_DISTANCE);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const mount = asset.attachments.plateFront;
  const points = [[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>{
    const point = new T.Vector3(x*.278,y*.278/3,.004).multiplyScalar(mount.scale??1)
      .applyEuler(new T.Euler(...mount.rotation)).add(new T.Vector3(...mount.position)).add(instance.origin);
    point.y += asset.groundOffset ?? 0;
    point.project(camera);
    return [+((1+point.x)/2).toFixed(6),+((1-point.y)/2).toFixed(6)];
  });
  renderer.render(scene,camera);
  const image = renderer.domElement.toDataURL("image/webp",.95).split(",")[1];
  instance.dispose();
  releaseSource(source);
  return {image,points};
}
