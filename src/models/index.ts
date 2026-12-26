/**
 * Model registry.
 *
 * Importing this module registers every Mongoose model exactly once (see
 * `defineModel` for hot-reload safety). It performs no database I/O.
 */
import { ActivityModel } from "./activity";
import { AdminAuditLogModel } from "./admin-audit-log";
import { AdminSessionModel } from "./admin-session";
import { AdminUserModel } from "./admin-user";
import { ArticleModel } from "./article";
import { CategoryModel } from "./category";
import { CollaborationOpportunityModel } from "./collaboration-opportunity";
import { CollaborationRequestModel } from "./collaboration-request";
import { ContactMessageModel } from "./contact-message";
import { EducationModel } from "./education";
import { ExperienceModel } from "./experience";
import { ExperimentModel } from "./experiment";
import { LearningResourceModel } from "./learning-resource";
import { MediaAssetModel } from "./media-asset";
import { ProfileModel } from "./profile";
import { ProjectModel } from "./project";
import { RateLimitModel } from "./rate-limit";
import { SiteSettingsModel } from "./site-settings";
import { SkillModel } from "./skill";
import { SocialLinkModel } from "./social-link";

export {
  ActivityModel,
  AdminAuditLogModel,
  AdminSessionModel,
  AdminUserModel,
  ArticleModel,
  CategoryModel,
  CollaborationOpportunityModel,
  CollaborationRequestModel,
  ContactMessageModel,
  EducationModel,
  ExperienceModel,
  ExperimentModel,
  LearningResourceModel,
  MediaAssetModel,
  ProfileModel,
  ProjectModel,
  RateLimitModel,
  SiteSettingsModel,
  SkillModel,
  SocialLinkModel,
};

/** Every model, with the collection name documented in `DATABASE_SCHEMA.md`. */
export const MODEL_REGISTRY = {
  AdminUser: AdminUserModel,
  AdminSession: AdminSessionModel,
  AdminAuditLog: AdminAuditLogModel,
  Profile: ProfileModel,
  SiteSettings: SiteSettingsModel,
  Category: CategoryModel,
  SocialLink: SocialLinkModel,
  Project: ProjectModel,
  Skill: SkillModel,
  Experience: ExperienceModel,
  Education: EducationModel,
  Activity: ActivityModel,
  Article: ArticleModel,
  LearningResource: LearningResourceModel,
  Experiment: ExperimentModel,
  CollaborationOpportunity: CollaborationOpportunityModel,
  CollaborationRequest: CollaborationRequestModel,
  ContactMessage: ContactMessageModel,
  MediaAsset: MediaAssetModel,
  RateLimit: RateLimitModel,
} as const;

export type ModelName = keyof typeof MODEL_REGISTRY;

export const ALL_MODELS = Object.values(MODEL_REGISTRY);
