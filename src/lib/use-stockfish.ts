"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getStockfish } from "./engine";

export type EngineStatus = "idle" | "loading" | "ready" | "error";

export function useStockfish(autoStart = true) {
  const engine = getStockfish();
  const [status, setStatus] = useState<EngineStatus>(() =>
    engine.ready ? "ready" : "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const start = useCallback(async () => {
    if (engine.ready) {
      if (mounted.current) setStatus("ready");
      return;
    }

    if (mounted.current) {
      setStatus("loading");
      setError(null);
    }

    try {
      await engine.init();
      if (mounted.current) setStatus("ready");
    } catch (err) {
      if (!mounted.current) return;
      setStatus("error");
      setError(err instanceof Error ? err.message : "The engine failed to load.");
    }
  }, [engine]);

  useEffect(() => {
    mounted.current = true;

    if (engine.ready) {
      setStatus("ready");
    } else if (autoStart) {
      void start();
    }

    return () => {
      mounted.current = false;
      engine.cancel();
    };
  }, [autoStart, engine, start]);

  return {
    engine,
    status,
    error,
    start,
    isReady: status === "ready",
  };
}
