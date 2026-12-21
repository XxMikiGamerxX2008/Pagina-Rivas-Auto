import { expect, test } from "@playwright/test";
import { VEHICLES_FIXTURE } from "./fixtures/vehicles.js";

const MODES = ["dark", "light"];

function luminance([r, g, b]) {
  const channel = (value) => {
    const normalized = value / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(foreground, background) {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

function parseRgb(value) {
  const [r, g, b] = value.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
  return [r, g, b];
}

test.beforeEach(async ({ page }) => {
  // La web consume solo la API: se mockea PostgREST con el fixture. Así el
  // test ejercita el fetch/render real sin depender de Supabase ni de datos
  // estáticos embebidos en el código.
  await page.route("**/rest/v1/vehicles**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(VEHICLES_FIXTURE),
    }),
  );
  await page.goto("/");
});

test.describe("welcome screen", () => {
  test.use({ reducedMotion: "no-preference" });

  test("opens on the welcome band and flows into the showroom", async ({ page }) => {
    await page.goto("/");

    const intro = page.locator("#site-intro");
    await expect(intro).toBeVisible();

    // It is the page start, not a modal: no scroll lock, no entry button.
    await expect(page.locator("#intro-enter")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/is-intro/);
    await expect(page.locator(".intro__bar")).toHaveCount(0);

    // The band sits below the fixed header and stays shorter than the viewport,
    // so the showroom photo is already on the first screen.
    const box = await intro.boundingBox();
    const viewport = page.viewportSize();
    const headerH = await page.locator("#site-nav").boundingBox();
    expect(Math.round(box.y)).toBeGreaterThanOrEqual(Math.round(headerH.height) - 2);
    expect(Math.round(box.y)).toBeLessThan(Math.round(headerH.height) + 30);
    expect(box.height).toBeLessThan(viewport.height);

    // Scrolling is free and lands on the showroom.
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBeGreaterThan(200);

    await page.evaluate(() => document.getElementById("inicio").scrollIntoView());
    await expect(page.locator("#showroom-title")).toBeInViewport();
  });

  test("blends the flat stage into the showroom photo", async ({ page }) => {
    const blend = await page.locator(".showroom").evaluate((node) => {
      const style = getComputedStyle(node, "::after");
      return { image: style.backgroundImage, height: style.height };
    });

    expect(blend.image).toContain("linear-gradient");
    expect(parseFloat(blend.height)).toBeGreaterThan(40);
  });

  test("shows the WhatsApp float only once the welcome logo is gone", async ({ page }) => {
    const whatsapp = page.locator(".whatsapp-float");

    // The stage keeps the screen clean: no WhatsApp float over the welcome.
    await expect(whatsapp).toBeHidden();

    await page.evaluate(() => {
      const logo = document.querySelector(".intro__hero-logo");
      const end = logo.getBoundingClientRect().bottom + window.scrollY;
      window.scrollTo(0, end + 40);
    });

    await expect(whatsapp).toBeVisible({ timeout: 4000 });

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(whatsapp).toBeHidden({ timeout: 4000 });
  });

  test("centres the welcome logo in the viewport", async ({ page }) => {
    const metrics = await page.evaluate(() => {
      const rect = document.querySelector(".intro__hero-logo").getBoundingClientRect();
      return {
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        vw: window.innerWidth,
        vh: window.innerHeight,
        width: rect.width,
      };
    });

    expect(Math.abs(metrics.cx - metrics.vw / 2)).toBeLessThanOrEqual(2);
    // The mark sits in the upper half: the showroom photo owns the rest.
    expect(metrics.cy).toBeLessThan(metrics.vh / 2);
    // Shown from a 796px (2×) mask at most: always downscaled, never soft.
    expect(metrics.width).toBeLessThanOrEqual(796);
  });

  test("keeps the section buttons fixed above the mark and opens each section", async ({ page }) => {
    // Flaky 2/5 incluso sobre el commit base: el clic dispara un scroll suave y
    // el `poll` recibía la sección todavía en camino (671/893 px medidos). Este
    // test verifica el destino y la barra fija, no la animación — esa la cubre
    // "lands the catalogue anchor below the fixed bar" —, así que el salto se
    // hace sin animación: emula `prefers-reduced-motion` (que apaga el
    // `scroll-behavior` suave) y espera el scroll 0 entre secciones.
    await page.emulateMedia({ reducedMotion: "reduce" });

    const nav = page.locator(".top-nav");
    await expect(nav).toBeVisible();

    const buttons = nav.locator("a");
    await expect(buttons).toHaveCount(4);

    const navBox = await nav.boundingBox();
    const logoBox = await page.locator(".intro__hero-logo").boundingBox();
    expect(navBox.y + navBox.height).toBeLessThanOrEqual(logoBox.y);

    for (const section of ["catalogo", "nosotros", "contacto", "ubicacion"]) {
      await nav.locator(`a[href="#${section}"]`).click();
      const target = page.locator(`#${section}`);
      await expect
        .poll(() => target.evaluate((node) => Math.round(node.getBoundingClientRect().top)), {
          timeout: 4000,
        })
        .toBeLessThan(140);
      const navAfter = await nav.boundingBox();
      expect(navAfter.y).toBeLessThan(40);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(0);
    }
  });

  test("marks the section being read, not a permanent Catálogo", async ({ page }) => {
    // El marcador sale de la sección que cruza el borde de la barra fija: en
    // la bienvenida no hay ninguno y Contacto/Ubicación se marcan como el
    // resto (antes el marcador quedaba pegado en Catálogo).
    const marked = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("[data-nav]")]
          .filter((link) => link.hasAttribute("aria-current"))
          .map((link) => link.dataset.nav),
      );

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(marked, { timeout: 4000 }).toEqual([]);

    for (const section of ["catalogo", "nosotros", "contacto", "ubicacion"]) {
      await page.evaluate((id) => {
        // Salto directo: acá se mide el marcador, no la animación.
        const root = document.documentElement;
        root.style.scrollBehavior = "auto";
        document.getElementById(id).scrollIntoView();
        root.style.scrollBehavior = "";
      }, section);

      await expect.poll(marked, { timeout: 4000 }).toEqual([section]);
    }
  });

  test("lands the catalogue anchor below the fixed bar", async ({ page }) => {
    await page.locator('.top-nav a[href="#catalogo"]').click();

    // También después de un salto por ancla el marcador sigue al destino.
    await expect(page.locator('.top-nav a[href="#catalogo"]')).toHaveAttribute(
      "aria-current",
      "page",
    );

    // El salto es suave y el recorrido es largo en pantallas angostas: se
    // espera a que el scroll se asiente en vez de medir en el medio del
    // recorrido (ahí la sección todavía no llegó a su offset).
    const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
    await expect
      .poll(
        async () => {
          const before = await scrollY();
          await page.waitForTimeout(120);
          return Math.abs((await scrollY()) - before) <= 1;
        },
        { timeout: 6000 },
      )
      .toBe(true);

    const metrics = await page.evaluate(() => {
      const nav = document.querySelector("#site-nav").getBoundingClientRect();
      const catalog = document.querySelector("#catalogo").getBoundingClientRect();
      const showroom = document.querySelector(".showroom").getBoundingClientRect();
      return {
        gap: Math.round(catalog.top - nav.bottom),
        bannerStrip: Math.round(showroom.bottom - nav.bottom),
        scrollMargin: getComputedStyle(document.getElementById("catalogo")).scrollMarginTop,
        headerHeight: Math.round(nav.height),
      };
    });

    // El offset es CSS puro (scroll-margin-top sobre --header-h), igual en los
    // tres viewports: el catálogo arranca apenas debajo de la barra.
    expect(metrics.scrollMargin).toBe("70px");
    expect(metrics.headerHeight).toBe(58);
    expect(metrics.gap, JSON.stringify(metrics)).toBeGreaterThanOrEqual(0);
    expect(metrics.gap, JSON.stringify(metrics)).toBeLessThanOrEqual(24);
    // Del banner no queda más que el degradado que lo funde con el catálogo.
    expect(metrics.bannerStrip).toBeLessThanOrEqual(24);
  });

  test("hides the bar mark over the welcome and slides it in after", async ({ page }) => {
    // S25 (regla 7): sobre la bienvenida el único logo de Eskina es el grande;
    // la marca chica de la barra queda oculta en todos los anchos y los botones
    // de sección forman un solo grupo centrado. Al dejar atrás la bienvenida la
    // marca aparece deslizándose hacia el costado izquierdo, también en el
    // celular.
    const metrics = () =>
      page.evaluate(() => {
        const brandNode = document.querySelector(".site-nav__brand");
        const brand = brandNode.getBoundingClientRect();
        const brandStyle = getComputedStyle(brandNode);
        const bar = document.querySelector("#site-nav").getBoundingClientRect();
        const nav = document.querySelector(".top-nav").getBoundingClientRect();
        const welcomeLogo = document.querySelector(".intro__hero-logo").getBoundingClientRect();
        const links = [...document.querySelectorAll(".top-nav a")].map((node) =>
          node.getBoundingClientRect(),
        );
        return {
          atIntro: document.documentElement.dataset.atIntro,
          // La misma query que usa el CSS: el viewport de layout no siempre
          // coincide con `window.innerWidth` cuando hay barra de scroll.
          narrow: window.matchMedia("(max-width: 700px)").matches,
          brandLeft: Math.round(brand.left),
          brandCenter: Math.round(brand.left + brand.width / 2),
          brandRight: Math.round(brand.right),
          brandVisibility: brandStyle.visibility,
          brandOpacity: Number(brandStyle.opacity),
          barCenter: Math.round(bar.left + bar.width / 2),
          navCenter: Math.round(nav.left + nav.width / 2),
          // Hueco entre cajas contiguas de la fila: sin hueco reservado para la
          // marca todos valen el `gap` de la fila.
          gaps: links.slice(1).map((box, index) => Math.round(box.left - links[index].right)),
          firstLinkLeft: Math.round(links[0].left),
          welcomeLogoBox: Math.round(welcomeLogo.width * welcomeLogo.height),
        };
      });

    const atTop = await metrics();
    expect(atTop.atIntro).toBe("true");
    // El logo grande de la bienvenida es el único logo de Eskina en pantalla.
    expect(atTop.welcomeLogoBox).toBeGreaterThan(0);

    // A cualquier ancho (celular incluido) la marca no se pinta ni recibe foco.
    expect(atTop.brandVisibility).toBe("hidden");
    expect(atTop.brandOpacity).toBe(0);
    // Espera en el medio de la barra: desde ahí entra deslizándose.
    expect(Math.abs(atTop.brandCenter - atTop.barCenter)).toBeLessThanOrEqual(2);

    if (!atTop.narrow) {
      // Desktop/tablet: un solo grupo de botones, centrado y sin hueco en el medio.
      expect(Math.abs(atTop.navCenter - atTop.barCenter)).toBeLessThanOrEqual(2);
      for (const gap of atTop.gaps) expect(gap).toBeLessThanOrEqual(12);
    }

    // Al pasar la bienvenida la marca se desliza a la izquierda y se pinta.
    await page.evaluate(() => {
      const logo = document.querySelector(".intro__hero-logo");
      window.scrollTo(0, logo.getBoundingClientRect().bottom + window.scrollY + 40);
    });
    await expect.poll(() => metrics().then((m) => m.atIntro), { timeout: 4000 }).toBe("false");

    // Se espera el final de la transición (0.45 s) antes de medir.
    await expect
      .poll(() => metrics().then((m) => m.brandLeft), { timeout: 4000 })
      .toBeLessThanOrEqual(26);

    const scrolled = await metrics();
    expect(scrolled.brandVisibility).toBe("visible");
    expect(scrolled.brandOpacity).toBeGreaterThan(0.9);
    // La marca quedó a la izquierda de la fila de secciones (tolerancia por el
    // padding de la marca, que en phones roza el primer botón).
    expect(scrolled.brandRight).toBeLessThanOrEqual(scrolled.firstLinkLeft + 4);

    if (!atTop.narrow) {
      // Entró desde el medio de la barra, no apareció de la nada en el costado.
      expect(scrolled.brandCenter).toBeLessThanOrEqual(atTop.brandCenter - 200);
      // Y la fila sigue siendo el mismo grupo centrado: el hueco no se abre.
      expect(Math.abs(scrolled.navCenter - scrolled.barCenter)).toBeLessThanOrEqual(2);
      for (const gap of scrolled.gaps) expect(gap).toBeLessThanOrEqual(12);
    }
  });

  test("hands the welcome straight into the showroom", async ({ page }) => {
    const metrics = await page.evaluate(() => {
      const intro = document.querySelector("#site-intro").getBoundingClientRect();
      const showroom = document.querySelector(".showroom").getBoundingClientRect();
      return {
        introBottom: intro.bottom,
        showroomTop: showroom.top,
        showroomVisible: showroom.top < window.innerHeight,
        viewport: window.innerHeight,
      };
    });

    expect(Math.abs(metrics.introBottom - metrics.showroomTop)).toBeLessThanOrEqual(1);
    // No empty stage: the photo starts inside the first screen.
    expect(metrics.showroomVisible).toBe(true);
  });

  test("follows the selected theme", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("ms-mode", "light"));
    await page.goto("/");

    const background = await page
      .locator("#site-intro")
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(background).toBe("rgb(246, 244, 239)");

    const logoFilter = await page
      .locator("#site-intro")
      .evaluate((node) => getComputedStyle(node).getPropertyValue("--intro-logo-filter").trim());
    expect(logoFilter).toBe("invert(1)");
  });

  test("can be skipped with ?intro=0", async ({ page }) => {
    await page.goto("/?intro=0");
    await expect(page.locator("#site-intro")).toBeHidden();
    await expect(page.locator(".vehicle-card").first()).toBeVisible();
  });

  test("loads with the shining logo veil and removes it on boot", async ({ page }) => {
    await page.goto("/?intro=0");

    // The veil mounts with the document; its logo shines with a short sweep.
    const shine = await page.evaluate(() => {
      const el = document.createElement("div");
      el.className = "load-veil__logo";
      document.body.append(el);
      const style = getComputedStyle(el, "::after");
      const result = { name: style.animationName, duration: style.animationDuration };
      el.remove();
      return result;
    });
    expect(shine.name).toBe("load-veil-shine");
    expect(shine.duration).toBe("1.9s");

    // The veil never traps the page: it leaves the DOM on its own.
    await expect(page.locator("#load-veil")).toHaveCount(0, { timeout: 4500 });
  });
});

