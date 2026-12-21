import { useState } from "react";
import { identity, type Car } from "./vehicle";
import { Catalog } from "./catalog";
import Photo, { discard } from "./photo";

const states = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split(" ");

export default function VehicleForm({ car, save, busy, cancel, catalog }: {
  catalog: boolean;
  car?: Car;
  save: (values: object) => void;
  busy: boolean;
  cancel: () => void;
}) {
  const [country, setCountry] = useState(car?.plate_country ?? "");
  const [draft, setDraft] = useState("");
  const [ready, setReady] = useState(!!car?.photo);
  return (
    <form className={catalog ? "g-panel g-catalog" : "g-panel"} autoComplete="off" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      if (catalog ? !data.has("variant_id") : !ready) return;
      save({ plate_state: "", plate_text: "", ...Object.fromEntries(data),
        ...(draft && { photo_id: draft }), ...(!catalog && {year: data.get("year") || null}),
        odometer_km: data.get("odometer_km") || null });
    }}>
      <fieldset disabled={busy}>
        {!catalog && <Photo saved={car?.photo} draft={draft} onDraft={setDraft} ready={ready} onReady={setReady} />}
        <fieldset hidden={!catalog && !ready} disabled={!catalog && !ready}>
        <legend className="display">Vehicle details</legend>
        {catalog ? <Catalog initial={car?.variant ?? undefined} /> : <>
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
          <label>Plate country<select name="plate_country" value={country} onChange={e => setCountry(e.target.value)}>
            <option value="">No plate</option>
            <option value="AM">Armenia</option><option value="RU">Russia</option><option value="US">United States</option>
          </select></label>
          {country === "US" && <label>US state<select name="plate_state" defaultValue={car?.plate_state} required>
            <option value="">Choose a state</option>
            {states.map(s => <option key={s}>{s}</option>)}
          </select></label>}
          {country && <label>Plate text<input name="plate_text" maxLength={24} required defaultValue={car?.plate_text} /></label>}
        </div>
        </fieldset>
        <div className="g-actions">
          {(catalog || ready) && <button type="submit" className="g-primary">{busy ? "Saving…" : "Save vehicle"}</button>}
          <button type="button" onClick={() => { if (draft) discard(draft); cancel(); }}>Cancel</button>
        </div>
      </fieldset>
    </form>
  );
}
