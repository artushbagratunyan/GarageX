import { useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };

function loadImage(src: string) {
  const image = new Image();
  image.crossOrigin = "use-credentials";
  image.src = src;
  return image.decode().then(() => image);
}

export default function MaskEditor({ original, mask, confirm }: {
  original: string;
  mask?: string;
  confirm: (png: Blob) => void;
}) {
  const preview = useRef<HTMLCanvasElement>(null);
  const layers = useRef<{ source: HTMLImageElement; matte: CanvasRenderingContext2D } | null>(null);
  const history = useRef<ImageData[]>([]);
  const last = useRef<Point | null>(null);
  const [undoable, setUndoable] = useState(false);
  const [status, setStatus] = useState("Loading preview…");
  const [restore, setRestore] = useState(!mask);
  const [brush, setBrush] = useState(mask ? 18 : 65);
  const [sourceVisible, setSourceVisible] = useState(!mask);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [cursor, setCursor] = useState<Point | null>(null);

  function paintPreview(ghost: boolean) {
    const ctx = preview.current?.getContext("2d");
    if (!ctx || !layers.current) return;
    const { source, matte } = layers.current;
    ctx.clearRect(0, 0, source.width, source.height);
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(matte.canvas, 0, 0);
    if (ghost) {
      ctx.globalCompositeOperation = "destination-over";
      ctx.globalAlpha = 0.28;
      ctx.drawImage(source, 0, 0);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = "source-over";
  }

  useEffect(() => {
    let current = true;
    Promise.all([loadImage(original), mask ? loadImage(mask) : null]).then(([source, overlay]) => {
      const canvas = preview.current;
      if (!current || !canvas) return;
      canvas.width = source.width;
      canvas.height = source.height;
      setSize({ width: source.width, height: source.height });
      const matte = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      matte.canvas.width = source.width;
      matte.canvas.height = source.height;
      if (overlay) matte.drawImage(overlay, 0, 0);
      layers.current = { source, matte };
      paintPreview(!mask);
      setStatus("");
    }).catch(() => { if (current) setStatus("Preview unavailable. Retry processing or upload again."); });
    return () => { current = false; };
  }, [original, mask]);

  function draw(point: Point, start: boolean) {
    if (!layers.current) return;
    const { matte, source } = layers.current;
    if (start) {
      history.current.push(matte.getImageData(0, 0, source.width, source.height));
      if (history.current.length > 6) history.current.shift();
      setUndoable(true);
    }
    const from = start ? point : last.current ?? point;
    matte.globalCompositeOperation = restore ? "source-over" : "destination-out";
    matte.strokeStyle = "#fff";
    matte.lineWidth = brush;
    matte.lineCap = "round";
    matte.beginPath();
    matte.moveTo(from.x, from.y);
    matte.lineTo(point.x + 0.01, point.y);
    matte.stroke();
    last.current = point;
    paintPreview(sourceVisible);
  }

  function pointer(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * e.currentTarget.width / rect.width,
      y: (e.clientY - rect.top) * e.currentTarget.height / rect.height };
  }

  function undo() {
    const before = history.current.pop();
    if (before) layers.current?.matte.putImageData(before, 0, 0);
    setUndoable(history.current.length > 0);
    paintPreview(sourceVisible);
  }

  return <div className="g-editor">
    {status && <p role="status">{status}</p>}
    <div className="g-tools g-actions">
      <button type="button" aria-pressed={!restore} onClick={() => setRestore(false)}>Erase</button>
      <button type="button" aria-pressed={restore} onClick={() => setRestore(true)}>Restore</button>
      <button type="button" disabled={!undoable} onClick={undo}>Undo</button>
      <label>Brush <input type="range" min={1} max={160} value={brush} onChange={e => setBrush(+e.target.value)} /></label>
      <button type="button" aria-pressed={sourceVisible} onClick={() => {
        setSourceVisible(!sourceVisible); paintPreview(!sourceVisible);
      }}>Trace original</button>
    </div>
    <div className="g-stage">
      <canvas tabIndex={0} ref={preview} aria-label="Vehicle selection" aria-describedby="brush-instructions"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const point = pointer(e);
          setCursor(point);
          draw(point, true);
        }}
        onPointerMove={e => {
          const point = pointer(e);
          setCursor(point);
          if (last.current && e.currentTarget.hasPointerCapture(e.pointerId)) draw(point, false);
        }}
        onLostPointerCapture={() => { last.current = null; }}
        onPointerLeave={() => setCursor(null)}
        onBlur={() => setCursor(null)}
        onKeyDown={e => {
          const { width, height } = e.currentTarget;
          const point = cursor ?? { x: width / 2, y: height / 2 };
          const step = e.shiftKey ? 1 : Math.max(2, brush / 3);
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
            const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
            setCursor({ x: Math.max(0, Math.min(width, point.x + dx)), y: Math.max(0, Math.min(height, point.y + dy)) });
          } else if (e.key === " ") {
            e.preventDefault();
            draw(point, true);
            last.current = null;
            setCursor(point);
          }
        }} />
      {cursor && <span className="g-cursor" style={{
        left: cursor.x / size.width * 100 + "%", top: cursor.y / size.height * 100 + "%",
        width: brush / size.width * 100 + "%",
      }} />}
    </div>
    <p id="brush-instructions">Paint the edges with a pointer, or move with arrow keys and press Space. Hold Shift for precision. Trace shows the original faintly.</p>
    <div className="g-actions mt-4">
      <button type="button" className="g-primary" disabled={!!status} onClick={() => {
        layers.current?.matte.canvas.toBlob(blob => { if (blob) confirm(blob); }, "image/png");
      }}>Confirm cutout</button>
    </div>
  </div>;
}