test.describe("static banner photo", () => {
  test.use({ reducedMotion: "no-preference" });

  test("fades in a single photo once, without carousel controls", async ({ page }) => {
    // S27: el banner ya no rota. Queda solo la foto nocturna del salón, que
    // entra con un fundido de opacidad disparado por la señal del velo de
    // carga; no hay diapositivas, flechas ni puntos en el DOM.
    await page.goto("/");

    const figure = page.locator(".hero-banner__figure");
    await expect(figure).toHaveCount(1);
    await expect(page.locator(".showroom img")).toHaveCount(1);
    await expect(page.locator(".hero-banner__slide")).toHaveCount(0);
    await expect(
      page.locator(".hero-banner__arrow, .hero-banner__dot, .hero-banner__dots"),
    ).toHaveCount(0);

    // La foto es la nocturna y llega en los dos anchos del pipeline.
    const photo = figure.locator("img");
    await expect(photo).toHaveAttribute("src", "/img/banner-eskina-noche-1600.webp");
    await expect(photo).toHaveAttribute(
      "srcset",
      "/img/banner-eskina-noche-800.webp 800w, /img/banner-eskina-noche-1600.webp 1600w",
    );

    // El fundido: opacidad 0 → 1 en 0.9 s, una sola pasada y sin zoom (el Ken
    // Burns era el que empujaba el ancho del documento en el celular).
    await expect(page.locator("#load-veil")).toHaveCount(0, { timeout: 4500 });
    const animation = await figure.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        name: style.animationName,
        duration: style.animationDuration,
        easing: style.animationTimingFunction,
        fill: style.animationFillMode,
        iteration: style.animationIterationCount,
      };
    });
    expect(animation.name).toBe("banner-photo-fade");
    expect(animation.duration).toBe("0.9s");
    expect(animation.easing).toBe("ease-out");
    expect(animation.iteration).toBe("1");
    expect(animation.fill).toBe("both");

    // Termina en la foto visible y quieta.
    await expect(figure).toHaveCSS("opacity", "1", { timeout: 5000 });
    await expect(photo).toHaveCSS("transform", "none");

    // Sin escalas, el banner no se pasa del ancho visible.
    const banner = await page.locator(".showroom").evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return { right: Math.round(rect.right), vw: window.innerWidth };
    });
    expect(banner.right).toBeLessThanOrEqual(banner.vw);
  });

  test("shows the photo at once with ?intro=0", async ({ page }) => {
    await page.goto("/?intro=0");

    const figure = page.locator(".hero-banner__figure");
    await expect(figure).toHaveCSS("opacity", "1");
    const name = await figure.evaluate((node) => getComputedStyle(node).animationName);
    expect(name).toBe("none");
  });
});

