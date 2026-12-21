"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api";
const healthUrl = base.replace(/\/+$/, "") + "/health/";
const labels = {
  checking: "Checking API",
  online: "API online",
  offline: "API unavailable",
};

export default function ApiStatus() {
  const [status, setStatus] = useState<keyof typeof labels>("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let nextCheck: ReturnType<typeof setTimeout>;

    async function check() {
      const { signal } = controller;
      try {
        const response = await fetch(healthUrl, {
          cache: "no-store",
          signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
        });
        const data = response.ok && (await response.json());
        const healthy = data?.status === "ok" && data?.service === "GarageX API";
        if (!signal.aborted) setStatus(healthy ? "online" : "offline");
      } catch {
        if (!signal.aborted) setStatus("offline");
      }
      if (!signal.aborted) nextCheck = setTimeout(check, 30_000);
    }

    void check();
    return () => {
      controller.abort();
      clearTimeout(nextCheck);
    };
  }, [attempt]);

  return (
    <div className="api-status" data-status={status}>
      <span role="status">{labels[status]}</span>
      {status === "offline" && (
        <button
          type="button"
          aria-label="Retry API connection"
          onClick={() => {
            setStatus("checking");
            setAttempt((value) => value + 1);
          }}
        >
          <RefreshCw size={14} aria-hidden />
        </button>
      )}
    </div>
  );
}
