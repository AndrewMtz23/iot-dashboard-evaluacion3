"use client";

import { useState } from "react";
import { Power, PowerOff, Zap, Download } from "lucide-react";

type Props = {
  deviceOnline: boolean;
};

export function ControlButtons({ deviceOnline }: Props) {
  const [commandStatus, setCommandStatus] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);

  async function executeCommand(action: string) {
    setIsProcessing(true);
    setCommandStatus(`Ejecutando: ${action.toUpperCase()}...`);

    try {
      const res = await fetch("/api/mqtt/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setCommandStatus(`ERROR: ${data.error ?? "No se pudo enviar el comando"}`);
        return;
      }

      setCommandStatus(`✓ ${action.toUpperCase()} ejecutado`);
      
      // Limpiar mensaje después de 3 segundos
      setTimeout(() => setCommandStatus(""), 3000);
    } catch (e: any) {
      setCommandStatus(`ERROR: ${e?.message ?? "Fallo de conexión"}`);
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleOTAUpdate() {
    const confirmed = window.confirm(
      "¿Confirmar actualización OTA?\n\nEl dispositivo se reiniciará automáticamente."
    );

    if (!confirmed) return;

    executeCommand("ota_update");
  }

  const commands = [
    {
      id: "led_on",
      label: "LED ON",
      icon: Power,
      variant: "primary" as const,
      action: () => executeCommand("led_on"),
    },
    {
      id: "led_off",
      label: "LED OFF",
      icon: PowerOff,
      variant: "secondary" as const,
      action: () => executeCommand("led_off"),
    },
    {
      id: "led_auto",
      label: "AUTO MODE",
      icon: Zap,
      variant: "secondary" as const,
      action: () => executeCommand("led_auto"),
    },
  ];

  return (
    <div className="section-spacing">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-mono uppercase tracking-wider text-primary">
            Panel de Control
          </h2>
          <p className="text-xs text-tertiary mt-0.5">
            Comandos remotos vía MQTT
          </p>
        </div>

        {/* Indicador de estado */}
        <div className="badge">
          <div
            className={`status-dot ${
              deviceOnline ? "status-active" : "status-inactive"
            }`}
          />
          <span className="text-secondary">
            {deviceOnline ? "ONLINE" : "OFFLINE"}
          </span>
        </div>
      </div>

      {/* Controles LED */}
      <div className="surface-card p-4">
        <div className="grid grid-cols-3 gap-3">
          {commands.map((cmd) => {
            const Icon = cmd.icon;
            return (
              <button
                key={cmd.id}
                onClick={cmd.action}
                disabled={!deviceOnline || isProcessing}
                className={`
                  ${cmd.variant === "primary" ? "btn-primary" : "btn-secondary"}
                  flex flex-col items-center gap-2 py-4
                  disabled:opacity-40 disabled:cursor-not-allowed
                  focus-ring
                `}
                aria-label={cmd.label}
              >
                <Icon className="w-5 h-5" strokeWidth={2} />
                <span className="text-[10px]">{cmd.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Botón OTA separado */}
      <div className="surface-card p-4 border-2 border-[rgb(var(--status-warning))]">
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <h3 className="text-xs font-mono uppercase tracking-wider text-primary flex items-center gap-2">
              <Download className="w-3.5 h-3.5" />
              Actualización OTA
            </h3>
            <p className="text-xs text-tertiary mt-1">
              Actualiza el firmware del dispositivo remotamente.
              El ESP32 se reiniciará automáticamente.
            </p>
          </div>

          <button
            onClick={handleOTAUpdate}
            disabled={!deviceOnline || isProcessing}
            className="
              shrink-0
              bg-[rgb(var(--status-warning))] text-[rgb(var(--surface-base))]
              px-4 py-2 text-xs font-mono uppercase tracking-wide
              border-2 border-[rgb(var(--status-warning))]
              transition-all duration-150
              hover:bg-transparent hover:text-[rgb(var(--status-warning))]
              disabled:opacity-40 disabled:cursor-not-allowed
              focus-ring
            "
            aria-label="Iniciar actualización OTA"
          >
            ACTUALIZAR
          </button>
        </div>
      </div>

      {/* Status de comandos */}
      {commandStatus && (
        <div
          className={`
            surface-overlay p-3 font-mono text-xs
            ${commandStatus.startsWith("ERROR") 
              ? "text-[rgb(var(--status-inactive))] border-l-2 border-[rgb(var(--status-inactive))]" 
              : "text-[rgb(var(--status-active))] border-l-2 border-[rgb(var(--status-active))]"
            }
            animate-fade-in
          `}
          role="status"
          aria-live="polite"
        >
          {commandStatus}
        </div>
      )}

      {/* Mensaje cuando está offline */}
      {!deviceOnline && !commandStatus && (
        <div className="surface-overlay p-3 text-xs text-tertiary font-mono border-l-2 border-[rgb(var(--divider))]">
          ⚠ Dispositivo desconectado. Los comandos están deshabilitados.
        </div>
      )}
    </div>
  );
}