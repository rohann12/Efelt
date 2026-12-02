"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OTPInput, type SlotProps } from "input-otp";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import { toast } from "sonner";
import { ArrowLeft, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_COUNTRY, PhoneCountrySelect } from "@/components/ui/country-picker";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form-controls";
import { mergeGuestCart } from "@/hooks/useCart";
import { errorMessage, patchData, postData } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import type { User } from "@/types";

type Step = "phone" | "code" | "profile";

function Slot({ char, isActive, hasFakeCaret }: SlotProps) {
  return (
    <div
      className={cn(
        "relative grid h-14 w-11 place-items-center rounded-lg border border-input bg-card text-2xl font-semibold text-foreground transition sm:w-12",
        isActive && "border-ring ring-[3px] ring-ring/30",
      )}
    >
      {char}
      {hasFakeCaret && <div className="absolute h-6 w-px animate-pulse bg-foreground" />}
    </div>
  );
}

export function LoginFlow({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const { setSession, setUser, token, user, hydrated } = useAuthStore();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState<string | undefined>();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  // Already logged in (e.g. opened /login directly): go straight on.
  useEffect(() => {
    if (hydrated && token && user?.name && step === "phone") router.replace(redirectTo);
  }, [hydrated, token, user, step, redirectTo, router]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  async function sendCode() {
    if (!phone || !isValidPhoneNumber(phone)) {
      toast.error("Enter a valid phone number");
      return;
    }
    setLoading(true);
    try {
      const res = await postData<{ resendInSeconds: number; devCode?: string }>("/auth/otp/request", { phone });
      setStep("code");
      setCode("");
      setResendIn(res.resendInSeconds);
      if (res.devCode) toast.info(`Dev mode: your code is ${res.devCode}`, { duration: 15000 });
      else toast.success("Code sent by SMS");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function verify(value = code) {
    if (value.length !== 6 || !phone) return;
    setLoading(true);
    try {
      const res = await postData<{ token: string; user: User; isNewUser: boolean }>("/auth/otp/verify", {
        phone,
        code: value,
      });
      setSession(res.token, res.user);
      await mergeGuestCart();
      if (res.isNewUser) {
        setStep("profile");
      } else {
        toast.success(`Welcome back${res.user.name ? `, ${res.user.name}` : ""}!`);
        router.replace(redirectTo);
      }
    } catch (err) {
      toast.error(errorMessage(err));
      setCode("");
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please tell us your name");
      return;
    }
    setLoading(true);
    try {
      const updated = await patchData<User>("/auth/me", { name: name.trim(), email: email.trim() || null });
      setUser(updated);
      toast.success(`Nice to meet you, ${updated.name}!`);
      router.replace(redirectTo);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardContent className="grid gap-6 p-6 sm:p-8">
        {step === "phone" && (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              sendCode();
            }}
          >
            <div>
              <h1 className="text-2xl font-semibold">Log in or sign up</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter your phone number and we&apos;ll text you a 6-digit code.
              </p>
            </div>
            <Field label="Phone number">
              <PhoneInput
                defaultCountry={DEFAULT_COUNTRY}
                countrySelectComponent={PhoneCountrySelect}
                value={phone}
                onChange={setPhone}
                placeholder="Phone number"
                autoFocus
              />
            </Field>
            <Button type="submit" size="lg" loading={loading}>
              <MessageSquareText /> Send code
            </Button>
          </form>
        )}

        {step === "code" && (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === 6 && !loading) verify();
            }}
          >
            <button
              type="button"
              className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              onClick={() => setStep("phone")}
            >
              <ArrowLeft className="size-4" /> Change number
            </button>
            <div>
              <h1 className="text-2xl font-semibold">Enter your code</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Sent to <span className="font-semibold text-foreground">{phone}</span>
              </p>
            </div>
            <OTPInput
              maxLength={6}
              value={code}
              onChange={setCode}
              autoFocus
              disabled={loading}
              containerClassName="flex justify-center"
              render={({ slots }) => (
                <div className="flex gap-2">
                  {slots.map((slot, i) => (
                    <Slot key={i} {...slot} />
                  ))}
                </div>
              )}
            />
            <Button type="submit" size="lg" loading={loading} disabled={code.length !== 6}>
              Verify & continue
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Didn&apos;t get it?{" "}
              {resendIn > 0 ? (
                <span>Resend in {resendIn}s</span>
              ) : (
                <button
                  type="button"
                  className="font-semibold text-primary hover:underline"
                  onClick={sendCode}
                  disabled={loading}
                >
                  Resend code
                </button>
              )}
            </p>
          </form>
        )}

        {step === "profile" && (
          <form className="grid gap-5" onSubmit={saveProfile}>
            <div>
              <h1 className="text-2xl font-semibold">Welcome! 🧶</h1>
              <p className="mt-1 text-sm text-muted-foreground">Just one more thing: what should we call you?</p>
            </div>
            <Field label="Your name" htmlFor="name">
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoFocus autoComplete="name" />
            </Field>
            <Field label="Email (optional)" htmlFor="email" hint="For order updates. We never spam.">
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </Field>
            <Button type="submit" size="lg" loading={loading}>
              Continue
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
