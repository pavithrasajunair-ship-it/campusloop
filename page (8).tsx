import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { SignupForm } from "@/components/AuthForms";
import { getViewer } from "@/lib/auth";

export const metadata = { title: "Join CampusLoop" };

export default async function SignupPage() {
  if (await getViewer()) redirect("/");
  return (
    <AuthShell title="Join your campus." sub="Free for students. Takes about a minute.">
      <SignupForm />
    </AuthShell>
  );
}
