import {
  FlaskConical,
  FolderGit2,
  GraduationCap,
  Handshake,
  House,
  Mail,
  Newspaper,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { NavIconKey } from "@/config/navigation";
import { cn } from "@/lib/utils";

const NAV_ICONS: Record<NavIconKey, LucideIcon> = {
  home: House,
  work: FolderGit2,
  about: UserRound,
  lab: FlaskConical,
  learn: GraduationCap,
  journal: Newspaper,
  collaborate: Handshake,
  contact: Mail,
};

export interface NavIconProps {
  iconKey: NavIconKey;
  className?: string;
}

/** Decorative icon for a navigation item key. */
export function NavIcon({ iconKey, className }: NavIconProps) {
  const Icon = NAV_ICONS[iconKey];
  return <Icon aria-hidden="true" strokeWidth={1.7} className={cn("size-[1.15rem]", className)} />;
}
