import { ArrowUpRight, Box, ChevronLeft, ChevronRight, Search } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";
import { variantFields, type Variant } from "./vehicle";

// Schematic side views for variants without an approved reference photo.
export function BodyProfile({ body }: { body: string }) {
  const id = useId();
  const upright = body === "Hatchback" || body === "Wagon";
  const roof = upright ? "M50 83 L64 42 Q76 35 183 39 Q204 40 251 80"
    : body === "Sedan" ? "M50 83 L102 45 Q125 34 183 40 Q201 42 249 79"
    : "M50 83 Q124 36 188 48 Q211 52 255 80";
  return <svg viewBox="0 0 360 160" aria-hidden className="profile-drawing">
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#bac3d1"/><stop offset=".37" stopColor="#4d5868"/>
        <stop offset=".49" stopColor="#afb9c9"/><stop offset=".55" stopColor="#525b6a"/>
        <stop offset=".82" stopColor="#222835"/><stop offset="1" stopColor="#748297"/>
      </linearGradient>
    </defs>
    <ellipse cx="180" cy="132" rx="158" ry="6" fill="#07080a" />
    <path fill={`url(#${id})`} stroke="#838a97" d={roof + " Q319 83 330 100 L333 117 L313 122 30 122 22 111 26 82 Z"}/>
    <path fill="#11161e" stroke="#6e7886" strokeWidth="1.5" transform="translate(15 7) scale(.91 .87)" d={roof + " Z"}/>
    <path d="M162 45 L155 78 M43 87 L262 84 M112 117 L239 114" stroke="#363e49" strokeWidth="2"/>
    <path d="M27 86 L69 88 55 93 26 92" fill="#ff3548"/><path d="M286 91 L321 94 327 100 302 98" fill="#eaf4ff"/>
    <path d="M316 115 L320 105 331 106 332 115" fill="#0b0c0e"/>
    {[80, 274].map(x => <g key={x} transform={`translate(${x} 110)`}>
      <circle r="27" fill="#0a0b0e"/><circle r="19" stroke="#838e9e" strokeWidth="2" fill="#16191f"/>
      {Array.from({length: 8}, (_, n) => <path key={n} transform={`rotate(${45 * n})`} d="M-2 0 L-4 -18 0 -18 2 0" fill="#738093"/>)}
      <circle r="5" fill="#1c2028" stroke="#a0a8b2"/>
    </g>)}
  </svg>;
}

export function Artwork({ variant, alt }: { variant: Variant; alt: string }) {
  const [failed, setFailed] = useState("");
  if (!variant.image || failed === variant.image) return <span className="profile-art">
    <BodyProfile body={variant.body_type} />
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
