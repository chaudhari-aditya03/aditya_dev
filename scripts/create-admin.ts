import { input, password } from "@inquirer/prompts";
import { loadScriptEnv } from "./lib/script-env";

/**
 * Create an admin account interactively: `npm run admin:create`.
 * Passwords are read from hidden prompts and never accepted as CLI flags.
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

  const { createAdminAccount } = await import("../src/features/auth/service");
  const { validatePasswordStrength } = await import("../src/features/auth/password");
  const { disconnectDB } = await import("../src/lib/db/mongodb");

  let exitCode = 0;

  try {
    const flagName = parseOptionalFlag("name");
    const flagEmail = parseOptionalFlag("email")?.toLowerCase();

    const name =
      flagName ??
      (await input({
        message: "Admin display name:",
        default: "Aditya",
        validate: (value) => {
          const trimmed = value.trim();
          return trimmed.length >= 2 && trimmed.length <= 80
            ? true
            : "Name must be 2–80 characters.";
        },
      }));

    const email =
      flagEmail ??
      (await input({
        message: "Admin email:",
        validate: validateEmail,
      }));

    const normalizedEmail = email.trim().toLowerCase();
    if (validateEmail(normalizedEmail) !== true) {
      throw new Error("Enter a valid email address.");
    }

    const passwordValue = await password({
      message: "Admin password (hidden):",
      mask: "*",
      validate: (value) => {
        const result = validatePasswordStrength(value, { email: normalizedEmail });
        return result.ok ? true : result.errors.join(" ");
      },
    });

    await password({
      message: "Confirm password:",
      mask: "*",
      validate: (value) => (value === passwordValue ? true : "Passwords do not match."),
    });

    const admin = await createAdminAccount({
      name: name.trim(),
      email: normalizedEmail,
      password: passwordValue,
    });

    console.log(
      `Admin created · id=${admin.id} · email=${admin.email} · role=${admin.role} · active=${admin.isActive}`,
    );
  } catch (error) {
    exitCode = 1;
    if (error instanceof Error && /User force closed the prompt|cancel/i.test(error.message)) {
      console.error("Admin creation cancelled.");
    } else {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Admin creation failed — ${message}`);
    }
  } finally {
    await disconnectDB();
    process.exitCode = exitCode;
  }
}

void main();
