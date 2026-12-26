import { connection } from "next/server";
import { categoryLabel } from "@/config/labels";
import { listAdminSkills } from "@/features/skills/skill.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { deleteSkillAction } from "@/features/admin/simple-actions";
import { Badge } from "@/components/ui/badge";
import { ModuleList } from "@/components/admin/module-list";

export const instant = false;
export const metadata = { title: "Skills — Admin", robots: { index: false, follow: false } };

export default async function AdminSkillsPage() {
  await connection();
  const [skills, categories] = await Promise.all([
    listAdminSkills(),
    getVisibleCategories("skill"),
  ]);
  return (
    <ModuleList
      title="Skills"
      description="Stack Explorer skills grouped by category."
      newHref="/admin/skills/new"
      newLabel="New skill"
      basePath="/admin/skills"
      emptyTitle="No skills yet"
      emptyDescription="Add the first skill."
      statusActions={{ onDelete: deleteSkillAction }}
      rows={skills.map((skill) => ({
        id: skill.id,
        title: skill.name,
        subtitle: skill.slug,
        badges: (
          <>
            {skill.isCore ? <Badge variant="accent">Core</Badge> : null}
            {skill.visible ? null : <Badge variant="outline">Hidden</Badge>}
          </>
        ),
        meta: categoryLabel(categories, skill.categorySlug),
      }))}
    />
  );
}
