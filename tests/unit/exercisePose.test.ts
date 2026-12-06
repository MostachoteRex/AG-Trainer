import { describe, expect, it } from "vitest";
import { poseFor } from "../../src/domain/exercisePose";

const ex = (name: string, pattern = "", category = "Fuerza") => ({ name, pattern, category });

describe("pictograma de ejercicio", () => {
  it.each([
    [ex("Burpees", "cardio de alta intensidad", "Cardio"), "run"],
    [ex("Sentadilla a caja", "sentadilla"), "squat"],
    [ex("Peso muerto rumano", "bisagra de cadera"), "hinge"],
    [ex("Remo con apoyo de pecho", "tracción horizontal"), "pull"],
    [ex("Puente de glúteo", "extensión de cadera"), "bridge"],
    [ex("Zancada atrás", "zancada"), "lunge"],
    [ex("Press de hombros con mancuernas", "empuje vertical"), "press"],
    [ex("Plancha frontal", "anti-extensión"), "push"],
  ] as const)("%o → %s", (exercise, pose) => {
    expect(poseFor(exercise)).toBe(pose);
  });

  it("usa 'stand' si nada coincide", () => {
    expect(poseFor(ex("Respiración diafragmática", "control"))).toBe("stand");
  });
});
