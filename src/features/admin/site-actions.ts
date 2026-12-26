"use server";

import { redirect } from "next/navigation";
import type { AuditAction } from "@/models/admin-audit-log";
import { runAdminMutation, type AdminActionState } from "@/features/admin/mutation";
import { bool, jsonRows, lines, num, optStr, str } from "@/features/admin/form-data";
import { updateProfile } from "@/features/profile/profile.service";
import { getSiteSettings, updateSiteSettings } from "@/features/settings/settings.service";
import {
  createCategory,
  deleteCategory,
  deleteTag,
  renameTag,
  updateCategory,
} from "@/features/taxonomy/taxonomy.service";
import {
  deleteCollaborationRequest,
  updateCollaborationRequest,
} from "@/features/collaboration/collaboration.service";
import { deleteContactMessage, updateContactMessage } from "@/features/contact/contact.service";
import { deleteMediaAsset, updateMediaAssetAlt } from "@/features/media/media.service";
import { changeAdminPassword } from "@/features/auth/service";
import { requireAdminSession } from "@/features/auth/require-admin";
import { revokeAllSessionsForAdmin } from "@/features/auth/session";
import { clearSessionCookie } from "@/features/auth/cookies";

/* ------------------------------------------------------------------ */
/* Profile + Settings                                                  */
/* ------------------------------------------------------------------ */

export async function saveProfile(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const input = {
    fullName: str(formData, "fullName"),
    headline: str(formData, "headline"),
    role: str(formData, "role"),
    company: { name: str(formData, "companyName"), url: optStr(formData, "companyUrl") },
    shortBio: str(formData, "shortBio"),
    publicEmail: optStr(formData, "publicEmail"),
    location: optStr(formData, "location"),
    avatarUrl: optStr(formData, "avatarUrl"),
    resume: {
      url: optStr(formData, "resumeUrl"),
      label: str(formData, "resumeLabel") || "Download résumé",
    },
    story: str(formData, "story"),
    journeyIntro: optStr(formData, "journeyIntro"),
    pullQuote: optStr(formData, "pullQuote"),
    beliefs: lines(formData, "beliefs"),
    philosophy: jsonRows<{ title: string; body: string }>(formData, "philosophy").filter(
      (row) => row.title && row.body,
    ),
    goals: lines(formData, "goals"),
    interests: lines(formData, "interests"),
  };
  return runAdminMutation(
    {
      resource: "profile",
      verb: "update",
      summary: "Updated the public profile",
      revalidatePaths: ["/admin/profile", "/", "/about"],
    },
    async () => {
      await updateProfile(input);
      return { ok: true };
    },
  );
}

