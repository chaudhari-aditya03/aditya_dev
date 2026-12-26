import { describe, expect, it } from "vitest";
import sharp from "sharp";
import {
  buildMediaUrl,
  detectImageMime,
  extractMediaAssetId,
  MediaProcessingError,
  processImage,
  sanitizeOriginalName,
} from "@/lib/media";

async function makePng(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 34, g: 211, b: 238 } },
  })
    .png()
    .toBuffer();
}

async function expectMediaError(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toBeInstanceOf(MediaProcessingError);
  await expect(promise).rejects.toMatchObject({ code });
}

describe("media detection and URL helpers", () => {
  it("detects JPEG, PNG, and WebP by magic bytes only", async () => {
    const png = await makePng(8, 8);
    expect(detectImageMime(png)).toEqual({ mime: "image/png", format: "png" });

    const jpeg = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } })
      .jpeg()
      .toBuffer();
    expect(detectImageMime(jpeg)).toEqual({ mime: "image/jpeg", format: "jpeg" });

    const webp = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } })
      .webp()
      .toBuffer();
    expect(detectImageMime(webp)).toEqual({ mime: "image/webp", format: "webp" });

    expect(
      detectImageMime(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>")),
    ).toBeNull();
    expect(detectImageMime(Buffer.from("GIF89a0000000000"))).toBeNull();
    expect(detectImageMime(Buffer.alloc(0))).toBeNull();
  });

  it("builds and parses canonical media URLs", () => {
    const id = "0123456789abcdef01234567";
    expect(buildMediaUrl(id)).toBe(`/api/media/${id}`);
    expect(extractMediaAssetId(`/api/media/${id}`)).toBe(id);
    expect(extractMediaAssetId(`/api/media/${id}?v=1`)).toBe(id);
    expect(extractMediaAssetId(`/api/media/${id.toUpperCase()}`)).toBe(id);
    expect(extractMediaAssetId(`/api/media/${id}/extra`)).toBeNull();
    expect(
      extractMediaAssetId("https://example.com/api/media/0123456789abcdef01234567"),
    ).toBeNull();
    expect(extractMediaAssetId("/api/media/not-an-id")).toBeNull();
  });

  it("sanitizes display-only original filenames", () => {
    expect(sanitizeOriginalName("C:\\Users\\me\\photo name.png")).toBe("photo name.png");
    expect(sanitizeOriginalName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeOriginalName("bad\u0000name\n.png")).toBe("badname .png".replace(" ", ""));
    expect(sanitizeOriginalName("   ")).toBeNull();
    expect(sanitizeOriginalName(null)).toBeNull();
    expect(sanitizeOriginalName("a".repeat(500))).toHaveLength(160);
  });
});

describe("image processing pipeline", () => {
  it("re-encodes a PNG to WebP and reports authoritative output dimensions", async () => {
    const png = await makePng(64, 32);
    const processed = await processImage(png);
    expect(processed.mimeType).toBe("image/webp");
    expect(processed.sourceMime).toBe("image/png");
    expect(processed.width).toBe(64);
    expect(processed.height).toBe(32);
    expect(processed.size).toBe(processed.buffer.length);
    expect(processed.size).toBeLessThanOrEqual(2 * 1024 * 1024);
    expect(detectImageMime(processed.buffer)).toEqual({ mime: "image/webp", format: "webp" });
  });

  it("resizes oversized dimensions down inside the requested box without enlarging", async () => {
    const large = await makePng(2400, 1200);
    const processed = await processImage(large, { maxDimension: 1600 });
    expect(processed.width).toBe(1600);
    expect(processed.height).toBe(800);

    const small = await makePng(40, 20);
    const unchanged = await processImage(small, { maxDimension: 1600 });
    expect(unchanged.width).toBe(40);
    expect(unchanged.height).toBe(20);
  });

  it("rejects empty, oversized, unsupported, and corrupt inputs with typed errors", async () => {
    await expectMediaError(processImage(Buffer.alloc(0)), "INVALID_IMAGE");
    await expectMediaError(
      processImage(Buffer.from("hello world, not an image")),
      "UNSUPPORTED_TYPE",
    );
    await expectMediaError(processImage(Buffer.from("<svg></svg>")), "UNSUPPORTED_TYPE");

    const png = await makePng(8, 8);
    await expectMediaError(processImage(png, { maxInputBytes: 10 }), "UPLOAD_TOO_LARGE");

    // Valid PNG magic bytes followed by corrupt data.
    const corrupt = Buffer.concat([png.subarray(0, 8), Buffer.alloc(64, 1)]);
    await expectMediaError(processImage(corrupt), "INVALID_IMAGE");

    // Output cap: any encoded output larger than the effective cap is refused.
    await expectMediaError(
      processImage(await makePng(64, 64), { maxProcessedBytes: 10 }),
      "OUTPUT_TOO_LARGE",
    );
  });

  it("rejects animated images (multi-page WebP)", async () => {
    const frame1 = await makePng(16, 16);
    const frame2 = await sharp({
      create: { width: 16, height: 16, channels: 3, background: "#f00" },
    })
      .png()
      .toBuffer();
    const animated = await sharp([frame1, frame2], { join: { animated: true } })
      .webp({ delay: [100, 100] })
      .toBuffer();
    expect(animated.length).toBeGreaterThan(0);
    // The animated image should be refused either by animation detection or decode.
    await expect(processImage(animated)).rejects.toMatchObject({ code: "ANIMATED_NOT_SUPPORTED" });
  });
});
