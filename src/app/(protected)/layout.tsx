import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/session";

export default async function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AppShell
      username={user.username}
      displayName={user.displayName ?? user.username}
      avatar={user.avatar}
      role={user.role}
    >
      {children}
    </AppShell>
  );
}
