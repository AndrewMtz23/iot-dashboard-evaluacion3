/**
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 📡 MQTT STREAM - Server-Sent Events (SSE)
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 
 * Este endpoint crea una conexión persistente con el cliente usando SSE
 * para enviar datos en tiempo real desde el broker MQTT.
 * 
 * FLUJO:
 * 1. Cliente abre conexión → GET /api/mqtt/stream
 * 2. Servidor se conecta al broker MQTT
 * 3. Se suscribe al topic de telemetría
 * 4. Cada mensaje MQTT se reenvía al cliente como evento SSE
 * 5. Heartbeat cada 30s mantiene conexión viva
 * 
 * EVENTOS SSE:
 * - status: Estado de conexión (online/offline)
 * - telemetry: Datos del sensor (motion, count, led)
 * - heartbeat: Ping cada 30s
 * - error: Errores de conexión
 * 
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import * as mqtt from "mqtt";
import fs from "node:fs";
import path from "node:path";
import { MQTT_CONFIG } from "@/lib/mqtt-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Encoder para convertir strings a Uint8Array para SSE
const encoder = new TextEncoder();

/**
 * Crea un mensaje SSE formateado correctamente
 * Formato: event: nombre\ndata: {"key":"value"}\n\n
 * 
 * @param event - Nombre del evento (status, telemetry, heartbeat, error)
 * @param data - Objeto con los datos a enviar
 * @returns Uint8Array codificado listo para enviar
 */
function createSSEMessage(event: string, data: any): Uint8Array {
  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  return encoder.encode(message);
}

/**
 * GET /api/mqtt/stream
 * 
 * Endpoint principal para streaming de telemetría en tiempo real.
 * Mantiene una conexión abierta y envía eventos SSE al cliente.
 * 
 * IMPORTANTE: No cerrar esta conexión manualmente, el navegador
 * la mantiene abierta automáticamente.
 */
export async function GET() {
  const stream = new ReadableStream({
    start(controller) {
      let client: mqtt.MqttClient | null = null;
      let heartbeatInterval: NodeJS.Timeout | null = null;

      // Configurar conexión MQTT
      const { host, port, protocol } = MQTT_CONFIG.broker;
      const { username, password } = MQTT_CONFIG.credentials;
      const { telemetry } = MQTT_CONFIG.topics;

      // Cargar certificado CA
      const caPath = path.join(process.cwd(), "certs", "emqxsl_ca.pem");
      const ca = fs.existsSync(caPath) ? fs.readFileSync(caPath) : undefined;

      const brokerUrl = `${protocol}://${host}:${port}`;

      try {
        // Conectar al broker MQTT
        client = mqtt.connect(brokerUrl, {
          username,
          password,
          ca,
          rejectUnauthorized: true,
          ...MQTT_CONFIG.options,
        });

        // Evento: Conectado
        client.on("connect", () => {
          console.log("[SSE] Conectado al broker MQTT");
          
          // Suscribirse al topic de telemetría
          client?.subscribe(telemetry, { qos: 1 }, (err) => {
            if (err) {
              console.error("[SSE] Error al suscribirse:", err);
              controller.enqueue(
                createSSEMessage("error", { message: "Error al suscribirse al topic" })
              );
              return;
            }

            console.log(`[SSE] Suscrito a: ${telemetry}`);
            controller.enqueue(
              createSSEMessage("status", { online: true, subscribed: telemetry })
            );
          });
        });

        // Evento: Mensaje recibido
        client.on("message", (topic, payload) => {
          try {
            const data = JSON.parse(payload.toString());
            console.log("[SSE] Mensaje recibido:", data);

            // Enviar datos al cliente
            controller.enqueue(
              createSSEMessage("telemetry", {
                ...data,
                timestamp: Date.now(),
                topic,
              })
            );
          } catch (err) {
            console.error("[SSE] Error al parsear mensaje:", err);
          }
        });

        // Evento: Error
        client.on("error", (err) => {
          console.error("[SSE] Error MQTT:", err);
          controller.enqueue(
            createSSEMessage("error", { message: err.message })
          );
        });

        // Evento: Desconectado
        client.on("close", () => {
          console.log("[SSE] Desconectado del broker");
          controller.enqueue(
            createSSEMessage("status", { online: false })
          );
        });

        // Heartbeat cada 30 segundos para mantener conexión viva
        heartbeatInterval = setInterval(() => {
          try {
            controller.enqueue(
              createSSEMessage("heartbeat", { timestamp: Date.now() })
            );
          } catch (err) {
            // Cliente desconectado, limpiar
            if (heartbeatInterval) clearInterval(heartbeatInterval);
          }
        }, 30000);

      } catch (err: any) {
        console.error("[SSE] Error al inicializar:", err);
        controller.enqueue(
          createSSEMessage("error", { message: err.message })
        );
      }

      // Cleanup cuando el cliente se desconecta
      return () => {
        console.log("[SSE] Cliente desconectado, limpiando...");
        if (heartbeatInterval) clearInterval(heartbeatInterval);
        if (client) {
          client.end(true);
        }
      };
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no", // Desactivar buffering en Nginx
    },
  });
}