import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { UserCard } from "@/components/layout/user-card";
import { createClient } from "@/lib/supabase/server";
import { rolDesdeUsuario } from "@/lib/auth/roles";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const rol = rolDesdeUsuario(user);
  const userSlot = <UserCard email={user.email} rol={rol} />;

  return (
    <div className="flex min-h-svh w-full">
      <AppSidebar userSlot={userSlot} rol={rol} />
      <div className="flex min-h-svh flex-1 flex-col lg:pl-64">
        <AppHeader userSlot={userSlot} rol={rol} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function AppShellSkeleton() {
  return (
    <div className="flex min-h-svh w-full">
      <div className="hidden w-64 flex-col border-r bg-sidebar lg:flex" />
      <div className="flex min-h-svh flex-1 flex-col lg:pl-64">
        <div className="h-14 border-b" />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8 lg:py-8" />
      </div>
    </div>
  );
}
