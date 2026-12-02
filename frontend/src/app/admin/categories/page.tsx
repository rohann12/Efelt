"use client";

import { useState } from "react";
import useSWR from "swr";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { categoryOptions } from "@/components/admin/categoryOptions";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, Skeleton } from "@/components/ui/card";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form-controls";
import { Select } from "@/components/ui/select";
import { deleteData, errorMessage, getData, postData, putData } from "@/lib/api";
import type { Category } from "@/types";

interface FormValues {
  name: string;
  description: string;
  imageUrl: string;
  parentId: string;
  sortOrder: string;
  isActive: boolean;
}

function CategoryForm({
  category,
  tree,
  onDone,
}: {
  category?: Category;
  tree: Category[];
  onDone: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
      imageUrl: category?.imageUrl ?? "",
      parentId: category?.parentId ?? "",
      sortOrder: String(category?.sortOrder ?? 0),
      isActive: category?.isActive ?? true,
    },
  });

  async function onSubmit(v: FormValues) {
    const body = {
      name: v.name,
      description: v.description || null,
      imageUrl: v.imageUrl || null,
      parentId: v.parentId || null,
      sortOrder: Number.parseInt(v.sortOrder, 10) || 0,
      isActive: v.isActive,
    };
    try {
      if (category) await putData(`/admin/categories/${category.id}`, body);
      else await postData("/admin/categories", body);
      toast.success(category ? "Category saved" : "Category created");
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name" error={errors.name?.message}>
        <Input {...register("name", { required: "Name is required" })} autoFocus />
      </Field>
      <Field label="Parent category">
        <Controller
          name="parentId"
          control={control}
          render={({ field }) => (
            <Select
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={[{ value: "", label: "None (top level)" }, ...categoryOptions(tree, 0, category?.id)]}
            />
          )}
        />
      </Field>
      <Field label="Image URL (optional)" className="sm:col-span-2">
        <Input {...register("imageUrl")} placeholder="https://…" />
      </Field>
      <Field label="Description (optional)" className="sm:col-span-2">
        <Textarea rows={2} {...register("description")} />
      </Field>
      <Field label="Sort order" hint="Lower numbers show first">
        <Input inputMode="numeric" {...register("sortOrder")} />
      </Field>
      <div className="flex items-center">
        <Checkbox label="Visible in store" {...register("isActive")} />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" loading={isSubmitting}>
          {category ? "Save" : "Create category"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function CategoryRow({
  c,
  depth,
  tree,
  editing,
  onEdit,
  onDone,
  onRemove,
}: {
  c: Category;
  depth: number;
  tree: Category[];
  editing: string | null;
  onEdit: (id: string) => void;
  onDone: () => void;
  onRemove: (c: Category) => void;
}) {
  return (
    <>
      <li className="border-b last:border-0" style={{ paddingLeft: depth * 24 }}>
        {editing === c.id ? (
          <div className="p-4">
            <CategoryForm category={c} tree={tree} onDone={onDone} />
          </div>
        ) : (
          <div className="flex items-center gap-3 p-3">
            {c.imageUrl ? (
              <img src={c.imageUrl} alt="" className="size-10 rounded-md object-cover" />
            ) : (
              <span className="size-10 rounded-md bg-muted" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {depth > 0 && <span className="text-muted-foreground">└ </span>}
                {c.name}
              </p>
              <p className="text-xs text-muted-foreground">/{c.slug}</p>
            </div>
            {!c.isActive && (
              <Badge>
                <EyeOff className="size-3" /> Hidden
              </Badge>
            )}
            <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => onEdit(c.id)}>
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Delete" onClick={() => onRemove(c)}>
              <Trash2 />
            </Button>
          </div>
        )}
      </li>
      {c.children.map((child) => (
        <CategoryRow
          key={child.id}
          c={child}
          depth={depth + 1}
          tree={tree}
          editing={editing}
          onEdit={onEdit}
          onDone={onDone}
          onRemove={onRemove}
        />
      ))}
    </>
  );
}

export default function AdminCategoriesPage() {
  const { data, mutate } = useSWR<{ flat: Category[]; tree: Category[] }>("/admin/categories", getData);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  async function remove(c: Category) {
    if (
      !confirm(
        `Delete “${c.name}”? Its subcategories move to the top level and its products become uncategorised.`,
      )
    )
      return;
    try {
      await deleteData(`/admin/categories/${c.id}`);
      await mutate();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const done = async () => {
    setEditing(null);
    await mutate();
  };

  return (
    <div className="grid max-w-4xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Categories</h1>
        {editing !== "new" && (
          <Button onClick={() => setEditing("new")}>
            <Plus /> Add category
          </Button>
        )}
      </div>

      {editing === "new" && data && (
        <Card>
          <CardContent>
            <CategoryForm tree={data.tree} onDone={done} />
          </CardContent>
        </Card>
      )}

      <Card>
        {!data ? (
          <div className="grid gap-2 p-4">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : data.tree.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">No categories yet.</p>
        ) : (
          <ul>
            {data.tree.map((c) => (
              <CategoryRow
                key={c.id}
                c={c}
                depth={0}
                tree={data.tree}
                editing={editing}
                onEdit={setEditing}
                onDone={done}
                onRemove={remove}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
