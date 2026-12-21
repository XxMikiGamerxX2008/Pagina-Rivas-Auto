import { defineConfig, loadEnv } from "vite";

/**
 * `VITE_SITE_URL` es el dominio público sin barra final. Se usa para dos cosas
 * que exigen una URL absoluta: la vista previa de los enlaces (og:image) y el
 * sitemap. Sin la variable, la imagen queda relativa y no se genera sitemap,
 * en lugar de publicar una URL inventada.
 */
function siteUrlPlugin(siteUrl) {
  return {
    name: "eskina-site-url",
    transformIndexHtml(html) {
      return html.replaceAll("%SITE_URL%", siteUrl);
    },
    generateBundle() {
      if (!siteUrl) return;
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <changefreq>weekly</changefreq>
  </url>
</urlset>
`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // El script corre con cwd en apps/web: "." alcanza y no requiere `process`.
  const env = loadEnv(mode, ".", "");
  const siteUrl = (env.VITE_SITE_URL ?? "").trim().replace(/\/+$/, "");

  return {
    server: {
      port: 4310,
      strictPort: false,
    },
    preview: {
      port: 4311,
      strictPort: false,
    },
    build: {
      outDir: "dist",
      sourcemap: true,
    },
    plugins: [siteUrlPlugin(siteUrl)],
    test: {
      environment: "node",
      include: ["src/tests/**/*.test.js"],
    },
  };
});
