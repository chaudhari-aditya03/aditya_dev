import { input, password } from "@inquirer/prompts";
import { loadScriptEnv } from "./lib/script-env";

/**
 * Local password recovery/rotation: `npm run admin:reset-password`.
 * Updates the Argon2id hash, clears lockout counters, and revokes all sessions.
 */

function parseOptionalFlag(name: string): string | undefined {
  const prefix = `--${name}=`;
  const arg = process.argv.slice(2).find((value) => value.startsWith(prefix));
  return arg ? arg.slice(prefix.length).trim() || undefined : undefined;
}

function validateEmail(value: string): true | string {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    return "Enter a valid email address.";
  }
  return true;
}

async function main() {
  loadScriptEnv();

  const { resetAdminPassword } = await import("../src/features/auth/service");
  const { validatePasswordStrength } = await import("../src/features/auth/password");
  const { disconnectDB } = await import("../src/lib/db/mongodb");

  let exitCode = 0;

  try {
    const flagEmail = parseOptionalFlag("email")?.toLowerCase();
    const email =
      flagEmail ??
      (await input({
        message: "Admin email to reset:",
        validate: validateEmail,
      }));

    const normalizedEmail = email.trim().toLowerCase();
    if (validateEmail(normalizedEmail) !== true) {
      throw new Error("Enter a valid email address.");
    }

    const newPassword = await password({
      message: "New password (hidden):",
      mask: "*",
      validate: (value) => {
        const result = validatePasswordStrength(value, { email: normalizedEmail });
        return result.ok ? true : result.errors.join(" ");
      },
    });

    await password({
      message: "Confirm new password:",
      mask: "*",
      validate: (value) => (value === newPassword ? true : "Passwords do not match."),
    });

    const admin = await resetAdminPassword({
      email: normalizedEmail,
      newPassword,
    });

    console.log(
      `Password reset · id=${admin.id} · email=${admin.email} · all existing sessions revoked`,
    );
  } catch (error) {
    exitCode = 1;
    if (error instanceof Error && /User force closed the prompt|cancel/i.test(error.message)) {
      console.error("Password reset cancelled.");
    } else {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Password reset failed — ${message}`);
    }
  } finally {
    await disconnectDB();
    process.exitCode = exitCode;
  }
}

void main();
