"use client";

import {
  ArrowDown, ArrowUp, ArrowUpRight, CarFront, Gauge, Menu, Paintbrush, Wrench, X,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import ApiStatus from "../components/api-status";
import VehicleGallery from "../components/vehicle-gallery";
import { AccountNav, useSession } from "../components/session";
import Wordmark from "../components/wordmark";

const features = [
  {
    id: "garage",
    title: "My Garage",
    nav: "My Garage",
    icon: CarFront,
    summary: "A private profile for every vehicle you own.",
    detail: "Log in to build your private garage. Choose a car from the catalog or upload your own photo, then add its details and optional plate.",
  },
  {
    id: "studio",
    title: "Customization Studio",
    nav: "Studio",
    icon: Paintbrush,
    summary: "See new paint, wheels and exterior details on your car.",
    detail: "Compare finishes and wheel styles on an image of your vehicle. The studio will use angle-specific overlays so you can preview exterior changes without a 3D model.",
  },
  {
    id: "specifications",
    title: "Technical Specifications",
    nav: "Specifications",
    icon: Gauge,
    summary: "Factory specifications matched to your engine.",
    detail: "Look up oil and coolant requirements, capacities and service intervals for your vehicle’s market, model year and engine. Each entry will link to its manufacturer source.",
  },
  {
    id: "maintenance",
    title: "Maintenance",
    nav: "Maintenance",
    icon: Wrench,
    summary: "Mileage, service history and costs in one place.",
    detail: "Log odometer readings by hand and record the date and cost of each service. Your history will help you track expenses and see when the next service is due.",
  },
];

export default function Home() {
  const session = useSession();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState(features[0]);

  function closeMenu() {
    if (menuOpen) menuButton.current?.focus();
    setMenuOpen(false);
  }

  function openPreview(feature: (typeof features)[number]) {
    closeMenu();
    if (feature.id === "garage" && session.user) {
      router.push("/garage");
      return;
    }
    setPreview(feature);
    dialog.current?.showModal();
  }

  return (
    <div id="overview">
      <header
        className="site-header relative z-10"
        onKeyDown={(event) => {
          if (event.key === "Escape") closeMenu();
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
        }}
      >
        <div className="wrap flex h-full items-center justify-between">
          <Wordmark home />
          <div className="order-last flex items-center gap-3">
            <ApiStatus />
            <button
              ref={menuButton}
              className="menu-button"
              type="button"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              aria-controls="navigation"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X aria-hidden /> : <Menu aria-hidden />}
            </button>
          </div>
          <nav id="navigation" aria-label="Main" data-open={menuOpen}>
            <a href="#overview" aria-current="page" onClick={closeMenu}>Overview</a>
            {features.map((feature) => (
              <button key={feature.id} type="button" aria-haspopup={feature.id === "garage" && session.user ? undefined : "dialog"}
                onClick={() => openPreview(feature)}>
                {feature.nav}
              </button>
            ))}
            <AccountNav {...session} />
          </nav>
        </div>
      </header>

      <main>
        <section className="hero relative isolate overflow-hidden" aria-labelledby="tagline">
          <div className="hero-inner wrap relative">
            <div className="hero-copy">
              <p className="eyebrow flex items-center gap-3">
                <span className="h-0.5 w-9 bg-accent" />Digital garage platform
              </p>
              <h1 id="tagline" className="display">
                Your car.<br />
                Your vision.<br />
                <span className="text-accent">Your garage.</span>
              </h1>
              <p className="intro">
                A digital home for your cars, from the first custom finish to the next scheduled service.
              </p>
              <a className="explore inline-flex items-center justify-center gap-5" href="#features">
                Explore features <ArrowDown size={18} strokeWidth={2.25} aria-hidden />
              </a>
            </div>
            <VehicleGallery />
          </div>
        </section>

        <section className="wrap previews" id="features" aria-labelledby="features-title">
          <div className="flex items-center gap-4">
            <h2 id="features-title" className="display flex items-center gap-3">
              <span className="stripes" aria-hidden />Platform preview
            </h2>
            <span className="h-px flex-1 bg-white/12" />
            <span className="coming-soon">Garage available</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 min-[74rem]:grid-cols-4">
            {features.map((feature) => (
              <article className="feature group relative overflow-hidden" key={feature.id}>
                <div className="feature-image relative overflow-hidden">
                  <Image
                    src={`/images/${feature.id}.webp`}
                    fill
                    unoptimized
                    alt=""
                    className="object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105"
                  />
                  <feature.icon className="feature-icon" size={40} strokeWidth={1.8} aria-hidden />
                </div>
                <div className="feature-body">
                  <h3>
                    <button
                      type="button"
                      aria-haspopup={feature.id === "garage" && session.user ? undefined : "dialog"}
                      className="flex w-full items-center justify-between gap-1 text-left after:absolute after:inset-0"
                      onClick={() => openPreview(feature)}
                    >
                      {feature.title}
                      <ArrowUpRight size={18} className="shrink-0 text-white/60 group-hover:text-accent" aria-hidden />
                    </button>
                  </h3>
                  <p>{feature.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap flex flex-wrap items-center justify-between gap-y-4">
          <Wordmark home />
          <small>© {new Date().getFullYear()} GarageX</small>
          <a href="#overview" className="flex items-center gap-2 hover:text-white">
            Back to top <ArrowUp size={15} aria-hidden />
          </a>
        </div>
      </footer>

      <dialog
        ref={dialog}
        aria-labelledby="preview-title"
        aria-describedby="preview-info"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <Image
            src={`/images/${preview.id}.webp`}
            alt=""
            width={823}
            height={468}
            unoptimized
            className="max-h-[35svh] w-full object-cover"
          />
          <button className="close absolute right-4 top-4" aria-label="Close preview"
            type="button" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden />
          </button>
          <div className="p-6 sm:p-8">
            <span className="coming-soon">{preview.id === "garage" ? "Private garage" : "Coming soon"}</span>
            <h2 className="display mb-4 mt-2 text-4xl" id="preview-title">{preview.title}</h2>
            <p className="leading-relaxed text-zinc-300" id="preview-info">{preview.detail}</p>
          </div>
        </div>
      </dialog>
    </div>
  );
}
