import Image from "next/image";
import { Maximize, Minimize } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { convex, defaults, drawPlate, plateHeightFraction, projection, type Plate, type Point, type Studio } from "./plate";
import { fitPhoto, measureImage, photoMounts, references, type Geometry } from "./photo-geometry";

type Size = {width:number; height:number};
export type PhotoControls = { studio?: Studio | null; plate?: Plate; onFrame?: (frame: Studio) => void };

function Overlay({ plate, points, size }: { plate: Plate; points: Point[]; size: Size }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    // A 1440px canvas projected onto a phone bumper can undersample entire
    // character strokes. Rasterize close to the actual device pixel footprint.
    const span = Math.max(...points.map(([x]) => x)) - Math.min(...points.map(([x]) => x));
    const density = Math.min(1, Math.max(1/16, span * size.width * window.devicePixelRatio * 2 / 1440));
    drawPlate(canvas, plate, false, density);
    const fraction = plateHeightFraction(plate.plate_country);
    canvas.style.transform = "matrix3d(" + projection(points, size.width, size.height, canvas.width, canvas.height, fraction).join(",") + ")";
  }, [plate, points, size]);
  return <canvas ref={ref} aria-hidden className="gx-projection" />;
}

const names = ["Top left","Top right","Bottom right","Bottom left"];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const arrows: Record<string,Point> = { ArrowRight:[1,0], ArrowLeft:[-1,0], ArrowUp:[0,-1], ArrowDown:[0,1] };

