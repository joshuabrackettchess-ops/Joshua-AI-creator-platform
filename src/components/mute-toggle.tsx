"use client";

import { useEffect, useState } from "react";
import { readMuted, setMuted } from "@/lib/audio";

export function MuteToggle() {
  const [muted, setMutedState] = useState(false);

  useEffect(() => {
    const next = readMuted();
    setMutedState(next);
    setMuted(next);
  }, []);

  return (
    <button
      className="ghost-btn"
      type="button"
      aria-pressed={muted}
      onClick={() => {
        const next = !muted;
        setMutedState(next);
        setMuted(next);
      }}
    >
      {muted ? "Sound off" : "Sound on"}
    </button>
  );
}
