import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getViewer } from "@/lib/auth";
import { getUnreadCounts } from "@/lib/queries";
import { Header } from "@/components/Header";
import { LiveRefresh } from "@/components/LiveRefresh";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: { default: "CampusLoop — Your next essential might already be on your campus", template: "%s · CampusLoop" },
  description: "A student-only marketplace to buy, sell and swap second-hand textbooks, calculators, lab gear, cycles and hostel essentials within your college.",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#F6F2EA", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const member = viewer && viewer.profile.onboarded;
  const unread = member ? await getUnreadCounts(viewer.user.id) : null;

  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-dvh">
        {member && unread && <><Header viewer={viewer} unread={unread} /><LiveRefresh userId={viewer.user.id} /></>}
        <main className={member ? "pb-24 md:pb-0" : ""}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
