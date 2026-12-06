// Elige el pictograma de un ejercicio según su patrón y nombre (portado de poseFor() del v8).

export type Pose = "stand" | "push" | "squat" | "hinge" | "lunge" | "pull" | "press" | "bridge" | "run";

const RULES: Array<[RegExp, Pose]> = [
  [/cardio|salto|trote|caminata|burpee|trineo|escalador|cuerdas/, "run"],
  [/talones|equilibrio|dorsiflexion|puntas|dedos/, "stand"],
  [/plancha|flexion|empuje horizontal|press de banca|fondos|aperturas|cruce/, "push"],
  [/sentadilla|prensa|goblet/, "squat"],
  [/bisagra|peso muerto|buenos dias|swing/, "hinge"],
  [/puente|hip thrust|gluteo|almeja|clamshell|patada/, "bridge"],
  [/zancada|step|bulgara/, "lunge"],
  [/remo|traccion|jalon|dominada|face pull|pajaros/, "pull"],
  [/press|vertical|elevacion|angeles/, "press"],
];

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function poseFor(exercise: { pattern: string; name: string; category: string }): Pose {
  const text = normalize(`${exercise.pattern} ${exercise.name} ${exercise.category}`);
  return RULES.find(([pattern]) => pattern.test(text))?.[1] ?? "stand";
}
