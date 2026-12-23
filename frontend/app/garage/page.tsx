"use client";

import { ArrowUpRight, LockKeyhole, Pencil, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoutButton, useSession } from "../../components/session";
import Wordmark from "../../components/wordmark";
import { request, write } from "../../lib/api";
import { message, nameOf, type Car } from "./vehicle";
import VehicleForm from "./vehicle-form";
import VehiclePresentation from "./studio/vehicle-presentation";
import { plateLabel } from "./studio/plate";
import { PlatePanel } from "./studio/plate-editor";
import "./garage.css";
import "./studio/presentation.css";

const carsPath = "garage/vehicles";
type Mode = "view" | "add" | "edit" | "catalog" | "upload";

function Garage() {
  const [cars, setCars] = useState<Car[]>();
  const [mode, setMode] = useState<Mode>("view");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const car = cars?.find(c => c.active) ?? cars?.[0];
  const specs = car?.variant ?? car;

  useEffect(() => {
    let current = true;
    request<Car[]>(carsPath).then(result => {
      if (current) setCars(result);
    }).catch(error => { if (current) setError(message(error)); });
    return () => { current = false; };
  }, []);

  function show(next: Mode) {
    setError("");
    setMode(next);
    window.scrollTo(0, 0);
  }

  async function change(path: string, data = {}, method = "POST") {
    setBusy(true);
    setError("");
    try {
      await write(path, data, method);
      show("view");
      setCars(undefined);
      setCars(await request<Car[]>(carsPath));
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  if (!cars) return error ? <div className="g-actions"><p role="alert">{error}</p>
    <button onClick={() => window.location.reload()}>Try again</button></div> : <p role="status">Opening your garage…</p>;

  const choosing = mode === "add" || (!car && mode === "view");
  const editing = mode === "edit";
  const title = choosing ? (car ? "Add a car" : "Add your first car")
    : editing ? "Edit vehicle" : mode === "catalog" ? "Choose from catalog" : mode === "upload" ? "Upload your car" : "My Garage";

  return (
    <>
      <div className="g-heading">
        <div>
          <span className="g-eyebrow"><LockKeyhole size={14} aria-hidden />Private garage</span>
          <h1 className="display"><span className="stripes" aria-hidden />{title}</h1>
        </div>
        {car && mode === "view" && <div className="g-actions">
          {cars.length > 1 && <select aria-label="Active vehicle" disabled={busy} value={car.id}
            onChange={e => change(carsPath + "/" + e.target.value + "/activate")}>
            {cars.map((c, index) => <option key={c.id} value={c.id}>{index + 1}. {c.nickname || nameOf(c)}</option>)}
          </select>}
          <button className="g-primary" onClick={() => show("add")} disabled={busy}><Plus size={18} />Add a car</button>
        </div>}
      </div>
      {choosing ? <>
        <p>Start with a dream car or bring your own. Only you can see this garage.</p>
        <div className="g-choices">
          {(["catalog", "upload"] as const).map(option => <button key={option} onClick={() => show(option)}>
            <Image src={option === "catalog" ? "/images/graphite.webp" : "/images/garage.webp"} alt="" fill unoptimized />
            <span className="display">{option === "catalog" ? "Choose from catalog" : "Upload your car"} <ArrowUpRight /></span>
            <span>{option === "catalog" ? "Explore production models. No photo needed." : "Remove the background from a car photo."}</span>
          </button>)}
        </div>
        <div className="g-actions">{car ? <button onClick={() => show("view")}>Back to garage</button>
          : <Link href="/profile">Skip for now</Link>}</div>
      </> : car && specs && mode === "view" ? (
        <section className="g-panel" key={car.id}>
          <h2 className="display">{car.nickname || nameOf(car)}</h2>
          {car.nickname && <p>{nameOf(car)}</p>}
          <VehiclePresentation car={car} onSave={customization => {
            setCars(list => list?.map(item => item.id === car.id ? { ...item, customization } : item));
          }} />
          <PlatePanel car={car} saved={plate => {
            setCars(list => list?.map(item => item.id === car.id ? { ...item, ...plate } : item));
          }}/>
          <dl className="g-fields">
            {Object.entries({
              Generation: specs.generation, Body: car.variant?.body_type, Trim: car.variant?.trim,
              Engine: specs.engine, Fuel: specs.fuel, Transmission: specs.transmission, Drivetrain: car.variant?.drivetrain,
              Color: car.color, Odometer: car.odometer_km == null ? "" : car.odometer_km.toLocaleString("en-US") + " km",
              Plate: [car.plate_country, car.plate_state, plateLabel(car)].filter(Boolean).join(" · "),
            }).map(([key, value]) => value && <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
          </dl>
          <div className="g-actions">
            <button disabled={busy} onClick={() => show("edit")}><Pencil size={16} />Edit vehicle</button>
            <button disabled={busy} onClick={() => dialog.current?.showModal()}><Trash2 size={16} />Delete</button>
          </div>
          <dialog ref={dialog} aria-labelledby="delete-title">
            <h2 id="delete-title" className="display">Delete vehicle?</h2>
            <p>Removing {car.nickname || nameOf(car)} and its private photos can’t be undone.</p>
            <form method="dialog" className="g-actions">
              <button>Cancel</button>
              <button className="g-primary" onClick={() => change(carsPath + "/" + car.id, {}, "DELETE")}>Delete vehicle</button>
            </form>
          </dialog>
        </section>
      ) : <VehicleForm car={editing ? car : undefined} cancel={() => show(editing ? "view" : "add")}
        catalog={mode === "catalog" || (editing && !!car?.variant)}
        busy={busy} save={data => editing && car ? change(carsPath + "/" + car.id, data, "PATCH") : change(carsPath, data)} />}
      {error && <p role="alert">{error}</p>}
    </>
  );
}

export default function GaragePage() {
  const { user, failed } = useSession();
  const router = useRouter();
  useEffect(() => { if (user === null) router.replace("/login"); }, [router, user]);
  return (
    <div className="garage-page">
      <header className="site-header">
        <div className="wrap flex h-full items-center justify-between">
          <Wordmark />
          <div className="flex items-center gap-4 text-sm">
            <Link href="/profile">Profile</Link>{user && <LogoutButton />}
          </div>
        </div>
      </header>
      <main className="wrap">
        {failed ? <div className="g-actions"><p role="alert">Couldn’t verify your session.</p>
          <button onClick={() => window.location.reload()}>Try again</button></div>
          : user ? <Garage key={user.username} /> : <p role="status">Checking your session…</p>}
      </main>
    </div>
  );
}
