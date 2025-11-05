// Generate random prime numbers for RSA
function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  const sqrt = Math.sqrt(n);
  for (let i = 3; i <= sqrt; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

function generateRandomPrime(min: number, max: number): number {
  let candidate: number;
  do {
    candidate = Math.floor(Math.random() * (max - min + 1)) + min;
    // Ensure it's odd (except 2)
    if (candidate > 2 && candidate % 2 === 0) candidate++;
  } while (!isPrime(candidate));
  return candidate;
}

// Generate random primes in a reasonable range (1000-2000 for demonstration)
// These are generated once when the module loads
// Ensure P and Q are different
let p = generateRandomPrime(1000, 2000);
let q = generateRandomPrime(1000, 2000);
while (p === q) {
  q = generateRandomPrime(1000, 2000);
}
export const P: number = p;
export const Q: number = q;

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function modInverse(e: number, phi: number): number {
  // Extended Euclidean Algorithm variant matching python's mod_inverse
  let m0 = phi;
  let x0 = 0;
  let x1 = 1;
  let ee = e;
  let pp = phi;
  while (ee > 1) {
    const q = Math.floor(ee / pp);
    const tmpPhi = pp;
    pp = ee % pp;
    ee = tmpPhi;
    const tmpX0 = x0;
    x0 = x1 - q * x0;
    x1 = tmpX0;
  }
  if (x1 < 0) x1 += m0;
  return x1;
}

function modPow(base: number, exponent: number, modulus: number): number {
  if (modulus === 1) return 0;
  let result = 1;
  let b = base % modulus;
  let e = exponent;
  while (e > 0) {
    if (e & 1) result = (result * b) % modulus;
    b = (b * b) % modulus;
    e = Math.floor(e / 2);
  }
  return result;
}

export type RsaKeyPair = { n: number; e: number; d: number };

export function generateAliceKeys(): RsaKeyPair {
  const n = P * Q;
  const phi = (P - 1) * (Q - 1);
  let e = 65537;
  if (gcd(e, phi) !== 1) {
    e = 3;
  }
  const d = modInverse(e, phi);
  return { n, e, d };
}

export function generateBobKeys(): RsaKeyPair {
  const n = P * Q;
  const phi = (P - 1) * (Q - 1);
  let e = 17;
  while (gcd(e, phi) !== 1 || e === 65537 || e === 3) {
    e += 2;
  }
  const d = modInverse(e, phi);
  return { n, e, d };
}

export function encrypt(message: number, e: number, n: number): number {
  return modPow(message, e, n);
}

export function decrypt(ciphertext: number, d: number, n: number): number {
  return modPow(ciphertext, d, n);
}

// Using 1 for HEADS and 2 for TAILS (simpler and cleaner)
export const MSG_HEADS: number = 2;
export const MSG_TAILS: number = 5;
