import { AuthError } from "../../lib/api";
import type { Paint, VehicleAsset } from "./studio/types";
import type { Studio, Plate } from "./studio/plate";

export const identity = ["make", "model", "year", "generation", "engine", "fuel", "transmission"] as const;
export type Specs = Record<Exclude<typeof identity[number], "year">, string> & { year: number | null };
export const variantFields = ["make", "model", "generation", "year", "engine", "trim", "body_type", "fuel", "transmission", "drivetrain"] as const;
export type Variant = Specs & {
  id: number; code: string; image: string; source: string;
  body_type: string; trim: string; drivetrain: string;
  studio_preview?: {image: string; mount?: [number,number][]; version?: string; revision?: string} | null;
  performance?: {
    source: string; power_hp?: number; torque_nm?: number; torque_lb_ft?: number;
    displacement_cc?: number; zero_to_100_kmh_s?: number; zero_to_60_mph_s?: number;
    top_speed_kmh?: number; weight_kg?: number;
    engine_kw?: number; motor_kw?: number; system_kw?: number; battery_kwh?: number;
    range_km?: number; range_cycle?: string; kwh_per_100_km?: number; ac_kw?: number; dc_kw?: number;
    connector?: string; length_mm?: number; width_mm?: number; height_mm?: number; wheelbase_mm?: number;
  } | null;
  asset: VehicleAsset | null;
  image_credit?: { author: string; source: string; license: string; license_url: string } | null;
};
export type Car = Specs & Plate & {
  studio: Studio | null;
  customization: (Paint & { asset_id: string }) | null;
  variant: Variant | null;
  photo: string | null;
  id: number;
  active: boolean;
  nickname: string;
  color: string;
  odometer_km: number | null;
};

export function nameOf(record: Specs & { variant?: Variant | null }) {
  const car = record.variant ?? record;
  return [car.year, car.make, car.model, record.variant?.trim].filter(Boolean).join(" ");
}

export function message(error: unknown) {
  if (error instanceof AuthError) {
    if (error.status === 401) window.location.replace("/login?expired=1");
    return Object.entries(error.errors).map(([field, messages]) =>
      (field === "non_field_errors" ? "" : field.replaceAll("_", " ") + " — ") + messages.join(" ")
    ).join(" ");
  }
  return "Couldn’t reach your garage. Check your connection and try again.";
}
