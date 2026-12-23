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
  return <Image src={variant.image} alt={alt} width={1200} height={770} unoptimized
    onError={() => setFailed(variant.image)} />;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{Mark}/gu, "").toLowerCase();
}

const pageSize = 6;
export function CatalogCards({ rows, choose }: { rows: Variant[]; choose: (item: Variant) => void }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const terms = normalize(query.trim()).split(/\s+/);
  const matches = rows.filter(item => {
    const text = normalize([item.code, ...variantFields.map(k => item[k]), item.asset && "3D"].join(" "));
    return terms.every(term => text.includes(term));
  }).sort((a, b) => Number(!!b.asset) - Number(!!a.asset) || Number(!!b.image) - Number(!!a.image));
  // Show a range of cars before repeating a model for another gearbox or year.
  const seen = new Set<string>();
  const first: Variant[] = [], rest: Variant[] = [];
  for (const item of matches) {
    const model = item.make + " " + item.model;
    (seen.has(model) ? rest : first).push(item);
    seen.add(model);
  }
  const hits = [...first, ...rest];
  const pages = Math.ceil(hits.length / pageSize);
  return <div className="catalog-browser">
    <div className="catalog-toolbar">
      <label><Search size={18} aria-hidden />
        <input type="search" aria-label="Search catalog" placeholder="Search brand, model, engine or 3D"
          value={query} onChange={e => { setQuery(e.target.value); setPage(0); }}
          onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} />
      </label>
      <span role="status">{hits.length} {hits.length === 1 ? "variant" : "variants"}</span>
      {pages > 1 && <div className="g-actions">
        <button type="button" aria-label="Previous variants" disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft size={16}/></button>
        {page + 1} / {pages}
        <button type="button" aria-label="Next variants" disabled={page + 1 === pages} onClick={() => setPage(page + 1)}><ChevronRight size={16}/></button>
      </div>}
    </div>
    {!hits.length && <div className="g-actions"><p>No matching vehicles.</p>
      <button type="button" onClick={() => setQuery("")}>Clear search</button></div>}
    <div className="catalog-cards">
      {hits.slice(page * pageSize, page * pageSize + pageSize).map(v =>
        <button type="button" key={v.id} onClick={() => choose(v)} className="catalog-card">
          <span className="catalog-thumb">
            <Artwork variant={v} alt="" />
            {v.asset && <span className="catalog-badge"><Box size={13} /> 3D</span>}
          </span>
          <span className="catalog-desc">
            <span>{[v.year, v.generation, v.body_type].filter(Boolean).join(" · ")}</span>
            <strong className="display">{v.make} {v.model} {v.trim} <ArrowUpRight size={18}/></strong>
            <span>{[v.engine, v.drivetrain].filter(Boolean).join(" · ")}</span>
            <span>{v.transmission}</span>
          </span>
        </button>)}
    </div>
    {hits.some(v => v.image) && <a href="/catalog/credits.txt" target="_blank" rel="noreferrer">Image and model credits</a>}
  </div>;
}
