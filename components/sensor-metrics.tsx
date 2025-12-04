"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export type TelemetryDataPoint = {
  timestamp: number;
  timeLabel: string;
  motionCount: number;
  motionActive: boolean;
};

type Props = {
  dataPoints: TelemetryDataPoint[];
  chartHeight?: number;
  maxPoints?: number;
};

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0].payload as TelemetryDataPoint;

  return (
    <div className="surface-card p-3 shadow-custom">
      <div className="space-y-1">
        <p className="text-xs text-secondary font-mono">{data.timeLabel}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-mono font-bold text-primary">
            {data.motionCount}
          </span>
          <span className="text-xs text-tertiary uppercase tracking-wide">
            detecciones
          </span>
        </div>
        {data.motionActive && (
          <div className="flex items-center gap-1.5 pt-1">
            <div className="w-1.5 h-1.5 bg-[rgb(var(--status-active))] animate-pulse" />
            <span className="text-xs text-[rgb(var(--status-active))] font-medium uppercase">
              Activo
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function SensorMetrics({ dataPoints, chartHeight = 240, maxPoints = 60 }: Props) {
  // Limitar puntos mostrados
  const displayData = dataPoints.slice(-maxPoints);
  
  // Si no hay datos
  if (displayData.length === 0) {
    return (
      <div 
        className="surface-overlay flex items-center justify-center"
        style={{ height: chartHeight }}
      >
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto border-2 border-[rgb(var(--divider))] flex items-center justify-center">
            <span className="text-tertiary text-2xl">📊</span>
          </div>
          <p className="text-sm text-secondary font-mono">
            Esperando datos del sensor...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="surface-overlay p-4"
      role="img"
      aria-label="Gráfica de telemetría del sensor de movimiento"
    >
      {/* Header con info */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[rgb(var(--divider))]">
        <div>
          <p className="text-xs text-tertiary uppercase tracking-wider font-mono">
            Historial de Detecciones
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-secondary font-mono">
            {displayData.length}/{maxPoints} pts
          </span>
        </div>
      </div>

      {/* Gráfica */}
      <div style={{ width: "100%", height: chartHeight }}>
        <ResponsiveContainer>
          <AreaChart 
            data={displayData} 
            margin={{ top: 10, right: 0, bottom: 0, left: -20 }}
          >
            <defs>
              <linearGradient id="motionGradient" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="rgb(var(--accent))"
                  stopOpacity={0.3}
                />
                <stop
                  offset="95%"
                  stopColor="rgb(var(--accent))"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="0"
              stroke="rgb(var(--divider))"
              vertical={false}
            />

            <XAxis
              dataKey="timeLabel"
              tick={{
                fill: "rgb(var(--content-tertiary))",
                fontSize: 10,
                fontFamily: "monospace",
              }}
              axisLine={{ stroke: "rgb(var(--divider))" }}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={40}
            />

            <YAxis
              tick={{
                fill: "rgb(var(--content-tertiary))",
                fontSize: 10,
                fontFamily: "monospace",
              }}
              axisLine={{ stroke: "rgb(var(--divider))" }}
              tickLine={false}
              width={40}
              allowDecimals={false}
            />

            <Tooltip content={<CustomTooltip />} cursor={{ stroke: "rgb(var(--accent))", strokeWidth: 1 }} />

            <Area
              type="monotone"
              dataKey="motionCount"
              stroke="rgb(var(--accent))"
              strokeWidth={2}
              fill="url(#motionGradient)"
              isAnimationActive={false}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}