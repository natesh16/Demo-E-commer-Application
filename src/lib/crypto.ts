/**
 * Deterministic salted hash for browser-only demo credential storage.
 * Avoids persisting raw plaintext passwords in localStorage.
 */
const DEMO_SALT = "shopverse:v1:auth-salt";

function fnv1a(input: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function hashDemoPassword(password: string): string {
  const salted = `${DEMO_SALT}:${password}:${password.length}`;
  const a = fnv1a(salted, 0x811c9dc5);
  const b = fnv1a(`${password}:${DEMO_SALT}`, 0x9e3779b9);
  const c = fnv1a(`${a}:${b}:${salted}`, 0x243f6a88);
  const d = fnv1a(`${c}:${salted}:${a}`, 0xb7e15162);
  return `sv-hash-v1:${a}${b}${c}${d}`;
}

export function verifyDemoPassword(password: string, stored: string): boolean {
  if (!stored) return false;
  if (stored.startsWith("sv-hash-v1:")) {
    return hashDemoPassword(password) === stored;
  }
  // Backward compatibility if a legacy plaintext object is migrated
  return password === stored;
}
