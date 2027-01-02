import { useEffect, useState } from "react";

// Whole seconds until the time given, or 0 when nothing is counting down
export const useSecondsLeft = (until: number | null): number => {
  const [, setTicks] = useState(0);

  useEffect(() => {
    if (until === null) return;
    const timer = window.setInterval(() => setTicks(ticks => ticks + 1), 250);
    return () => window.clearInterval(timer);
  }, [until]);

  return until === null
    ? 0
    : Math.max(0, Math.ceil((until - Date.now()) / 1000));
};
