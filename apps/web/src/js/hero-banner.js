/**
 * Banner grande inicial: una sola foto del salón (S27).
 *
 * El banner ya no rota: se muestra únicamente la foto nocturna del salón
 * (regla 19: la foto del salón se ve en la primera pantalla), servida en los
 * dos anchos del pipeline para que el celular no baje 1600 px de foto. Su
 * entrada es un fundido de opacidad que vive en CSS (`layout.css`), disparado
 * por la misma señal `data-load-veil="done"` que la aparición progresiva del
 * copy; no hay animación por JS.
 *
 * Sin diapositivas no hay flechas, puntos ni autoplay, y tampoco queda el zoom
 * lento de la foto: ese escalado era el que empujaba el ancho del documento en
 * el celular.
 *
 * No usa innerHTML: el nodo se crea con document.createElement y la URL es un
 * archivo propio de /img. Si el JS no carga, la sección conserva el fondo
 * estático del salón de `layout.css`.
 */
const PHOTO = {
  src: "/img/banner-eskina-noche-1600.webp",
  srcNarrow: "/img/banner-eskina-noche-800.webp",
  alt: "Frente iluminado del salón de Eskina de noche, con el logo de la marca sobre la entrada",
  caption: "Salón de exposición de noche",
};

export function initHeroBanner({ doc }) {
  const root = doc.querySelector(".showroom");
  const track = root?.querySelector(".showroom__track");
  // Una sola foto: si ya hay una en el DOM no se duplica.
  if (!root || !track || track.querySelector(".hero-banner__figure")) return null;

  const figure = doc.createElement("figure");
  figure.className = "hero-banner__figure";

  const img = doc.createElement("img");
  img.src = PHOTO.src;
  // Los dos anchos del pipeline: 800 px en celular, 1600 px de escritorio.
  img.srcset = `${PHOTO.srcNarrow} 800w, ${PHOTO.src} 1600w`;
  img.sizes = "100vw";
  img.alt = PHOTO.alt;
  // Es el LCP de la página: eager y con prioridad alta, nunca diferida.
  img.setAttribute("fetchpriority", "high");

  const caption = doc.createElement("figcaption");
  caption.textContent = PHOTO.caption;

  figure.append(img, caption);
  track.append(figure);

  // La foto es la misma imagen del fondo estático: cuando el nodo está en el
  // DOM el fondo se retira, así el fundido de opacidad corre solo y no sobre
  // una copia idéntica de sí mismo. Si la foto no llega a cargar, el fondo
  // estático queda como respaldo y el nodo vacío se retira.
  const markReady = () => root.classList.add("has-photo");
  if (img.complete && img.naturalWidth > 0) markReady();
  else img.addEventListener("load", markReady, { once: true });
  img.addEventListener("error", () => figure.remove(), { once: true });

  return { photo: img };
}
