import { ArrowUpRight, Box, ImageOff, ChevronLeft, ChevronRight, Search } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { variantFields, type Variant } from "./vehicle";

export function Artwork({ variant, alt }: { variant: Variant; alt: string }) {
  const [failed, setFailed] = useState("");
  if (!variant.image || failed === variant.image) return <span className="profile-art">
    <ImageOff aria-hidden />
    <small>Illustration · {variant.body_type || "Body style"}</small>
  </span>;
  const source = variant.studio_preview?.image;
  const revision = variant.studio_preview?.revision;
  const thumb = source && "/studio/thumbs/" + source.split("/").at(-1) + (revision ? "?v=" + revision : "");
  return <Image src={thumb || variant.image} alt={alt} width={540} height={284} unoptimized
    onError={() => setFailed(variant.image)} />;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{Mark}/gu, "").toLowerCase();
}

function rank(item: Variant, terms: string[]) {
  const fields = [item.make, item.model, item.generation].map(normalize);
  return terms.reduce((total, term) => {
    if (fields.includes(term)) return total;
    const prefix = fields.findIndex(field => field.startsWith(term));
    return total + (prefix < 0 ? 4 : prefix + 1);
  }, 0);
}

function VehicleCard({ variants, choose }: { variants: Variant[]; choose: (item: Variant) => void }) {
  const [selected, setSelected] = useState<number>();
  const v = variants.find(item => item.id === selected) ?? variants[0];
  return <div className="catalog-group">
    <button type="button" onClick={() => choose(v)} className="catalog-card">
      <span className="catalog-thumb">
        <Artwork variant={v} alt="" />
        <span className="catalog-badge">{v.asset ? <><Box size={13}/>{v.asset.prototype ? "3D prototype" : v.asset.unfinished ? "3D · Unfinished" : "3D"}</> : "2D"}</span>
      </span>
      <span className="catalog-desc">
        <span>{[v.year, v.generation, v.body_type].filter(Boolean).join(" · ")}</span>
        <strong className="display">{v.make} {v.model} {v.trim} <ArrowUpRight size={18}/></strong>
        <span>{[v.engine, v.drivetrain].filter(Boolean).join(" · ")}</span>
        <span>{v.transmission}</span>
      </span>
    </button>
    {variants.length > 1 && <label>{variants.length} variants
      <select aria-label={v.make + " " + v.model + " " + v.generation + " variant"}
        value={v.id} onChange={event => setSelected(Number(event.target.value))}>
        {variants.map(item => <option key={item.id} value={item.id}>
          {item.year} · {item.engine} · {item.transmission}
        </option>)}
      </select>
    </label>}
  </div>;
}

const pageSize = 6;
export function CatalogCards({ rows, choose }: { rows: Variant[]; choose: (item: Variant) => void }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const terms = normalize(query.trim())
    .replace(/\bli[\s-]+(?:xiang|auto)\b/g, "li-auto")
    .replace(/\bgolf\s*([48])\b/g, "golf-$1").split(/\s+/);
  const matches = rows.filter(item => {
    const text = normalize([item.code, ...variantFields.map(k => item[k]), item.asset ? "3D" : "2D",
      item.asset?.prototype ? "prototype" : "", item.model === "Elantra" ? "Avante" : "",
      item.make === "Li Auto" ? "li-auto" : "", item.model === "Golf" && item.generation === "IV" ? "golf-4" : "",
      item.model === "Golf" && item.generation === "VIII" ? "golf-8" : "",
      item.fuel === "Electricity" ? "BEV" : item.fuel === "BEV" ? "Electricity" :
        item.fuel === "Gasoline" ? "Petrol" : ""].join(" "));
    return terms.every(term => text.includes(term));
  }).sort((a, b) => rank(a, terms) - rank(b, terms)
    || Number(!!b.asset) - Number(!!a.asset) || Number(!!b.image) - Number(!!a.image));
  // Only explicitly shared exteriors may share a selector. Keep each saved ID intact.
  const groups = new Map<string, Variant[]>();
  for (const item of matches) {
    const key = [item.make, item.model, item.generation, item.body_type, item.trim,
      item.asset?.path ?? item.studio_preview?.image ?? item.code].join("|");
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }
  const hits = [...groups.values()];
  const pages = Math.ceil(hits.length / pageSize);
  return <div className="catalog-browser">
    <div className="catalog-toolbar">
      <label><Search size={18} aria-hidden />
        <input type="search" aria-label="Search catalog" placeholder="Search brand, model, engine or 3D"
          value={query} onChange={e => { setQuery(e.target.value); setPage(0); }}
          onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} />
      </label>
      <span role="status">{matches.length} {matches.length === 1 ? "variant" : "variants"}</span>
      {pages > 1 && <div className="g-actions">
        <button type="button" aria-label="Previous variants" disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft size={16}/></button>
        {page + 1} / {pages}
        <button type="button" aria-label="Next variants" disabled={page + 1 === pages} onClick={() => setPage(page + 1)}><ChevronRight size={16}/></button>
      </div>}
    </div>
    {!hits.length && <div className="g-actions"><p>No matching vehicles.</p>
      <button type="button" onClick={() => setQuery("")}>Clear search</button></div>}
    <div className="catalog-cards">
      {hits.slice(page * pageSize, page * pageSize + pageSize).map(variants =>
        <VehicleCard key={variants[0].code} variants={variants} choose={choose} />)}
    </div>
    {matches.some(v => v.image) && <a href="/catalog/credits.txt" target="_blank" rel="noreferrer">Image and model credits</a>}
  </div>;
}
