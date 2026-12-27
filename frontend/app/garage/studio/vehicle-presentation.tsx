import dynamic from "next/dynamic";
import { Box, ImageIcon, Paintbrush } from "lucide-react";
import { Component, useCallback, useState, type ReactNode } from "react";
import { write } from "../../../lib/api";
import { CatalogImage, ModelCredit } from "../catalog";
import { Cutout } from "../photo";
import { message, type Car } from "../vehicle";
import CarColorPicker, { colorName } from "./car-color-picker";
import { labels } from "./copy";
import type { Paint } from "./types";
import "./studio.css";

const Car3DViewer = dynamic(() => import("./car-3d-viewer"), {
  ssr: false,
  loading: () => <div className="studio-stage studio-loading" role="status">{labels.loading}</div>,
});

class ViewerBoundary extends Component<{ children: ReactNode; fail: (reason: string) => void }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(labels.failed); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function VehiclePresentation({ car, onSave }: {
  car: Car; onSave: (value: NonNullable<Car["customization"]>) => void;
}) {
  const variant = car.variant;
  const asset = variant?.asset;
  const [show3D, setShow3D] = useState(!!variant?.asset);
  const [canPaint, setCanPaint] = useState<boolean>();
  const [failure, setFailure] = useState("");
  const [recheckGPU, setRecheckGPU] = useState(false);
  const [draft, setDraft] = useState<Paint>();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const fail = useCallback((reason: string) => {
    setFailure(reason);
    setCanPaint(undefined);
  }, []);

  const controls = { plate: car, studio: car.studio };
  const image = variant ? <CatalogImage variant={variant} {...controls} /> :
    car.photo && <Cutout id={car.photo} {...controls}/>;
  if (!asset || !variant) return <>{image}<p className="studio-note">{labels.unavailable}</p></>;

  const current = car.customization ?? asset.original;
  const livery = asset.capabilities.includes("m_performance");
  const preview = draft ?? current;
  const viewing = show3D && !failure;
  // A ready scene owns one private, in-memory still. Before it is ready an
  // image request cancels the load and falls back to the public cutout.
  const freeze = !viewing && !failure && canPaint !== undefined;
  function leaveEditor() {
    setDraft(undefined);
    setError("");
  }
  function switchView(next: boolean) {
    if (viewing === next && !failure) return;
    if (next && failure) setRecheckGPU(failure === labels.lost || failure === labels.webgl);
    setShow3D(next);
    setFailure("");
  }
  async function save() {
    if (!draft || !asset || !canPaint) return;
    setBusy(true);
    setError("");
    try {
      const result = await write<NonNullable<Car["customization"]>>(
        "garage/vehicles/" + car.id + "/customizations",
        { asset_id: asset.id, color: draft.color, finish: draft.finish, appearance: draft.appearance ?? "solid" }, "PUT",
      );
      onSave(result);
      leaveEditor();
      setSaved(true);
    } catch (error) { setError(message(error)); }
    finally { setBusy(false); }
  }

  return <div className="studio">
    <div className="studio-bar">
      <div role="group" aria-label={labels.view} className="studio-toggle">
        <button disabled={busy} aria-pressed={!viewing} onClick={() => switchView(false)}><ImageIcon />{labels.image}</button>
        <button disabled={busy} aria-pressed={viewing} onClick={() => switchView(true)}><Box />{asset.prototype ? "3D prototype" : labels.model}</button>
      </div>
      {!viewing && !freeze && <span className="paint-summary">Studio still · Original paint</span>}
      {canPaint && <div className="g-actions">
        <span className="paint-summary"><i style={{ backgroundColor: preview.color }} />
          {colorName(preview.color) === labels.custom ? preview.color : colorName(preview.color)} · {labels.finishes[preview.finish]}</span>
        <button className="g-primary" disabled={busy || !viewing} aria-expanded={!!draft}
          onClick={() => { if (draft) leaveEditor(); else setDraft(current); setSaved(false); }}>
          <Paintbrush size={15} />{draft ? "Close paint" : labels.customize}
        </button>
      </div>}
    </div>
    {failure && <div className="g-actions">
      <p role="alert">{failure}</p>
      <button onClick={() => switchView(true)}>{labels.retry}</button>
    </div>}
    {!viewing && !freeze ? image : <>
      <div className={draft ? "studio-layout editing" : "studio-layout"}>
        <ViewerBoundary fail={fail}>
          <Car3DViewer asset={asset} paint={preview} plate={car} frozen={freeze} recheckGPU={recheckGPU}
            matchedRender={!!asset.version && variant.studio_preview?.version === asset.version}
            onFailure={fail} onReady={setCanPaint} />
        </ViewerBoundary>
        {viewing && draft && canPaint && <CarColorPicker draft={draft} original={asset.original} livery={livery}
          change={setDraft} save={save} busy={busy} error={error} cancel={leaveEditor} />}
      </div>
      {saved && <p className="studio-saved" role="status">{labels.saved}</p>}
      {canPaint === false && <p>{labels.noPaint}</p>}
      {car.plate_text && ![asset.attachments.plateFront, asset.attachments.plateRear].some(m => m?.node === "root") &&
        <p className="studio-note">This model has no verified plate mounts. Switch to the image view or upload a photo with a visible mount.</p>}
      <div className="studio-foot"><span>{freeze ? (draft ? "Still · Unsaved paint" : "Studio still") : labels.drag}</span><ModelCredit variant={variant} /></div>
      {asset.unfinished && <p className="studio-note">Unfinished exterior · Some body details are missing.</p>}
    </>}
  </div>;
}
