// Reglas de contraseña. Deben coincidir con supabase/config.jsonc:
//   "minimum_password_length": 10, "password_requirements": "lower_upper_letters_digits".
// Supabase las vuelve a comprobar en el servidor; aquí solo damos un aviso claro antes de enviar.

export const MIN_PASSWORD_LENGTH = 10;

export function passwordProblems(password: string, confirmation: string): string[] {
  const problems: string[] = [];
  if (password.length < MIN_PASSWORD_LENGTH) problems.push(`Debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
  if (!/[a-z]/.test(password)) problems.push("Debe incluir una letra minúscula.");
  if (!/[A-Z]/.test(password)) problems.push("Debe incluir una letra mayúscula.");
  if (!/[0-9]/.test(password)) problems.push("Debe incluir un número.");
  if (password !== confirmation) problems.push("Las dos contraseñas no coinciden.");
  return problems;
}
