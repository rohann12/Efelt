"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { useCart } from "@/hooks/useCart";
import { getData } from "@/lib/api";
import { STORE_NAME, cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import type { Category } from "@/types";

function AccountMenu() {
  const { user, hydrated, logout } = useAuthStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!hydrated) return <div className="size-10" />;
  if (!user) {
    return (
      <Button asChild variant="ghost" size="sm" className="h-10">
        <Link href="/login">
          <User /> <span className="hidden sm:inline">Log in</span>
        </Link>
      </Button>
    );
  }

  const item = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-accent";
  return (
    <div className="relative" ref={ref}>
      <Button variant="ghost" size="icon" aria-label="Account" onClick={() => setOpen((o) => !o)}>
        <User />
      </Button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border bg-popover p-1.5 shadow-lg">
          <div className="px-3 py-2 text-xs text-muted-foreground">
            Signed in as
            <div className="truncate text-sm font-semibold text-foreground">{user.name || user.phone}</div>
          </div>
          <Link href="/orders" className={item} onClick={() => setOpen(false)}>
            <Package className="size-4" /> My orders
          </Link>
          <Link href="/account" className={item} onClick={() => setOpen(false)}>
            <User className="size-4" /> Account
          </Link>
          {user.isAdmin && (
            <Link href="/admin" className={item} onClick={() => setOpen(false)}>
              <LayoutDashboard className="size-4" /> Admin dashboard
            </Link>
          )}
          <button
            className={cn(item, "text-destructive")}
            onClick={() => {
              logout();
              setOpen(false);
              router.push("/");
            }}
          >
            <LogOut className="size-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const { count } = useCart();
  const { data: categories } = useSWR<Category[]>("/categories", getData);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();

  function onSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q")?.toString().trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X /> : <Menu />}
        </Button>
        <Link href="/" className="font-display text-xl font-semibold tracking-tight text-primary sm:text-2xl">
          {STORE_NAME}
        </Link>
        <nav className="ml-6 hidden items-center gap-5 text-sm font-semibold md:flex">
          <Link href="/shop" className="hover:text-primary">
            Shop all
          </Link>
          {categories?.slice(0, 4).map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="hover:text-primary">
              {c.name}
            </Link>
          ))}
        </nav>
        <form onSubmit={onSearch} className="ml-auto hidden w-56 lg:block">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" placeholder="Search products" className="h-9 pl-9" />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          <AccountMenu />
          <Button asChild variant="ghost" size="icon" aria-label={`Cart, ${count} items`} className="relative">
            <Link href="/cart">
              <ShoppingBag />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>
          </Button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t bg-background md:hidden">
          <div className="container-page grid gap-1 py-3">
            <form onSubmit={onSearch} className="mb-2">
              <Input name="q" placeholder="Search products" />
            </form>
            <Link href="/shop" className="rounded-md px-2 py-2 font-semibold" onClick={() => setMenuOpen(false)}>
              Shop all
            </Link>
            {categories?.map((c) => (
              <div key={c.id}>
                <Link
                  href={`/shop?category=${c.slug}`}
                  className="block rounded-md px-2 py-2 font-semibold"
                  onClick={() => setMenuOpen(false)}
                >
                  {c.name}
                </Link>
                {c.children.map((child) => (
                  <Link
                    key={child.id}
                    href={`/shop?category=${child.slug}`}
                    className="block rounded-md px-6 py-1.5 text-sm text-muted-foreground"
                    onClick={() => setMenuOpen(false)}
                  >
                    {child.name}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t bg-muted/60">
      <div className="container-page flex flex-col gap-2 py-10 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>
          <span className="font-display text-base font-semibold text-foreground">{STORE_NAME}</span> · Handmade with
          wool felt and love.
        </p>
        <p>© {new Date().getFullYear()} {STORE_NAME}. Cash on delivery available.</p>
      </div>
    </footer>
  );
}
