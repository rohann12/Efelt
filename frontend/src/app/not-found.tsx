import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-6xl">🧶</p>
      <h1 className="text-3xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="text-muted-foreground">It may have unravelled. Let&apos;s get you back on track.</p>
      <Button asChild className="mt-3">
        <Link href="/shop">Go to the shop</Link>
      </Button>
    </div>
  );
}
