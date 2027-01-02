import { useLayoutEffect, useRef, useState } from "react";
import { write } from "../../../lib/api";
import { type Car, message } from "../vehicle";
import { compact, drawPlate, groupAM, validAM, type Plate } from "./plate";

const states = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split(" ");
const countries = [["","No plate"],["AM","Armenia"],["RU","Russia"],["US","United States"]];

export default function PlateEditor({ plate, change, original }: {
  plate: Plate; change: (value: Plate) => void; original?: Plate;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const country = plate.plate_country, text = plate.plate_text;
  const am = country === "AM";
  const unchanged = original?.plate_country === country && original?.plate_text === text;
  const invalid = am && !unchanged && !validAM(text);
  const display = am && (!unchanged || validAM(text)) ? groupAM(text) : text;
  useLayoutEffect(() => {
    if (canvas.current) drawPlate(canvas.current, plate, !unchanged);
  }, [plate, unchanged]);

  function edit(input: HTMLInputElement, value: string, caret: number) {
    if (!am) return change({ ...plate, plate_text: value });
    const before = compact(value.slice(0, caret)).length;
    const raw = compact(value);
    const next = groupAM(raw);
    const position = before + Number(before > 2) + Number(before > 4);
    change({ ...plate, plate_text: raw });
    input.value = next;
    // A deferred caret move can overwrite the user's next selection.
    input.setSelectionRange(position, position);
  }
  return <fieldset className="gx-license">
    <legend className="display">License plate</legend>
    <div className="gx-countries" role="group" aria-label="Plate country">
      {countries.map(([key, name]) => <button type="button" key={key} title={name}
        aria-pressed={country === key} onClick={() => {
          if (country !== key) change({ plate_country: key, plate_text: "", plate_state: "" });
        }}>
        {key && <span aria-hidden className={"gx-flag flag-" + key} />}{key || name}
      </button>)}
    </div>
    {country && <div className="gx-license-grid">
      <div className="g-fields">
        {country === "US" && <label>US state<select required value={plate.plate_state}
          onChange={e => change({ ...plate, plate_state: e.target.value })}>
          <option value="">Choose a state</option>
          {states.map(s => <option key={s}>{s}</option>)}
        </select></label>}
        <label>Plate text<input name="plate_text" value={display} required maxLength={am ? 26 : 24}
          placeholder={am ? "00 AA 000" : "Enter plate text"} spellCheck={false}
          aria-invalid={invalid && !!text} aria-describedby="plate-help" autoCapitalize="characters"
          ref={node => { node?.setCustomValidity(invalid ? "Use two digits, two Latin letters and three digits." :
            !text.trim() ? "Enter a plate number." : ""); }}
          onChange={e => edit(e.currentTarget, e.target.value, e.target.selectionStart ?? 0)}
          onKeyDown={e => {
            if (!am) return;
            const input = e.currentTarget, pos = input.selectionStart ?? 0;
            if (pos !== input.selectionEnd) return;
            if (e.key === "Backspace" && display[pos - 1] === " ") {
              e.preventDefault();
              edit(input, display.slice(0, pos - 2) + display.slice(pos), pos - 2);
            } else if (e.key === "Delete" && display[pos] === " ") {
              e.preventDefault();
              edit(input, display.slice(0,pos) + display.slice(pos+2), pos);
            }
          }} /></label>
        <p id="plate-help" role={invalid && text ? "alert" : undefined}>
          {am ? "Two digits, two Latin letters and three digits · 35 AA 555" : "Use the characters on your plate."}
        </p>
      </div>
      <div className="gx-sample">
        <canvas ref={canvas} role="img" aria-label={"Plate preview " + display} />
        <small>Private preview · Changes appear after saving</small>
      </div>
    </div>}
  </fieldset>;
}

export function PlatePanel({ car, saved }: { car: Car; saved: (plate: Plate) => void }) {
  const [draft, setDraft] = useState<Plate>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { plate_country, plate_state, plate_text } = car;
  if (!draft) return <div className="g-actions gx-inline">
    <button type="button" onClick={() => setDraft({ plate_country, plate_state, plate_text })}>Edit plate</button>
  </div>;

  return <form className="gx-inline" onSubmit={async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await write<Car>("garage/vehicles/" + car.id, draft, "PATCH");
      saved({ plate_country: result.plate_country, plate_state: result.plate_state, plate_text: result.plate_text });
      setDraft(undefined);
    } catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }}>
    <fieldset disabled={busy}>
      <PlateEditor plate={draft} change={setDraft} original={car}/>
      {error && <p role="alert">{error}</p>}
      <div className="g-actions">
        <button type="submit" className="g-primary">{busy ? "Saving…" : "Confirm plate"}</button>
        <button type="button" onClick={()=>{setDraft(undefined);setError("");}}>Cancel plate</button>
      </div>
    </fieldset>
  </form>;
}
