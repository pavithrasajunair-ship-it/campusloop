import { requireMember } from "@/lib/auth";
import { getConversations } from "@/lib/conversations";
import { MessagesShell } from "@/components/ConversationList";

export const metadata = { title: "Messages" };

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireMember();
  const items = await getConversations(viewer.user.id);
  return <MessagesShell items={items}>{children}</MessagesShell>;
}
