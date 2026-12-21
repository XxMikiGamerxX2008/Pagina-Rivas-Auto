/**
 * Direct WhatsApp contact: no email API, no backend.
 */

export const WHATSAPP_NUMBER = "5493446349774";

export const DEFAULT_MESSAGE =
  "Hola! Quisiera recibir más información y el precio final de los vehículos que vi en la web de Rivas Auto.";

export function buildWhatsAppLink(message = DEFAULT_MESSAGE, phone = WHATSAPP_NUMBER) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Structured first message: the salon sees who is writing and which unit is
 * involved before anything else, and the sender can keep typing afterwards.
 */
export function consultMessage({ name = "", model = "", payment = "", paymentDetail = "" } = {}) {
  const clean = String(name).trim();
  if (!clean) return DEFAULT_MESSAGE;

  const interest = String(model ?? "").trim() || "el catálogo de Rivas Auto";
  const method = String(payment ?? "").trim();
  const detail = String(paymentDetail ?? "").trim();

  let message = `Hola, soy ${clean}, me interesa ${interest}`;
  if (method) {
    const methodLabel =
      method.toLowerCase() === "otros" ? `otros: ${detail || "a convenir"}` : method;
    message += `, puedo pagarlo mediante ${methodLabel}`;
  }

  // El detalle libre puede terminar en punto: no duplicar el cierre.
  return message.endsWith(".") ? message : `${message}.`;
}

export function vehicleMessage(model) {
  if (!model) return DEFAULT_MESSAGE;
  return `Hola, me interesa ${model}.`;
}
