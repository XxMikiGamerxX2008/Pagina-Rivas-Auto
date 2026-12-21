/**
 * Configuración del modo demo local.
 *
 * Se usa cuando no hay variables VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
 * El panel funciona igual que con Supabase, pero los datos viven en
 * localStorage y la "base" es un adaptador en memoria del navegador.
 */
// Se sube la versión cuando cambia el seed: así el navegador descarta datos
// viejos (por ejemplo sucursales de otras ciudades) sin un botón de reset.
export const DEMO_STORAGE_KEY = "eskina-admin-demo:v4";

/** Usuario administrador: ve y edita todo el stock. */
export const DEMO_ADMIN_USERNAME = "admin";
export const DEMO_ADMIN_EMAIL = "admin@eskina.local";

/** Usuario operario: solo ve el listado de vehículos. */
export const DEMO_OPERARIO_USERNAME = "operario";
export const DEMO_OPERARIO_EMAIL = "operario@eskina.local";

/** Contraseña temporal de la demo. Cambiar al conectar Supabase. */
export const DEMO_ADMIN_PASSWORD = "123456";
export const DEMO_OPERARIO_PASSWORD = "123456";
