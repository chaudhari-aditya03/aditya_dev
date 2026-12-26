export type ContactStatus = "new" | "read" | "replied" | "archived" | "spam";

export interface ContactMessageAdminDTO {
  id: string;
  reference: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNotes: string | null;
  notificationSentAt: string | null;
  createdAt: string;
}

export interface CreatedContactMessageDTO {
  id: string;
  reference: string;
  createdAt: string;
}
