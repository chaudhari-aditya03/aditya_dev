import Link from "next/link";
import { Eye, Pencil, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { StatusActions, type StatusActionFn } from "@/components/admin/admin-form";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminTableShell,
  AdminTd,
  AdminTh,
  StatusBadge,
} from "@/components/admin/admin-ui";
import { buttonStyles } from "@/components/ui/button";

export interface ModuleListRow {
  id: string;
  title: string;
  subtitle?: string | null;
  badges?: ReactNode;
  meta?: string | null;
  status?: string;
}

export interface ModuleListProps {
  title: string;
  description: string;
  newHref: string;
  newLabel: string;
  rows: ModuleListRow[];
  emptyTitle: string;
  emptyDescription: string;
  /** Base path for edit links, e.g. `/admin/articles`. */
  basePath: string;
  /** Optional preview link builder (id → href). */
  previewHref?: (id: string) => string;
  /** Optional status actions (server actions passed by reference). */
  statusActions?: {
    onPublish?: StatusActionFn;
    onUnpublish?: StatusActionFn;
    onArchive?: StatusActionFn;
    onDelete?: StatusActionFn;
  };
}

/** Shared admin list layout for content modules. */
export function ModuleList({
  title,
  description,
  newHref,
  newLabel,
  rows,
  emptyTitle,
  emptyDescription,
  basePath,
  previewHref,
  statusActions,
}: ModuleListProps) {
  return (
    <div>
      <AdminPageHeader
        title={title}
        description={description}
        action={
          <Link href={newHref} className={buttonStyles({ size: "md" })}>
            <Plus aria-hidden="true" className="size-4" />
            {newLabel}
          </Link>
        }
      />

      {rows.length === 0 ? (
        <AdminEmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            <Link href={newHref} className={buttonStyles({ size: "md" })}>
              <Plus aria-hidden="true" className="size-4" />
              {newLabel}
            </Link>
          }
        />
      ) : (
        <AdminTableShell label={title}>
          <thead>
            <tr>
              <AdminTh>Item</AdminTh>
              <AdminTh>Meta</AdminTh>
              {rows.some((row) => row.status) ? <AdminTh>Status</AdminTh> : null}
              <AdminTh className="text-right">Actions</AdminTh>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <AdminTd className="min-w-48 text-text">
                  <p className="flex flex-wrap items-center gap-1.5 font-medium">
                    {row.title}
                    {row.badges}
                  </p>
                  {row.subtitle ? (
                    <p className="mt-0.5 font-mono text-[0.625rem] tracking-[0.06em] text-text-muted">
                      {row.subtitle}
                    </p>
                  ) : null}
                </AdminTd>
                <AdminTd>{row.meta ?? "—"}</AdminTd>
                {rows.some((item) => item.status) ? (
                  <AdminTd>{row.status ? <StatusBadge status={row.status} /> : "—"}</AdminTd>
                ) : null}
                <AdminTd>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Link
                        href={`${basePath}/${row.id}`}
                        className={buttonStyles({ variant: "secondary", size: "sm" })}
                      >
                        <Pencil aria-hidden="true" className="size-3.5" />
                        Edit
                      </Link>
                      {previewHref ? (
                        <Link
                          href={previewHref(row.id)}
                          className={buttonStyles({ variant: "signal", size: "sm" })}
                        >
                          <Eye aria-hidden="true" className="size-3.5" />
                          Preview
                        </Link>
                      ) : null}
                    </div>
                    {statusActions ? (
                      <StatusActions
                        id={row.id}
                        status={row.status ?? "draft"}
                        itemLabel={row.title}
                        {...statusActions}
                      />
                    ) : null}
                  </div>
                </AdminTd>
              </tr>
            ))}
          </tbody>
        </AdminTableShell>
      )}
    </div>
  );
}
