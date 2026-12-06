import { describe, expect, it } from "vitest";
import { cleanAuthRedirectUrl, parseAuthRedirect, recoveryRedirectTo } from "../../src/domain/authRedirect";

const PAGES = "https://mostachoterex.github.io/AG-Trainer/";

describe("lectura del enlace de recuperación", () => {
  it("ignora una URL normal del router", () => {
    expect(parseAuthRedirect(`${PAGES}#/clientes`)).toBeNull();
  });

  it("detecta el token de la plantilla propia", () => {
    expect(parseAuthRedirect(`${PAGES}?token_hash=abc123&type=recovery`)).toEqual({ kind: "token", tokenHash: "abc123" });
  });

  it("no toma un token_hash de otro tipo como recuperación", () => {
    expect(parseAuthRedirect(`${PAGES}?token_hash=abc123&type=signup`)).toBeNull();
  });

  it("detecta el código PKCE de la plantilla por defecto", () => {
    expect(parseAuthRedirect(`${PAGES}?code=xyz`)).toEqual({ kind: "code" });
  });

  it("detecta un enlace caducado que llega en el #", () => {
    const href = `${PAGES}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`;
    expect(parseAuthRedirect(href)).toEqual({ kind: "error", code: "otp_expired" });
  });

  it("detecta un error que llega en el ?", () => {
    expect(parseAuthRedirect(`${PAGES}?error=server_error`)).toEqual({ kind: "error", code: "server_error" });
  });
});

describe("limpieza de la URL", () => {
  it("quita los datos del correo y abre la pantalla de nueva contraseña", () => {
    expect(cleanAuthRedirectUrl(`${PAGES}?token_hash=abc&type=recovery`)).toBe(`${PAGES}#/nueva-contrasena`);
  });

  it("reemplaza un # de error por la ruta", () => {
    expect(cleanAuthRedirectUrl(`${PAGES}#error=access_denied&error_code=otp_expired`)).toBe(`${PAGES}#/nueva-contrasena`);
  });

  it("conserva ?code para que lo canjee supabase-js", () => {
    expect(cleanAuthRedirectUrl(`${PAGES}?code=xyz`)).toBe(`${PAGES}?code=xyz#/nueva-contrasena`);
  });
});

describe("dirección de vuelta", () => {
  it("en GitHub Pages incluye la subcarpeta", () => {
    expect(recoveryRedirectTo("https://mostachoterex.github.io", "/AG-Trainer/")).toBe(PAGES);
  });

  it("en desarrollo es la raíz de localhost", () => {
    expect(recoveryRedirectTo("http://localhost:5174", "/")).toBe("http://localhost:5174/");
  });
});
