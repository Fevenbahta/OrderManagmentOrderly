import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { sessionStore } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    if (!sessionStore.get()) throw redirect({ to: "/login" });
  },
  component: AuthLayout,
});

function AuthLayout() {
  const { session } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!session && typeof window !== "undefined" && !sessionStore.get()) {
      navigate({ to: "/login" });
    }
  }, [session, navigate]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b border-border flex items-center px-4 gap-3 bg-background/80 backdrop-blur sticky top-0 z-10">
            <SidebarTrigger />
            <div className="text-sm text-muted-foreground">
              Signed in as <span className="text-foreground font-medium">{session?.fullName}</span>
            </div>
          </header>
          <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
