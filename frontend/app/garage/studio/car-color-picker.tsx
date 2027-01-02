import { Check, Undo2 } from "lucide-react";
import { useState } from "react";
import { colors, labels } from "./copy";
import type { Appearance, Finish, Paint } from "./types";

export const colorName = (hex: string) => colors.find(([, value]) => value === hex)?.[0] ?? labels.custom;

export function PaintFinishSelector({ value, onChange }: {
  value: Finish; onChange: (finish: Finish) => void;
}) {
  return <fieldset className="finish-selector">
    <legend>{labels.finish}</legend>
    <div>
      {(Object.keys(labels.finishes) as Finish[]).map(finish =>
        <button key={finish} type="button" aria-pressed={value === finish} onClick={() => onChange(finish)}>
          {labels.finishes[finish]}
        </button>)}
    </div>
  </fieldset>;
}

export default function CarColorPicker({ draft, original, change, save, cancel, busy, error, livery }: {
  draft: Paint; original: Paint; change: (value: Paint) => void;
  save?: () => void; cancel: () => void; busy: boolean; error: string; livery: boolean;
}) {
  const [hex, setHex] = useState(draft.color);
  const valid = /^#[0-9a-f]{6}$/i.test(hex);
  function choose(color: string) {
    setHex(color);
    if (/^#[0-9a-f]{6}$/i.test(color)) change({ ...draft, color: color.toUpperCase() });
  }

  return <form className="paint-editor" onSubmit={event => { event.preventDefault(); if (valid && !busy) save?.(); }}>
    <fieldset disabled={busy}>
      <div className="paint-head">
        <h3 className="display">{labels.body}</h3>
        <button type="button" className="paint-reset" title={labels.restore} aria-label={labels.restore}
          onClick={() => { change(original); setHex(original.color); }}><Undo2 size={18} /></button>
      </div>
      <output>{colorName(draft.color)}</output>
      <div className="paint-palette">
        {colors.map(([name, color]) => <button type="button" key={color} title={name} aria-label={name}
          aria-pressed={color === draft.color} onClick={() => choose(color)} style={{ backgroundColor: color }}>
          {color === draft.color && <Check size={18} aria-hidden />}
        </button>)}
      </div>
      <div className="paint-hex">
        <input type="color" aria-label={labels.custom} value={draft.color} onChange={e => choose(e.target.value.toUpperCase())} />
        <input aria-label={labels.hex} spellCheck={false} value={hex} onChange={e => choose(e.target.value)}
          onBlur={() => { if (valid) setHex(draft.color); }} aria-invalid={!valid}
          aria-describedby={valid ? undefined : "hex-error"} />
      </div>
      {!valid && <p id="hex-error" role="alert">{labels.invalid}</p>}
      <div className="paint-options">
        <PaintFinishSelector value={draft.finish} onChange={finish => change({ ...draft, finish })} />
        {livery && <fieldset className="finish-selector appearance-selector">
          <legend>Appearance</legend>
          <div>
            {(Object.keys(labels.appearances) as Appearance[]).map(appearance =>
              <button key={appearance} type="button" aria-pressed={(draft.appearance ?? "solid") === appearance}
                onClick={() => change({ ...draft, appearance })}>{labels.appearances[appearance]}</button>)}
          </div>
        </fieldset>}
      </div>
      <p>{labels.independent}</p>
      {error && <p role="alert">{error}</p>}
      <div className="g-actions">
        {save && <button className="g-primary" type="submit" disabled={!valid}>{busy ? labels.saving : labels.save}</button>}
        <button type="button" onClick={cancel}>{labels.cancel}</button>
      </div>
    </fieldset>
  </form>;
}