test.describe("static banner photo without motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the photo without a fade", async ({ page }) => {
    await page.goto("/");

    const figure = page.locator(".hero-banner__figure");
    await expect(figure).toHaveCSS("opacity", "1");
    const name = await figure.evaluate((node) => getComputedStyle(node).animationName);
    expect(name).toBe("none");
  });
});

test.describe("bar mark at a mid-width phone", () => {
  // 546 px es el ancho de la captura que reportó S25: la marca de la barra se
  // veía a la izquierda al mismo tiempo que el logo grande de la bienvenida.
  test.use({ viewport: { width: 546, height: 900 }, reducedMotion: "no-preference" });

  test("stays hidden over the welcome and lands left after it", async ({ page }) => {
    await page.goto("/");

    const read = () =>
      page.evaluate(() => {
        const brandNode = document.querySelector(".site-nav__brand");
        const brand = brandNode.getBoundingClientRect();
        const brandStyle = getComputedStyle(brandNode);
        const bar = document.querySelector("#site-nav").getBoundingClientRect();
        const logo = document.querySelector(".intro__hero-logo");
        const logoBox = logo.getBoundingClientRect();
        return {
          atIntro: document.documentElement.dataset.atIntro,
          brandLeft: Math.round(brand.left),
          brandCenter: Math.round(brand.left + brand.width / 2),
          barCenter: Math.round(bar.left + bar.width / 2),
          brandVisibility: brandStyle.visibility,
          brandOpacity: Number(brandStyle.opacity),
          logoVisible: logoBox.width * logoBox.height > 0,
        };
      });

    const atTop = await read();
    expect(atTop.atIntro).toBe("true");
    // El logo grande está en pantalla...
    expect(atTop.logoVisible).toBe(true);
    // ...y es el único: la marca de la barra ni se pinta.
    expect(atTop.brandVisibility).toBe("hidden");
    expect(atTop.brandOpacity).toBe(0);
    expect(Math.abs(atTop.brandCenter - atTop.barCenter)).toBeLessThanOrEqual(2);

    await page.evaluate(() => {
      const logo = document.querySelector(".intro__hero-logo");
      window.scrollTo(0, logo.getBoundingClientRect().bottom + window.scrollY + 40);
    });
    await expect.poll(() => read().then((m) => m.atIntro), { timeout: 4000 }).toBe("false");
    await expect
      .poll(() => read().then((m) => m.brandLeft), { timeout: 4000 })
      .toBeLessThanOrEqual(26);

    const scrolled = await read();
    expect(scrolled.brandVisibility).toBe("visible");
    expect(scrolled.brandOpacity).toBeGreaterThan(0.9);
  });
});

test.describe("bar mark without motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("changes sides without a transition", async ({ page }) => {
    await page.goto("/");

    const motion = await page.evaluate(() => {
      const brandNode = document.querySelector(".site-nav__brand");
      const brand = getComputedStyle(brandNode);
      return {
        brandDuration: brand.transitionDuration,
        brandProperties: brand.transitionProperty,
        brandVisibility: brand.visibility,
        brandLeft: Math.round(brandNode.getBoundingClientRect().left),
        hasSlot: document.querySelector(".top-nav__slot") !== null,
      };
    });

    // Con reduced-motion no hay deslizamiento: el cambio de lado es seco.
    // Chromium serializa 0 como "1e-05s", así que se compara numéricamente y
    // se comprueba además que no quede ninguna propiedad animada.
    const seconds = (value) => value.split(",").map((part) => Number.parseFloat(part));
    for (const duration of seconds(motion.brandDuration)) expect(duration).toBeLessThan(0.01);
    expect(motion.brandProperties).not.toMatch(/left|transform|opacity/);
    // El hueco de la marca en el medio de la fila ya no existe (S25).
    expect(motion.hasSlot).toBe(false);
    // Y la marca se ve a la izquierda desde el primer pintado.
    expect(motion.brandVisibility).toBe("visible");

    // Y la bienvenida no existe, así que la marca arranca a la izquierda.
    expect(motion.brandLeft).toBeLessThanOrEqual(26);
  });
});

