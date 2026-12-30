import { useEffect, useMemo, useState } from "react";
import type { PublicEnvelope } from "@witch-hunt/shared";
import { formatCountdown, phaseEndsAtMs } from "../match/phase-utils.js";

const TICK_NEAR_MS = 2000;

export function usePhaseCountdown(publicState: PublicEnvelope | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const endsAt = useMemo(() => phaseEndsAtMs(publicState), [publicState]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== "visible" || endsAt === null) return;
      if (endsAt - Date.now() < TICK_NEAR_MS) {
        void fetch("/api/match/tick", { method: "POST" });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [endsAt]);

  if (endsAt === null) {
    return { visible: false as const, text: "" };
  }
  const left = endsAt - now;
  return {
    visible: true as const,
    text: left <= 0 ? "0:00" : formatCountdown(left),
  };
}