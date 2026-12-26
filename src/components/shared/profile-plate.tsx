import Image from "next/image";
import { cn } from "@/lib/utils";
import { initialsOf } from "@/lib/format";

export interface ProfilePlateProps {
  /** Full name used for the `AC` monogram and, when non-decorative, the alt text. */
  name: string;
  /** Uploaded portrait URL, when the owner has configured one. */
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  /** Decorative when the name is already adjacent as text (hero lockup). */
  decorative?: boolean;
  className?: string;
}

const sizeStyles = {
  sm: { box: "size-10 text-xs", radius: "rounded-sm", pixels: 40 },
  md: { box: "size-12 text-sm", radius: "rounded-sm", pixels: 48 },
  lg: { box: "size-14 text-sm", radius: "rounded-md", pixels: 56 },
} as const;

/**
 * Personal lockup plate: a typographic `AC` monogram (or the uploaded portrait)
 * that puts a real person behind the wordmark. Never a Logo variant.
 */
export function ProfilePlate({
  name,
  avatarUrl,
  size = "md",
  decorative = true,
  className,
}: ProfilePlateProps) {
  const styles = sizeStyles[size];
  const initials = initialsOf(name);

  if (avatarUrl) {
    return (
      <span
        className={cn(
          "relative inline-flex shrink-0 overflow-hidden border border-border-strong bg-surface-2",
          styles.box,
          styles.radius,
          className,
        )}
      >
        <Image
          src={avatarUrl}
          alt={decorative ? "" : name}
          width={styles.pixels}
          height={styles.pixels}
          className="size-full object-cover"
          sizes={`${styles.pixels}px`}
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center border border-accent-line bg-accent-soft font-mono leading-none font-semibold tracking-[-0.02em] text-accent-text uppercase",
        styles.box,
        styles.radius,
        className,
      )}
    >
      {initials}
    </span>
  );
}