export async function saveSettings(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const current = await getSiteSettings();
  const stats = jsonRows<{
    key: string;
    label: string;
    value: string;
    prefix: string;
    suffix: string;
    note: string;
    isPlaceholder: string;
    visible: string;
    order: string;
  }>(formData, "stats")
    .filter((row) => row.key && row.label)
    .map((row) => ({
      key: row.key,
      label: row.label,
      value: row.value === "" ? null : Number(row.value),
      prefix: row.prefix || undefined,
      suffix: row.suffix || undefined,
      note: row.note || undefined,
      isPlaceholder: row.isPlaceholder === "yes" || row.isPlaceholder === "true",
      visible: row.visible !== "no" && row.visible !== "false",
      order: Number(row.order) || 0,
    }));
  const focusAreas = jsonRows<{
    title: string;
    description: string;
    iconKey: string;
    note: string;
    visible: string;
    order: string;
  }>(formData, "focusAreas")
    .filter((row) => row.title && row.description)
    .map((row) => ({
      title: row.title,
      description: row.description,
      iconKey: row.iconKey || "sparkles",
      note: row.note || undefined,
      visible: row.visible !== "no" && row.visible !== "false",
      order: Number(row.order) || 0,
    }));

  const latestProjectIdRaw = str(formData, "latestProjectId");
  const input = {
    siteName: str(formData, "siteName"),
    tagline: str(formData, "tagline"),
    defaultSeo: {
      title: str(formData, "seoTitle"),
      description: str(formData, "seoDescription"),
      ogImageUrl: optStr(formData, "seoOgImageUrl") ?? undefined,
    },
    availability: {
      status: str(formData, "availabilityStatus") || "open",
      label: str(formData, "availabilityLabel"),
      note: optStr(formData, "availabilityNote") ?? undefined,
      acceptingCollaborations: bool(formData, "acceptingCollaborations"),
    },
    hero: {
      statusLine: str(formData, "heroStatusLine"),
      headingLines: lines(formData, "heroHeadingLines"),
      intro: str(formData, "heroIntro"),
      primaryCta: {
        label: str(formData, "primaryCtaLabel"),
        href: str(formData, "primaryCtaHref"),
      },
      secondaryCta: {
        label: str(formData, "secondaryCtaLabel"),
        href: str(formData, "secondaryCtaHref"),
      },
    },
    liveStatus: {
      workStatus: str(formData, "workStatus"),
      currentFocus: str(formData, "currentFocus"),
      exploring: lines(formData, "exploring"),
      latestProjectId:
        latestProjectIdRaw === ""
          ? (current?.liveStatus.latestProjectId ?? null)
          : latestProjectIdRaw,
    },
    stats,
    focusAreas,
    collaborationCta: {
      heading: str(formData, "collabHeading"),
      body: str(formData, "collabBody"),
      primaryLabel: str(formData, "collabPrimaryLabel"),
      secondaryLabel: str(formData, "collabSecondaryLabel"),
    },
    contactIntro: str(formData, "contactIntro"),
    footerNote: str(formData, "footerNote"),
  };

  return runAdminMutation(
    {
      resource: "settings",
      verb: "update",
      summary: "Updated site settings",
      revalidatePaths: ["/admin/settings", "/"],
    },
    async () => {
      await updateSiteSettings(input);
      return { ok: true };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Taxonomy                                                            */
/* ------------------------------------------------------------------ */

const TAXONOMY_PATHS = [
  "/admin/taxonomy",
  "/projects",
  "/journal",
  "/learning",
  "/lab",
  "/collaborate",
  "/",
] as const;

function categoryInputFromForm(formData: FormData) {
  return {
    kind: str(formData, "kind"),
    name: str(formData, "name"),
    slug: str(formData, "slug"),
    description: optStr(formData, "description"),
    iconKey: optStr(formData, "iconKey"),
    order: num(formData, "order"),
    isVisible: bool(formData, "isVisible"),
  };
}

export async function saveCategory(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = categoryInputFromForm(formData);
  const verb: AuditAction = id ? "update" : "create";
  return runAdminMutation(
    {
      resource: "taxonomy",
      verb,
      resourceId: id || `${input.kind}:${input.slug}`,
      summary: id
        ? `Updated ${input.kind} category "${input.name}"`
        : `Created ${input.kind} category "${input.name}"`,
      revalidatePaths: [...TAXONOMY_PATHS],
    },
    async () => {
      const saved = id ? await updateCategory(id, input) : await createCategory(input);
      return { id: saved.id };
    },
  );
}

export async function deleteCategoryAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "taxonomy",
      verb: "delete",
      resourceId: id,
      summary: `Deleted category ${id}`,
      revalidatePaths: [...TAXONOMY_PATHS],
    },
    async () => {
      await deleteCategory(id);
      return { id };
    },
  );
}

export async function renameTagAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const from = str(formData, "fromTag");
  const to = str(formData, "toTag");
  return runAdminMutation(
    {
      resource: "taxonomy",
      verb: "update",
      resourceId: from,
      summary: `Renamed tag "${from}" to "${to}"`,
      revalidatePaths: [...TAXONOMY_PATHS],
    },
    async () => {
      const result = await renameTag(from, to);
      return result;
    },
  );
}

export async function deleteTagAction(tag: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "taxonomy",
      verb: "delete",
      resourceId: tag,
      summary: `Deleted tag "${tag}" everywhere`,
      revalidatePaths: [...TAXONOMY_PATHS],
    },
    async () => {
      const result = await deleteTag(tag);
      return result;
    },
  );
}

