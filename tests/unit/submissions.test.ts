import { describe, expect, it } from "vitest";
import { contactMessageInputSchema } from "@/features/contact/contact.schema";
import { collaborationRequestInputSchema } from "@/features/collaboration/collaboration.schema";
import { generateReference, hasReferencePrefix, isValidReference } from "@/lib/reference";
import { evaluateSpamSignals, countLinks } from "@/lib/security/spam";
import { buildSubmissionNotification } from "@/lib/notifications/email";

describe("public submission schemas", () => {
  it("accepts valid contact and collaboration payloads", () => {
    expect(
      contactMessageInputSchema.parse({
        name: "Ada Lovelace",
        email: "ada@example.com",
        subject: "Hello there",
        message: "A message that is comfortably over twenty characters.",
      }).email,
    ).toBe("ada@example.com");

    expect(
      collaborationRequestInputSchema.parse({
        name: "Grace Hopper",
        email: "grace@example.com",
        role: "Compiler pioneer",
        collaborationType: "open-source",
        projectDescription: "A project description that is well over thirty characters long.",
        links: ["https://example.com/project"],
      }).collaborationType,
    ).toBe("open-source");
  });

  it("rejects smuggled privileged fields (strict schemas)", () => {
    expect(() =>
      contactMessageInputSchema.parse({
        name: "Ada Lovelace",
        email: "ada@example.com",
        subject: "Hello there",
        message: "A message that is comfortably over twenty characters.",
        status: "replied",
        reference: "MSG-HACKED",
      }),
    ).toThrow();
    expect(() =>
      collaborationRequestInputSchema.parse({
        name: "Grace Hopper",
        email: "grace@example.com",
        role: "Compiler pioneer",
        collaborationType: "open-source",
        projectDescription: "A project description that is well over thirty characters long.",
        status: "accepted",
      }),
    ).toThrow();
  });

  it("rejects invalid emails, short text, bad types, and non-https links", () => {
    expect(() =>
      contactMessageInputSchema.parse({
        name: "A",
        email: "not-an-email",
        subject: "Hi",
        message: "short",
      }),
    ).toThrow();
    expect(() =>
      collaborationRequestInputSchema.parse({
        name: "Grace Hopper",
        email: "grace@example.com",
        role: "Compiler pioneer",
        collaborationType: "Not A Slug!",
        projectDescription: "A project description that is well over thirty characters long.",
      }),
    ).toThrow();
    expect(() =>
      collaborationRequestInputSchema.parse({
        name: "Grace Hopper",
        email: "grace@example.com",
        role: "Compiler pioneer",
        collaborationType: "open-source",
        projectDescription: "A project description that is well over thirty characters long.",
        links: ["http://example.com/insecure"],
      }),
    ).toThrow();
  });
});

describe("references and spam signals", () => {
  it("formats references from ObjectId suffixes", () => {
    const reference = generateReference("MSG", "507f1f77bcf86cd799439011");
    expect(reference).toBe("MSG-439011");
    expect(isValidReference(reference)).toBe(true);
    expect(hasReferencePrefix(reference, "MSG")).toBe(true);
    expect(hasReferencePrefix(reference, "REQ")).toBe(false);
    expect(isValidReference("not-a-reference")).toBe(false);
  });

  it("flags honeypot, fast, stale, and link-heavy submissions", () => {
    const now = 1_700_000_000_000;
    expect(
      evaluateSpamSignals({ honeypot: "http://spam", startedAt: now - 10_000, now }).reason,
    ).toBe("honeypot");
    expect(evaluateSpamSignals({ honeypot: "", startedAt: now - 100, now }).reason).toBe(
      "too_fast",
    );
    expect(evaluateSpamSignals({ honeypot: "", startedAt: now - 13 * 3_600_000, now }).reason).toBe(
      "expired",
    );
    expect(evaluateSpamSignals({ honeypot: "", now }).reason).toBe("missing");
    expect(
      evaluateSpamSignals({
        honeypot: "",
        startedAt: now - 10_000,
        now,
        text: "https://a.example https://b.example https://c.example https://d.example",
      }).reason,
    ).toBe("too_many_links");
    expect(
      evaluateSpamSignals({ honeypot: "", startedAt: now - 10_000, now, text: "hello" }).ok,
    ).toBe(true);
    expect(countLinks("see www.example.com and https://x.dev/a")).toBe(2);
  });

  it("builds owner notification content with the reference", () => {
    const message = buildSubmissionNotification({
      kind: "message",
      reference: "MSG-ABC123",
      name: "Ada",
      email: "ada@example.com",
      subject: "Collab?",
      message: "Body text",
    });
    expect(message.subject).toContain("MSG-ABC123");
    expect(message.text).toContain("ada@example.com");
    const request = buildSubmissionNotification({
      kind: "request",
      reference: "REQ-DEF456",
      name: "Grace",
      email: "grace@example.com",
      collaborationType: "open-source",
      message: "Body",
    });
    expect(request.subject).toContain("REQ-DEF456");
    expect(request.subject).toContain("open-source");
  });
});
