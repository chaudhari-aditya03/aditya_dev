import { NextResponse } from "next/server";
import { requireAdmin } from "@/features/auth/require-admin";
import { recordAuditEvent } from "@/features/auth/audit";
import { createMediaAsset } from "@/features/media/media.service";
import { MEDIA_MAX_UPLOAD_BYTES, MediaProcessingError } from "@/lib/media";
import { AppError } from "@/lib/errors";
import { assertRateLimit, buildRateLimitKey, RateLimitExceededError } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

/**
 * Admin media upload: same-origin + requireAdmin + per-admin rate limit.
 * Files are validated, re-encoded to WebP, and stored with an alt text.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request origin could not be verified." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  try {
    await assertRateLimit("mediaUploadAdmin", buildRateLimitKey("media-upload", "admin", admin.id));
  } catch (error) {
    if (error instanceof RateLimitExceededError) {
      return NextResponse.json(
        { ok: false, error: "Upload limit reached — please wait before uploading more." },
        {
          status: 429,
          headers: { ...NO_STORE_HEADERS, "Retry-After": String(error.retryAfterSeconds) },
        },
      );
    }
    return NextResponse.json(
      { ok: false, error: "Upload is unavailable right now." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Please upload the image as multipart form data." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const file = formData.get("file");
  const altValue = formData.get("alt");
  const alt = typeof altValue === "string" && altValue.trim() !== "" ? altValue.trim() : null;
  if (!(file instanceof File)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Choose an image file to upload.",
        fieldErrors: { file: ["Choose an image file to upload."] },
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "That file is empty.", fieldErrors: { file: ["That file is empty."] } },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (file.size > MEDIA_MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error: `File is too large (max ${Math.round(MEDIA_MAX_UPLOAD_BYTES / 1024 / 1024)} MB).`,
        fieldErrors: { file: ["File exceeds the 5 MB upload limit."] },
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const created = await createMediaAsset({
      adminId: admin.id,
      buffer,
      alt,
      originalName: file.name,
    });
    await recordAuditEvent({
      adminUserId: admin.id,
      actorEmail: admin.email,
      action: "upload",
      resource: "media",
      resourceId: created.id,
      summary: `Uploaded media ${created.originalName ?? created.id}`,
    });
    return NextResponse.json(
      { ok: true, data: created },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof MediaProcessingError) {
      return NextResponse.json(
        { ok: false, error: error.message, fieldErrors: { file: [error.message] } },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    if (error instanceof AppError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.status, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { ok: false, error: "Upload failed. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
