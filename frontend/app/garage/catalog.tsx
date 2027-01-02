import { useEffect, useRef, useState } from "react";
import { Artwork, CatalogCards } from "./catalog-cards";
import { request } from "../../lib/api";
import { variantFields as identity, message, nameOf, type Variant } from "./vehicle";
import { labels } from "./studio/copy";
import PhotoStage, { type PhotoControls } from "./studio/photo-stage";

export function ModelCredit({ variant }: { variant: Variant }) {
  const credit = variant.asset?.credit;
  if (!credit) return null;
  if (variant.asset?.prototype) return <span className="model-credit">
    GarageX exterior prototype · Approximate details · <a href={credit.url} target="_blank" rel="noreferrer">Dimensions</a>
  </span>;
  return <span className="model-credit">{labels.change} ·{" "}
    <a href={credit.url} target="_blank" rel="noreferrer">{credit.title} / {credit.author}</a> ·{" "}
    <a href={credit.license_url} target="_blank" rel="noreferrer">{credit.license}</a>
  </span>;
}

export function CatalogImage({ variant, ...controls }: { variant: Variant } & PhotoControls) {
  const credit = variant.image_credit;
  const preview = variant.studio_preview;
  const starter = ["/catalog/gr86.webp", "/catalog/brz.webp"].includes(variant.image);
  return <figure className="g-preview">
    {variant.image ? <PhotoStage key={variant.id} src={preview?.revision ? preview.image + "?v=" + preview.revision : preview?.image ?? variant.image} referencePath={variant.image}
      mount={preview?.mount} source={"catalog-" + variant.id}
      alt={nameOf(variant)} {...controls}/> : <div className="studio-stage gx-schematic">
        <Artwork variant={variant} alt={nameOf(variant)} />
      </div>}
    {!variant.image ? <figcaption>{labels.noPhoto} No visible plate mount. Use a car photo for placement.</figcaption>
    : preview?.mount ? <figcaption>2D studio render · <ModelCredit variant={variant} /></figcaption> : credit ? <figcaption>
      {nameOf(variant)} · Exterior reference, equipment and model year may vary.{" "}
      <a href={credit.source} target="_blank" rel="noreferrer">{credit.author}</a> · cutout, WebP ·{" "}
      <a href={credit.license_url} target="_blank" rel="noreferrer">{credit.license}</a>
    </figcaption> : starter ? <figcaption>
      {nameOf(variant)} · Reference photo, finish and trim may vary.{" "}
      <a href={variant.source} target="_blank" rel="noreferrer">Mr.choppers</a> · resized ·{" "}
      <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>
    </figcaption> : <figcaption>
      {variant.source ? <a href={variant.source} target="_blank" rel="noreferrer">Image source</a> : labels.render}{" "}
      <ModelCredit variant={variant} />
    </figcaption>}
  </figure>;
}

export function Catalog({ initial, ...photoControls }: { initial?: Variant } & PhotoControls) {
  const [all, setAll] = useState<Variant[]>();
  const [choices, setChoices] = useState<string[]>(initial ? identity.map(k => String(initial[k] ?? "")) : []);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [browse, setBrowse] = useState(!initial);
  const brand = useRef<HTMLSelectElement>(null);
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
    const label = field === "make" ? "brand" : field.replace("_", " ");
    controls.push(<label key={field}>{label.charAt(0).toUpperCase() + label.slice(1)}
      <select ref={i === 0 ? brand : undefined} required disabled={!options.length} value={ready ? "v" + value : ""}
        onChange={e => { setChoices([...prefix, e.target.value.slice(1)]); setBrowse(false); }}>
        <option value="" disabled>Choose {label}</option>
        {options.map(text => <option value={"v" + text} key={text}>{text || "Unspecified"}</option>)}
      </select>
    </label>);
  }
  const variant = matches.length === 1 ? matches[0] : null;
  return <>
    <div className="g-actions catalog-mode">
      <button type="button" aria-expanded={browse} onClick={() => {
        if (!browse) setChoices([]);
        setBrowse(!browse);
      }}>
        {browse ? "Skip to filters" : "Browse catalog"}
      </button>
      <p>Choose a card or filter by brand. Single matches fill in automatically.</p>
    </div>
    {browse && <CatalogCards rows={all} choose={item => {
      setChoices(identity.map(k => String(item[k])));
      setBrowse(false);
      requestAnimationFrame(() => {
        brand.current?.focus({ preventScroll: true });
        brand.current?.scrollIntoView({ block: "center" });
      });
    }} />}
    <div className="g-fields">{controls}</div>
    {variant ? <>
      <input type="hidden" name="variant_id" value={variant.id} />
      <CatalogImage variant={variant} {...photoControls} />
    </> : <p role="status" className="mb-6">{matches.length ? "This combination is ambiguous." : "Finish your selection to preview the car."}</p>}
  </>;
}
