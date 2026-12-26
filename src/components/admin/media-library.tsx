"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Upload } from "lucide-react";
import type { MediaAssetDTO } from "@/features/media/media.types";
import type { MediaReferenceUsage } from "@/features/media/media.types";
import { updateMediaAltAction } from "@/features/admin/site-actions";
import { StatusActions } from "@/components/admin/admin-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { deleteMediaAction } from "@/features/admin/site-actions";

export interface MediaLibraryProps {
  assets: MediaAssetDTO[];
  usageById: Record<string, MediaReferenceUsage>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function MediaAltForm({ asset }: { asset: MediaAssetDTO }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateMediaAltAction, { ok: false });
  const [alt, setAlt] = useState(asset.alt ?? "");

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [router, state.ok]);

  return (
    <form action={formAction} className="mt-3 flex items-center gap-2">
      <input type="hidden" name="id" value={asset.id} readOnly />
      <label htmlFor={`alt-${asset.id}`} className="sr-only">
        Alt text for {asset.originalName ?? asset.id}
      </label>
      <Input
        id={`alt-${asset.id}`}
        name="alt"
        value={alt}
        onChange={(event) => setAlt(event.target.value)}
        placeholder="Alt text (required for a11y)"
        className="min-w-0 flex-1"
      />
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        disabled={pending || alt === (asset.alt ?? "")}
      >
        {pending ? (
          <Loader2
            aria-hidden="true"
            className="size-3.5 animate-spin motion-reduce:animate-none"
          />
        ) : null}
        Save alt
      </Button>
      {state.error ? (
        <p role="alert" className="text-xs text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

/** Media library: upload (WebP pipeline), alt editing, usage-aware delete. */
export function MediaLibrary({ assets, usageById }: MediaLibraryProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Choose an image file first (JPEG, PNG, or WebP, up to 5 MB).");
      return;
    }
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const data = new FormData();
      data.set("file", file);
      if (alt.trim()) data.set("alt", alt.trim());
      const response = await fetch("/api/admin/media", { method: "POST", body: data });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        data?: { url?: string };
      } | null;
      if (!response.ok || !payload?.ok) {
        setError(payload?.error ?? "Upload failed. Please try again.");
        return;
      }
      setNotice(`Uploaded as WebP${payload.data?.url ? ` — ${payload.data.url}` : ""}.`);
      setAlt("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch {
      setError("Network problem during upload. Please retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Panel padding="md">
        <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
          Upload image
        </h2>
        <form onSubmit={onUpload} className="mt-4 flex flex-col gap-3">
          {error ? (
            <p
              role="alert"
              className="rounded-sm border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          ) : null}
          {notice ? (
            <p
              role="status"
              className="rounded-sm border border-success/50 bg-success/10 px-3.5 py-2.5 text-sm text-success"
            >
              {notice}
            </p>
          ) : null}
          <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <div>
              <label
                htmlFor="media-file"
                className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
              >
                Image file (JPEG/PNG/WebP ≤ 5 MB)
              </label>
              <Input
                id="media-file"
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="mt-2"
              />
            </div>
            <div>
              <label
                htmlFor="media-alt"
                className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
              >
                Alt text
              </label>
              <Input
                id="media-alt"
                value={alt}
                onChange={(event) => setAlt(event.target.value)}
                placeholder="Describe the image"
                className="mt-2"
              />
            </div>
            <Button type="submit" size="md" disabled={pending} aria-busy={pending}>
              {pending ? (
                <Loader2
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <Upload aria-hidden="true" className="size-4" />
              )}
              {pending ? "Processing…" : "Upload"}
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-text-muted">
            Files are re-encoded to WebP (max 1600px) server-side. Fake or oversized images are
            rejected before storage.
          </p>
        </form>
      </Panel>

      {assets.length === 0 ? (
        <Panel padding="md">
          <p className="flex items-center gap-2 text-sm text-text-secondary">
            <ImagePlus aria-hidden="true" className="size-4 text-accent-text" />
            No media yet. Upload the first image above — it will appear here with its stable
            <code className="font-mono">/api/media/…</code> URL for use in content forms.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {assets.map((asset) => {
            const usage = usageById[asset.id];
            return (
              <Panel key={asset.id} padding="md" className="min-w-0">
                <div className="relative overflow-hidden rounded-sm border border-border bg-surface-2">
                  <Image
                    src={asset.url}
                    alt={asset.alt ?? ""}
                    width={asset.width}
                    height={asset.height}
                    className="aspect-[16/10] w-full object-cover"
                    sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline">{asset.mimeType}</Badge>
                  <Badge variant="neutral">{formatBytes(asset.size)}</Badge>
                  <Badge variant="neutral">
                    {asset.width}×{asset.height}
                  </Badge>
                  {usage && usage.total > 0 ? (
                    <Badge variant="accent">Used ×{usage.total}</Badge>
                  ) : (
                    <Badge variant="outline">Unused</Badge>
                  )}
                  {!asset.alt ? <Badge variant="warning">Missing alt</Badge> : null}
                </div>
                <p className="mt-2 truncate font-mono text-[0.625rem] tracking-[0.04em] text-text-muted">
                  {asset.url}
                </p>
                <MediaAltForm asset={asset} />
                <div className="mt-3 flex justify-end">
                  <StatusActions
                    id={asset.id}
                    status="published"
                    itemLabel={asset.originalName ?? asset.url}
                    onDelete={deleteMediaAction}
                  />
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
