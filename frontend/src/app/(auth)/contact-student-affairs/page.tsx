import type { Metadata } from "next";
import ContactStudentAffairs from "@/components/auth/contact-student-affairs";

export const metadata: Metadata = {
  title: "Contact Student Affairs · SSRS",
};

export const dynamic = "force-dynamic";

export default function ContactStudentAffairsPage() {
  const email = process.env.STUDENT_AFFAIRS_CONTACT_EMAIL?.trim() || "";
  return <ContactStudentAffairs contactEmail={email} />;
}
