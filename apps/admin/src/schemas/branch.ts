/**
 * Esquema Zod de `branches`. Fuente de verdad del tipado en el cliente:
 * lo que llega de PostgREST se valida antes de tocar la UI.
 */
import { z } from "zod";

/**
 * El formato UUID ya lo garantiza Postgres (primary key `uuid`); en el cliente
 * solo exigimos "no vacío" para no acoplar el esquema a un validador de UUID.
 */
const idText = z.string().min(1, "El identificador es obligatorio");

const optionalText = z.string().nullish();

export const branchSchema = z.object({
  id: idText,
  code: z.string().min(1, "El código es obligatorio"),
  name: z.string().min(1, "El nombre es obligatorio"),
  address: optionalText,
  city: optionalText,
  province: optionalText,
  phone: optionalText,
  is_active: z.boolean().default(true),
  created_at: optionalText,
  updated_at: optionalText,
});

export type Branch = z.infer<typeof branchSchema>;

/** Valida una fila cruda y la devuelve tipada. Lanza Error con detalle legible. */
export function parseBranchRow(raw: unknown, index = 0): Branch {
  const result = branchSchema.safeParse(raw);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(`Sucursal inválida en la fila ${index + 1}: ${first?.message ?? "datos inesperados"}`);
  }
  return result.data;
}
