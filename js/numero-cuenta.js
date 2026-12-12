// Genera números de cuenta de 10 dígitos con el mismo formato que los existentes (400XXXXXXX).
const PREFIX = "400";
const RANDOM_DIGITS = 7;
const MAX_ATTEMPTS = 5;

export function randomAccountNumber() {
  const [value] = crypto.getRandomValues(new Uint32Array(1));
  return PREFIX + String(value % 10 ** RANDOM_DIGITS).padStart(RANDOM_DIGITS, "0");
}

// isTaken(number) debe responder si el número ya pertenece a otra cuenta.
export async function generateAccountNumber(isTaken, attempts = MAX_ATTEMPTS) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const number = randomAccountNumber();
    if (!(await isTaken(number))) return number;
  }
  throw new Error("No se pudo generar un número de cuenta disponible. Intenta de nuevo.");
}
