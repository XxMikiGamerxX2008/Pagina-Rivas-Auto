/**
 * Adaptador local que imita la porción de supabase-js que usa el panel.
 *
 * Se activa cuando no hay VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Guarda
 * branches, vehicles y la sesión en localStorage, así que la demo funciona
 * de punta a punta sin backend. No es Supabase: no hay PostgREST ni Auth real.
 */
import { BRAND_VALUES } from "../schemas/vehicle";
import seed from "./seed.json";
import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
  DEMO_OPERARIO_EMAIL,
  DEMO_OPERARIO_PASSWORD,
  DEMO_STORAGE_KEY,
} from "./config";

type Row = Record<string, unknown>;

interface DemoError {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
}

interface QueryResponse<T = Row[] | Row | null> {
  data: T;
  error: DemoError | null;
}

type SessionLike = Record<string, unknown>;

interface DemoState {
  branches: Row[];
  vehicles: Row[];
  session: SessionLike | null;
}

/** Fallback por si el navegador bloquea localStorage (modo privado estricto). */
let memoryState: DemoState | null = null;

function hasStorage(): boolean {
  return typeof window !== "undefined" && Boolean(window.localStorage);
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function freshState(): DemoState {
  const source = seed as unknown as { branches: Row[]; vehicles: Row[] };
  return {
    branches: clone(source.branches),
    vehicles: clone(source.vehicles),
    session: null,
  };
}

function readState(): DemoState {
  if (hasStorage()) {
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (Array.isArray(parsed.branches) && Array.isArray(parsed.vehicles)) return parsed;
      }
    } catch {
      // Estado corrupto: se descarta y se vuelve al seed.
    }
  }
  if (memoryState) return memoryState;

  const state = freshState();
  writeState(state);
  return state;
}

function writeState(state: DemoState): void {
  memoryState = state;
  if (hasStorage()) {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Sin persistencia la demo sigue funcionando en memoria.
    }
  }
}

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const checkError = (constraint: string): DemoError => ({
  code: "23514",
  message: `new row for relation "vehicles" violates check constraint "${constraint}"`,
});

/** Valida las mismas reglas que la base, con códigos Postgres reconocibles. */
function validateVehicle(row: Row, state: DemoState, currentId: string | null): DemoError | null {
  const branch = state.branches.find(
    (candidate) => candidate.id === row.branch_id && candidate.is_active !== false,
  );
  if (!branch) {
    return {
      code: "23503",
      message: 'insert or update on table "vehicles" violates foreign key constraint "vehicles_branch_id_fkey"',
    };
  }

  const year = Number(row.year);
  // Espejo del check `vehicles_year_range` de la migración 008.
  if (!Number.isInteger(year) || year < 1970 || year > new Date().getFullYear()) {
    return checkError("vehicles_year_range");
  }
  if (!Number.isFinite(Number(row.mileage)) || Number(row.mileage) < 0) {
    return checkError("vehicles_mileage_min");
  }
  if (!Number.isFinite(Number(row.price)) || Number(row.price) < 0) {
    return checkError("vehicles_price_min");
  }
  // Marcas predefinidas: misma regla que el check `vehicles_brand_allowed`.
  if (!BRAND_VALUES.includes(String(row.brand) as (typeof BRAND_VALUES)[number])) {
    return checkError("vehicles_brand_allowed");
  }
  if (!String(row.model ?? "").trim()) return checkError("vehicles_model_notblank");

  // Notas opcionales (DECISIÓN TEMPORAL a revisar): no se exige detalle por estado.
  const domain = typeof row.domain === "string" ? row.domain.trim().toUpperCase() : "";
  if (domain && !/^(?:[A-Z]{3}[0-9]{3}|[A-Z]{2}[0-9]{3}[A-Z]{2}|[A-Z][0-9]{3}[A-Z]{3})$/.test(domain)) {
    return checkError("vehicles_domain_format");
  }
  if (!domain && !String(row.vin ?? "").trim()) {
    return checkError("vehicles_domain_or_vin_required");
  }

  const photos = row.photos;
  if (photos !== undefined && photos !== null) {
    if (!Array.isArray(photos) || photos.some((photo) => typeof photo !== "string")) {
      return checkError("vehicles_photos_array");
    }
  }

  // Espejo de 003/004: slug, categoría e imagen se validan también en demo
  // para que lo que acepta local lo acepte Supabase.
  const slug = typeof row.slug === "string" ? row.slug.trim() : row.slug;
  if (slug !== null && slug !== undefined && slug !== "") {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(slug))) return checkError("vehicles_slug_format");
    const duplicated = state.vehicles.some(
      (candidate) => candidate.id !== currentId && candidate.slug === slug,
    );
    if (duplicated) {
      return {
        code: "23505",
        message: 'duplicate key value violates unique constraint "vehicles_slug_unique"',
      };
    }
  }

  const category = row.category;
  if (category !== null && category !== undefined && category !== "") {
    if (!["SUV", "Pickup", "Sedán", "Hatchback", "Utilitario"].includes(String(category))) {
      return checkError("vehicles_category_check");
    }
  }

  const imageUrl = typeof row.image_url === "string" ? row.image_url.trim() : row.image_url;
  if (imageUrl !== null && imageUrl !== undefined && imageUrl !== "") {
    // Supabase guarda URL https; la demo local guarda data URLs del selector.
    if (!/^(https:\/\/[^\s]+|data:image\/[^\s]+)$/.test(String(imageUrl))) {
      return checkError("vehicles_image_url_format");
    }
  }

  const vin = typeof row.vin === "string" ? row.vin.trim().toUpperCase() : "";
  if (vin) {
    const duplicated = state.vehicles.some(
      (candidate) =>
        candidate.id !== currentId &&
        typeof candidate.vin === "string" &&
        candidate.vin.trim().toUpperCase() === vin,
    );
    if (duplicated) {
      return {
        code: "23505",
        message: 'duplicate key value violates unique constraint "vehicles_vin_key"',
      };
    }
  }
  return null;
}

