import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/AuthForms";
import { getViewer } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  if (await getViewer()) redirect("/");
  const { next, error } = await searchParams;
  return (
    <AuthShell title="Welcome back." sub={error ? "That link expired or was already used. Log in to continue." : "Log in to see what’s new on your campus."}>
      <LoginForm next={next} />
    </AuthShell>
  );
}
