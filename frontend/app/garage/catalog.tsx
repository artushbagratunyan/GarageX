import Image from "next/image";
import { useEffect, useState } from "react";
import { request } from "../../lib/api";
import { identity, message, nameOf, type Variant } from "./vehicle";

export function CatalogImage({ variant }: { variant: Variant }) {
  return <figure className="g-preview">
    <Image src={variant.image} alt={nameOf(variant)} width={1200} height={770} unoptimized />
    <figcaption>
      {nameOf(variant)} · Reference photo, finish and trim may vary.{" "}
      <a href={variant.source} target="_blank" rel="noreferrer">Mr.choppers</a> · resized ·{" "}
      <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>
    </figcaption>
  </figure>;
}

export function Catalog({ initial }: { initial?: Variant }) {
  const [all, setAll] = useState<Variant[]>();
  const [choices, setChoices] = useState<string[]>(initial ? identity.map(k => String(initial[k] ?? "")) : []);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    request<Variant[]>("vehicles/variants").then(data => {
      if (current) setAll(data);
    }).catch(error => { if (current) setError(message(error)); });
    return () => { current = false; };
  }, [version]);

  if (!all?.length) return <>
    {error || all ? <div className="g-actions">
      <p role="alert">{error || "No variants available. Try again later or upload your car."}</p>
      <button type="button" onClick={() => { setError(""); setAll(undefined); setVersion(version + 1); }}>Retry catalog</button>
    </div> : <p role="status">Loading catalog…</p>}
  </>;

  let matches = all;
  const selected: string[] = [];
  const controls = [];
  for (const [i, field] of identity.entries()) {
    const options = [...new Set(matches.map(v => String(v[field] ?? "")))];
    const value = options.length === 1 ? options[0] : choices[i];
    const ready = options.includes(value);
    if (ready) selected.push(value);
    matches = ready ? matches.filter(v => String(v[field] ?? "") === value) : [];
    const prefix = selected.slice(0, i);
    controls.push(<label key={field}>{field.charAt(0).toUpperCase() + field.slice(1)}
      <select required disabled={!options.length} value={ready ? "v" + value : ""}
        onChange={e => setChoices([...prefix, e.target.value.slice(1)])}>
        <option value="" disabled>Choose {field}</option>
        {options.map(text => <option value={"v" + text} key={text}>{text || "Unspecified"}</option>)}
      </select>
    </label>);
  }
  const variant = matches.length === 1 ? matches[0] : null;
  return <>
    <p>US starter collection · Single matches are filled in automatically.</p>
    <div className="g-fields">{controls}</div>
    {variant ? <>
      <input type="hidden" name="variant_id" value={variant.id} />
      <CatalogImage variant={variant} />
    </> : <p role="status" className="mb-6">{matches.length ? "This combination is ambiguous." : "Finish your selection to preview the car."}</p>}
  </>;
}