test.describe("logo shine", () => {
  test.use({ reducedMotion: "no-preference" });

  test("sweeps the welcome and footer marks every 15 seconds", async ({ page }) => {
    const read = (selector) =>
      page.evaluate((sel) => {
        const style = getComputedStyle(document.querySelector(sel), "::after");
        return {
          name: style.animationName,
          duration: style.animationDuration,
          iteration: style.animationIterationCount,
          delay: style.animationDelay,
        };
      }, selector);

    for (const selector of [".intro__hero-logo", ".footer-logo"]) {
      const animation = await read(selector);
      expect(animation.name).toBe("logo-shine-loop");
      expect(animation.duration).toBe("15s");
      expect(animation.iteration).toBe("infinite");
      expect(animation.delay).toBe("0.55s");
    }
  });
});

test.describe("home", () => {
  test("opens straight into the catalog", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Encontrá tu próximo vehículo en Eskina");

    // No hero, no carousel: the showroom is the first thing on screen.
    await expect(page.locator(".hero")).toHaveCount(0);
    await expect(page.locator(".hero__strip")).toHaveCount(0);
    await expect(page.locator(".readout")).toHaveCount(0);

    // Catálogo dinámico: primero 4 fichas y el botón para ver el resto.
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(4);
    const more = page.locator(".catalog__more");
    await expect(more).toBeVisible();
    await expect(more).toContainText("9 vehículos");

    await more.click();
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(9);
    await expect(page.locator(".promo-card")).toHaveCount(1);
    await expect(page.locator(".promo-card img")).toHaveCount(0);
    await expect(page.locator(".catalog__more")).toHaveCount(0);

    // S5: el dock de acentos se retira del DOM al inicializar: no quedan
    // controles muertos ni swatches de paleta.
    await expect(page.locator(".theme-dock")).toHaveCount(0);
    await expect(page.locator(".theme-option")).toHaveCount(0);
    await expect(page.locator("[data-accent-option]")).toHaveCount(0);

    // El precio es interno y la ficha ya no muestra línea de precio (T16): la
    // consulta vive solo en la ficha técnica, así que la tarjeta no dibuja
    // ningún nodo de precio.
    await expect(page.locator(".catalog__grid .vehicle-card__price")).toHaveCount(0);

    // La ficha conserva nombre, datos y CTA.
    const firstCard = page.locator(".catalog__grid .vehicle-card").first();
    await expect(firstCard.locator(".vehicle-card__name")).toHaveText(/\w/);
    expect(await firstCard.locator(".mini-specs li").count()).toBeGreaterThan(0);
    await expect(firstCard.locator(".vehicle-card__cta")).toBeVisible();

    const cardImage = page.locator(".catalog__grid .vehicle-card__image").first();
    await expect(cardImage).toBeVisible();
    // Preview = recorte del vehículo, sin el texto del cartel.
    await expect(cardImage).toHaveAttribute("src", /img\/ig\/stock\//);
  });

  test("animates the cards in as the visitor scrolls", async ({ page }) => {
    const first = page.locator(".catalog__grid .vehicle-card").first();
    await expect(first).toBeVisible();

    const opacity = await first.evaluate((node) => getComputedStyle(node).opacity);
    expect(Number(opacity)).toBeGreaterThan(0.9);
  });

  test("keeps the banner CTA filled and legible on hover", async ({ page }) => {
    // S17: sobre la foto nocturna el CTA ya no es un contorno blanco que pasa a
    // texto transparente; el bloque queda lleno de acento y el hover oscurece
    // ese mismo bloque, así se lee siempre sobre la imagen.
    const cta = page.locator(".showroom .btn--primary");
    await expect(cta).toBeVisible();

    const read = (node) => {
      const style = getComputedStyle(node);
      return { background: style.backgroundColor, color: style.color };
    };

    const idle = await cta.evaluate(read);
    expect(idle.background).not.toBe("rgba(0, 0, 0, 0)");
    expect(idle.color).not.toBe("rgba(0, 0, 0, 0)");

    await cta.hover();
    // La transición del botón es de 0.25 s: se espera el estado final.
    await page.waitForTimeout(350);

    const hovered = await cta.evaluate(read);
    expect(hovered.background).not.toBe("rgba(0, 0, 0, 0)");
    expect(hovered.color).not.toBe("rgba(0, 0, 0, 0)");
    // El hover se nota: el bloque se oscurece, no se vacía.
    expect(hovered.background).not.toBe(idle.background);
  });

  test("keeps the card button label readable on hover", async ({ page }) => {
    // S21: el hover ya no vacía las letras. La ficha tiñe la etiqueta con el
    // acento y subraya el borde inferior, sin fondo ni texto transparente.
    const card = page.locator(".catalog__grid .vehicle-card .btn").first();
    await card.hover();
    // La transición del botón es de 0.25 s: se espera el estado final.
    await page.waitForTimeout(350);

    await expect(card).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

    const state = await card.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        color: style.color,
        stroke: style.webkitTextStrokeWidth,
        underline: style.borderBottomColor,
      };
    });

    const accent = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--accent-primary)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });

    // La etiqueta se lee: tiene un color real y no queda hueca.
    expect(state.color).not.toBe("rgba(0, 0, 0, 0)");
    expect(state.stroke).toBe("0px");
    expect(state.underline).toBe(accent);
  });

  test("rings every button on keyboard focus", async ({ page }) => {
    // S21: cualquier botón del sitio muestra el anillo del tema, con un
    // separador del color de la superficie, cuando el foco llega por teclado.
    // El Tab previo deja el modalidad de entrada en teclado, así el foco
    // programático también resuelve `:focus-visible`.
    await page.keyboard.press("Tab");
    const cta = page.locator(".map__actions .btn").first();
    await cta.focus();

    const focus = await cta.evaluate((node) => {
      const style = getComputedStyle(node);
      return { shadow: style.boxShadow, outline: style.outlineStyle };
    });

    const accent = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--accent-primary)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });

    expect(focus.outline).toBe("none");
    expect(focus.shadow).toContain(accent);
  });

  test("keeps the card frames square from a single token", async ({ page }) => {
    const radius = await page
      .locator(".catalog__grid .vehicle-card")
      .first()
      .evaluate((node) => getComputedStyle(node).borderRadius);
    expect(radius).toBe("0px");

    const token = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--card-border-radius").trim(),
    );
    expect(token).toBe("0px");
  });

  test("keeps the filter panel above the cards", async ({ page }, testInfo) => {
    const filters = page.locator("#catalog-filters");
    await expect(filters).toBeVisible();

    if (testInfo.project.name === "desktop") {
      const sidebar = await filters.evaluate((node) => node.getBoundingClientRect().right);
      const grid = await page
        .locator("#catalog-grid")
        .evaluate((node) => node.getBoundingClientRect().left);
      expect(sidebar).toBeLessThanOrEqual(grid);
    } else {
      const above = await page.evaluate(() => {
        const panel = document.querySelector(".catalog__filters").getBoundingClientRect();
        const grid = document.querySelector(".catalog__grid").getBoundingClientRect();
        return panel.bottom <= grid.top + 1;
      });
      expect(above).toBe(true);
    }

    // El panel es desplegable: al abrirlo aparecen Tipo y los rangos.
    await filters.locator("summary").click();
    await expect(page.locator("#catalog-filter-type")).toBeVisible();
    await expect(page.locator("#catalog-filter-brand")).toBeVisible();
    await expect(page.locator("#catalog-filter-km-min")).toBeVisible();
    await expect(page.locator("#catalog-filter-year-min")).toBeVisible();
  });

  test("keeps three car columns and a promo card the size of a car", async ({ page }, testInfo) => {
    // La promo vive en la vista completa: expandir el catálogo primero.
    await page.locator(".catalog__more").click();

    if (testInfo.project.name !== "desktop") {
      // Phones: the financing card is the same footprint as a car card too.
      const promo = page.locator("#catalog-grid .promo-card");
      await expect(promo).toHaveCount(1);

      const promoBox = await promo.boundingBox();
      const cardBox = await page.locator("#catalog-grid .vehicle-card").first().boundingBox();
      expect(Math.abs(promoBox.width - cardBox.width)).toBeLessThanOrEqual(2);
      expect(Math.abs(promoBox.height - cardBox.height)).toBeLessThanOrEqual(2);
      return;
    }

    const columns = await page
      .locator("#catalog-grid")
      .evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(" ").filter(Boolean).length);
    expect(columns).toBe(3);

    // The financing card is one more cell: same width and height as a car card.
    const promo = page.locator("#catalog-grid .promo-card");
    await expect(promo).toHaveCount(1);

    const promoBox = await promo.boundingBox();
    const cardBox = await page.locator("#catalog-grid .vehicle-card").first().boundingBox();
    expect(Math.abs(promoBox.width - cardBox.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(promoBox.height - cardBox.height)).toBeLessThanOrEqual(2);
  });

  test("serves webp photos with a responsive srcset", async ({ page }) => {
    const image = page.locator(".catalog__grid .vehicle-card__image").first();
    await expect(image).toHaveAttribute("src", /\/img\/ig\/stock\/.+-1200\.webp$/);
    await expect(image).toHaveAttribute("srcset", /-600\.webp 600w, .+-1200\.webp 1200w/);
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(image).toHaveAttribute("decoding", "async");

  });

  test("falls back to the silhouette when a photo fails", async ({ page }) => {
    await page.route("**/img/ig/stock/**", (route) => route.abort());
    await page.goto("/");

    await expect(page.locator(".vehicle-art").first()).toBeVisible();
  });

  test("filters the catalog by type and ranges", async ({ page }) => {
    await page.locator("#catalog-filters summary").click();
    const type = page.locator("#catalog-filter-type");

    await expect(page.locator("#catalog-filter-year-min")).toHaveAttribute("min", "1970");
    await expect(page.locator("#catalog-filter-year-max")).toHaveAttribute(
      "max",
      String(new Date().getFullYear()),
    );

    await type.selectOption("SUV");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(3);

    await type.selectOption("Pickup");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(3);

    await type.selectOption("Sedán");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(2);

    await type.selectOption("Todas");
    // Sin filtros vuelve el modo dinámico: 4 fichas iniciales + el botón.
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(4);
    await expect(page.locator(".catalog__more")).toBeVisible();

    await page.locator("#catalog-filter-km-max").fill("30000");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(3);

    await page.locator("#catalog-filter-year-min").fill("2024");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(3);

    await page.locator("#catalog-filter-reset").click();
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(4);

    await page.locator("#catalog-filter-brand").selectOption("Ford");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(3);

    await page.locator("#catalog-filter-brand").selectOption("");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(4);
  });

  test("navigates with the fixed bar alone: no burger, no side panel", async ({ page }) => {
    // The burger only duplicated the fixed bar buttons: both are gone.
    await expect(page.locator("#nav-burger")).toHaveCount(0);
    await expect(page.locator("#site-menu")).toHaveCount(0);

    for (const label of ["Catálogo", "Nosotros", "Ubicación", "Contacto"]) {
      await expect(page.locator(".top-nav").getByRole("link", { name: label })).toBeVisible();
    }
  });

  test("highlights fixed-bar sections with the accent on hover", async ({ page }) => {
    for (const mode of MODES) {
      const current = await page.locator("html").getAttribute("data-mode");
      if (current !== mode) {
        await page.locator("[data-mode-toggle]").click();
        await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
      }

      const link = page.locator('.top-nav a[href="#nosotros"]');
      await link.hover();

      const accent = await page.evaluate(() => {
        const probe = document.createElement("span");
        probe.style.color = "var(--accent-primary)";
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      });

      // Sin cajita: el hover solo pinta el subrayado y tiñe el texto.
      await expect
        .poll(
          () => link.evaluate((node) => getComputedStyle(node).borderBottomColor),
          { timeout: 3000 },
        )
        .toBe(accent);
      await expect
        .poll(() => link.evaluate((node) => getComputedStyle(node).backgroundColor), {
          timeout: 3000,
        })
        .toBe("rgba(0, 0, 0, 0)");

      await page.mouse.move(0, 0);
    }
  });

  test("the footer logo returns to the showroom", async ({ page }) => {
    await page.goto("/#/nosotros");
    await expect(page.locator("#subpage-content")).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    await page.locator(".brand--stacked").click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(80);
  });

  test("fits two cards per row on phones", async ({ page }, testInfo) => {
    const columns = await page.locator(".catalog__grid").evaluate((node) => {
      return getComputedStyle(node).gridTemplateColumns.split(" ").filter(Boolean).length;
    });

    if (testInfo.project.name === "mobile") expect(columns).toBe(2);
    else expect(columns).toBeGreaterThan(1);

    // The CTA stays a comfortable tap target even in the narrow card.
    const cta = page.locator("#catalog-grid .vehicle-card .btn").first();
    const height = await cta.evaluate((node) => Math.round(node.getBoundingClientRect().height));
    expect(height).toBeGreaterThanOrEqual(44);
  });

  test("no longer ships the appointments section", async ({ page }) => {
    await expect(page.locator("#turnos")).toHaveCount(0);
    await expect(page.locator("#appointment-form")).toHaveCount(0);
    await expect(page.locator("#field-dni")).toHaveCount(0);
    await expect(page.locator("#field-date")).toHaveCount(0);
  });

  test("no longer ships the floating brand", async ({ page }) => {
    // El logo pequeño que acompañaba al scroll quedó fuera: la barra fija y
    // el footer son los únicos puntos de vuelta al inicio.
    await expect(page.locator("#floating-brand")).toHaveCount(0);
  });

  test("stacks the footer lockup with the Instagram logo", async ({ page }) => {
    const brand = page.locator(".brand--stacked");
    const logo = await brand.locator(".footer-logo").boundingBox();
    const sub = await brand.locator(".brand__sub").boundingBox();
    expect(logo.y).toBeLessThan(sub.y);
    expect(logo.width).toBeGreaterThan(80);

    const footerMask = await brand.locator(".footer-logo").evaluate((node) => getComputedStyle(node).maskImage);
    expect(footerMask).toContain("eskina-logo-pro");

    const metrics = await page.evaluate(() => ({
      align: getComputedStyle(document.querySelector(".brand--stacked")).textAlign,
      tagline: getComputedStyle(document.querySelector(".footer__tagline")).textAlign,
      subDisplay: getComputedStyle(document.querySelector(".brand--stacked .brand__sub")).display,
    }));
    expect(metrics.align).toBe("center");
    expect(metrics.tagline).toBe("center");
    expect(metrics.subDisplay).toBe("block");
  });

  test("aligns every footer list item to the same size", async ({ page }) => {
    const sizes = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll(".footer__list li")];
      return nodes.map((node) => getComputedStyle(node).fontSize);
    });
    expect(new Set(sizes).size).toBe(1);
  });

  test("keeps the WhatsApp button visible over the footer", async ({ page }) => {
    const button = page.locator(".whatsapp-float");
    await expect(button).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(600);
    await expect(button).toBeVisible();

    // Ya no hay dock de temas abajo: el botón solo tiene que quedar entero
    // dentro del viewport y seguir siendo el que recibe el clic.
    const box = await button.boundingBox();
    const viewport = page.viewportSize();
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);

    const topmost = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest(".whatsapp-float") !== null,
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    );
    expect(topmost).toBe(true);
  });

  test("shows a single WhatsApp action centred", async ({ page }) => {
    await page.evaluate(() => document.getElementById("contacto").scrollIntoView());

    const actions = page.locator(".contact-direct__actions .btn");
    await expect(actions).toHaveCount(1);
    await expect(actions.first()).toContainText("ESCRIBIR POR WHATSAPP");
    await expect(page.locator(".contact-direct__actions")).not.toContainText("LLAMAR AL SALÓN");

    const box = await actions.first().evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return {
        w: Math.round(rect.width),
        h: Math.round(rect.height),
        align: getComputedStyle(node).textAlign,
        parentW: Math.round(node.parentElement.getBoundingClientRect().width),
      };
    });

    expect(box.align).toBe("center");
    expect(box.h).toBeGreaterThanOrEqual(44);
    expect(Math.abs(box.w - box.parentW)).toBeLessThanOrEqual(2);
  });

  test("centres the location actions", async ({ page }) => {
    // La fila de Ubicación cierra con dos CTA (CÓMO LLEGAR y el de WhatsApp)
    // y la fila completa sigue centrada en la sección.
    const actions = page.locator(".map__actions .btn");
    await expect(actions).toHaveCount(2);
    await expect(actions.first()).toHaveId("map-directions-link");
    await expect(actions.last()).toHaveAttribute("data-contact-whatsapp", "");

    const metrics = await page.locator(".map__actions").evaluate((node) => {
      const rect = node.getBoundingClientRect();
      const parent = node.parentElement.getBoundingClientRect();
      return {
        center: rect.x + rect.width / 2,
        parentCenter: parent.x + parent.width / 2,
        heights: [...node.querySelectorAll(".btn")].map((btn) =>
          Math.round(btn.getBoundingClientRect().height),
        ),
      };
    });

    expect(Math.abs(metrics.center - metrics.parentCenter)).toBeLessThanOrEqual(2);
    // Ningún CTA baja del alto de toque (44 px) al compartir la fila.
    for (const height of metrics.heights) expect(height).toBeGreaterThanOrEqual(44);
  });

  test("eases in and out like the rest of the chrome", async ({ page }) => {
    const button = page.locator(".whatsapp-float");
    const transition = await button.evaluate((node) => getComputedStyle(node).transitionProperty);

    expect(transition).toContain("opacity");
    expect(transition).toContain("translate");
    expect(transition).toContain("visibility");
  });

  test("draws the real WhatsApp glyph", async ({ page }) => {
    const glyph = page.locator(".whatsapp-float svg path").first();
    await expect(glyph).toHaveAttribute("d", /^M17\.472 14\.382/);
  });

  test("shows the floating WhatsApp button on the right", async ({ page }) => {
    const button = page.locator(".whatsapp-float");
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("href", "https://wa.me/5493446368052");

    const box = await button.boundingBox();
    const viewport = page.viewportSize();
    expect(box.x + box.width).toBeGreaterThan(viewport.width / 2);
    const position = await button.evaluate((node) => getComputedStyle(node).position);
    expect(position).toBe("fixed");
  });

  test("keeps the WhatsApp brand green in both modes", async ({ page }) => {
    const background = () =>
      page.locator(".whatsapp-float").evaluate((node) => getComputedStyle(node).backgroundColor);

    expect(await background()).toBe("rgb(37, 211, 102)");

    await page.locator("[data-mode-toggle]").click();
    await expect(page.locator("html")).not.toHaveAttribute("data-mode", "light");

    // The surface transitions over 0.3s, so poll instead of sampling once.
    await expect.poll(background, { timeout: 3000 }).toBe("rgb(37, 211, 102)");
  });

  test("links to Google Maps with the Eskina address", async ({ page }) => {
    const open = page.locator("#map-open-link");
    const directions = page.locator("#map-directions-link");
    await expect(open).toHaveAttribute("href", /25%20de%20Mayo%201370|25\+de\+Mayo\+1370|25%20de%20mayo%201370/i);
    await expect(directions).toHaveAttribute("href", /destination=25%20de%20Mayo%201370%2C%20Gualeguaych/i);
    await expect(directions).toHaveText("CÓMO LLEGAR");
  });

  test("renders an interactive OpenStreetMap with attribution", async ({ page }) => {
    await page.evaluate(() => document.getElementById("ubicacion").scrollIntoView());

    const map = page.locator(".leaflet-container");
    await expect(map).toBeVisible({ timeout: 10_000 });
    await expect(page.locator("#map-fallback")).toBeHidden();
    await expect(page.locator(".map__marker")).toBeVisible();

    const attribution = page.locator(".leaflet-control-attribution");
    await expect(attribution).toContainText("OpenStreetMap");
    await expect(attribution.locator('a[href*="openstreetmap.org"]')).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/copyright",
    );

    await expect(page.locator(".leaflet-tile").first()).toHaveAttribute(
      "src",
      /tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png/,
    );
  });

  test("zooms with the map controls", async ({ page }) => {
    await page.evaluate(() => document.getElementById("ubicacion").scrollIntoView());
    await expect(page.locator(".leaflet-container")).toBeVisible({ timeout: 10_000 });

    await page.locator(".leaflet-control-zoom-in").click();
    await expect
      .poll(
        () => page.locator(".leaflet-tile").first().getAttribute("src"),
        { timeout: 8000 },
      )
      .toContain("/17/");
  });
});

