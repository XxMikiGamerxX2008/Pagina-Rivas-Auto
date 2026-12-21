/**
 * Páginas legales del sitio público.
 *
 * El rótulo es el mismo que anuncia el footer: así la pestaña, el `h1` y el
 * enlace del pie dicen lo mismo, y el slug técnico no se filtra a la interfaz
 * (`gestion` no debe leerse "Gestion", sin tilde y en mayúscula mecánica).
 */
export const LEGAL_PAGES = [
  { slug: "privacidad", label: "Política de privacidad" },
  { slug: "consumidores", label: "Defensa de las y los consumidores" },
  { slug: "aviso", label: "Aviso legal" },
  { slug: "gestion", label: "Política de gestión" },
  { slug: "promociones", label: "Promociones" },
  { slug: "prendario", label: "Prendario" },
];

export const LEGAL_SLUGS = LEGAL_PAGES.map((page) => page.slug);

/** Rótulo visible de una página legal; "Información" si el slug no existe. */
export function legalLabel(slug) {
  return LEGAL_PAGES.find((page) => page.slug === slug)?.label ?? "Información";
}
