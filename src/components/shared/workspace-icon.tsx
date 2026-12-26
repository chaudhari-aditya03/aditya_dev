import type { ComponentType, SVGProps } from "react";
import {
  Activity,
  Award,
  BookOpen,
  Boxes,
  Brain,
  Briefcase,
  CheckCircle2,
  Cloud,
  Code,
  Container,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Globe,
  GraduationCap,
  Layers,
  LayoutTemplate,
  Link,
  Mail,
  MessageCircle,
  Palette,
  PenTool,
  Rocket,
  Search,
  Server,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Users,
  Workflow,
  Wrench,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

/** Maps every allowed `iconKey` to its Lucide component (closed registry). */
const ICON_MAP: Record<string, IconComponent> = {
  activity: Activity,
  award: Award,
  "book-open": BookOpen,
  boxes: Boxes,
  brain: Brain,
  briefcase: Briefcase,
  "check-circle": CheckCircle2,
  cloud: Cloud,
  code: Code,
  container: Container,
  cpu: Cpu,
  database: Database,
  "file-text": FileText,
  "git-branch": GitBranch,
  globe: Globe,
  "graduation-cap": GraduationCap,
  layers: Layers,
  layout: LayoutTemplate,
  link: Link,
  mail: Mail,
  "message-square": MessageCircle,
  palette: Palette,
  "pen-tool": PenTool,
  rocket: Rocket,
  search: Search,
  server: Server,
  settings: Settings,
  shield: Shield,
  smartphone: Smartphone,
  sparkles: Sparkles,
  terminal: Terminal,
  users: Users,
  workflow: Workflow,
  wrench: Wrench,
  zap: Zap,
};

export interface WorkspaceIconProps extends SVGProps<SVGSVGElement> {
  iconKey?: string | null;
  /** Fallback icon when the key is missing or unknown. */
  fallback?: "sparkles" | "layers";
}

/** Resolve an allowed icon key to a decorative Lucide icon. */
export function WorkspaceIcon({
  iconKey,
  fallback = "sparkles",
  className,
  ...props
}: WorkspaceIconProps) {
  const Icon = (iconKey ? ICON_MAP[iconKey] : undefined) ?? ICON_MAP[fallback];
  return (
    <Icon aria-hidden="true" strokeWidth={1.6} className={cn("size-4", className)} {...props} />
  );
}
