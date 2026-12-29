import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Drive the existing demand-rendered canvas. Only a pending end-of-drag
// timeout can wake a sleeping viewer. There is no second animation loop.
export function createAutoOrbit(controls: OrbitControls, reduced: boolean, invalidate: () => void) {
  let playing = false;
  let interacting = false;
  let resume: ReturnType<typeof setTimeout> | undefined;
  let ramp = 0;

  function cancelResume() {
    clearTimeout(resume);
    resume = undefined;
    ramp = 0;
  }
  function start() {
    interacting = true;
    cancelResume();
  }
  function interrupt() {
    cancelResume();
    if (!playing || interacting) return;
    resume = setTimeout(() => {
      resume = undefined;
      invalidate();
    }, 550);
  }
  function end() {
    interacting = false;
    interrupt();
  }
  controls.addEventListener("start", start);
  controls.addEventListener("end", end);

  return {
    interrupt,
    setPlaying(enabled: boolean) {
      if (playing === enabled) return;
      playing = enabled;
      cancelResume();
      // Keep automatic motion out of the controls' inertia accumulator.
      // Otherwise Pause would coast and change the angle of a 2D snapshot.
      controls.enableDamping = !enabled && !reduced;
      invalidate();
    },
    step(delta: number) {
      const dt = Math.min(delta, .05);
      if (!playing || interacting || resume !== undefined) {
        controls.update(dt);
        return;
      }
      ramp = Math.min(1, ramp + dt / .35);
      controls.autoRotateSpeed = (reduced ? 1 : 2) * ramp * ramp * (3 - 2 * ramp);
      // OrbitControls also calls update() directly inside input handlers.
      // Enable orbit only for this frame's time-based step.
      controls.autoRotate = true;
      controls.update(dt);
      controls.autoRotate = false;
      invalidate();
    },
    dispose() {
      cancelResume();
      controls.removeEventListener("start", start);
      controls.removeEventListener("end", end);
    },
  };
}
