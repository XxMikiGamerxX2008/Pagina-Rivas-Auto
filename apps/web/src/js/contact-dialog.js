import { buildWhatsAppLink, consultMessage } from "./whatsapp.js";

const NAME_KEY = "eskina:contact-name";
const GENERAL_LABEL = "Consulta general";

function safeStorage(win) {
  try {
    return win.localStorage;
  } catch {
    return null;
  }
}

/**
 * Small centred dialog that asks for the visitor's name before opening
 * WhatsApp, so the salon receives the name and the vehicle up front.
 *
 * Triggered by any `[data-contact-whatsapp]` element. `data-vehicle` preselects
 * the unit (the detail page passes it); without it the visitor picks one.
 */
export function initContactDialog({ doc = document, win = window, storage = safeStorage(win), launch } = {}) {
  const dialog = doc.getElementById("contact-dialog");
  const form = doc.getElementById("contact-dialog-form");
  const nameField = doc.getElementById("contact-dialog-name");
  const modelField = doc.getElementById("contact-dialog-model");
  const paymentField = doc.getElementById("contact-dialog-payment");
  const paymentDetailField = doc.getElementById("contact-dialog-payment-detail-field");
  const paymentDetailInput = doc.getElementById("contact-dialog-payment-detail");
  const errorBox = doc.getElementById("contact-dialog-error");
  const cancelButton = doc.getElementById("contact-dialog-cancel");

  const inert = { open: () => {}, populate: () => {} };
  if (!dialog || !form || !nameField || !modelField) return inert;

  const openLink = launch ?? ((url) => win.open(url, "_blank", "noopener"));

  const readName = () => {
    try {
      return storage?.getItem(NAME_KEY) ?? "";
    } catch {
      return "";
    }
  };

  const rememberName = (name) => {
    try {
      storage?.setItem(NAME_KEY, name);
    } catch {
      /* private mode: the dialog still works, it just forgets. */
    }
  };

  const addOption = (name) => {
    if (!name) return;
    const exists = Array.from(modelField.options).some((option) => option.value === name);
    if (exists) return;
    modelField.add(new win.Option(name, name));
  };

  const populate = (names = []) => {
    const chosen = modelField.value;
    modelField.replaceChildren(new win.Option(GENERAL_LABEL, ""));
    for (const name of names) addOption(name);
    if (chosen) addOption(chosen);
    modelField.value = chosen ?? "";
  };

  const showError = (message) => {
    if (errorBox) errorBox.textContent = message;
    nameField.setAttribute("aria-invalid", message ? "true" : "false");
  };

  const syncPaymentDetail = () => {
    if (!paymentDetailField || !paymentField) return;
    const show = paymentField.value === "Otros";
    paymentDetailField.hidden = !show;
    if (show) paymentDetailInput?.focus();
  };

  const close = () => {
    modelField.disabled = false;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  };

  const open = ({ vehicle = "", lockVehicle = false } = {}) => {
    showError("");
    nameField.value = readName();

    if (vehicle) addOption(vehicle);
    modelField.value = vehicle ?? "";
    // En la ficha técnica el vehículo queda fijo: no se puede elegir otro.
    modelField.disabled = lockVehicle;

    if (paymentField) paymentField.value = "";
    if (paymentDetailInput) paymentDetailInput.value = "";
    syncPaymentDetail();

    if (typeof dialog.showModal !== "function") {
      openLink(buildWhatsAppLink(consultMessage({ name: readName(), model: vehicle })));
      return;
    }

    dialog.showModal();
    if (!nameField.value || modelField.disabled) nameField.focus();
    else modelField.focus();
  };

  cancelButton?.addEventListener("click", close);
  paymentField?.addEventListener("change", syncPaymentDetail);

  // Clicking the backdrop targets the dialog element itself.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });

  dialog.addEventListener("close", () => showError(""));

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = nameField.value.trim();
    if (!name) {
      showError("Escribí tu nombre para continuar.");
      nameField.focus();
      return;
    }

    const model = modelField.value;
    const payment = paymentField?.value ?? "";
    const paymentDetail = paymentDetailInput?.value.trim() ?? "";
    rememberName(name);
    showError("");
    openLink(buildWhatsAppLink(consultMessage({ name, model, payment, paymentDetail })));
    close();
  });

  doc.addEventListener("click", (event) => {
    const trigger = event.target.closest?.("[data-contact-whatsapp]");
    if (!trigger) return;
    event.preventDefault();
    open({
      vehicle: trigger.dataset.vehicle ?? "",
      lockVehicle: trigger.dataset.lockVehicle === "true",
    });
  });

  return { open, populate };
}
