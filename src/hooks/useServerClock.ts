"use client";

import { useEffect, useState } from "react";

export interface ServerClock {
  ready: boolean;
  /** Add this to Date.now() to approximate server time. */
  offsetMs: number;
  /** Best observed round-trip time of the timing request. */
  rttMs: number;
}

/**
 * NTP-style clock sync against our own /api/time endpoint. Takes a few samples
 * and keeps the one with the lowest round trip, which gives the tightest
 * estimate of the server clock (typically a few milliseconds over the network).
 */
export function useServerClock(samples = 3): ServerClock {
  const [state, setState] = useState<ServerClock>({ ready: false, offsetMs: 0, rttMs: 0 });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let best: { offset: number; rtt: number } | null = null;
      for (let i = 0; i < samples; i++) {
        try {
          const t0 = performance.now();
          const res = await fetch("/api/time", { cache: "no-store" });
          if (!res.ok) continue;
          const data = (await res.json()) as { t1?: number };
          const t2 = performance.now();
          if (typeof data.t1 !== "number") continue;
          const rtt = t2 - t0;
          // The server read its clock somewhere between send and receive;
          // assume the response was stamped at the midpoint.
          const localAtStamp = Date.now() - rtt / 2;
          const offset = data.t1 - localAtStamp;
          if (!best || rtt < best.rtt) best = { offset, rtt };
        } catch {
          // ignore this sample
        }
      }
      if (!cancelled && best) {
        setState({ ready: true, offsetMs: best.offset, rttMs: best.rtt });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [samples]);

  return state;
}
