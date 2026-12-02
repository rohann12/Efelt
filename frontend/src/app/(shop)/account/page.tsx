"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AddressForm, AddressText } from "@/components/AddressForm";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form-controls";
import { useRequireAuth } from "@/hooks/useAuth";
import { deleteData, errorMessage, getData, patchData } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import type { Address, User } from "@/types";

function ProfileCard({ user }: { user: User }) {
  const setUser = useAuthStore((s) => s.setUser);
  const [name, setName] = useState(user.name ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      setUser(await patchData<User>("/auth/me", { name, email: email || null }));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" hint="Your login. Contact us to change it.">
            <Input value={user.phone} disabled />
          </Field>
          <Field label="Name" htmlFor="p-name">
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="Email (optional)" htmlFor="p-email">
            <Input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <div className="flex items-end">
            <Button type="submit" loading={saving}>
              Save
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default function AccountPage() {
  const { ready, user } = useRequireAuth();
  const { data: addresses, mutate } = useSWR<Address[]>(ready ? "/addresses" : null, getData);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  if (!ready || !user) {
    return (
      <div className="container-page grid max-w-3xl gap-4 py-10">
        <Skeleton className="h-48" />
      </div>
    );
  }

  async function remove(id: string) {
    if (!confirm("Delete this address?")) return;
    try {
      await deleteData(`/addresses/${id}`);
      await mutate();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div className="container-page grid max-w-3xl gap-6 py-8 sm:py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">My account</h1>
      <ProfileCard user={user} />
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Addresses</CardTitle>
          {editing === null && (
            <Button variant="outline" size="sm" onClick={() => setEditing("new")}>
              <Plus /> Add
            </Button>
          )}
        </CardHeader>
        <CardContent className="grid gap-3">
          {editing === "new" && (
            <div className="rounded-lg border border-dashed p-4">
              <AddressForm
                defaultName={user.name ?? ""}
                defaultPhone={user.phone}
                onSaved={async () => {
                  await mutate();
                  setEditing(null);
                }}
                onCancel={() => setEditing(null)}
              />
            </div>
          )}
          {addresses?.length === 0 && editing !== "new" && (
            <p className="text-sm text-muted-foreground">No saved addresses yet.</p>
          )}
          {addresses?.map((a) =>
            editing === a.id ? (
              <div key={a.id} className="rounded-lg border border-dashed p-4">
                <AddressForm
                  initial={a}
                  onSaved={async () => {
                    await mutate();
                    setEditing(null);
                  }}
                  onCancel={() => setEditing(null)}
                />
              </div>
            ) : (
              <div key={a.id} className="flex gap-3 rounded-lg border p-4">
                <div className="flex-1">
                  <AddressText address={a} />
                </div>
                <div className="flex flex-col items-end gap-2">
                  {a.isDefault && <Badge>Default</Badge>}
                  <div className="flex">
                    <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEditing(a.id)}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Delete" onClick={() => remove(a.id)}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              </div>
            ),
          )}
        </CardContent>
      </Card>
    </div>
  );
}