function Placement({ src, initial, done, cancel }: {
  src: string; initial: Point[] | null; done: (points: Point[] | null) => void; cancel: () => void;
}) {
  const image = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom,setZoom] = useState(1);
  const [points,setPoints] = useState(initial);
  const [history,setHistory] = useState<(Point[] | null)[]>([]);
  const [error,setError] = useState("");
  const [failed,setFailed] = useState(false);
  function remember() { setHistory(old => [...old.slice(-15),points]); setError(""); }
  function move(index: number, x: number, y: number) {
    if (!points) return;
    const updated = points.slice();
    updated[index] = [clamp(x),clamp(y)];
    setPoints(updated);
    setError("");
  }
  function locate(clientX: number, clientY: number): Point {
    const r = image.current!.getBoundingClientRect();
    return [clamp((clientX-r.left)/r.width),clamp((clientY-r.top)/r.height)];
  }
  function center(x: number, y: number) {
    const r = image.current!.getBoundingClientRect();
    const dx = Math.min(.09,.09*r.height/r.width), dy = dx*r.width/r.height/3;
    const a = Math.min(1-dx,Math.max(dx,x)), b = Math.min(1-dy,Math.max(dy,y));
    remember();
    setPoints([[a-dx,b-dy],[a+dx,b-dy],[a+dx,b+dy],[a-dx,b+dy]]);
  }
  function magnify(value: number) {
    const mid = (axis: number) => points ? points.reduce((sum,p)=>sum+p[axis],0)/4 : .5;
    setZoom(value);
    requestAnimationFrame(() => {
      const box = viewport.current, img = image.current;
      if (box && img) box.scrollTo(mid(0)*img.clientWidth-box.clientWidth/2, mid(1)*img.clientHeight-box.clientHeight/2);
    });
  }
  function apply() {
    if (points && !convex(points)) return setError("Keep the corners apart and in clockwise order.");
    if (points) {
      const img = image.current!.querySelector("img")!;
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img,0,0);
      const center: Point = [0,0];
      points.forEach(([x,y]) => {center[0]+=x/4;center[1]+=y/4;});
      if ([...points,center].some(([x,y]) => ctx.getImageData(Math.round(x*(canvas.width-1)),
        Math.round(y*(canvas.height-1)),1,1).data[3] < 32)) return setError("Keep the corners on the visible plate mount.");
    }
    done(points);
  }
  return <div className="gx-placement">
    <p>Tap the visible plate center, then drag each corner. With a corner focused use arrow keys, or Shift for fine movement. Zoom in for precise placement. If the mount is hidden, cancel and use a better angle.</p>
    <div className="g-actions">
      <label>Placement zoom <input aria-label="Placement zoom" type="range" min={1} max={6} step={.5}
        value={zoom} onChange={e => magnify(+e.target.value)} /> {zoom}×</label>
      <button type="button" onClick={() => {
        center(.5,.5);
        requestAnimationFrame(()=>image.current?.querySelector("button")?.focus());
      }}>Start keyboard placement</button>
    </div>
    <div className="gx-scroll" ref={viewport}>
      <div ref={image} className="gx-map" style={{width: zoom*100+"%"}}>
        <Image src={src} width={1600} height={1000} unoptimized crossOrigin="use-credentials"
          alt="Choose a plate mount" onError={() => setFailed(true)} onClick={e => center(...locate(e.clientX,e.clientY))} draggable={false}/>
        {points && <>
          <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
            <polygon points={points.map(p=>p.join(",")).join(" ")} fill="#ffffff42" stroke={convex(points)?"#fff":"#fa3444"}
              strokeWidth="2" vectorEffect="non-scaling-stroke"/>
          </svg>
          {points.map(([x,y],i) => <button key={i} type="button" aria-label={names[i]+" corner"}
            style={{left:x*100+"%",top:y*100+"%"}} className="gx-handle"
            onPointerDown={e=>{ remember(); e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={e=>{ if(e.currentTarget.hasPointerCapture(e.pointerId)) move(i,...locate(e.clientX,e.clientY)); }}
            onKeyDown={e=>{
              if (!Object.hasOwn(arrows,e.key)) return;
              e.preventDefault(); if (!e.repeat) remember();
              const [dx,dy] = arrows[e.key], r = image.current!.getBoundingClientRect();
              const step = e.shiftKey ? .5 : 3;
              move(i,x+dx*step/r.width,y+dy*step/r.height);
            }}>{i+1}</button>)}
        </>}
      </div>
    </div>
    {failed && <p role="alert">Couldn’t load the cutout. Cancel and retry.</p>}
    {error && <p role="alert">{error}</p>}
    <div className="g-actions">
      <button type="button" disabled={!history.length} onClick={()=>{setPoints(history.at(-1) ?? null);setHistory(history.slice(0,-1));setError("");}}>Undo placement</button>
      <button type="button" onClick={()=>{remember(); setPoints(null);}}>Reset placement</button>
      <button type="button" disabled={failed} className="g-primary" onClick={apply}>Apply placement</button>
      <button type="button" onClick={cancel}>Cancel placement</button>
    </div>
  </div>;
}

export default function PhotoStage({ src, source, alt, original, studio, plate, onFrame, mount, referencePath }: PhotoControls & {
  src: string; source: string; alt: string; original?: string; mount?: Point[]; referencePath?: string;
}) {
  const reference = !mount ? references[referencePath ?? src] : undefined;
  const frame = studio?.source === source ? studio : defaults(source);
  const mask = useId().replace(/:/g,"");
  const stage = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState<Geometry>();
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [full, setFull] = useState(false);
  const [screenError, setScreenError] = useState(false);
  const [size, setSize] = useState({width:0,height:0,inset:34});
  useEffect(() => {
    const el = stage.current!;
    const resize = new ResizeObserver(([entry]) => setSize({
      width:entry.contentRect.width, height:entry.contentRect.height,
      inset:parseFloat(getComputedStyle(el).getPropertyValue("--camera-inset")) || 34,
    }));
    resize.observe(el);
    const screen = () => setFull(document.fullscreenElement === el);
    document.addEventListener("fullscreenchange",screen);
    return () => {resize.disconnect();document.removeEventListener("fullscreenchange",screen);};
  }, []);
  const area = { ...size, height: Math.max(0,size.height-(mount ? size.inset : 48)) };
  const fit = geometry && area.width && area.height ? fitPhoto(geometry,area.width,area.height,frame,!!mount) : undefined;
  const corners = reference && geometry
    ? reference.mount.map(([x,y]): Point=>[x/geometry.width,y/geometry.height])
    : mount ?? photoMounts[referencePath ?? src] ?? frame.corners;
  const contacts = geometry?.tires;
  return <>
    <div className="studio-stage gx-stage" ref={stage}>
      {failed ? <p className="gx-warning" role="alert">Couldn’t open this image. Open the original or retry.</p> : <>
        {!fit && <p className="gx-warning" role="status">Preparing studio…</p>}
        {fit && geometry && <>
          {contacts?.length === 2 && <span className="gx-shadow" style={{
            width:(geometry.bounds[2]-geometry.bounds[0])*fit.width/geometry.width,
            left:fit.left+geometry.bounds[0]*fit.width/geometry.width,
            top:fit.top+(contacts[0][1]+contacts[1][1])/2*fit.height/geometry.height,
            transform:"translateY(-50%) skewY("+ Math.atan2(contacts[1][1]-contacts[0][1],
              geometry.bounds[2]-geometry.bounds[0]) +"rad)",
          }}/>}
          {geometry.tires.map(([x,y],i)=><span className="gx-contact" key={i}
            style={{left:fit.left+x*fit.width/geometry.width,top:fit.top+y*fit.height/geometry.height}} />)}
          {reference && <svg width="0" height="0" aria-hidden><defs>
            <clipPath id={mask} clipPathUnits="objectBoundingBox">
              <path transform={`scale(${1/geometry.width} ${1/geometry.height})`} d={reference.outline}/>
            </clipPath>
          </defs></svg>}
        </>}
        <div className="gx-object" data-ready={fit ? "" : undefined} style={fit && geometry ? {
          ...fit, "--reflect-offset": -2*fit.height*(1-geometry.bounds[3]/geometry.height)+"px",
        } as CSSProperties : {visibility:"hidden"}}>
          <Image src={src} alt={alt} crossOrigin={original ? "use-credentials" : undefined} unoptimized loading="eager"
            width={1600} height={1000} style={{clipPath:reference ? "url(#"+mask+")" : undefined}}
            onError={()=>setFailed(true)} onLoad={event=>{
              try {
                setGeometry(measureImage(event.currentTarget, reference));
              }
              catch { setFailed(true); }
            }}/>
          {fit && plate?.plate_text && corners && convex(corners) && <Overlay plate={plate} size={fit} points={corners}/>}
        </div>
      </>}
      <div className="gx-foot">
        {failed && <button type="button" onClick={()=>{setGeometry(undefined);setFailed(false);}}>Retry image</button>}
        <a href={original || src} target="_blank" rel="noreferrer">Open original</a>
        <button type="button" aria-label={full?"Exit fullscreen":"Fullscreen"} onClick={async()=>{
          try { if(full) await document.exitFullscreen(); else await stage.current?.requestFullscreen(); }
          catch { setScreenError(true); }
        }}>{full ? <Minimize size={17}/> : <Maximize size={17}/>}</button>
      </div>
      {screenError && <p role="alert">Fullscreen is unavailable.</p>}
    </div>
    {original && !frame.corners && <p>Use a photo with a visible plate mount. A side view cannot show the front. {onFrame ? "Replace the photo for another angle." : "Choose Edit vehicle to place your plate or change the angle."}</p>}
    {!original && !corners && plate?.plate_text && <p>No plate mount has been verified for this image. Use a photo with a visible mount.</p>}
    {onFrame && fit && !failed && <div className="gx-adjust">
      <div className="gx-sliders">
        {(["scale","x","y"] as const).map((key,i)=><label key={key}>{["Image scale","Horizontal position","Vertical position"][i]}
          <input type="range" value={frame[key]} min={i ? -1 : .65} max={i ? 1 : 1.25} step={.01}
            onChange={e=>onFrame({...frame,[key]:+e.target.value})}/></label>)}
      </div>
      <div className="g-actions">
        <button type="button" onClick={()=>onFrame({...defaults(source),corners:frame.corners})}>Reset framing</button>
        {original && !editing && <button type="button" onClick={()=>setEditing(true)}>Place plate</button>}
      </div>
      {editing && <Placement src={src} initial={frame.corners} cancel={()=>setEditing(false)}
        done={corners=>{onFrame({...frame,corners});setEditing(false);}}/>}
      {frame.corners && !editing && <p role="status">Plate area selected. Save vehicle to confirm.</p>}
    </div>}
  </>;
}
