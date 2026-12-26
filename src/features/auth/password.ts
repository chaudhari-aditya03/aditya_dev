import "server-only";
import { hash, verify, type Algorithm } from "@node-rs/argon2";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/config/auth";

/**
 * OWASP-baseline Argon2id parameters (memory 19 MiB, iterations 2, parallelism 1).
 * Changing these parameters does not invalidate existing hashes: Argon2 embeds
 * its parameters in the encoded string and `verify` reads them back.
 */
export const ARGON2_OPTIONS = {
  // `Algorithm.Argon2id` is an ambient const enum (not accessible under
  // isolatedModules); its numeric value is 2.
  algorithm: 2 as Algorithm,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const;

export interface PasswordPolicyResult {
  ok: boolean;
  errors: string[];
}

export interface PasswordPolicyContext {
  email?: string;
}

/**
 * Password policy for admin credentials: 12–128 characters, no control
 * characters, at least three of four character classes, and not containing
 * the account email.
 */
export function validatePasswordStrength(
  password: string,
  context: PasswordPolicyContext = {},
): PasswordPolicyResult {
  const errors: string[] = [];

  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    errors.push(`Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
  }
  if (typeof password === "string" && password.length > PASSWORD_MAX_LENGTH) {
    errors.push(`Password must be at most ${PASSWORD_MAX_LENGTH} characters.`);
  }
  if (typeof password === "string" && /[\u0000-\u001f\u007f]/.test(password)) {
    errors.push("Password cannot contain control characters.");
  }

  if (typeof password === "string" && password.length > 0) {
    const classes = [
      /[a-z]/.test(password),
      /[A-Z]/.test(password),
      /\d/.test(password),
      /[^A-Za-z0-9]/.test(password),
    ].filter(Boolean).length;

    if (classes < 3) {
      errors.push(
        "Use at least three of: uppercase letters, lowercase letters, numbers, and symbols.",
      );
    }
  }

  if (context.email && typeof password === "string" && password.length > 0) {
    const normalizedEmail = context.email.trim().toLowerCase();
    const localPart = normalizedEmail.split("@")[0] ?? "";
    const candidate = password.toLowerCase();
    if (
      (normalizedEmail.length >= 5 && candidate.includes(normalizedEmail)) ||
      (localPart.length >= 3 && candidate.includes(localPart))
    ) {
      errors.push("Password must not contain your email address.");
    }
  }

  return { ok: errors.length === 0, errors };
}

export interface HashPasswordOptions extends PasswordPolicyContext {
  /** Set to false only for internal test fixtures; user-facing paths enforce policy. */
  enforcePolicy?: boolean;
}

/** Hash an admin password with Argon2id. Enforces the password policy by default. */
export async function hashPassword(
  password: string,
  options: HashPasswordOptions = {},
): Promise<string> {
  if (options.enforcePolicy !== false) {
    const policy = validatePasswordStrength(password, { email: options.email });
    if (!policy.ok) {
      throw new Error(policy.errors.join(" "));
    }
  }
  return hash(password, ARGON2_OPTIONS);
}

/** Verify a plaintext password against an encoded Argon2id hash. */
export async function verifyPassword(encodedHash: string, password: string): Promise<boolean> {
  if (!encodedHash || typeof password !== "string") return false;
  try {
    return await verify(encodedHash, password);
  } catch {
    return false;
  }
}

let dummyHashPromise: Promise<string> | null = null;

function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hash("timing-equalization-only-not-a-credential", ARGON2_OPTIONS);
  return dummyHashPromise;
}

/**
 * Verify against a hash or a dummy hash when the account is unknown.
 * The return value is only true when a real hash matched, keeping timing
 * similar for unknown emails and wrong passwords.
 */
export async function verifyPasswordConstantTime(
  encodedHash: string | null | undefined,
  password: string,
): Promise<boolean> {
  const target = encodedHash || (await getDummyHash());
  const matches = await verifyPassword(target, password);
  return Boolean(encodedHash) && matches;
}
