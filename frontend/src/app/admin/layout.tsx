"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FolderTree, LayoutDashboard, LogOut, Package, ShoppingCart, Store } from "lucide-react";
import { Skeleton } from "@/components/ui/card";
import { useRequireAuth } from "@/hooks/useAuth";
import { STORE_NAME, cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { ready, user } = useRequireAuth({ admin: true });
  const logout = useAuthStore((s) => s.logout);
  const pathname = usePathname();
  const router = useRouter();

  function onLogout() {
    if (!confirm("Log out of the admin portal?")) return;
    logout();
    router.replace("/login");
  }

  if (!ready) {
    return (
      <div className="grid gap-4 p-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/40 md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b bg-card md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-4 py-4 md:block">
          <Link href="/admin" className="font-display text-lg font-semibold text-primary">
            {STORE_NAME}
            <span className="ml-2 align-middle text-xs font-sans font-semibold text-muted-foreground uppercase">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="grid size-9 place-items-center rounded-md text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive md:hidden"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:grid md:px-3">
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition",
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="size-4" /> {label}
              </Link>
            );
          })}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-accent md:mt-6"
          >
            <Store className="size-4" /> View store
          </Link>
        </nav>
        <div className="mt-auto hidden border-t p-3 md:block">
          <div className="flex items-center gap-2.5 px-2 pb-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {(user?.name?.trim()[0] ?? "A").toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.name || "Admin"}</p>
              <p className="truncate text-xs text-muted-foreground tabular-nums">{user?.phone}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="size-4" /> Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
