export const MQTT_CONFIG = {
  broker: {
    host: process.env.BROKER_HOST || 'localhost',
    port: parseInt(process.env.BROKER_PORT || '8883'),
    protocol: (process.env.BROKER_PROTOCOL || 'mqtts') as 'mqtts' | 'mqtt',
  },
  credentials: {
    username: process.env.BROKER_USERNAME || '',
    password: process.env.BROKER_PASSWORD || '',
  },
  topics: {
    telemetry: process.env.MQTT_TOPIC_TELEMETRY || '/device/telemetry',
    commands: process.env.MQTT_TOPIC_COMMANDS || '/device/commands',
  },
  options: {
    keepalive: 60,
    reconnectPeriod: 5000,
    connectTimeout: 30000,
    clean: true,
  },
} as const;

export const OTA_CONFIG = {
  apiUrl: process.env.OTA_API_URL || 'http://localhost:8080',
  endpoints: {
    version: '/api/firmware/version',
    download: '/api/firmware/download/actualizacion.bin',
  },
} as const;

// Comandos permitidos para enviar al dispositivo
export const ALLOWED_COMMANDS = [
  'led_on',
  'led_off',
  'led_auto',
  'ota_update',
] as const;

export type AllowedCommand = typeof ALLOWED_COMMANDS[number];

// Validar que un comando es válido
export function isValidCommand(cmd: string): cmd is AllowedCommand {
  return ALLOWED_COMMANDS.includes(cmd as AllowedCommand);
}