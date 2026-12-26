"use server";

import type { AuditAction } from "@/models/admin-audit-log";
import { runAdminMutation, type AdminActionState } from "@/features/admin/mutation";
import { bool, lines, num, optStr, statusFrom, str } from "@/features/admin/form-data";
import {
  createActivity,
  deleteActivity,
  getAdminActivityById,
  updateActivity,
} from "@/features/activities/activity.service";
import {
  createOpportunity,
  deleteOpportunity,
  getAdminOpportunityById,
  updateOpportunity,
} from "@/features/collaboration/collaboration.service";
import {
  createExperience,
  deleteExperience,
  updateExperience,
} from "@/features/experience/experience.service";
import {
  createEducation,
  deleteEducation,
  updateEducation,
} from "@/features/education/education.service";
import { createSkill, deleteSkill, updateSkill } from "@/features/skills/skill.service";
import {
  createSocialLink,
  deleteSocialLink,
  updateSocialLink,
} from "@/features/social-links/social-link.service";

type ContentStatus = "draft" | "published" | "archived";

function verbFor(status: string): AuditAction {
  return status === "published" ? "publish" : status === "archived" ? "delete" : "update";
}

function dateOrNull(formData: FormData, name: string): Date | null {
  const value = str(formData, name);
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/* ------------------------------------------------------------------ */
/* Activities                                                          */
/* ------------------------------------------------------------------ */

const ACTIVITY_PATHS = ["/admin/activities", "/"] as const;

function activityInputFromForm(formData: FormData) {
  const linkUrl = optStr(formData, "linkUrl");
  const linkLabel = str(formData, "linkLabel");
  return {
    title: str(formData, "title"),
    description: optStr(formData, "description"),
    categorySlug: str(formData, "categorySlug"),
    occurredAt: dateOrNull(formData, "occurredAt") ?? new Date(),
    link: linkUrl && linkLabel ? { label: linkLabel, href: linkUrl } : null,
    status: statusFrom(formData),
    isSample: bool(formData, "isSample"),
    needsReview: bool(formData, "needsReview"),
    source: str(formData, "source") || "manual",
    sourceRef: optStr(formData, "sourceRef"),
  };
}

export async function saveActivity(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = activityInputFromForm(formData);
  return runAdminMutation(
    {
      resource: "activity",
      verb: id ? verbFor(input.status) : "create",
      resourceId: id || input.title,
      summary: id ? `Updated activity "${input.title}"` : `Created activity "${input.title}"`,
      revalidatePaths: [...ACTIVITY_PATHS],
    },
    async () => {
      const saved = id ? await updateActivity(id, input) : await createActivity(input);
      return { id: saved.id };
    },
  );
}

export async function deleteActivityAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "activity",
      verb: "delete",
      resourceId: id,
      summary: `Deleted activity ${id}`,
      revalidatePaths: [...ACTIVITY_PATHS],
    },
    async () => {
      await deleteActivity(id);
      return { id };
    },
  );
}

export async function setActivityStatus(id: string, status: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "activity",
      verb: verbFor(status),
      resourceId: id,
      summary: `Set activity ${id} status to ${status}`,
      revalidatePaths: [...ACTIVITY_PATHS],
    },
    async () => {
      const current = await getAdminActivityById(id);
      if (!current) throw new Error("Activity not found");
      await updateActivity(id, {
        title: current.title,
        description: current.description,
        categorySlug: current.categorySlug,
        occurredAt: new Date(current.occurredAt),
        link: current.link,
        status: status as ContentStatus,
        isSample: current.isSample,
        needsReview: current.needsReview,
        source: current.source,
        sourceRef: current.sourceRef,
      });
      return { id, status };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Opportunities                                                       */
/* ------------------------------------------------------------------ */

const OPPORTUNITY_PATHS = ["/admin/opportunities", "/collaborate", "/"] as const;

function opportunityInputFromForm(formData: FormData) {
  const labels = lines(formData, "linkLabels");
  const urls = lines(formData, "linkUrls");
  const links = urls
    .map((url, index) => ({ label: labels[index] || url, url }))
    .filter((link) => link.url)
    .slice(0, 3);
  return {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    categorySlug: str(formData, "categorySlug"),
    progress: str(formData, "progress") || "open",
    skillsNeeded: lines(formData, "skillsNeeded"),
    links,
    status: statusFrom(formData),
    order: num(formData, "order"),
    isSample: bool(formData, "isSample"),
    needsReview: bool(formData, "needsReview"),
  };
}

export async function saveOpportunity(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = opportunityInputFromForm(formData);
  return runAdminMutation(
    {
      resource: "opportunity",
      verb: id ? verbFor(input.status) : "create",
      resourceId: id || input.slug,
      summary: id ? `Updated opportunity "${input.title}"` : `Created opportunity "${input.title}"`,
      revalidatePaths: [...OPPORTUNITY_PATHS],
    },
    async () => {
      const saved = id ? await updateOpportunity(id, input) : await createOpportunity(input);
      return { id: saved.id };
    },
  );
}

export async function deleteOpportunityAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "opportunity",
      verb: "delete",
      resourceId: id,
      summary: `Deleted opportunity ${id}`,
      revalidatePaths: [...OPPORTUNITY_PATHS],
    },
    async () => {
      await deleteOpportunity(id);
      return { id };
    },
  );
}

