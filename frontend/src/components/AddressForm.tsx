"use client";

import { Controller, useForm } from "react-hook-form";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CountryPicker,
  DEFAULT_COUNTRY,
  PhoneCountrySelect,
  countryFromName,
  countryName,
} from "@/components/ui/country-picker";
import { Checkbox, Field, Input } from "@/components/ui/form-controls";
import { errorMessage, postData, putData } from "@/lib/api";
import type { Address } from "@/types";

type FormValues = Omit<Address, "id" | "line2" | "state" | "postalCode" | "landmark"> & {
  line2: string;
  state: string;
  postalCode: string;
  landmark: string;
};

export function AddressForm({
  initial,
  defaultName,
  defaultPhone,
  onSaved,
  onCancel,
}: {
  initial?: Address;
  defaultName?: string;
  defaultPhone?: string;
  onSaved: (address: Address) => void;
  onCancel?: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      fullName: initial?.fullName ?? defaultName ?? "",
      phone: initial?.phone ?? defaultPhone ?? "",
      line1: initial?.line1 ?? "",
      line2: initial?.line2 ?? "",
      landmark: initial?.landmark ?? "",
      city: initial?.city ?? "",
      state: initial?.state ?? "",
      postalCode: initial?.postalCode ?? "",
      country: initial?.country ?? countryName(DEFAULT_COUNTRY),
      isDefault: initial?.isDefault ?? false,
    },
  });

  async function onSubmit(values: FormValues) {
    try {
      const saved = initial
        ? await putData<Address>(`/addresses/${initial.id}`, values)
        : await postData<Address>("/addresses", values);
      toast.success("Address saved");
      onSaved(saved);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const req = (label: string) => ({ required: `${label} is required` });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" error={errors.fullName?.message} htmlFor="a-name">
        <Input id="a-name" autoComplete="name" {...register("fullName", req("Full name"))} />
      </Field>
      <Field label="Phone for delivery" error={errors.phone?.message}>
        <Controller
          name="phone"
          control={control}
          rules={{ validate: (v) => (v && isValidPhoneNumber(v)) || "Enter a valid phone number" }}
          render={({ field }) => (
            <PhoneInput
              international
              defaultCountry={DEFAULT_COUNTRY}
              countrySelectComponent={PhoneCountrySelect}
              value={field.value}
              onChange={(v) => field.onChange(v ?? "")}
            />
          )}
        />
      </Field>
      <Field label="Address" error={errors.line1?.message} htmlFor="a-line1" className="sm:col-span-2">
        <Input
          id="a-line1"
          autoComplete="address-line1"
          placeholder="House no., street"
          {...register("line1", req("Address"))}
        />
      </Field>
      <Field label="Apartment, area (optional)" htmlFor="a-line2">
        <Input id="a-line2" autoComplete="address-line2" {...register("line2")} />
      </Field>
      <Field label="Landmark (optional)" htmlFor="a-landmark">
        <Input id="a-landmark" {...register("landmark")} />
      </Field>
      <Field label="City" error={errors.city?.message} htmlFor="a-city">
        <Input id="a-city" autoComplete="address-level2" {...register("city", req("City"))} />
      </Field>
      <Field label="State / Province (optional)" htmlFor="a-state">
        <Input id="a-state" autoComplete="address-level1" {...register("state")} />
      </Field>
      <Field label="Postal code (optional)" htmlFor="a-postal">
        <Input id="a-postal" autoComplete="postal-code" {...register("postalCode")} />
      </Field>
      <Field label="Country" error={errors.country?.message} htmlFor="a-country">
        <Controller
          name="country"
          control={control}
          rules={req("Country")}
          render={({ field }) => (
            <CountryPicker
              id="a-country"
              value={countryFromName(field.value)}
              onChange={(code) => field.onChange(countryName(code))}
              onBlur={field.onBlur}
              aria-invalid={Boolean(errors.country)}
            />
          )}
        />
      </Field>
      <Checkbox label="Make this my default address" className="sm:col-span-2" {...register("isDefault")} />
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" loading={isSubmitting}>
          Save address
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export function AddressText({ address }: { address: Omit<Address, "id" | "isDefault"> }) {
  return (
    <div className="text-sm leading-relaxed">
      <p className="font-semibold">{address.fullName}</p>
      <p>
        {address.line1}
        {address.line2 && `, ${address.line2}`}
      </p>
      {address.landmark && <p className="text-muted-foreground">Near {address.landmark}</p>}
      <p>
        {[address.city, address.state, address.postalCode].filter(Boolean).join(", ")}, {address.country}
      </p>
      <p className="text-muted-foreground">{address.phone}</p>
    </div>
  );
}
