import { describe, expect, it } from "vitest";
import {
  DEFAULT_MESSAGE,
  WHATSAPP_NUMBER,
  buildWhatsAppLink,
  consultMessage,
  vehicleMessage,
} from "../js/whatsapp.js";

describe("buildWhatsAppLink", () => {
  it("points at wa.me with the configured number", () => {
    expect(buildWhatsAppLink("hola")).toBe(`https://wa.me/${WHATSAPP_NUMBER}?text=hola`);
  });

  it("encodes spaces, accents and punctuation", () => {
    const link = buildWhatsAppLink("Hola! ¿Precio final?");
    expect(link).toBe(`https://wa.me/${WHATSAPP_NUMBER}?text=Hola!%20%C2%BFPrecio%20final%3F`);
  });

  it("falls back to the default message", () => {
    expect(buildWhatsAppLink()).toBe(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(DEFAULT_MESSAGE)}`);
  });

  it("accepts an explicit number", () => {
    expect(buildWhatsAppLink("hola", "123")).toBe("https://wa.me/123?text=hola");
  });
});

describe("vehicleMessage", () => {
  it("names the vehicle", () => {
    expect(vehicleMessage("Volkswagen Amarok")).toContain("Volkswagen Amarok");
  });

  it("uses the default message without a model", () => {
    expect(vehicleMessage("")).toBe(DEFAULT_MESSAGE);
    expect(vehicleMessage()).toBe(DEFAULT_MESSAGE);
  });
});

describe("consultMessage", () => {
  it("arma la frase con nombre, vehículo y medio de pago", () => {
    expect(
      consultMessage({ name: "Ana Pérez", model: "Ford Territory", payment: "Contado" }),
    ).toBe("Hola, soy Ana Pérez, me interesa Ford Territory, puedo pagarlo mediante Contado.");
  });

  it("incluye el detalle cuando el medio de pago es Otros", () => {
    const message = consultMessage({
      name: "Ana",
      model: "Ford Territory",
      payment: "Otros",
      paymentDetail: "Anticipo del 30% y 12 cuotas.",
    });

    expect(message).toBe(
      "Hola, soy Ana, me interesa Ford Territory, puedo pagarlo mediante otros: Anticipo del 30% y 12 cuotas.",
    );
  });

  it("omite el medio de pago cuando no se eligió", () => {
    expect(consultMessage({ name: "Ana", model: "Ford Territory" })).toBe(
      "Hola, soy Ana, me interesa Ford Territory.",
    );
  });

  it("usa el catálogo cuando no hay vehículo", () => {
    expect(consultMessage({ name: "Ana" })).toContain("me interesa el catálogo de Rivas Auto");
  });

  it("recorta el nombre", () => {
    expect(consultMessage({ name: "  Ana  " })).toBe(
      "Hola, soy Ana, me interesa el catálogo de Rivas Auto.",
    );
  });

  it("vuelve al mensaje por defecto sin un nombre usable", () => {
    expect(consultMessage({ name: "   " })).toBe(DEFAULT_MESSAGE);
    expect(consultMessage({})).toBe(DEFAULT_MESSAGE);
  });
});