export async function setOpportunityStatus(id: string, status: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "opportunity",
      verb: verbFor(status),
      resourceId: id,
      summary: `Set opportunity ${id} status to ${status}`,
      revalidatePaths: [...OPPORTUNITY_PATHS],
    },
    async () => {
      const current = await getAdminOpportunityById(id);
      if (!current) throw new Error("Opportunity not found");
      await updateOpportunity(id, {
        title: current.title,
        slug: current.slug,
        summary: current.summary,
        description: current.description,
        categorySlug: current.categorySlug,
        progress: current.progress,
        skillsNeeded: current.skillsNeeded,
        links: current.links,
        status: status as ContentStatus,
        order: current.order,
        isSample: current.isSample,
        needsReview: current.needsReview,
      });
      return { id, status };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Experience / Education / Skills / Social links                      */
/* ------------------------------------------------------------------ */

function simpleVerb(id: string): AuditAction {
  return id ? "update" : "create";
}

const SIMPLE_PATHS: Record<string, readonly string[]> = {
  experience: ["/admin/experience", "/"],
  education: ["/admin/education", "/"],
  skill: ["/admin/skills", "/lab", "/"],
  social_link: ["/admin/social-links", "/"],
};

export async function saveExperience(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = {
    company: str(formData, "company"),
    companyUrl: optStr(formData, "companyUrl"),
    role: str(formData, "role"),
    employmentType: optStr(formData, "employmentType"),
    location: optStr(formData, "location"),
    startDate: dateOrNull(formData, "startDate"),
    endDate: dateOrNull(formData, "endDate"),
    isCurrent: bool(formData, "isCurrent"),
    summary: optStr(formData, "summary"),
    description: optStr(formData, "description"),
    skills: lines(formData, "skills"),
    achievements: lines(formData, "achievements"),
    visible: bool(formData, "visible"),
    order: num(formData, "order"),
  };
  return runAdminMutation(
    {
      resource: "experience",
      verb: simpleVerb(id),
      resourceId: id || input.company,
      summary: id
        ? `Updated experience at ${input.company}`
        : `Created experience at ${input.company}`,
      revalidatePaths: SIMPLE_PATHS.experience,
    },
    async () => {
      const saved = id ? await updateExperience(id, input) : await createExperience(input);
      return { id: saved.id };
    },
  );
}

export async function deleteExperienceAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "experience",
      verb: "delete",
      resourceId: id,
      summary: `Deleted experience entry ${id}`,
      revalidatePaths: SIMPLE_PATHS.experience,
    },
    async () => {
      await deleteExperience(id);
      return { id };
    },
  );
}

export async function saveEducation(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = {
    institution: optStr(formData, "institution"),
    institutionUrl: optStr(formData, "institutionUrl"),
    degree: str(formData, "degree"),
    field: optStr(formData, "field"),
    location: optStr(formData, "location"),
    startDate: dateOrNull(formData, "startDate"),
    endDate: dateOrNull(formData, "endDate"),
    isCurrent: bool(formData, "isCurrent"),
    description: optStr(formData, "description"),
    highlights: lines(formData, "highlights"),
    visible: bool(formData, "visible"),
    order: num(formData, "order"),
  };
  return runAdminMutation(
    {
      resource: "education",
      verb: simpleVerb(id),
      resourceId: id || input.degree,
      summary: id ? `Updated education "${input.degree}"` : `Created education "${input.degree}"`,
      revalidatePaths: SIMPLE_PATHS.education,
    },
    async () => {
      const saved = id ? await updateEducation(id, input) : await createEducation(input);
      return { id: saved.id };
    },
  );
}

export async function deleteEducationAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "education",
      verb: "delete",
      resourceId: id,
      summary: `Deleted education entry ${id}`,
      revalidatePaths: SIMPLE_PATHS.education,
    },
    async () => {
      await deleteEducation(id);
      return { id };
    },
  );
}

export async function saveSkill(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = {
    name: str(formData, "name"),
    slug: str(formData, "slug"),
    categorySlug: str(formData, "categorySlug"),
    description: str(formData, "description"),
    usageNote: optStr(formData, "usageNote"),
    iconKey: optStr(formData, "iconKey"),
    isCore: bool(formData, "isCore"),
    visible: bool(formData, "visible"),
    order: num(formData, "order"),
  };
  return runAdminMutation(
    {
      resource: "skill",
      verb: simpleVerb(id),
      resourceId: id || input.slug,
      summary: id ? `Updated skill "${input.name}"` : `Created skill "${input.name}"`,
      revalidatePaths: SIMPLE_PATHS.skill,
    },
    async () => {
      const saved = id ? await updateSkill(id, input) : await createSkill(input);
      return { id: saved.id };
    },
  );
}

export async function deleteSkillAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "skill",
      verb: "delete",
      resourceId: id,
      summary: `Deleted skill ${id}`,
      revalidatePaths: SIMPLE_PATHS.skill,
    },
    async () => {
      await deleteSkill(id);
      return { id };
    },
  );
}

export async function saveSocialLink(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = {
    platform: str(formData, "platform") || "website",
    label: str(formData, "label"),
    url: optStr(formData, "url"),
    iconKey: optStr(formData, "iconKey"),
    visible: bool(formData, "visible"),
    order: num(formData, "order"),
  };
  return runAdminMutation(
    {
      resource: "social_link",
      verb: simpleVerb(id),
      resourceId: id || input.label,
      summary: id ? `Updated social link "${input.label}"` : `Created social link "${input.label}"`,
      revalidatePaths: SIMPLE_PATHS.social_link,
    },
    async () => {
      const saved = id ? await updateSocialLink(id, input) : await createSocialLink(input);
      return { id: saved.id };
    },
  );
}

export async function deleteSocialLinkAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "social_link",
      verb: "delete",
      resourceId: id,
      summary: `Deleted social link ${id}`,
      revalidatePaths: SIMPLE_PATHS.social_link,
    },
    async () => {
      await deleteSocialLink(id);
      return { id };
    },
  );
}
