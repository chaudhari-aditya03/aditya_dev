import { describe, expect, it } from "vitest";
import { AppError, isAppError } from "@/lib/errors";

describe("AppError", () => {
  it("captures a safe message, code, and status with sensible defaults", () => {
    const error = new AppError("Not found");

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe("AppError");
    expect(error.message).toBe("Not found");
    expect(error.code).toBe("APP_ERROR");
    expect(error.status).toBe(500);
  });

  it("accepts overrides and preserves the original cause", () => {
    const cause = new Error("driver failure");
    const error = new AppError("Database unavailable", {
      code: "DB_UNAVAILABLE",
      status: 503,
      cause,
    });

    expect(error.code).toBe("DB_UNAVAILABLE");
    expect(error.status).toBe(503);
    expect(error.cause).toBe(cause);
  });
});

describe("isAppError", () => {
  it("narrows only AppError instances", () => {
    expect(isAppError(new AppError("Expected"))).toBe(true);
    expect(isAppError(new Error("Plain"))).toBe(false);
    expect(isAppError({ name: "AppError", message: "Spoofed" })).toBe(false);
    expect(isAppError(null)).toBe(false);
    expect(isAppError("AppError")).toBe(false);
  });
});
