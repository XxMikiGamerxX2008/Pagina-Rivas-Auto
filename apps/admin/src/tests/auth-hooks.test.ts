// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  ADMIN_LOGIN_EMAIL,
  describeAuthError,
  resolveAuthEmail,
  useAuth,
  type AuthResult,
} from "../features/auth/useAuth";
import { useAuthStore } from "../store/useAuthStore";

afterEach(cleanup);

describe("resolveAuthEmail", () => {
  it("traduce el usuario de la demo al email interno", () => {
    expect(resolveAuthEmail("admin")).toBe(ADMIN_LOGIN_EMAIL);
  });

  it("respeta un email ya escrito", () => {
    expect(resolveAuthEmail("otro@eskina.com")).toBe("otro@eskina.com");
  });

  it("completa el dominio interno de cualquier otro usuario", () => {
    expect(resolveAuthEmail("vendedor")).toBe("vendedor@eskina.local");
  });

  it("recorta espacios y deja vacío un valor vacío", () => {
    expect(resolveAuthEmail("  admin  ")).toBe(ADMIN_LOGIN_EMAIL);
    expect(resolveAuthEmail("   ")).toBe("");
  });
});

describe("describeAuthError", () => {
  it("explica unas credenciales incorrectas en español", () => {
    const message = describeAuthError({ message: "Invalid login credentials" });
    expect(message).toContain("Usuario o contraseña incorrectos");
  });

  it("avisa cuando la cuenta no está confirmada", () => {
    expect(describeAuthError({ message: "Email not confirmed" })).toContain("no está confirmado");
  });

  it("avisa cuando hay demasiados intentos", () => {
    expect(describeAuthError({ message: "Too many requests" })).toContain("Demasiados intentos");
  });
});

describe("useAuth", () => {
  it("arranca sin sesión cuando no hay una guardada", async () => {
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.status).not.toBe("loading"));
    expect(result.current.status).toBe("unauthenticated");
    expect(result.current.userEmail).toBe("");
  });

  it("rechaza credenciales incorrectas sin abrir sesión", async () => {
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.status).not.toBe("loading"));

    let outcome: AuthResult | undefined;
    await act(async () => {
      outcome = await result.current.signIn("admin", "incorrecta");
    });

    expect(outcome?.ok).toBe(false);
    expect(outcome?.error).toContain("Usuario o contraseña incorrectos");
    expect(useAuthStore.getState().status).toBe("unauthenticated");
  });

  it("inicia sesión con el usuario de la demo y la cierra", async () => {
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.status).not.toBe("loading"));

    await act(async () => {
      const outcome = await result.current.signIn("admin", "123456");
      expect(outcome.ok).toBe(true);
    });

    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(result.current.userEmail).toBe(ADMIN_LOGIN_EMAIL);

    await act(async () => {
      await result.current.signOut();
    });

    expect(useAuthStore.getState().status).toBe("unauthenticated");
    expect(useAuthStore.getState().session).toBe(null);
  });
});
