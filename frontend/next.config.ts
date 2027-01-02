import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import type { NextConfig } from "next";

// Read only the browser-facing setting from the shared development file.
if (!process.env.NEXT_PUBLIC_API_BASE_URL && existsSync("../.env")) {
  const settings = parseEnv(readFileSync("../.env", "utf8"));
  if (settings.NEXT_PUBLIC_API_BASE_URL) {
    process.env.NEXT_PUBLIC_API_BASE_URL = settings.NEXT_PUBLIC_API_BASE_URL;
  }
}

const config: NextConfig = {
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  devIndicators: false,
  poweredByHeader: false,
};

export default config;
