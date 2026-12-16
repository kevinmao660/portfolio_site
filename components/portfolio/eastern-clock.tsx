"use client";

import { useEffect, useState } from "react";

const format = () =>
  new Date().toLocaleTimeString("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  });

/** Live Eastern time for the footer. Empty on the server, filled in on mount. */
export function EasternClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const tick = () => setTime(format());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 15_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  return <span suppressHydrationWarning>{time}</span>;
}
