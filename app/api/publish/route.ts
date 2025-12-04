/**
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 🎛️ MQTT PUBLISH - Publicación de Comandos
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 
 * Este endpoint permite enviar comandos al dispositivo ESP32 a través
 * del broker MQTT. Usa conexiones efímeras (se conecta, publica, cierra).
 * 
 * FLUJO:
 * 1. Cliente envía → POST /api/mqtt/publish con {"action": "led_on"}
 * 2. Servidor valida el comando
 * 3. Se conecta al broker MQTT
 * 4. Publica mensaje al topic de comandos
 * 5. Cierra conexión inmediatamente
 * 6. Retorna éxito/error al cliente
 * 
 * COMANDOS VÁLIDOS:
 * - led_on: Encender LED
 * - led_off: Apagar LED  
 * - led_auto: Modo automático (sensor controla LED)
 * - ota_update: Iniciar actualización OTA del firmware
 * 
 * SEGURIDAD:
 * - Lista blanca de comandos permitidos
 * - Validación de formato JSON
 * - Timeout de 12 segundos
 * - Sin reintentos automáticos
 * 
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import * as mqtt from "mqtt";
import fs from "node:fs";
import path from "node:path";
import { MQTT_CONFIG, isValidCommand } from "@/lib/mqtt-config";

export const runtime = "nodejs";

/**
 * Tipo esperado en el body de la petición
 * Ejemplo: { "action": "led_on" }
 */
type RequestBody = {
  action?: string;
};

/**
 * POST /api/mqtt/publish
 * 
 * Publica un comando al dispositivo ESP32 vía MQTT.
 * 
 * BODY: { "action": "led_on" | "led_off" | "led_auto" | "ota_update" }
 * 
 * RESPUESTAS:
 * - 200: Comando enviado exitosamente
 * - 400: Comando inválido o JSON malformado
 * - 500: Error de conexión MQTT
 * - 504: Timeout al conectar
 */
export async function POST(req: Request) {
  let body: RequestBody;

  // ━━━ PASO 1: Parsear y validar JSON ━━━
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { success: false, error: "Formato JSON inválido" },
      { status: 400 }
    );
  }

  const action = body.action?.trim();

  // ━━━ PASO 2: Validar que el comando esté permitido ━━━
  if (!action || !isValidCommand(action)) {
    return Response.json(
      { 
        success: false, 
        error: "Comando no permitido",
        allowedCommands: ['led_on', 'led_off', 'led_auto', 'ota_update']
      },
      { status: 400 }
    );
  }

  // ━━━ PASO 3: Obtener configuración MQTT ━━━
  const { host, port, protocol } = MQTT_CONFIG.broker;
  const { username, password } = MQTT_CONFIG.credentials;
  const { commands: commandsTopic } = MQTT_CONFIG.topics;

  // ━━━ PASO 4: Cargar certificado SSL/TLS ━━━
  const caPath = path.join(process.cwd(), "certs", "emqxsl_ca.pem");
  const ca = fs.existsSync(caPath) ? fs.readFileSync(caPath) : undefined;

  const brokerUrl = `${protocol}://${host}:${port}`;

  console.log(`[MQTT PUBLISH] Enviando comando: ${action} → ${commandsTopic}`);

  // ━━━ PASO 5: Conectar, publicar y cerrar (conexión efímera) ━━━
  return await new Promise<Response>((resolve) => {
    const client = mqtt.connect(brokerUrl, {
      username,
      password,
      ca,
      rejectUnauthorized: true,
      connectTimeout: 10000,
      reconnectPeriod: 0, // No reintentar
    });

    // Timeout de seguridad (12 segundos)
    const timeout = setTimeout(() => {
      try {
        client.end(true);
      } catch {}
      resolve(
        Response.json(
          { success: false, error: "Timeout al conectar con el broker" },
          { status: 504 }
        )
      );
    }, 12000);

    // ━━━ Evento: Conexión exitosa ━━━
    client.on("connect", () => {
      const payload = JSON.stringify({ action });

      // Publicar mensaje con QoS 1 (al menos una vez)
      client.publish(commandsTopic, payload, { qos: 1, retain: false }, (err) => {
        clearTimeout(timeout);
        try {
          client.end(true); // Cerrar conexión inmediatamente
        } catch {}

        if (err) {
          console.error("[MQTT PUBLISH] ✗ Error al publicar:", err);
          resolve(
            Response.json(
              { success: false, error: err.message },
              { status: 500 }
            )
          );
          return;
        }

        console.log(`[MQTT PUBLISH] ✓ Comando publicado exitosamente: ${action}`);
        resolve(
          Response.json({
            success: true,
            action,
            topic: commandsTopic,
            timestamp: new Date().toISOString(),
          })
        );
      });
    });

    // ━━━ Evento: Error de conexión ━━━
    client.on("error", (err) => {
      clearTimeout(timeout);
      try {
        client.end(true);
      } catch {}
      console.error("[MQTT PUBLISH] ✗ Error de conexión:", err);
      resolve(
        Response.json(
          { success: false, error: err.message },
          { status: 500 }
        )
      );
    });
  });
}