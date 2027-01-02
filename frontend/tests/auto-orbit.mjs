import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createAutoOrbit } from "../app/garage/studio/auto-orbit.ts";

function setup(reduced = false) {
  const camera = new PerspectiveCamera();
  camera.position.set(0, 2, 8);
  const controls = new OrbitControls(camera);
  let frames = 0;
  const orbit = createAutoOrbit(controls, reduced, () => frames++);
  const angle = () => controls.getAzimuthalAngle();
  return { orbit, camera, controls, angle, frames: () => frames };
}

test("camera starts at rest, covers a full circle and pauses without coasting", () => {
  for (const reduced of [true, false]) {
    const { camera, controls, angle, orbit, frames } = setup(reduced);
    for (let i = 0; i < 20; ++i) orbit.step(1 / 60);
    assert.equal(frames(), 0);
    assert.equal(angle(), 0);
    orbit.setPlaying(true);
    for (let i = 0; i < 30; ++i) orbit.step(1 / 60);
    const initial = camera.position.clone();
    const duration = reduced ? 60 : 30;
    for (let i = 0; i < duration * 15; ++i) orbit.step(1 / 60);
    assert.ok(Math.abs(camera.position.x) > 7.9);
    orbit.setPlaying(false);
    const position = camera.position.clone();
    const idle = frames();
    for (let i = 0; i < 100; ++i) orbit.step(1 / 60);
    assert.ok(camera.position.distanceTo(position) < 1e-9);
    assert.equal(frames(), idle);
    assert.equal(controls.autoRotate, false);
    orbit.setPlaying(true);
    orbit.step(3); // stale frame on visibility recovery
    assert.ok(camera.position.distanceTo(position) < .01);
    orbit.dispose();

    const turn = setup(reduced);
    turn.orbit.setPlaying(true);
    for (let i = 0; i < 30; ++i) turn.orbit.step(1 / 60);
    for (let i = 0; i < duration * 30; ++i) turn.orbit.step(1 / 30);
    assert.ok(turn.camera.position.distanceTo(initial) < 1e-8);
    turn.orbit.dispose();
  }
});

test("manual input suspends rotation, with one cancellable wake-up", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { controls, orbit, angle, frames } = setup();
  orbit.setPlaying(true);
  orbit.step(.016);
  controls.dispatchEvent({ type: "start" });
  controls.rotateLeft(.6);
  const manual = angle();
  for (let i = 0; i < 100; ++i) orbit.step(.016);
  assert.ok(Math.abs(angle() - manual) < 1e-10);
  controls.dispatchEvent({ type: "end" });
  const previous = frames();
  t.mock.timers.tick(400);
  orbit.interrupt();
  t.mock.timers.tick(549);
  orbit.step(.02);
  assert.equal(frames(), previous);
  t.mock.timers.tick(1);
  assert.equal(frames(), previous + 1);
  orbit.step(.02);
  assert.ok(angle() < manual);
  orbit.interrupt();
  orbit.setPlaying(false);
  const paused = frames();
  t.mock.timers.tick(600);
  assert.equal(frames(), paused);
  orbit.setPlaying(true);
  orbit.interrupt();
  orbit.dispose();
  const stopped = frames();
  t.mock.timers.tick(600);
  assert.equal(frames(), stopped);
});
