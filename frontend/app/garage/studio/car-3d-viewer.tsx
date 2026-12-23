"use client";

import { Canvas } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Maximize, Minimize, Minus, Plus, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LoadingManager, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { prepareVehicle, releaseSource, type VehicleInstance } from "./model";
import { VehicleScene, type Commands, type View } from "./scene";
import type { Paint, ViewerAsset } from "./types";
import { labels } from "./copy";
import type { Plate } from "./plate";

type Props = {
  asset: ViewerAsset;
  paint: Paint;
  plate?: Plate;
  onReady: (supported: boolean) => void;
  onFailure: (reason: string) => void;
};

export default function Car3DViewer({ asset, paint, plate, onReady, onFailure }: Props) {
  const [instance, setInstance] = useState<VehicleInstance>();
  const [progress, setProgress] = useState<number>();
  const [visible, setVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [screenError, setScreenError] = useState(false);
  const reduced = !!useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const commands = useRef<Commands | null>(null);

  useEffect(() => {
    let test;
    try { test = document.createElement("canvas").getContext("webgl2"); }
    catch { onFailure(labels.webgl); return; }
    if (!test) {
      onFailure(labels.webgl);
      return;
    }
    test.getExtension("WEBGL_lose_context")?.loseContext();
    let live = true;
    let source: Object3D | undefined;
    let prepared: VehicleInstance | undefined;
    const manager = new LoadingManager();
    const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    function fail() { if (live) onFailure(labels.failed); }
    manager.onError = fail;
    // Embedded data and local sidecars are supported. A manifest cannot opt into remote fetches.
    const base = new URL(".", new URL(asset.path, location.origin));
    manager.setURLModifier(url => {
      if (/^(blob:|data:)/.test(url)) return url;
      const file = new URL(url, location.origin);
      if (file.origin !== base.origin || !file.pathname.startsWith(base.pathname)) {
        throw new Error("Unexpected model resource");
      }
      return url;
    });
    const model = loader.loadAsync(asset.path, event => {
        if (live && event.lengthComputable && event.total) setProgress(Math.round(event.loaded / event.total * 100));
      }).then(gltf => gltf.scene);
    model.then(scene => {
      if (!live) return releaseSource(scene);
      source = scene;
      prepared = prepareVehicle(source, asset);
      setInstance(prepared);
      onReady(prepared.canPaint);
    }).catch(fail);
    return () => {
      live = false;
      prepared?.dispose();
      if (source) releaseSource(source);
    };
  }, [asset, onReady, onFailure]);

  useEffect(() => {
    const element = stage.current!;
    function lost(event: Event) { event.preventDefault(); onFailure(labels.lost); }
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
      <div className="studio-canvas" role="group" aria-label={labels.inspect} tabIndex={0}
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
        <Canvas camera={{ fov: 23, near: 0.05, far: 240 }} gl={{ antialias: true, alpha: true }}
          dpr={[1, window.innerWidth < 720 ? 1.2 : 1.65]} frameloop={visible ? "demand" : "never"}>
          <VehicleScene instance={instance} asset={asset} paint={paint} plate={plate} commands={commands} reduced={reduced} />
        </Canvas>
      </div>
      <div className="studio-tools" role="group" aria-label={labels.controls}>
        <button type="button" title={labels.out} aria-label={labels.out} onClick={() => commands.current?.zoom(false)}><Minus /></button>
        <button type="button" title={labels.in} aria-label={labels.in} onClick={() => commands.current?.zoom(true)}><Plus /></button>
        <button type="button" title={labels.reset} aria-label={labels.reset} onClick={reset}><RotateCcw /></button>
        <select aria-label="Camera view" value="" onChange={event => commands.current?.view(event.target.value as View)}>
          <option value="" disabled>Views</option>
          <option value="quarter">Front three-quarter</option>
          <option value="front">Front</option>
          <option value="rear">Rear</option>
          <option value="left">Left side</option>
          <option value="right">Right side</option>
        </select>
        {document.fullscreenEnabled && <button type="button" onClick={toggleFullscreen}
          title={fullscreen ? labels.exit : labels.full} aria-label={fullscreen ? labels.exit : labels.full}>
          {fullscreen ? <Minimize /> : <Maximize />}</button>}
      </div>
      {screenError && <p role="alert">{labels.fullError}</p>}
    </>}
  </div>;
}
