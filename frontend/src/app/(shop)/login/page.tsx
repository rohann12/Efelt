import type { Metadata } from "next";
import { LoginFlow } from "./LoginFlow";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;
  // Only allow same-site paths, never an external URL.
  const safe = redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/";
  return (
    <div className="container-page flex justify-center py-12 sm:py-20">
      <LoginFlow redirectTo={safe} />
    </div>
  );
}
