import { AuthError } from "../../lib/api";
import type { Paint, VehicleAsset } from "./studio/types";
import type { Studio, Plate } from "./studio/plate";

export const identity = ["make", "model", "year", "generation", "engine", "fuel", "transmission"] as const;
export type Specs = Record<Exclude<typeof identity[number], "year">, string> & { year: number | null };
export const variantFields = ["make", "model", "generation", "year", "engine", "body_type", "trim", "fuel", "transmission", "drivetrain"] as const;
export type Variant = Specs & {
  id: number; code: string; image: string; source: string;
  body_type: string; trim: string; drivetrain: string;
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
