import { useState } from "react";
import { identity, type Car } from "./vehicle";
import { Catalog } from "./catalog";
import Photo, { discard } from "./photo";
import PlateEditor from "./studio/plate-editor";
import type { Plate, Studio } from "./studio/plate";

export default function VehicleForm({ car, save, busy, cancel, catalog }: {
  catalog: boolean;
  car?: Car;
  save: (values: object) => void;
  busy: boolean;
  cancel: () => void;
}) {
  const [plate, setPlate] = useState<Plate>({
    plate_country: car?.plate_country ?? "", plate_text: car?.plate_text ?? "", plate_state: car?.plate_state ?? "",
  });
  const [studio, setStudio] = useState<Studio | null>(car?.studio ?? null);
  const controls = { studio, onFrame: setStudio };
  const [draft, setDraft] = useState("");
  const [ready, setReady] = useState(!!car?.photo);
  return (
    <form className={catalog ? "g-panel g-catalog" : "g-panel"} autoComplete="off" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      if (catalog ? !data.has("variant_id") : !ready) return;
      if (event.currentTarget.querySelector(".gx-placement")) return;
      const source = catalog ? "catalog-" + data.get("variant_id") : draft || car?.photo;
      save({ ...Object.fromEntries(data), ...plate,
        ...(studio && studio !== car?.studio && studio.source === source && {studio}),
        ...(draft && { photo_id: draft }), ...(!catalog && {year: data.get("year") || null}),
        odometer_km: data.get("odometer_km") || null });
    }}>
      <fieldset disabled={busy}>
        {!catalog && <Photo saved={car?.photo} draft={draft} onDraft={setDraft} ready={ready} onReady={setReady} {...controls} />}
        <fieldset hidden={!catalog && !ready} disabled={!catalog && !ready}>
        <legend className="display">Vehicle details</legend>
        {catalog ? <Catalog initial={car?.variant ?? undefined} {...controls} /> : <>
        <p>Enter the make and model. Leave unknown specifications blank.</p>
        <div className="g-fields">
          {identity.map(key => <label key={key}>{key.charAt(0).toUpperCase() + key.slice(1)}{["make", "model"].includes(key) ? " *" : ""}
            <input name={key} defaultValue={car?.[key] ?? ""} required={key === "make" || key === "model"}
              maxLength={key === "engine" ? 100 : key === "fuel" ? 50 : 70}
              {...(key === "year" && { type: "number", min: 1000, max: 9999 })} />
          </label>)}
        </div></>}
        <h2 className="display">Personal details</h2>
        <p>Optional and visible only to you.</p>
        <div className="g-fields">
          <label>Nickname<input name="nickname" maxLength={70} defaultValue={car?.nickname} /></label>
          <label>Color<input name="color" maxLength={50} defaultValue={car?.color} /></label>
          <label>Odometer (km)<input name="odometer_km" type="number" min="0" max="2147483647"
            defaultValue={car?.odometer_km ?? ""} /></label>
        </div>
        <PlateEditor plate={plate} change={setPlate} original={car} />
        </fieldset>
        <div className="g-actions">
          {(catalog || ready) && <button type="submit" className="g-primary">{busy ? "Saving…" : "Save vehicle"}</button>}
          <button type="button" onClick={() => { if (draft) discard(draft); cancel(); }}>Cancel</button>
        </div>
      </fieldset>
    </form>
  );
}
