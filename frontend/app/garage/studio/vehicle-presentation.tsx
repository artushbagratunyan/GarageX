import dynamic from "next/dynamic";
import { Box, ImageIcon, Paintbrush } from "lucide-react";
import { Component, useCallback, useState, type ReactNode } from "react";
import { write } from "../../../lib/api";
import { CatalogImage, ModelCredit } from "../catalog";
import { Cutout } from "../photo";
import { message, type Car } from "../vehicle";
import CarColorPicker, { colorName } from "./car-color-picker";
import { labels } from "./copy";
import type { Paint, ViewerAsset } from "./types";
import "./studio.css";

const concept: ViewerAsset = {
  id: "demo", path: null, scale: 1, rotation: [0, 0, 0], camera: [.92, .29, .76],
  original: { color: "#C1121F", finish: "glossy" },
  groups: { paint: { Panels: ["Enamel"] } }, attachments: {}, capabilities: ["paint"],
};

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
  const demo = !!variant && !variant.asset;
  const asset = demo ? concept : variant?.asset;
  const [show3D, setShow3D] = useState(!!variant?.asset);
  const [canPaint, setCanPaint] = useState<boolean>();
  const [failure, setFailure] = useState("");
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
  function leaveEditor() {
    setDraft(undefined);
    setError("");
  }
  function switchView(next: boolean) {
    if (viewing === next && !failure) return;
    if (!next) leaveEditor();
    setShow3D(next);
    setFailure("");
    setCanPaint(undefined);
    setSaved(false);
  }
  async function save() {
    if (demo || !draft || !asset || !canPaint) return;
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
    {demo && <p className="studio-note">{labels.unavailable} {labels.demoNote}</p>}
    <div className="studio-bar">
      <div role="group" aria-label={labels.view} className="studio-toggle">
        <button disabled={busy} aria-pressed={!viewing} onClick={() => switchView(false)}><ImageIcon />{labels.image}</button>
        <button disabled={busy} aria-pressed={viewing} onClick={() => switchView(true)}><Box />{demo ? labels.demo : labels.model}</button>
      </div>
      {viewing && canPaint && <div className="g-actions">
        <span className="paint-summary"><i style={{ backgroundColor: preview.color }} />
          {colorName(preview.color) === labels.custom ? preview.color : colorName(preview.color)} · {labels.finishes[preview.finish]}</span>
        <button className="g-primary" disabled={busy} aria-expanded={!!draft}
          onClick={() => { if (draft) leaveEditor(); else setDraft(current); setSaved(false); }}>
          <Paintbrush size={15} />{draft ? "Close paint" : labels.customize}
        </button>
      </div>}
    </div>
    {failure && <div className="g-actions">
      <p role="alert">{failure}</p>
      <button onClick={() => switchView(true)}>{labels.retry}</button>
    </div>}
    {!viewing ? image : <>
      <div className={draft ? "studio-layout editing" : "studio-layout"}>
        <ViewerBoundary fail={fail}>
          <Car3DViewer asset={asset} paint={draft ?? current} plate={demo ? undefined : car}
            onFailure={fail} onReady={setCanPaint} />
        </ViewerBoundary>
        {draft && canPaint && <CarColorPicker draft={draft} original={asset.original} livery={livery}
          change={setDraft} save={demo ? undefined : save} busy={busy} error={error} cancel={leaveEditor} />}
      </div>
      {saved && <p className="studio-saved" role="status">{labels.saved}</p>}
      {canPaint === false && <p>{labels.noPaint}</p>}
      {car.plate_text && ![asset.attachments.plateFront, asset.attachments.plateRear].some(m => m?.node === "root") &&
        <p className="studio-note">This model has no verified plate mounts. Switch to the image view or upload a photo with a visible mount.</p>}
      <div className="studio-foot"><span>{labels.drag}</span><ModelCredit variant={variant} /></div>
    </>}
  </div>;
}
