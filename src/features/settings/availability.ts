/**
 * Availability presentation derived from SiteSettings.
 * The status dot + text label always travel together; only `open` pulses.
 */
import type { SiteSettingsDTO } from "@/features/settings/settings.service";

export type AvailabilityStatus = "open" | "limited" | "closed";

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  open: "Available for collaboration",
  limited: "Limited availability",
  closed: "Not available right now",
};

export const AVAILABILITY_COMPACT_LABELS: Record<AvailabilityStatus, string> = {
  open: "Available",
  limited: "Limited",
  closed: "Unavailable",
};

export interface AvailabilityView {
  status: AvailabilityStatus;
  label: string;
  compactLabel: string;
  acceptingCollaborations: boolean;
}

type AvailabilitySource = Pick<SiteSettingsDTO, "availability"> | null | undefined;

export function resolveAvailability(settings: AvailabilitySource): AvailabilityView | null {
  const availability = settings?.availability;
  if (!availability) return null;

  let status: AvailabilityStatus;
  if (availability.status === "open" && availability.acceptingCollaborations === false) {
    status = "limited";
  } else if (availability.status === "open" || availability.status === "limited") {
    status = availability.status;
  } else {
    status = "closed";
  }

  return {
    status,
    label: AVAILABILITY_LABELS[status],
    compactLabel: AVAILABILITY_COMPACT_LABELS[status],
    acceptingCollaborations: status === "open",
  };
}
