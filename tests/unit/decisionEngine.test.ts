import { describe, expect, it } from "vitest";
import { decide, type AssessmentInput } from "../../src/domain/decisionEngine";

const favorable: AssessmentInput = {
  pain: 2,
  response24h: 1,
  rom: "Completo",
  irritability: "Baja",
  compensation: "No",
  functionStatus: "Mejoró",
  redFlags: false,
};

describe("motor de decisión", () => {
  it("progresa cuando todo es favorable", () => {
    expect(decide(favorable).type).toBe("PROGRESAR");
  });

  it("deriva ante una señal de alarma aunque todo lo demás sea favorable", () => {
    const d = decide({ ...favorable, redFlags: true });
    expect(d.type).toBe("DERIVAR");
    expect(d.score).toBe(100);
  });

  it.each([
    ["dolor en sesión ≥ 7", { pain: 7 }],
    ["dolor a las 24 h ≥ 7", { response24h: 8 }],
    ["función empeoró", { functionStatus: "Empeoró" as const }],
    ["compensación marcada", { compensation: "Marcada" as const }],
  ])("reduce con %s", (_name, change) => {
    expect(decide({ ...favorable, ...change }).type).toBe("REDUCIR");
  });

  it.each([
    ["dolor 4", { pain: 4 }],
    ["dolor 24 h 4", { response24h: 4 }],
    ["función estable", { functionStatus: "Estable" as const }],
    ["compensación leve", { compensation: "Leve" as const }],
    ["irritabilidad alta", { irritability: "Alta" as const }],
  ])("mantiene con %s", (_name, change) => {
    expect(decide({ ...favorable, ...change }).type).toBe("MANTENER");
  });

  it("los límites exactos: dolor 3 progresa y dolor 6 mantiene", () => {
    expect(decide({ ...favorable, pain: 3, response24h: 3 }).type).toBe("PROGRESAR");
    expect(decide({ ...favorable, pain: 6, functionStatus: "Estable" }).type).toBe("MANTENER");
  });

  it("acota valores fuera de rango o inválidos", () => {
    expect(decide({ ...favorable, pain: 15 }).type).toBe("REDUCIR");
    expect(decide({ ...favorable, pain: Number.NaN }).type).toBe("PROGRESAR");
  });

  it("señal de alarma tiene prioridad sobre reducir", () => {
    expect(decide({ ...favorable, pain: 9, redFlags: true }).type).toBe("DERIVAR");
  });
});
