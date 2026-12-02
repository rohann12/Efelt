"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { categoryOptions } from "./categoryOptions";
import { ImageManager } from "./ImageManager";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form-controls";
import { Select } from "@/components/ui/select";
import { deleteData, errorMessage, getData, postData, putData } from "@/lib/api";
import { CURRENCY_SYMBOL, toMajor, toMinor } from "@/lib/utils";
import type { Category, ProductDetail } from "@/types";

interface VariantValues {
  id?: string;
  name: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  stock: string;
}

interface FormValues {
  name: string;
  description: string;
  categoryId: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  variants: VariantValues[];
}

const emptyVariant: VariantValues = { name: "Default", sku: "", price: "", compareAtPrice: "", stock: "0" };

function toForm(p?: ProductDetail): FormValues {
  if (!p) {
    return {
      name: "",
      description: "",
      categoryId: "",
      images: [],
      isActive: true,
      isFeatured: false,
      variants: [emptyVariant],
    };
  }
  return {
    name: p.name,
    description: p.description,
    categoryId: p.categoryId ?? "",
    images: p.images,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    variants: p.variants.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku ?? "",
      price: toMajor(v.price),
      compareAtPrice: toMajor(v.compareAtPrice),
      stock: String(v.stock),
    })),
  };
}

const money = {
  required: "Price is required",
  validate: (v: string) => (Number.parseFloat(v) >= 0 ? true : "Enter a valid price"),
};

export function ProductForm({ product }: { product?: ProductDetail }) {
  const router = useRouter();
  const { data: categories } = useSWR<{ flat: Category[]; tree: Category[] }>("/admin/categories", getData);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({ defaultValues: toForm(product) });
  const variants = useFieldArray({ control, name: "variants" });

  async function onSubmit(v: FormValues) {
    const body = {
      name: v.name,
      description: v.description,
      categoryId: v.categoryId || null,
      images: v.images,
      isActive: v.isActive,
      isFeatured: v.isFeatured,
      variants: v.variants.map((x) => ({
        ...(x.id ? { id: x.id } : {}),
        name: x.name.trim() || "Default",
        sku: x.sku || null,
        price: toMinor(x.price),
        compareAtPrice: x.compareAtPrice ? toMinor(x.compareAtPrice) : null,
        stock: Number.parseInt(x.stock, 10) || 0,
      })),
    };
    try {
      const saved = product
        ? await putData<ProductDetail>(`/admin/products/${product.id}`, body)
        : await postData<ProductDetail>("/admin/products", body);
      toast.success(product ? "Product saved" : "Product created");
      router.push(product ? "/admin/products" : `/admin/products/${saved.id}`);
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function onDelete() {
    if (!product || !confirm(`Delete “${product.name}”? Past orders keep their copy of it.`)) return;
    try {
      await deleteData(`/admin/products/${product.id}`);
      toast.success("Product deleted");
      router.push("/admin/products");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="grid gap-6">
        <Card>
          <CardContent className="grid gap-4">
            <Field label="Name" error={errors.name?.message} htmlFor="name">
              <Input id="name" {...register("name", { required: "Name is required" })} />
            </Field>
            <Field label="Description" htmlFor="desc">
              <Textarea id="desc" rows={6} {...register("description")} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Images</CardTitle>
          </CardHeader>
          <CardContent>
            <Controller
              name="images"
              control={control}
              render={({ field }) => <ImageManager value={field.value} onChange={field.onChange} />}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Options, price & stock</CardTitle>
              <p className="text-sm text-muted-foreground">
                One row per option (colour, size…). Leave one row called “Default” if there are no options.
              </p>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3">
            {variants.fields.map((f, i) => {
              const e = errors.variants?.[i];
              return (
                <div key={f.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto] sm:items-start">
                  <Field label="Option name" error={e?.name?.message}>
                    <Input {...register(`variants.${i}.name`, { required: "Required" })} />
                  </Field>
                  <Field label={`Price (${CURRENCY_SYMBOL})`} error={e?.price?.message}>
                    <Input inputMode="decimal" {...register(`variants.${i}.price`, money)} />
                  </Field>
                  <Field label="Was (optional)" error={e?.compareAtPrice?.message}>
                    <Input inputMode="decimal" {...register(`variants.${i}.compareAtPrice`)} />
                  </Field>
                  <Field label="Stock" error={e?.stock?.message}>
                    <Input
                      inputMode="numeric"
                      {...register(`variants.${i}.stock`, {
                        validate: (v) => (/^\d+$/.test(v) ? true : "Whole number"),
                      })}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="sm:mt-6"
                    aria-label="Remove option"
                    disabled={variants.fields.length === 1}
                    onClick={() => variants.remove(i)}
                  >
                    <Trash2 />
                  </Button>
                  <Field label="SKU (optional)" className="sm:col-span-2">
                    <Input {...register(`variants.${i}.sku`)} />
                  </Field>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              onClick={() => variants.append({ ...emptyVariant, name: "" })}
            >
              <Plus /> Add option
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid content-start gap-6 lg:sticky lg:top-6">
        <Card>
          <CardContent className="grid gap-4">
            <Field label="Category" htmlFor="cat">
              <Controller
                name="categoryId"
                control={control}
                render={({ field }) => (
                  <Select
                    id="cat"
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    options={[{ value: "", label: "No category" }, ...categoryOptions(categories?.tree ?? [])]}
                  />
                )}
              />
            </Field>
            <Checkbox label="Visible in store" {...register("isActive")} />
            <Checkbox label="Featured on home page" {...register("isFeatured")} />
          </CardContent>
        </Card>
        <div className="grid gap-2">
          <Button type="submit" size="lg" loading={isSubmitting} disabled={product && !isDirty}>
            {product ? "Save changes" : "Create product"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => router.push("/admin/products")}>
            Cancel
          </Button>
          {product && (
            <Button type="button" variant="ghost" className="text-destructive" onClick={onDelete}>
              <Trash2 /> Delete product
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
