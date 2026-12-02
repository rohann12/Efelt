"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { useSessionRefresh } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { getData } from "@/lib/api";
import { STORE_NAME, cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import type { Category } from "@/types";

function AccountMenu() {
  const { user, hydrated, logout } = useAuthStore();
  // Keeps the saved user (and the Admin link) in sync with the server.
  useSessionRefresh();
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
      <Button asChild variant="ghost" size="sm" className="h-10 px-3">
        <Link href="/login">
          <User /> <span className="hidden sm:inline">Log in</span>
        </Link>
      </Button>
    );
  }

  const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.9375rem] font-medium hover:bg-accent";
  return (
    <div className="relative" ref={ref}>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Account"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="bg-card/70 ring-1 ring-foreground/10"
      >
        {user.name?.trim() ? (
          <span className="font-display text-base font-semibold text-primary">
            {user.name.trim()[0].toUpperCase()}
          </span>
        ) : (
          <User />
        )}
      </Button>
      {open && (
        <div className="animate-pop-in absolute right-0 z-50 mt-2 w-60 rounded-2xl border bg-popover p-2 shadow-[0_24px_48px_-20px_oklch(0.35_0.05_50/0.35)]">
          <div className="px-3 py-2 text-sm text-muted-foreground">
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
  const pathname = usePathname();
  const navLink = (active: boolean) =>
    cn(
      "rounded-full px-3.5 py-2 transition",
      active ? "felt bg-foreground text-background" : "text-foreground/75 hover:bg-card hover:text-foreground",
    );

  function onSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q")?.toString().trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-foreground/[0.06] bg-background/80 backdrop-blur-md">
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
        <Link
          href="/"
          className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-primary sm:text-2xl"
        >
          <span aria-hidden className="blob felt grid size-8 place-items-center bg-primary text-base text-primary-foreground">
            ✿
          </span>
          {STORE_NAME}
        </Link>
        <nav className="ml-6 hidden items-center gap-1 text-[0.9375rem] font-semibold md:flex">
          <Link href="/shop" className={navLink(pathname === "/shop")}>
            Shop all
          </Link>
          {categories?.slice(0, 4).map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className={navLink(false)}>
              {c.name}
            </Link>
          ))}
        </nav>
        <form onSubmit={onSearch} className="ml-auto hidden w-64 lg:block">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" placeholder="Search products" className="h-10 rounded-full bg-card/80 pl-10" />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          <AccountMenu />
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label={`Cart, ${count} items`}
            className="relative bg-card/70 ring-1 ring-foreground/10"
          >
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
        <div className="border-t border-foreground/[0.06] bg-background md:hidden">
          <div className="container-page grid gap-1 py-4">
            <form onSubmit={onSearch} className="mb-2">
              <Input name="q" placeholder="Search products" className="rounded-full" />
            </form>
            <Link
              href="/shop"
              className="rounded-xl px-3 py-2.5 font-semibold hover:bg-card"
              onClick={() => setMenuOpen(false)}
            >
              Shop all
            </Link>
            {categories?.map((c) => (
              <div key={c.id}>
                <Link
                  href={`/shop?category=${c.slug}`}
                  className="block rounded-xl px-3 py-2.5 font-semibold hover:bg-card"
                  onClick={() => setMenuOpen(false)}
                >
                  {c.name}
                </Link>
                {c.children.map((child) => (
                  <Link
                    key={child.id}
                    href={`/shop?category=${child.slug}`}
                    className="block rounded-xl px-7 py-2 text-[0.9375rem] text-muted-foreground hover:bg-card"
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
  const link = "text-secondary-foreground/80 hover:text-secondary-foreground";
  return (
    <footer className="felt relative mt-24 overflow-hidden rounded-t-[2.5rem] bg-secondary/60 sm:rounded-t-[3.5rem]">
      <div aria-hidden className="blob felt absolute -top-24 -right-16 size-72 bg-secondary" />
      <div aria-hidden className="blob felt absolute -bottom-28 -left-20 size-64 bg-accent/80" />
      <div className="container-page relative grid gap-8 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl font-semibold text-primary">{STORE_NAME}</p>
          <p className="mt-2 max-w-sm text-secondary-foreground/80">
            Soft, handmade felt goods, cut and stitched by hand in small batches.
          </p>
        </div>
        <div className="grid content-start gap-2 text-[0.9375rem]">
          <p className="font-semibold text-secondary-foreground">Shop</p>
          <Link href="/shop" className={link}>
            All products
          </Link>
          <Link href="/cart" className={link}>
            Cart
          </Link>
        </div>
        <div className="grid content-start gap-2 text-[0.9375rem]">
          <p className="font-semibold text-secondary-foreground">Account</p>
          <Link href="/orders" className={link}>
            My orders
          </Link>
          <Link href="/account" className={link}>
            Profile &amp; addresses
          </Link>
        </div>
      </div>
      <div className="container-page relative border-t border-secondary-foreground/10 py-6 text-sm text-secondary-foreground/70">
        © {new Date().getFullYear()} {STORE_NAME} · Cash on delivery across Nepal
      </div>
    </footer>
  );
}
