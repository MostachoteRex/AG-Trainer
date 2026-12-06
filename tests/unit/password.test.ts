import { describe, expect, it } from "vitest";
import { passwordProblems } from "../../src/domain/password";

describe("reglas de contraseña", () => {
  it("acepta una contraseña que cumple todo", () => {
    expect(passwordProblems("Entreno2026Ok", "Entreno2026Ok")).toEqual([]);
  });

  it("exige longitud, mayúscula, minúscula y número", () => {
    expect(passwordProblems("abc", "abc")).toEqual([
      "Debe tener al menos 10 caracteres.",
      "Debe incluir una letra mayúscula.",
      "Debe incluir un número.",
    ]);
    expect(passwordProblems("SOLOMAYUS123", "SOLOMAYUS123")).toEqual(["Debe incluir una letra minúscula."]);
  });

  it("avisa si la confirmación no coincide", () => {
    expect(passwordProblems("Entreno2026Ok", "Entreno2026Ko")).toEqual(["Las dos contraseñas no coinciden."]);
  });
});