/* ------------------------------------------------------------------ */
/* Submissions inbox                                                   */
/* ------------------------------------------------------------------ */

export async function updateRequestAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const id = str(formData, "id");
  const status = str(formData, "status");
  const adminNotes = optStr(formData, "adminNotes");
  return runAdminMutation(
    {
      resource: "request",
      verb: "update",
      resourceId: id,
      summary: `Updated collaboration request ${id} → ${status}`,
      revalidatePaths: ["/admin/requests", `/admin/requests/${id}`],
    },
    async () => {
      const updated = await updateCollaborationRequest(id, { status, adminNotes });
      return { id: updated.id, status: updated.status };
    },
  );
}

export async function deleteRequestAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "request",
      verb: "delete",
      resourceId: id,
      summary: `Deleted collaboration request ${id}`,
      revalidatePaths: ["/admin/requests"],
    },
    async () => {
      await deleteCollaborationRequest(id);
      return { id };
    },
  );
}

export async function updateMessageAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const id = str(formData, "id");
  const status = str(formData, "status");
  const adminNotes = optStr(formData, "adminNotes");
  return runAdminMutation(
    {
      resource: "message",
      verb: "update",
      resourceId: id,
      summary: `Updated contact message ${id} → ${status}`,
      revalidatePaths: ["/admin/messages", `/admin/messages/${id}`],
    },
    async () => {
      const updated = await updateContactMessage(id, { status, adminNotes });
      return { id: updated.id, status: updated.status };
    },
  );
}

export async function deleteMessageAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "message",
      verb: "delete",
      resourceId: id,
      summary: `Deleted contact message ${id}`,
      revalidatePaths: ["/admin/messages"],
    },
    async () => {
      await deleteContactMessage(id);
      return { id };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

export async function updateMediaAltAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const id = str(formData, "id");
  const alt = optStr(formData, "alt");
  return runAdminMutation(
    {
      resource: "media",
      verb: "update",
      resourceId: id,
      summary: `Updated alt text for media ${id}`,
      revalidatePaths: ["/admin/media"],
    },
    async () => {
      const updated = await updateMediaAssetAlt(id, alt);
      return { id: updated.id };
    },
  );
}

export async function deleteMediaAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "media",
      verb: "delete",
      resourceId: id,
      summary: `Deleted media asset ${id}`,
      revalidatePaths: ["/admin/media"],
    },
    async () => {
      await deleteMediaAsset(id);
      return { id };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Account                                                             */
/* ------------------------------------------------------------------ */

export async function changePasswordAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const currentPassword = str(formData, "currentPassword");
  const newPassword = str(formData, "newPassword");
  const confirmPassword = str(formData, "confirmPassword");
  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      error: "New passwords do not match.",
      fieldErrors: { confirmPassword: ["Passwords do not match."] },
    };
  }
  return runAdminMutation(
    {
      resource: "admin",
      verb: "password_change",
      summary: "Changed admin password",
      revalidatePaths: ["/admin/account"],
    },
    async (admin) => {
      const session = await requireAdminSession();
      await changeAdminPassword({
        adminId: admin.id,
        currentPassword,
        newPassword,
        exceptSessionId: session.sessionId,
      });
      return { id: admin.id };
    },
  );
}

export async function revokeOtherSessionsAction(): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "admin",
      verb: "revoke_sessions",
      summary: "Revoked all other admin sessions",
      revalidatePaths: ["/admin/account"],
    },
    async (admin) => {
      const session = await requireAdminSession();
      const revoked = await revokeAllSessionsForAdmin(admin.id, {
        exceptSessionId: session.sessionId,
      });
      return { revoked };
    },
  );
}

export async function signOutEverywhereAction(): Promise<AdminActionState> {
  const result = await runAdminMutation(
    {
      resource: "admin",
      verb: "revoke_sessions",
      summary: "Signed out everywhere (all sessions revoked)",
      revalidatePaths: ["/admin/account"],
    },
    async (admin) => {
      const revoked = await revokeAllSessionsForAdmin(admin.id);
      return { revoked };
    },
  );
  if (result.ok) {
    await clearSessionCookie();
    redirect("/admin/login");
  }
  return result;
}
