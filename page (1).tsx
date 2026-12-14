import { AuthShell } from "@/components/AuthShell";
import { ForgotForm } from "@/components/AuthForms";

export const metadata = { title: "Reset password" };
export default function ForgotPage() {
  return <AuthShell title="Reset password." sub="We’ll email you a link to set a new one."><ForgotForm /></AuthShell>;
}
