import { PlaneGeometry, type Camera, type Scene, type ShaderMaterial, type Vector3 } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// A small, unmultisampled reflection pass. Blend only the vehicle over the studio floor.
export function addReflection(scene: Scene, camera: Camera, origin: Vector3, length: number) {
  const geometry = new PlaneGeometry(length * 4, length * 4);
  const floor = new Reflector(geometry, {
    textureWidth: 384, textureHeight: 256, multisample: 0,
    shader: {
      name: "StudioFloor",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 projection;
        void main() {
          projection = textureMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        varying vec4 projection;
        void main() {
          vec2 uv = projection.xy / projection.w;
          vec4 reflection = vec4(0.);
          for (int i = -4; i <= 4; i++) {
            reflection += texture2D(tDiffuse, uv + vec2(0., float(i) * .005)) / 9.;
          }
          float fade = smoothstep(.02, .31, uv.y);
          gl_FragColor = vec4(reflection.rgb, reflection.a * .095 * fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  const material = floor.material as ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;
  floor.rotation.x = -Math.PI / 2;
  floor.position.copy(origin);
  floor.position.y -= 0.001;
  // Keep the reflector out of the contact-shadow camera.
  floor.layers.set(1);
  camera.layers.enable(1);
  scene.add(floor);
  return () => {
    camera.layers.disable(1);
    scene.remove(floor);
    geometry.dispose();
    floor.dispose();
  };
}
