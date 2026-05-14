import { createFileRoute, redirect } from "@tanstack/react-router";
import { sessionStore } from "@/lib/api";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = sessionStore.get();
    throw redirect({ to: s ? "/dashboard" : "/login" });
  },
  component: () => null,
});
