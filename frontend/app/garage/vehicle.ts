import { AuthError } from "../../lib/api";

export const identity = ["make", "model", "year", "generation", "engine", "fuel", "transmission"] as const;
export type Specs = Record<Exclude<typeof identity[number], "year">, string> & { year: number | null };
export type Variant = Specs & { id: number; image: string; source: string };
export type Car = Specs & {
  variant: Variant | null;
  photo: string | null;
  id: number;
  active: boolean;
  nickname: string;
  color: string;
  odometer_km: number | null;
  plate_country: string;
  plate_state: string;
  plate_text: string;
};

export function nameOf(record: Specs & { variant?: Variant | null }) {
  const car = record.variant ?? record;
  return [car.year, car.make, car.model].filter(Boolean).join(" ");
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