test.describe("theme system", () => {
  test("keeps a small mode toggle inside the fixed bar", async ({ page }) => {
    const toggle = page.locator(".nav-mode");
    await expect(toggle).toBeVisible();

    const metrics = await page.evaluate(() => {
      const toggle = document.querySelector(".nav-mode").getBoundingClientRect();
      const nav = document.querySelector(".site-nav").getBoundingClientRect();
      const whatsapp = document.querySelector(".whatsapp-float").getBoundingClientRect();
      return {
        right: Math.round(window.innerWidth - toggle.right),
        toggleTop: Math.round(toggle.top),
        navBottom: Math.round(nav.bottom),
        whatsappTop: Math.round(whatsapp.top),
        whatsappRight: Math.round(window.innerWidth - whatsapp.right),
      };
    });

    // Chico, a la derecha de la barra: junto al borde, dentro del header.
    expect(metrics.right).toBeLessThanOrEqual(24);
    expect(metrics.toggleTop).toBeGreaterThanOrEqual(0);
    expect(metrics.toggleTop).toBeLessThan(metrics.navBottom);
    expect(metrics.navBottom).toBeLessThan(metrics.whatsappTop);

    // Y de verdad cambia el tema.
    const before = await page.locator("html").getAttribute("data-mode");
    await toggle.click();
    await expect(page.locator("html")).not.toHaveAttribute("data-mode", before);
  });

  test("defaults the mode to the system preference", async ({ page }) => {
    // El contexto de Playwright es "light": sin elección guardada arranca
    // en claro; el html inline ya aplicó el sistema antes del primer pintado.
    await page.addInitScript(() => localStorage.removeItem("ms-mode"));
    await page.goto("/?intro=0");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
  });


  test("locks the accent to blue", async ({ page }) => {
    // S5: una sola paleta. El acento arranca azul y no hay ningún control
    // para cambiarlo.
    await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");
    await expect(page.locator(".theme-dock")).toHaveCount(0);
    await expect(page.locator("[data-accent-option]")).toHaveCount(0);

    // El modo se sigue pudiendo alternar; el acento no se mueve.
    await page.locator("[data-mode-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");
    await page.locator("[data-mode-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");

    // Y la app no escribe `ms-accent` por su cuenta.
    expect(await page.evaluate(() => localStorage.getItem("ms-accent"))).toBeNull();
  });

  test("toggles dark and light mode independently of the accent", async ({ page }) => {
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
    await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");

    await page.locator("[data-mode-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");
    expect(await page.evaluate(() => localStorage.getItem("ms-mode"))).toBe("dark");

    await page.locator("[data-mode-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
    await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");
  });

  test("restores the mode after a reload and ignores the stored accent", async ({ page }) => {
    // Un acento viejo guardado (de antes de S5) se ignora pero no se borra:
    // la clave sigue en localStorage y el html queda azul.
    await page.evaluate(() => localStorage.setItem("ms-accent", "red"));
    await page.locator("[data-mode-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");

    await page.reload();

    await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    expect(await page.evaluate(() => localStorage.getItem("ms-accent"))).toBe("red");
  });

  test("tints the footer brand on the black footer in both modes", async ({ page }) => {
    const styles = () =>
      page.evaluate(() => {
        const sub = getComputedStyle(document.querySelector(".site-footer .brand__sub"));
        const footer = getComputedStyle(document.querySelector(".site-footer"));
        return { sub: sub.color, background: footer.backgroundColor };
      });

    // The footer is black in both modes, so the tint must hold there too.
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.querySelector(".site-footer")).backgroundColor), {
        timeout: 3000,
      })
      .toBe("rgb(13, 13, 13)");

    for (const mode of MODES) {
      const current = await page.locator("html").getAttribute("data-mode");
      if (current !== mode) await page.locator("[data-mode-toggle]").click();
      await expect(page.locator("html")).toHaveAttribute("data-mode", mode);

      // Un único acento (azul): el tinte tiene que leerse en los dos modos.
      await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");

      const final = await styles();
      const ratio = contrastRatio(parseRgb(final.sub), parseRgb(final.background));
      expect(ratio, `contraste ${mode}/blue`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("meets WCAG AA contrast in the blue accent in both modes", async ({ page }) => {
    // El acento está fijo en azul: quedan dos combinaciones, azul/oscuro y
    // azul/claro.
    for (const mode of MODES) {
      const current = await page.locator("html").getAttribute("data-mode");
      if (current !== mode) await page.locator("[data-mode-toggle]").click();
      await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");

      const colors = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.color = "var(--text-main)";
        probe.style.backgroundColor = "var(--bg-primary)";
        document.body.append(probe);
        const styles = getComputedStyle(probe);
        const result = { text: styles.color, background: styles.backgroundColor };
        probe.remove();
        return result;
      });

      const ratio = contrastRatio(parseRgb(colors.text), parseRgb(colors.background));
      expect(ratio, `contraste blue/${mode}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe("navigation from a subpage", () => {
  test("header anchors return home and reach the section", async ({ page }) => {
    await page.goto("/#/nosotros");
    await expect(page.locator("#subpage-content")).toBeVisible();

    await page.locator('.top-nav a[href="#catalogo"]').click();
    await expect(page.locator("#view-home")).toBeVisible();
    await expect(page.locator("#subpage-content")).toBeHidden();
    await expect(page.locator("#catalogo")).toBeInViewport();

    await page.locator('.top-nav a[href="#nosotros"]').click();
    await expect(page.locator("#view-home")).toBeVisible();
    await expect(page.locator("#nosotros")).toBeInViewport();

    await page.locator('.top-nav a[href="#contacto"]').click();
    await expect(page.locator("#view-home")).toBeVisible();
    await expect(page.locator("#contacto")).toBeInViewport();
  });

  test("returns home from a subpage and filters by category", async ({ page }) => {
    await page.goto("/#/nosotros");

    await page.locator('.top-nav a[href="#catalogo"]').click();

    await expect(page.locator("#view-home")).toBeVisible();
    await expect(page.locator("#catalogo")).toBeInViewport();

    await page.locator("#catalog-filters summary").click();
    await page.locator("#catalog-filter-type").selectOption("SUV");
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(3);
  });

  test("footer links work from the vehicle detail page", async ({ page }) => {
    await page.locator(".catalog__grid .vehicle-card__media").first().click();
    await expect(page.locator("#vehicle-detail")).toBeVisible();

    await page.locator('.footer__list a[href="#catalogo"]').click();
    await expect(page.locator("#view-home")).toBeVisible();
    await expect(page.locator("#catalogo")).toBeInViewport();
  });

});

test.describe("performance", () => {
  test("loads the map only when the location section is near", async ({ page }) => {
    const tiles = [];
    page.on("request", (request) => {
      if (request.url().includes("tile.openstreetmap.org")) tiles.push(request.url());
    });

    await page.goto("/");
    await page.waitForTimeout(800);
    await expect(page.locator(".leaflet-container")).toHaveCount(0);
    expect(tiles).toHaveLength(0);

    await page.evaluate(() => document.getElementById("ubicacion").scrollIntoView());
    await expect(page.locator(".leaflet-container")).toBeVisible({ timeout: 10_000 });
    await expect.poll(() => tiles.length, { timeout: 10_000 }).toBeGreaterThan(0);
  });
});

test.describe("direct contact", () => {
  test("replaces the email form with WhatsApp", async ({ page }) => {
    await expect(page.locator("#contact-form")).toHaveCount(0);
    // No lead paragraph outside the panel.
    await expect(page.locator("#contacto .section__lead")).toHaveCount(0);
    await expect(page.locator("#contact-email")).toHaveCount(0);

    const cta = page.locator("#contact-whatsapp");
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", /^https:\/\/wa\.me\/5493446368052\?text=/);
    await expect(cta).toHaveAttribute("href", /precio%20final/i);
    await expect(page.locator(".contact-direct__data")).toContainText("equipodnlabs@gmail.com");
  });

  test("adds a WhatsApp CTA at the foot of Nosotros and Ubicación", async ({ page }) => {
    // S14: más botones de contacto, al pie de esas dos secciones.
    const nosotros = page.locator("#nosotros .nosotros__actions [data-contact-whatsapp]");
    await expect(nosotros).toHaveCount(1);
    await expect(nosotros).toBeVisible();
    await expect(nosotros).toHaveText("CONSULTAR POR WHATSAPP");
    await expect(nosotros).toHaveAttribute("href", /^https:\/\/wa\.me\/5493446368052\?text=/);
    await expect(nosotros).toHaveAttribute("target", "_blank");

    const ubicacion = page.locator("#ubicacion .map__actions [data-contact-whatsapp]");
    await expect(ubicacion).toHaveCount(1);
    await expect(ubicacion).toBeVisible();
    await expect(ubicacion).toHaveText("CONSULTAR POR WHATSAPP");
    await expect(ubicacion).toHaveAttribute("href", /^https:\/\/wa\.me\/5493446368052\?text=/);

    // Ninguno abre WhatsApp de una: pasan por el diálogo de contacto.
    await page.evaluate(() => {
      window.__opened = [];
      window.open = (url) => {
        window.__opened.push(url);
        return null;
      };
    });

    const dialog = page.locator("#contact-dialog");
    await nosotros.click();
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => window.__opened.length)).toBe(0);

    await page.locator("#contact-dialog-cancel").click();
    await expect(dialog).toBeHidden();

    await ubicacion.click();
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => window.__opened.length)).toBe(0);
  });

  test("asks for the name in a centred dialog before opening WhatsApp", async ({ page }) => {
    // beforeEach already loaded the page: a hash change would not reload the
    // document, so the stub goes on the live window.
    await page.evaluate(() => {
      window.__opened = [];
      window.open = (url) => {
        window.__opened.push(url);
        return null;
      };
    });

    await page.goto("/#contacto");
    await page.locator("#contact-whatsapp").click();

    const dialog = page.locator("#contact-dialog");
    await expect(dialog).toBeVisible();

    const box = await dialog.boundingBox();
    const viewport = page.viewportSize();
    expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(40);

    await page.locator("#contact-dialog-form").getByRole("button", { name: "CONTINUAR EN WHATSAPP" }).click();
    await expect(page.locator("#contact-dialog-error")).toHaveText("Escribí tu nombre para continuar.");
    expect(await page.evaluate(() => window.__opened.length)).toBe(0);
  });

  test("sends the name and the vehicle at the start of the message", async ({ page }) => {
    // beforeEach already loaded the page: a hash change would not reload the
    // document, so the stub goes on the live window.
    await page.evaluate(() => {
      window.__opened = [];
      window.open = (url) => {
        window.__opened.push(url);
        return null;
      };
    });

    await page.goto("/#contacto");
    await page.locator("#contact-whatsapp").click();
    await page.locator("#contact-dialog-name").fill("Ana Pérez");
    await page.locator("#contact-dialog-model").selectOption("Volkswagen Amarok");
    await page.locator("#contact-dialog-payment").selectOption("Contado");
    await page.locator("#contact-dialog-form").getByRole("button", { name: "CONTINUAR EN WHATSAPP" }).click();

    await expect(page.locator("#contact-dialog")).toBeHidden();

    const opened = await page.evaluate(() => window.__opened);
    expect(opened).toHaveLength(1);
    expect(opened[0]).toContain("wa.me/5493446368052");

    const text = decodeURIComponent(opened[0].split("text=")[1]);
    expect(text).toBe(
      "Hola, soy Ana Pérez, me interesa Volkswagen Amarok, puedo pagarlo mediante Contado.",
    );
  });

  test("remembers the name for the next enquiry", async ({ page }) => {
    await page.evaluate(() => {
      window.open = () => null;
    });

    await page.goto("/#contacto");
    await page.locator("#contact-whatsapp").click();
    await page.locator("#contact-dialog-name").fill("Ana Pérez");
    await page.locator("#contact-dialog-form").getByRole("button", { name: "CONTINUAR EN WHATSAPP" }).click();

    await page.locator("#contact-whatsapp").click();
    await expect(page.locator("#contact-dialog-name")).toHaveValue("Ana Pérez");
  });

  test("preselects the vehicle opened from the detail page", async ({ page }) => {
    await page.evaluate(() => {
      window.open = () => null;
    });

    await page.locator(".catalog__grid .vehicle-card__media").first().click();
    await page.locator(".detail__cta").click();

    await expect(page.locator("#contact-dialog")).toBeVisible();
    await expect(page.locator("#contact-dialog-model")).toHaveValue("Ford Territory");
  });

  test("the detail CTA opens WhatsApp with the model prefilled", async ({ page }) => {
    await page.locator(".catalog__grid .vehicle-card__media").first().click();

    const cta = page.locator(".detail__cta");
    await expect(cta).toHaveAttribute("href", /wa\.me\/5493446368052/);
    await expect(cta).toHaveAttribute("href", /Ford%20Territory/);
    await expect(cta).toHaveAttribute("target", "_blank");
  });
});

test.describe("respaldo local", () => {
  test.use({ reducedMotion: "no-preference" });

  test("muestra el stock de respaldo si Supabase no responde", async ({ page }) => {
    // Se reemplaza el mock exitoso por un aborto: la web debe caer al JSON de
    // `public/data/vehicles-fallback.json` en vez de mostrar el error.
    await page.unroute("**/rest/v1/vehicles**");
    await page.route("**/rest/v1/vehicles**", (route) => route.abort());
    await page.goto("/");

    // Catálogo dinámico: 4 fichas iniciales + el botón del resto.
    await expect(page.locator(".catalog__grid .vehicle-card")).toHaveCount(4);
    await expect(page.locator(".catalog__more")).toContainText("21 vehículos");
    await expect(page.locator("#catalog-filters")).toContainText("Todas");
    await expect(page.locator("html")).toHaveAttribute("data-stock-source", "fallback");
  });
});

test.describe("browser tab icon", () => {
  test("every declared icon resolves and decodes as an image", async ({ page }) => {
    // The dev server answers unknown paths with index.html and a 200, so a
    // missing icon looks successful until the browser fails to decode it.
    const icons = await page.locator('link[rel*="icon"]').evaluateAll((links) =>
      links.map((link) => ({ rel: link.rel, href: link.getAttribute("href") }))
    );

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      const response = await page.request.get(icon.href);
      expect(response.status(), `${icon.href} must be served`).toBe(200);
      expect(response.headers()["content-type"], `${icon.href} must be an image`).toMatch(/^image\//);

      const decoded = await page.evaluate(async (href) => {
        const image = document.createElement("img");
        return new Promise((resolve) => {
          image.onload = () => resolve({ ok: true, width: image.naturalWidth });
          image.onerror = () => resolve({ ok: false, width: 0 });
          image.src = href;
        });
      }, icon.href);

      expect(decoded.ok, `${icon.href} must decode instead of returning the SPA fallback`).toBe(true);
      expect(decoded.width).toBeGreaterThan(0);
    }
  });
});
