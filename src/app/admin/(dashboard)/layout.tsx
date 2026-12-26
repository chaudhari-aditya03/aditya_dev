import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentAdmin } from "@/features/auth/require-admin";
import { connectDB } from "@/lib/db/mongodb";
import { CollaborationRequestModel } from "@/models/collaboration-request";
import { ContactMessageModel } from "@/models/contact-message";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Dashboard boundary: session required (proxy is only optimistic), counts for
 * inbox badges, no-store enforced by the proxy for admin routes.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await connection();
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  await connectDB();
  const [requests, messages] = await Promise.all([
    CollaborationRequestModel.countDocuments({ status: "new" }),
    ContactMessageModel.countDocuments({ status: "new" }),
  ]);

  return (
    <AdminShell
      admin={{ name: admin.name, email: admin.email, role: admin.role }}
      counts={{ requests, messages }}
    >
      {children}
    </AdminShell>
  );
}
