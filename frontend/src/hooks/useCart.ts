"use client";

import useSWR, { mutate as globalMutate } from "swr";
import { toast } from "sonner";
import { deleteData, errorMessage, getData, patchData, postData } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useGuestCartStore, type GuestCartItem } from "@/stores/guestCartStore";
import type { Cart } from "@/types";

const EMPTY_CART: Cart = {
  lines: [],
  itemCount: 0,
  subtotal: 0,
  shippingFee: 0,
  total: 0,
  currency: "",
  freeShippingThreshold: 0,
  hasIssues: false,
};

export const SERVER_CART_KEY = "/cart";

/**
 * One cart API for guests and logged-in users.
 * - Guests: items live in localStorage; prices/stock come from POST /cart/preview.
 * - Logged in: the cart lives on the server.
 */
export function useCart() {
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const guest = useGuestCartStore();

  const key = !hydrated
    ? null
    : token
      ? SERVER_CART_KEY
      : guest.items.length
        ? ["/cart/preview", JSON.stringify(guest.items)]
        : null;

  const { data, isLoading, mutate } = useSWR<Cart>(
    key,
    (k: string | [string, string]) =>
      Array.isArray(k)
        ? postData<Cart>(k[0], { items: JSON.parse(k[1]) as GuestCartItem[] })
        : getData<Cart>(k),
    { keepPreviousData: true },
  );

  const cart = key ? (data ?? EMPTY_CART) : EMPTY_CART;
  const count = token ? cart.itemCount : guest.items.reduce((s, i) => s + i.quantity, 0);

  async function run(serverCall: () => Promise<Cart>, guestCall: () => void) {
    try {
      if (token) await mutate(await serverCall(), { revalidate: false });
      else guestCall();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  }

  return {
    cart,
    count,
    isLoading: !hydrated || (Boolean(key) && isLoading && !data),
    add: (variantId: string, quantity: number, stock: number) =>
      run(
        () => postData<Cart>("/cart/items", { variantId, quantity }),
        () => guest.add(variantId, quantity, stock),
      ),
    setQuantity: (variantId: string, quantity: number) =>
      run(
        () => patchData<Cart>(`/cart/items/${variantId}`, { quantity }),
        () => guest.setQuantity(variantId, quantity),
      ),
    remove: (variantId: string) =>
      run(
        () => deleteData<Cart>(`/cart/items/${variantId}`),
        () => guest.remove(variantId),
      ),
  };
}

/** After login: move the browser cart into the account, then refresh. */
export async function mergeGuestCart() {
  const { items, clear } = useGuestCartStore.getState();
  if (items.length) {
    try {
      await postData<Cart>("/cart/merge", { items });
      clear();
    } catch {
      // Keep the guest cart if merging fails; the user can still re-add.
    }
  }
  await globalMutate(SERVER_CART_KEY);
}