/** Consulta encadenable y "thenable": soporta `await supabase.from(...).…`. */
class LocalQuery {
  private operation: "select" | "insert" | "update" | "delete" = "select";
  private payload: unknown = null;
  private filters: Array<{ field: string; value: unknown }> = [];
  private ordering: { field: string; ascending: boolean } | null = null;
  private singleRow = false;

  constructor(private readonly table: "branches" | "vehicles" | string) {}

  select(): this {
    return this;
  }

  insert(rows: Row | Row[]): this {
    this.operation = "insert";
    this.payload = rows;
    return this;
  }

  update(patch: Row): this {
    this.operation = "update";
    this.payload = patch;
    return this;
  }

  delete(): this {
    this.operation = "delete";
    return this;
  }

  eq(field: string, value: unknown): this {
    this.filters.push({ field, value });
    return this;
  }

  order(field: string, options?: { ascending?: boolean }): this {
    this.ordering = { field, ascending: options?.ascending ?? true };
    return this;
  }

  single(): this {
    this.singleRow = true;
    return this;
  }

  then<TResult1 = QueryResponse, TResult2 = never>(
    onfulfilled?: ((value: QueryResponse) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }

  catch(onrejected: (reason: unknown) => unknown): Promise<unknown> {
    return Promise.resolve(this.execute()).catch(onrejected);
  }

  finally(onfinally?: (() => void) | null): Promise<QueryResponse> {
    return Promise.resolve(this.execute()).finally(onfinally);
  }

  private matches(row: Row): boolean {
    return this.filters.every(({ field, value }) => row[field] === value);
  }

  private execute(): QueryResponse {
    if (this.table !== "branches" && this.table !== "vehicles") {
      return { data: null, error: { message: `relation "${this.table}" does not exist` } };
    }

    const state = readState();
    const source = this.table === "branches" ? state.branches : state.vehicles;

    try {
      if (this.operation === "select") {
        const rows = source.filter((row) => this.matches(row));
        if (this.ordering) {
          const { field, ascending } = this.ordering;
          rows.sort((left, right) => {
            const a = left[field];
            const b = right[field];
            if (typeof a === "number" && typeof b === "number") {
              return ascending ? a - b : b - a;
            }
            const text = String(a ?? "").localeCompare(String(b ?? ""), "es");
            return ascending ? text : -text;
          });
        }
        if (this.singleRow && rows.length === 0) {
          return { data: null, error: { message: "La consulta no devolvió filas." } };
        }
        return { data: this.singleRow ? rows[0] : rows, error: null };
      }

      if (this.operation === "insert") {
        const incoming = Array.isArray(this.payload) ? this.payload : [this.payload];
        const created: Row[] = [];

        for (const item of incoming) {
          const row: Row = { ...(item as Row) };
          row.id = typeof row.id === "string" && row.id ? row.id : newId();
          const now = new Date().toISOString();
          row.created_at = now;
          row.updated_at = now;

          const error = this.table === "vehicles" ? validateVehicle(row, state, null) : null;
          if (error) return { data: null, error };

          // El VIN recién creado también se multiplica si viene repetido en el lote.
          if (this.table === "vehicles" && typeof row.vin === "string" && row.vin.trim()) {
            const vin = row.vin.trim().toUpperCase();
            if (created.some((other) => String(other.vin ?? "").toUpperCase() === vin)) {
              return {
                data: null,
                error: {
                  code: "23505",
                  message: 'duplicate key value violates unique constraint "vehicles_vin_key"',
                },
              };
            }
          }
          created.push(row);
        }

        source.push(...created);
        writeState(state);
        return { data: this.singleRow ? created[0] : created, error: null };
      }

      if (this.operation === "update") {
        const matches = source.filter((row) => this.matches(row));
        for (const row of matches) {
          const previousId = String(row.id ?? "");
          const next: Row = {
            ...row,
            ...(this.payload as Row),
            updated_at: new Date().toISOString(),
          };
          const error =
            this.table === "vehicles" ? validateVehicle(next, state, previousId) : null;
          if (error) return { data: null, error };
          Object.assign(row, next);
        }
        writeState(state);
        if (this.singleRow && matches.length === 0) {
          return { data: null, error: { message: "La consulta no devolvió filas." } };
        }
        return { data: this.singleRow ? matches[0] : matches, error: null };
      }

      // delete: Supabase devuelve data null cuando no se pide `select()`.
      const toDelete = source.filter((row) => this.matches(row));
      for (const row of toDelete) {
        const index = source.indexOf(row);
        if (index >= 0) source.splice(index, 1);
      }
      writeState(state);
      return { data: null, error: null };
    } catch (caught) {
      return {
        data: null,
        error: { message: caught instanceof Error ? caught.message : "Error local inesperado." },
      };
    }
  }
}

type AuthListener = (event: string, session: SessionLike | null) => void;
const listeners = new Set<AuthListener>();

function emit(event: string, session: SessionLike | null): void {
  for (const listener of listeners) listener(event, session);
}

function createSession(email: string): SessionLike {
  const now = Math.floor(Date.now() / 1000);
  const isAdmin = email.toLowerCase() === DEMO_ADMIN_EMAIL.toLowerCase();
  return {
    access_token: "demo-local-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: "demo-local-refresh",
    user: {
      id: isAdmin
        ? "00000000-0000-4000-8000-000000000001"
        : "00000000-0000-4000-8000-000000000002",
      aud: "authenticated",
      role: "authenticated",
      email: isAdmin ? DEMO_ADMIN_EMAIL : DEMO_OPERARIO_EMAIL,
      // En la demo el rol viaja en app_metadata; con Supabase real lo decide
      // la tabla profiles (migración 010).
      app_metadata: { provider: "email", eskina_role: isAdmin ? "admin" : "operario" },
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  };
}

/** Credenciales válidas de la demo: administrador y operario. */
function resolveDemoUser(email: string, password: unknown): SessionLike | null {
  if (password === DEMO_ADMIN_PASSWORD && email === DEMO_ADMIN_EMAIL.toLowerCase()) {
    return createSession(DEMO_ADMIN_EMAIL);
  }
  if (password === DEMO_OPERARIO_PASSWORD && email === DEMO_OPERARIO_EMAIL.toLowerCase()) {
    return createSession(DEMO_OPERARIO_EMAIL);
  }
  return null;
}

/** Cliente con la misma forma que usa el resto de la app. */
export function createLocalClient() {
  return {
    auth: {
      async getSession() {
        return { data: { session: readState().session }, error: null };
      },
      onAuthStateChange(callback: AuthListener) {
        listeners.add(callback);
        return {
          data: { subscription: { unsubscribe: () => listeners.delete(callback) } },
          error: null,
        };
      },
      async signInWithPassword(credentials: { email?: string; password?: string }) {
        const email = String(credentials.email ?? "").trim().toLowerCase();
        const session = resolveDemoUser(email, credentials.password);
        if (!session) {
          return { data: { session: null }, error: { message: "Invalid login credentials" } };
        }
        const state = readState();
        state.session = session;
        writeState(state);
        emit("SIGNED_IN", session);
        return { data: { session }, error: null };
      },
      async signOut() {
        const state = readState();
        state.session = null;
        writeState(state);
        emit("SIGNED_OUT", null);
        return { error: null };
      },
    },
    from(table: string) {
      return new LocalQuery(table);
    },
  };
}
