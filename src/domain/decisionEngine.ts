// Motor de decisión de carga. Portado tal cual desde runDecision() del prototipo v8.
// Es lógica pura (sin React ni Supabase) para poder probarla con Vitest.

export type Rom = "Completo" | "Leve limitado" | "Moderado limitado" | "Severo limitado";
export type Irritability = "Baja" | "Media" | "Alta";
export type Compensation = "No" | "Leve" | "Marcada";
export type FunctionStatus = "Estable" | "Mejoró" | "Empeoró" | "Limitada";
export type DecisionType = "PROGRESAR" | "MANTENER" | "REDUCIR" | "DERIVAR";

export type AssessmentInput = {
  /** Dolor durante el ejercicio, 0-10. */
  pain: number;
  /** Dolor a las 24 h, 0-10 (0 si aún no se registró). */
  response24h: number;
  rom: Rom;
  irritability: Irritability;
  compensation: Compensation;
  functionStatus: FunctionStatus;
  redFlags: boolean;
};

export type Decision = {
  type: DecisionType;
  reason: string;
  action: string;
  /** 0-100: cuanto más alto, más prudencia exige el caso. */
  score: number;
};

const clampPain = (value: number) => Math.min(10, Math.max(0, Number.isFinite(value) ? value : 0));

export function decide(input: AssessmentInput): Decision {
  const pain = clampPain(input.pain);
  const response24h = clampPain(input.response24h);

  // 1. Seguridad primero: cualquier señal de alarma bloquea la progresión.
  if (input.redFlags)
    return {
      type: "DERIVAR",
      reason: "Se registró una señal de seguridad. La progresión automática queda bloqueada.",
      action: "No progresar carga. Documentar el hallazgo y recomendar valoración profesional.",
      score: 100,
    };

  // 2. La exposición supera la tolerancia.
  if (pain >= 7 || response24h >= 7 || input.functionStatus === "Empeoró" || input.compensation === "Marcada")
    return {
      type: "REDUCIR",
      reason: "La respuesta o la ejecución indican que la exposición supera la tolerancia disponible.",
      action: "Reducir una variable principal, preferiblemente 20-30% de volumen o rango/carga, y reevaluar.",
      score: 80,
    };

  // 3. Todo favorable: progresar una sola variable.
  if (pain <= 3 && response24h <= 3 && input.functionStatus === "Mejoró" && input.compensation === "No" && input.irritability !== "Alta")
    return {
      type: "PROGRESAR",
      reason: "La respuesta durante y después del estímulo es compatible con aumentar gradualmente la exposición.",
      action: "Progresar una sola variable: rango, repeticiones, carga o volumen.",
      score: 20,
    };

  // 4. Por defecto: mantener.
  return {
    type: "MANTENER",
    reason: "La tolerancia actual no justifica progresar todavía.",
    action: "Mantener la dosis y reevaluar respuesta durante y después de la sesión.",
    score: 50,
  };
}
