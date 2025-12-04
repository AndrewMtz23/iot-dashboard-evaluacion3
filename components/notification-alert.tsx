"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellOff } from "lucide-react";

type Props = {
  motionDetected: boolean;
  soundEnabled?: boolean;
};

export function NotificationAlert({ motionDetected, soundEnabled = true }: Props) {
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [lastAlertTime, setLastAlertTime] = useState<number>(0);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const MIN_ALERT_INTERVAL = 2000; // Mínimo 2 segundos entre alertas

  function initAudio() {
    if (typeof window === "undefined" || audioCtxRef.current) return;
    
    try {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.warn("AudioContext no disponible");
    }
  }

  function playBeep() {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundEnabled) return;

    try {
      const now = Date.now();
      if (now - lastAlertTime < MIN_ALERT_INTERVAL) return;

      ctx.resume();

      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.frequency.value = 800;
      oscillator.type = "sine";

      const currentTime = ctx.currentTime;
      gainNode.gain.setValueAtTime(0.001, currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.3, currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.15);

      oscillator.start(currentTime);
      oscillator.stop(currentTime + 0.15);

      setLastAlertTime(now);
    } catch (e) {
      console.warn("Error al reproducir beep:", e);
    }
  }

  useEffect(() => {
    if (alertsEnabled && motionDetected) {
      playBeep();
    }
  }, [alertsEnabled, motionDetected]);

  function toggleAlerts() {
    const newState = !alertsEnabled;
    setAlertsEnabled(newState);
    
    if (newState) {
      initAudio();
    }
  }

  return (
    <button
      onClick={toggleAlerts}
      className={`
        inline-flex items-center gap-2 px-4 py-2
        border-2 transition-all duration-150
        text-xs font-mono uppercase tracking-wide
        focus-ring
        ${alertsEnabled
          ? "border-[rgb(var(--status-active))] bg-[rgb(var(--status-active))] text-[rgb(var(--surface-base))]"
          : "border-[rgb(var(--divider))] bg-transparent text-[rgb(var(--content-secondary))]"
        }
      `}
      aria-pressed={alertsEnabled}
      aria-label={alertsEnabled ? "Desactivar alertas sonoras" : "Activar alertas sonoras"}
      title={alertsEnabled ? "Click para desactivar" : "Click para activar"}
    >
      {alertsEnabled ? (
        <>
          <Bell className="w-4 h-4" strokeWidth={2} />
          <span>ALERTAS ON</span>
        </>
      ) : (
        <>
          <BellOff className="w-4 h-4" strokeWidth={2} />
          <span>ALERTAS OFF</span>
        </>
      )}
    </button>
  );
}