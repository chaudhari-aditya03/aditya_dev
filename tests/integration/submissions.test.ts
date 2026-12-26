import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { runSeed } from "../../scripts/seed/run";
import { POST as postContact } from "@/app/api/contact/route";
import { POST as postCollaboration } from "@/app/api/collaborations/route";
import { ContactMessageModel } from "@/models/contact-message";
import { CollaborationRequestModel } from "@/models/collaboration-request";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_submissions_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
  await runSeed();
});

const ORIGIN = "http://localhost:3000";

function contactRequest(
  overrides: Record<string, unknown> = {},
  headers: Record<string, string> = {},
) {
  return new Request(`${ORIGIN}/api/contact`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      "user-agent": "vitest-submissions-test",
      ...headers,
    },
    body: JSON.stringify({
      name: "Ada Lovelace",
      email: "ada@example.com",
      subject: "Hello from the test suite",
      message: "This is a comfortably long contact message for handler tests.",
      website: "",
      formStartedAt: String(Date.now() - 30_000),
      ...overrides,
    }),
  });
}

function collaborationRequest(overrides: Record<string, unknown> = {}) {
  return new Request(`${ORIGIN}/api/collaborations`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      "user-agent": "vitest-submissions-test",
    },
    body: JSON.stringify({
      name: "Grace Hopper",
      email: "grace@example.com",
      role: "Compiler pioneer",
      collaborationType: "student-project",
      projectDescription: "A student project collaboration idea that is long enough to pass.",
      links: [],
      website: "",
      formStartedAt: String(Date.now() - 30_000),
      ...overrides,
    }),
  });
}

describe("POST /api/contact", () => {
  it("stores a valid message with a reference and hashed IP metadata", async () => {
    const response = await postContact(contactRequest());
    expect(response.status).toBe(201);
    const payload = (await response.json()) as { ok: boolean; data: { reference: string } };
    expect(payload.ok).toBe(true);
    expect(payload.data.reference).toMatch(/^MSG-[A-Z0-9]{6}$/);
    expect(response.headers.get("cache-control")).toContain("no-store");

    const stored = await ContactMessageModel.findOne({ reference: payload.data.reference }).lean();
    expect(stored).toBeTruthy();
    expect(stored?.status).toBe("new");
    expect(stored?.email).toBe("ada@example.com");
    expect(stored?.ipHash).toBeTruthy();
    expect(stored?.ipHash).not.toContain("127.0.0.1");
    expect(stored?.notificationSentAt).toBeNull();
  });

  it("returns field errors for invalid input and stores nothing", async () => {
    const response = await postContact(
      contactRequest({ email: "not-an-email", message: "short", status: "replied" }),
    );
    expect(response.status).toBe(400);
    const payload = (await response.json()) as {
      ok: boolean;
      fieldErrors?: Record<string, string[]>;
    };
    expect(payload.ok).toBe(false);
    expect(payload.fieldErrors?.email).toBeTruthy();
    expect(payload.fieldErrors?.message).toBeTruthy();
    expect(await ContactMessageModel.countDocuments()).toBe(0);
  });

  it("silently accepts honeypot and too-fast submissions without storing", async () => {
    const honeypot = await postContact(contactRequest({ website: "https://spam.example" }));
    expect(honeypot.status).toBe(202);
    const honeypotBody = (await honeypot.json()) as { data: { reference: string | null } };
    expect(honeypotBody.data.reference).toBeNull();

    const fast = await postContact(contactRequest({ formStartedAt: String(Date.now()) }));
    expect(fast.status).toBe(202);

    expect(await ContactMessageModel.countDocuments()).toBe(0);
  });

  it("rejects cross-origin requests with 403", async () => {
    const response = await postContact(contactRequest({}, { origin: "https://evil.example.com" }));
    expect(response.status).toBe(403);
    expect(await ContactMessageModel.countDocuments()).toBe(0);
  });

  it("rate limits repeated submissions from one IP (429 with Retry-After)", async () => {
    const statuses: number[] = [];
    let retryAfter: string | null = null;
    for (let i = 0; i < 5; i += 1) {
      const response = await postContact(contactRequest({ email: `sender${i}@example.com` }));
      statuses.push(response.status);
      if (response.status === 429) retryAfter = response.headers.get("retry-after");
    }
    expect(statuses).toContain(429);
    expect(statuses.filter((status) => status === 201)).toHaveLength(3);
    expect(Number(retryAfter)).toBeGreaterThan(0);
    expect(await ContactMessageModel.countDocuments()).toBe(3);
  });
});

describe("POST /api/collaborations", () => {
  it("stores a valid request against a seeded collaboration type", async () => {
    const response = await postCollaboration(collaborationRequest());
    expect(response.status).toBe(201);
    const payload = (await response.json()) as { ok: boolean; data: { reference: string } };
    expect(payload.data.reference).toMatch(/^REQ-[A-Z0-9]{6}$/);

    const stored = await CollaborationRequestModel.findOne({
      reference: payload.data.reference,
    }).lean();
    expect(stored?.collaborationType).toBe("student-project");
    expect(stored?.status).toBe("new");
  });

  it("rejects unknown collaboration types and short descriptions", async () => {
    const unknownType = await postCollaboration(
      collaborationRequest({ collaborationType: "not-a-real-type" }),
    );
    expect(unknownType.status).toBe(400);

    const short = await postCollaboration(
      collaborationRequest({ projectDescription: "too short" }),
    );
    expect(short.status).toBe(400);
    const payload = (await short.json()) as { fieldErrors?: Record<string, string[]> };
    expect(payload.fieldErrors?.projectDescription).toBeTruthy();

    expect(await CollaborationRequestModel.countDocuments()).toBe(0);
  });
});
