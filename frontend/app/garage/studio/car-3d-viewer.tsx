"use client";

import { Canvas } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Maximize, Minimize, Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LoadingManager, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { prepareVehicle, releaseSource, showroom, type VehicleInstance } from "./model";
import { VehicleScene, type Commands, type View } from "./scene";
import type { Paint, ViewerAsset } from "./types";
import { labels } from "./copy";
import type { Plate } from "./plate";

type Props = {
  asset: ViewerAsset;
  matchedRender: boolean;
  frozen: boolean;
  recheckGPU: boolean;
  paint: Paint;
  plate?: Plate;
  onReady: (supported: boolean) => void;
  onFailure: (reason: string) => void;
};

// The support probe uses a real GPU context. Reuse successful detection across
// vehicle switches. A failed check must remain retryable after GPU recovery.
const supported = new WeakSet<Document>();
function supportsWebGL(recheck: boolean) {
  if (recheck) supported.delete(document);
  if (supported.has(document)) return true;
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    supported.add(document);
    return true;
  } catch {
    return false;
  }
}

export default function Car3DViewer({ asset, matchedRender, frozen, recheckGPU, paint, plate, onReady, onFailure }: Props) {
  const [instance, setInstance] = useState<VehicleInstance>();
  const [progress, setProgress] = useState<number>();
  const [visible, setVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [screenError, setScreenError] = useState(false);
  const [rotatingAsset, setRotatingAsset] = useState<string>();
  const playing = !frozen && rotatingAsset === asset.id;
  // A frozen frame or another vehicle must never inherit a previous Play.
  if (rotatingAsset !== undefined && !playing) setRotatingAsset(undefined);
  const playLabel = playing ? labels.pause : labels.play;
  const reduced = !!useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const commands = useRef<Commands | null>(null);

  useEffect(() => {
    if (!supportsWebGL(recheckGPU)) {
      onFailure(labels.webgl);
      return;
    }
    let live = true;
    let source: Object3D | undefined;
    let prepared: VehicleInstance | undefined;
    const manager = new LoadingManager();
    const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    // Both the manager and the loader promise may report the same failure.
    let failed = false;
    function fail() {
      if (!live || failed) return;
      failed = true;
      onFailure(labels.failed);
    }
    manager.onError = fail;
    // Embedded data and local sidecars are supported. A manifest cannot opt into remote fetches.
    const base = new URL(".", new URL(asset.path, location.origin));
    manager.setURLModifier(url => {
      if (/^(blob:|data:)/.test(url)) return url;
      const file = new URL(url, location.origin);
      if (file.origin !== base.origin || !file.pathname.startsWith(base.pathname)) {
        throw new Error("Unexpected model resource");
      }
      if (asset.version) file.searchParams.set("v", asset.version);
      return file.href;
    });
    // React can replay this effect immediately in development. Three.js shares
    // pending requests by URL, so a new loader could join an aborted request.
    // Start only after the current setup/cleanup cycle has finished.
    const startLoad = window.setTimeout(() => {
      if (!live) return;
      loader.loadAsync(asset.path, event => {
        if (live && event.lengthComputable && event.total) {
          setProgress(Math.round(event.loaded / event.total * 100));
        }
      }).then(({ scene }) => {
        if (!live || failed) return releaseSource(scene);
        source = scene;
        prepared = prepareVehicle(source, asset);
        setInstance(prepared);
        onReady(prepared.canPaint);
      }).catch(fail);
    }, 0);
    return () => {
      live = false;
      window.clearTimeout(startLoad);
      manager.abort();
      prepared?.dispose();
      if (source) releaseSource(source);
    };
  }, [asset, onReady, onFailure, recheckGPU]);

  useEffect(() => {
    const element = stage.current!;
    function lost(event: Event) {
      // React Three Fiber deliberately releases the old context on disposal.
      // Only a loss on the current, attached viewer can require recovery.
      if (!element.isConnected || event.target !== element.querySelector(".studio-canvas canvas")) return;
      event.preventDefault();
      onFailure(labels.lost);
    }
    function visibility() { setVisible(!document.hidden); }
    function screen() { setFullscreen(document.fullscreenElement === element); }
    element.addEventListener("webglcontextlost", lost, true);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", screen);
    return () => {
      element.removeEventListener("webglcontextlost", lost, true);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", screen);
    };
  }, [onFailure]);

  function reset() {
    setRotatingAsset(undefined);
    commands.current?.reset();
  }
  async function toggleFullscreen() {
    try {
      setScreenError(false);
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch { setScreenError(true); }
  }

  return <div ref={stage} className="studio-stage">
    {!instance ? <div className="studio-loading" role="status">
      {labels.loading} {progress !== undefined && progress + "%"}
      <progress max="100" value={progress} />
    </div> : <>
      <div className="studio-canvas" inert={frozen} role="group" aria-label={labels.inspect} tabIndex={0}
        onKeyDown={e => {
          const controls = commands.current;
          if (!controls) return;
          switch (e.key) {
            case "ArrowLeft": controls.orbit(0.32); break;
            case "ArrowRight": controls.orbit(-0.32); break;
            case "+": case "=": controls.zoom(true); break;
            case "-": controls.zoom(false); break;
            case "Home": reset(); break;
            default: return;
          }
          e.preventDefault();
        }}>
        <Canvas camera={{ fov: asset.fov ?? showroom.fov, near: 0.05, far: 240 }} gl={{ antialias: true, alpha: true }}
          dpr={[1, window.innerWidth < 720 ? 1.2 : 1.65]} frameloop={visible ? "demand" : "never"}>
          <VehicleScene instance={instance} asset={asset} matchedRender={matchedRender}
            paint={paint} plate={plate} commands={commands} reduced={reduced} playing={playing && visible}
            still={frozen ? still : undefined} />
        </Canvas>
      </div>
      {frozen && <canvas className="studio-still" role="img" aria-label="Current vehicle still" ref={still} />}
      {!frozen && <div className="studio-tools" role="group" aria-label={labels.controls}>
        <button type="button" title={labels.out} aria-label={labels.out} onClick={() => commands.current?.zoom(false)}><Minus /></button>
        <button type="button" title={labels.in} aria-label={labels.in} onClick={() => commands.current?.zoom(true)}><Plus /></button>
        <button type="button" title={labels.reset} aria-label={labels.reset} onClick={reset}><RotateCcw /></button>
        <button type="button" title={playLabel} aria-label={playLabel} aria-pressed={playing}
          onClick={() => setRotatingAsset(playing ? undefined : asset.id)}>
          {playing ? <Pause /> : <Play />}
        </button>
        <select aria-label="Camera view" title="Camera view" value="" onChange={event => {
          setRotatingAsset(undefined);
          commands.current?.view(event.target.value as View);
        }}>
          <option value="" disabled>Views</option>
          <option value="default">Showroom</option>
          <option value="quarter">Front three-quarter</option>
          <option value="backQuarter">Rear three-quarter</option>
          <option value="front">Front</option>
          <option value="rear">Rear</option>
          <option value="left">Left side</option>
          <option value="right">Right side</option>
        </select>
        {document.fullscreenEnabled && <button type="button" onClick={toggleFullscreen}
          title={fullscreen ? labels.exit : labels.full} aria-label={fullscreen ? labels.exit : labels.full}>
          {fullscreen ? <Minimize /> : <Maximize />}</button>}
      </div>}
      {screenError && <p role="alert">{labels.fullError}</p>}
    </>}
  </div>;
}
