import Image from "next/image";
import { Upload } from "lucide-react";
import { useState } from "react";
import { apiUrl, write } from "../../lib/api";
import { message } from "./vehicle";
import MaskEditor from "./mask-editor";
import PhotoStage, { type PhotoControls } from "./studio/photo-stage";

type Candidate = { confidence: number; mask: string };
const photos = "garage/photos";
const asset = (id: string, kind: string) => apiUrl(photos + "/" + id + "/" + kind + "/");

export function discard(id: string) {
  void write(photos + "/" + id, {}, "DELETE").catch(() => { /* Expired drafts are purged server-side. */ });
}

export function Cutout({ id, ...controls }: { id: string } & PhotoControls) {
  return <div className="g-finished">
    <PhotoStage src={asset(id,"cutout")} source={id} alt="Saved vehicle cutout" original={asset(id,"original")} {...controls}/>
  </div>;
}

export default function Photo({ saved, draft, onDraft, ready, onReady, ...controls }: PhotoControls & {
  saved?: string | null;
  draft: string;
  onDraft: (id: string) => void;
  ready: boolean;
  onReady: (value: boolean) => void;
}) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [options, setOptions] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState<number>();
  const [attempt, setAttempt] = useState(0);
  const source = asset(draft, "original");
  const current = draft || saved;

  async function processPhoto(file?: File) {
    setError("");
    setOptions([]);
    setSelected(undefined);
    setAttempt(v => v + 1);
    let id = draft;
    try {
      if (file || !id) {
        if (file && file.size > 12 * 1024 * 1024) {
          setError("Choose a photo of 12 MiB or less.");
          return;
        }
        setStatus(file ? "Uploading your photo…" : "Opening the original…");
        const body = new FormData();
        if (file) body.append("image", file);
        const result = await write<{ id: string }>(file ? photos : photos + "/" + saved + "/reprocess", file ? body : {});
        id = result.id;
        if (draft) discard(draft);
        onDraft(id);
      }
      onReady(false);
      setStatus("Finding cars and removing the background locally…");
      const result = await write<{ candidates: Candidate[] }>(photos + "/" + id + "/process");
      setOptions(result.candidates);
      if (result.candidates.length === 1) setSelected(0);
    } catch (error) {
      setError(message(error));
    } finally {
      setStatus("");
    }
  }

  async function confirm(mask: Blob) {
    setStatus("Saving transparent PNG…");
    setError("");
    try {
      const form = new FormData();
      form.append("mask", mask, "mask.png");
      await write(photos + "/" + draft + "/confirm", form);
      onReady(true);
    } catch (error) {
      setError(message(error));
    } finally {
      setStatus("");
    }
  }

  return <fieldset disabled={!!status} className="g-photo">
    <legend className="display">Car photo</legend>
    <div className="gx-guide">
      <svg viewBox="0 0 360 135" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M9 31V9H32M328 9H351V31M9 103V126H32M328 126H351V103" stroke="#e94050"/>
        <path d="M32 95L34 66Q37 54 115 43L166 20Q223 12 263 24L308 39Q332 47 328 81L314 88C314 35 264 44 268 96L184 110C186 48 126 58 130 114L47 107Z"/>
        <ellipse cx="158" cy="97" rx="20" ry="24"/><ellipse cx="292" cy="79" rx="15" ry="20"/>
        <path d="M39 77L119 90L112 107L43 98ZM43 65L112 75L143 67M117 44L182 52L215 23L168 24ZM192 52L225 23L284 41ZM190 66L272 51M193 98L261 86"/>
      </svg>
      <p>Face the nose left. Capture the front and one side, keeping the roof, mirrors and wheels in frame. Your photo keeps its original angle. JPEG, PNG or WebP up to 12 MiB.</p>
    </div>
    <label className="g-file"><Upload aria-hidden size={20} />{current ? "Replace photo" : "Choose a photo"}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const file = e.currentTarget.files?.[0];
        e.currentTarget.value = "";
        if (file) void processPhoto(file);
      }} />
    </label>
    {status && <p role="status"><span className="g-spinner" />{status}</p>}
    {error && <p role="alert">{error}</p>}
    {current && ready && <>
      <Cutout id={current} key={current + attempt} {...controls} />
      <div className="g-actions">
        <button type="button" onClick={() => processPhoto()}>Reprocess original</button>
      </div>
    </>}
    {draft && !ready && <>
      {!status && <div className="g-actions">
        <button type="button" onClick={() => processPhoto()}>Retry processing</button>
        <button type="button" aria-pressed={selected === -1} onClick={() => setSelected(-1)}>Select manually</button>
      </div>}
      {!!options.length && <>
        <p>{options.length > 1 ? "Choose one car to keep." : "Check the outline before confirming."}</p>
        <div className="g-actions mt-2">
          {options.map((candidate, i) => <button key={i} type="button" aria-pressed={selected === i}
            onClick={() => setSelected(i)}>
            <Image unoptimized src={source} crossOrigin="use-credentials" alt="" width={100} height={65}
              style={{ maskImage: "url(" + candidate.mask + ")", maskSize: "100% 100%" }} />
            Car {i + 1} · {Math.round(candidate.confidence * 100)}%
          </button>)}
        </div>
      </>}
      {!status && !options.length && !error && <p role="status">No car detected. Try a clearer photo or restore your car manually.</p>}
      {selected === undefined && !status && <Image className="g-source" src={source} crossOrigin="use-credentials"
        alt="Original car photo" width={1000} height={600} unoptimized />}
      {selected !== undefined && <>
        {options[selected]?.confidence < 0.6 && <p>Low confidence. Check the edges, retry or select manually.</p>}
        <MaskEditor key={draft + "-" + attempt + "-" + selected} original={source} mask={options[selected]?.mask} confirm={confirm} />
      </>}
    </>}
  </fieldset>;
}
