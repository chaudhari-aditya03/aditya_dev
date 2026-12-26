import type { Metadata } from "next";
import { ActivityLog } from "@/components/home/activity-log";
import { CollaborationCta } from "@/components/home/collaboration-cta";
import { HomeHero } from "@/components/home/home-hero";
import { JourneyTimeline } from "@/components/home/journey-timeline";
import { LearningExperiments } from "@/components/home/learning-experiments";
import { ProjectShowcase } from "@/components/home/project-showcase";
import { StudentResources } from "@/components/home/student-resources";
import { TechEcosystem } from "@/components/home/tech-ecosystem";
import { resolveAvailability } from "@/features/settings/availability";
import { getCachedHomeData } from "@/features/settings/home.service";
import { SITE_DESCRIPTION, SITE_NAME, SITE_OWNER } from "@/lib/constants";
import { absoluteUrl, personJsonLd, serializeJsonLd, websiteJsonLd } from "@/lib/seo";
import { isSafePublicUrl } from "@/lib/url";

export const metadata: Metadata = {
  // Home shares the root route segment; set the full title explicitly.
  title: {
    absolute: `${SITE_OWNER} — Full-Stack Software Developer · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

/**
 * The real portfolio home — "The Desk". Reads one cached aggregate and passes
 * plain DTOs into each section; every section renders a designed empty state
 * when its source data is absent.
 */
export default async function HomePage() {
  const data = await getCachedHomeData({
    featuredProjectLimit: 6,
    showcaseProjectLimit: 6,
    articleLimit: 6,
    activityLimit: 6,
    learningLimit: 9,
    experimentLimit: 3,
    opportunityLimit: 4,
  });
  const availability = resolveAvailability(data.settings);
  const profile = data.profile;
  const alumni = data.education.find((entry) => entry.institution?.trim());
  const person = personJsonLd({
    name: profile?.fullName?.trim() || SITE_OWNER,
    jobTitle: profile?.role?.trim() || "Full-Stack Software Developer",
    url: absoluteUrl("/"),
    sameAs: data.socialLinks
      .filter((social) => isSafePublicUrl(social.url))
      .map((social) => social.url),
    image: profile?.avatarUrl ?? undefined,
    worksFor: profile?.company.name
      ? { name: profile.company.name, url: profile.company.url }
      : null,
    alumniOf: alumni?.institution ? { name: alumni.institution, url: alumni.institutionUrl } : null,
    knowsAbout: data.skills.slice(0, 24).map((skill) => skill.name),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(person) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd()) }}
      />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <HomeHero
          profile={data.profile}
          settings={data.settings}
          socialLinks={data.socialLinks}
          skills={data.skills}
          skillCategories={data.categories.skills}
          featuredProjects={data.featuredProjects}
          showcaseProjects={data.showcaseProjects}
          nowBuilding={data.nowBuilding}
        />

        <ProjectShowcase projects={data.showcaseProjects} categories={data.categories.projects} />

        <JourneyTimeline
          profile={data.profile}
          experience={data.experience}
          education={data.education}
          compact
        />

        <TechEcosystem skills={data.skills} skillCategories={data.categories.skills} />

        <LearningExperiments
          learningResources={data.learningResources}
          experiments={data.experiments}
          settings={data.settings}
          categories={{
            learning: data.categories.learning,
            experiments: data.categories.experiments,
          }}
        />

        <ActivityLog activities={data.activities} categories={data.categories.activities} />

        <StudentResources
          resources={data.learningResources}
          roadmaps={data.roadmaps}
          categories={data.categories.learning}
        />

        <CollaborationCta
          settings={data.settings}
          opportunities={data.opportunities}
          categories={data.categories.collaboration}
          availability={availability}
        />
      </main>
    </>
  );
}
