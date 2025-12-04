"use client";

import { useEffect, useState } from "react";
import { AppearanceToggle } from "@/components/appearance-toggle";
import { ConfirmModal } from "@/components/confirm-modal";
import Image from "next/image";
import tetoImg from "@/public/tetooo.png";
import { Wifi, WifiOff, Power, PowerOff, Zap, Download, Clock, RefreshCw, Hash } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, } from "recharts";

const MAX_DATA_POINTS = 60;

type TelemetryDataPoint = {
  timestamp: number;
  timeLabel: string;
  motionCount: number;
  motionActive: boolean;
};

function formatTimestamp(ms: number): string {
  return new Intl.DateTimeFormat("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(ms));
}

export default function Dashboard() {
  const [deviceOnline, setDeviceOnline] = useState(false);
  const [motionActive, setMotionActive] = useState(false);
  const [motionCount, setMotionCount] = useState(0);
  const [ledState, setLedState] = useState(false);
  const [ledMode, setLedMode] = useState<string>("auto");
  const [telemetryData, setTelemetryData] = useState<TelemetryDataPoint[]>([]);
  const [commandStatus, setCommandStatus] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showOTAModal, setShowOTAModal] = useState(false);
  const [lastDataTimestamp, setLastDataTimestamp] = useState<number>(0);

  // Timeout de inactividad: si no recibe datos en 30s, marca como offline
  useEffect(() => {
    const INACTIVITY_TIMEOUT = 30000; // 30 segundos
    
    const checkInactivity = setInterval(() => {
      const now = Date.now();
      const timeSinceLastData = now - lastDataTimestamp;
      
      if (deviceOnline && timeSinceLastData > INACTIVITY_TIMEOUT) {
        console.warn("⚠️ No se han recibido datos en 30s. Marcando como OFFLINE...");
        setDeviceOnline(false);
      }
    }, 5000); // Verificar cada 5 segundos

    return () => clearInterval(checkInactivity);
  }, [deviceOnline, lastDataTimestamp]);

  useEffect(() => {
    console.log("🔌 Intentando conectar a SSE...");
    const eventSource = new EventSource("/api/mqtt/stream");

    eventSource.addEventListener("open", () => {
      console.log("✅ SSE conectado!");
    });

    eventSource.addEventListener("status", (e) => {
      const data = JSON.parse((e as MessageEvent).data);
      console.log("📊 Status:", data);
      setDeviceOnline(!!data.online);
      
      // Actualizar timestamp cuando se conecta
      if (data.online) {
        setLastDataTimestamp(Date.now());
      }
    });

    eventSource.addEventListener("telemetry", (e) => {
      const data = JSON.parse((e as MessageEvent).data);
      console.log("📡 Telemetría recibida:", data);

      // Actualizar timestamp de última recepción
      setLastDataTimestamp(Date.now());

      if (typeof data.motion === "boolean") setMotionActive(data.motion);
      if (typeof data.count === "number") setMotionCount(data.count);
      if (typeof data.led === "boolean") setLedState(data.led);
      if (typeof data.forced_led === "boolean") {
        setLedMode(data.forced_led ? "manual" : "auto");
      }

      const timestamp = data.timestamp || Date.now();
      const point: TelemetryDataPoint = {
        timestamp,
        timeLabel: formatTimestamp(timestamp),
        motionCount: data.count ?? motionCount,
        motionActive: data.motion ?? false,
      };

      setTelemetryData((prev) => {
        const updated = [...prev, point];
        return updated.length > MAX_DATA_POINTS
          ? updated.slice(updated.length - MAX_DATA_POINTS)
          : updated;
      });
    });

    eventSource.addEventListener("error", (e) => {
      console.error("❌ SSE Error:", e);
      setDeviceOnline(false);
    });

    return () => {
      console.log("🔌 Cerrando SSE...");
      eventSource.close();
    };
  }, []);

  async function executeCommand(action: string) {
    setIsProcessing(true);
    setCommandStatus(`Ejecutando ${action}...`);

    try {
      const res = await fetch("/api/mqtt/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setCommandStatus(`Error: ${data.error}`);
        return;
      }

      setCommandStatus(`✓ ${action} ejecutado`);
      setTimeout(() => setCommandStatus(""), 3000);
    } catch (e: any) {
      setCommandStatus(`Error: ${e?.message}`);
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleOTA() {
    executeCommand("ota_update");
  }

  const connectionQuality = deviceOnline ? Math.min(100, Math.floor((motionCount / 200) * 100) || 84) : 0;

  return (
    <div className="min-h-screen bg-[rgb(var(--color-background))] p-4 sm:p-6 lg:p-8">
      <div className="max-w-[1400px] mx-auto space-y-4 sm:space-y-6">
        
        {/* HEADER - Responsive stack en móvil */}
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-[rgb(var(--color-text-primary))]">
            Dashboard Evaluacion 3
          </h1>
          
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary flex items-center gap-2 text-xs sm:text-sm flex-1 sm:flex-initial justify-center"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button className="btn-primary flex items-center gap-2 text-xs sm:text-sm flex-1 sm:flex-initial justify-center">
              <Wifi className="w-4 h-4" />
              <span className="hidden sm:inline">Connection guide</span>
              <span className="sm:hidden">Connect</span>
            </button>
            <AppearanceToggle />
          </div>
        </header>

        {/* GRID SUPERIOR - 1 col móvil, 2 tablet, 4 desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          
          {/* Broker Name */}
          <div className="card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xs sm:text-sm font-semibold text-[rgb(var(--color-text-secondary))] mb-2 sm:mb-3">
                  Broker Name
                </h3>
                <p className="text-base sm:text-lg font-bold text-[rgb(var(--color-text-primary))] mb-1">
                  MQTT University
                </p>
                <p className="text-xs text-[rgb(var(--color-text-muted))]">
                  Run on MQTT Protocol
                </p>
              </div>

              <Image
                src={tetoImg}
                alt="Teto"
                width={64}
                height={64}
                className="shrink-0 rounded-2xl"
              />
            </div>
          </div>

          {/* Data Limit - Circular Progress - Más pequeño en móvil */}
          <div className="card">
            <div className="flex items-start justify-between mb-2 sm:mb-3">
              <h3 className="text-xs sm:text-sm font-semibold text-[rgb(var(--color-text-secondary))]">
                Data Limit
              </h3>
              <button className="text-[10px] sm:text-xs text-[rgb(var(--color-accent))] font-medium">
                Details →
              </button>
            </div>
            
            <div className="flex items-center justify-center py-2 sm:py-4">
              <div className="relative w-24 h-24 sm:w-32 sm:h-32">
                <svg className="w-full h-full -rotate-90">
                  {/* Círculo base - más visible en dark */}
                  <circle
                    cx="50%"
                    cy="50%"
                    r="45%"
                    stroke="rgb(var(--color-border))"
                    strokeWidth="8"
                    fill="none"
                    className="opacity-40 dark:opacity-60"
                  />
                  {/* Círculo de progreso con gradiente */}
                  <circle
                    cx="50%"
                    cy="50%"
                    r="45%"
                    stroke="url(#gradient-progress)"
                    strokeWidth="8"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 45}`}
                    strokeDashoffset={`${2 * Math.PI * 45 * (1 - connectionQuality / 100)}`}
                    className="transition-all duration-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.5)]"
                  />
                  <defs>
                    <linearGradient id="gradient-progress" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="rgb(var(--color-accent))" />
                      <stop offset="50%" stopColor="rgb(var(--color-secondary))" />
                      <stop offset="100%" stopColor="rgb(var(--color-primary))" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-2xl sm:text-3xl font-bold text-[rgb(var(--color-text-primary))]">
                    {connectionQuality}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Connected/Disabled Devices - Dinámico según estado */}
          <div className="card">
            <h3 className="text-xs sm:text-sm font-semibold text-[rgb(var(--color-text-secondary))] mb-3 sm:mb-4">
              {deviceOnline ? 'Connected Devices' : 'Disabled Devices'}
            </h3>
            <div className="space-y-2 sm:space-y-3">
              {deviceOnline ? (
                // Dispositivos conectados
                <>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[rgb(var(--color-success)/.1)] flex items-center justify-center shrink-0">
                      <Wifi className="w-3 h-3 sm:w-4 sm:h-4 text-[rgb(var(--color-success))]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[rgb(var(--color-text-primary))] truncate">
                        ESP32 Main
                      </p>
                      <p className="text-[10px] sm:text-xs text-[rgb(var(--color-success))]">
                        Online • Active
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[rgb(var(--color-success)/.1)] flex items-center justify-center shrink-0">
                      <Wifi className="w-3 h-3 sm:w-4 sm:h-4 text-[rgb(var(--color-success))]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[rgb(var(--color-text-primary))] truncate">
                        Sensor PIR
                      </p>
                      <p className="text-[10px] sm:text-xs text-[rgb(var(--color-success))]">
                        Detecting • {motionCount} events
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[rgb(var(--color-success)/.1)] flex items-center justify-center shrink-0">
                      <Wifi className="w-3 h-3 sm:w-4 sm:h-4 text-[rgb(var(--color-success))]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[rgb(var(--color-text-primary))] truncate">
                        LED Indicator
                      </p>
                      <p className="text-[10px] sm:text-xs text-[rgb(var(--color-success))]">
                        {ledState ? 'On' : 'Off'} • Mode: {ledMode}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                // Dispositivos desconectados
                <>
                  {["ESP32 Main", "Sensor PIR", "LED Indicator"].map((name, i) => (
                    <div key={i} className="flex items-center gap-2 sm:gap-3">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[rgb(var(--color-danger)/.1)] flex items-center justify-center shrink-0">
                        <WifiOff className="w-3 h-3 sm:w-4 sm:h-4 text-[rgb(var(--color-danger))]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-[rgb(var(--color-text-primary))] truncate">
                          {name}
                        </p>
                        <p className="text-[10px] sm:text-xs text-[rgb(var(--color-text-muted))]">
                          Disconnected
                        </p>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Sensor Information - Info útil del sistema */}
          <div className="card">
            <h3 className="text-xs sm:text-sm font-semibold text-[rgb(var(--color-text-secondary))] mb-3 sm:mb-4">
              Sensor Information
            </h3>
            <div className="space-y-2 sm:space-y-3">
              {/* Sensor PIR HC-SR501 */}
              <div className="pb-2 sm:pb-3 border-b border-[rgb(var(--color-border))]">
                <div className="flex items-start justify-between mb-1">
                  <p className="text-xs sm:text-sm font-medium text-[rgb(var(--color-text-primary))]">
                    Sensor PIR HC-SR501
                  </p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${deviceOnline ? 'bg-[rgb(var(--color-success)/.1)] text-[rgb(var(--color-success))]' : 'bg-[rgb(var(--color-danger)/.1)] text-[rgb(var(--color-danger))]'}`}>
                    {deviceOnline ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-[rgb(var(--color-text-muted))]">
                  GPIO 23 • Motion Detection
                </p>
              </div>

              {/* LED Indicator */}
              <div className="pb-2 sm:pb-3 border-b border-[rgb(var(--color-border))]">
                <div className="flex items-start justify-between mb-1">
                  <p className="text-xs sm:text-sm font-medium text-[rgb(var(--color-text-primary))]">
                    LED Indicator
                  </p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${ledState ? 'bg-[rgb(var(--color-info)/.1)] text-[rgb(var(--color-info))]' : 'bg-[rgb(var(--color-text-muted)/.1)] text-[rgb(var(--color-text-muted))]'}`}>
                    {ledState ? 'On' : 'Off'}
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-[rgb(var(--color-text-muted))]">
                  GPIO 2 • Status: {ledMode}
                </p>
              </div>

              {/* ESP32 DevKit */}
              <div className="pb-2 sm:pb-3 border-b border-[rgb(var(--color-border))] last:border-0">
                <div className="flex items-start justify-between mb-1">
                  <p className="text-xs sm:text-sm font-medium text-[rgb(var(--color-text-primary))]">
                    ESP32 DevKit v1
                  </p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${deviceOnline ? 'bg-[rgb(var(--color-success)/.1)] text-[rgb(var(--color-success))]' : 'bg-[rgb(var(--color-danger)/.1)] text-[rgb(var(--color-danger))]'}`}>
                    {deviceOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-[rgb(var(--color-text-muted))]">
                  MQTT • OTA Ready • v1.0.0
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* GRID INFERIOR - Stack en móvil, 3 columnas en desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          
          {/* Gráfica Grande - Altura adaptativa */}
          <div className="lg:col-span-2 card order-2 lg:order-1">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-2">
              <h3 className="text-base sm:text-lg font-bold text-[rgb(var(--color-text-primary))]">
                Received Data
              </h3>
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[rgb(var(--color-text-muted))]">
                <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Últimos {telemetryData.length} pts</span>
              </div>
            </div>

            {telemetryData.length === 0 ? (
              <div className="h-48 sm:h-64 flex items-center justify-center text-[rgb(var(--color-text-muted))] text-sm">
                Esperando datos del sensor...
              </div>
            ) : (
              <div className="h-48 sm:h-64 lg:h-72">
                <ResponsiveContainer>
                  <AreaChart data={telemetryData}>
                    <defs>
                      <linearGradient id="colorBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="rgb(var(--color-primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="rgb(var(--color-primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--color-border))" vertical={false} />
                    <XAxis 
                      dataKey="timeLabel" 
                      tick={{ fill: 'rgb(var(--color-text-muted))', fontSize: 10 }}
                      stroke="rgb(var(--color-border))"
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      tick={{ fill: 'rgb(var(--color-text-muted))', fontSize: 10 }}
                      stroke="rgb(var(--color-border))"
                      width={30}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        fontSize: '12px',
                        borderRadius: '8px',
                        border: '1px solid rgb(var(--color-border))'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="motionCount" 
                      stroke="rgb(var(--color-primary))" 
                      strokeWidth={2}
                      fill="url(#colorBlue)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Device Status - Primero en móvil */}
          <div className="card order-1 lg:order-2">
            <h3 className="text-base sm:text-lg font-bold text-[rgb(var(--color-text-primary))] mb-4 sm:mb-6">
              Device Status
            </h3>

            <div className="space-y-3 sm:space-y-4">
              {/* Connection */}
              <div className="p-3 sm:p-4 rounded-xl bg-[rgb(var(--color-background))]">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                    Connection
                  </span>
                  <span className={`badge text-xs ${deviceOnline ? 'badge-success' : 'badge-danger'}`}>
                    <div className={`status-dot ${deviceOnline ? 'status-online' : ''}`} />
                    {deviceOnline ? 'ONLINE' : 'OFFLINE'}
                  </span>
                </div>
              </div>

              {/* Motion Count */}
              <div className="p-3 sm:p-4 rounded-xl bg-[rgb(var(--color-background))]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[rgb(var(--color-primary)/.1)] flex items-center justify-center shrink-0">
                    <Hash className="w-4 h-4 sm:w-5 sm:h-5 text-[rgb(var(--color-primary))]" />
                  </div>
                  <div>
                    <p className="text-[10px] sm:text-xs text-[rgb(var(--color-text-muted))]">
                      Detections
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-[rgb(var(--color-text-primary))]">
                      {motionCount}
                    </p>
                  </div>
                </div>
              </div>

              {/* LED Control - Grid responsivo */}
              <div className="p-3 sm:p-4 rounded-xl bg-[rgb(var(--color-background))]">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-3 gap-1">
                  <span className="text-xs sm:text-sm font-medium">LED Control</span>
                  <span className="text-[10px] sm:text-xs text-[rgb(var(--color-text-muted))]">
                    Mode: {ledMode}
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => executeCommand("led_on")}
                    disabled={!deviceOnline || isProcessing}
                    className="p-2 sm:p-3 rounded-lg border-2 border-[rgb(var(--color-success))] text-[rgb(var(--color-success))] hover:bg-[rgb(var(--color-success)/.1)] disabled:opacity-40 text-[10px] sm:text-xs font-medium transition-all"
                  >
                    <Power className="w-3 h-3 sm:w-4 sm:h-4 mx-auto mb-1" />
                    ON
                  </button>
                  <button
                    onClick={() => executeCommand("led_off")}
                    disabled={!deviceOnline || isProcessing}
                    className="p-2 sm:p-3 rounded-lg border-2 border-[rgb(var(--color-danger))] text-[rgb(var(--color-danger))] hover:bg-[rgb(var(--color-danger)/.1)] disabled:opacity-40 text-[10px] sm:text-xs font-medium transition-all"
                  >
                    <PowerOff className="w-3 h-3 sm:w-4 sm:h-4 mx-auto mb-1" />
                    OFF
                  </button>
                  <button
                    onClick={() => executeCommand("led_auto")}
                    disabled={!deviceOnline || isProcessing}
                    className="p-2 sm:p-3 rounded-lg border-2 border-[rgb(var(--color-primary))] text-[rgb(var(--color-primary))] hover:bg-[rgb(var(--color-primary)/.1)] disabled:opacity-40 text-[10px] sm:text-xs font-medium transition-all"
                  >
                    <Zap className="w-3 h-3 sm:w-4 sm:h-4 mx-auto mb-1" />
                    AUTO
                  </button>
                </div>
              </div>

              {/* OTA */}
              <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-br from-[rgb(var(--color-warning)/.1)] to-[rgb(var(--color-accent)/.1)] border-2 border-[rgb(var(--color-warning))]">
                <button
                  onClick={() => setShowOTAModal(true)}
                  disabled={!deviceOnline || isProcessing}
                  className="w-full flex items-center justify-center gap-2 py-2 sm:py-3 px-4 bg-[rgb(var(--color-warning))] text-white rounded-lg text-xs sm:text-sm font-medium hover:shadow-lg disabled:opacity-40 transition-all"
                >
                  <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                  OTA Update
                </button>
              </div>

              {/* Command Status */}
              {commandStatus && (
                <div className={`p-2 sm:p-3 rounded-lg text-xs sm:text-sm ${commandStatus.startsWith('Error') ? 'bg-[rgb(var(--color-danger)/.1)] text-[rgb(var(--color-danger))]' : 'bg-[rgb(var(--color-success)/.1)] text-[rgb(var(--color-success))]'}`}>
                  {commandStatus}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal de confirmación OTA */}
        <ConfirmModal
          isOpen={showOTAModal}
          onClose={() => setShowOTAModal(false)}
          onConfirm={handleOTA}
          title="¿Iniciar OTA?"
          message="El ESP32 descargará el nuevo firmware y se reiniciará automáticamente. Este proceso puede tomar algunos minutos."
          confirmText="Iniciar"
          cancelText="Cancelar"
          isLoading={isProcessing}
        />

        {/* Footer - Responsivo */}
        <footer className="text-center py-3 sm:py-4 text-[10px] sm:text-xs text-[rgb(var(--color-text-muted))]">
          <p className="hidden sm:block">Matrícula: 2021301102 • Evaluación 2 • IDGS12</p>
          <p className="sm:hidden">2021301102 • IDGS12</p>
        </footer>
      </div>
    </div>
  );
}