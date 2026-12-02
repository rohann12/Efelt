import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface GuestCartItem {
  variantId: string;
  quantity: number;
}

interface GuestCartState {
  items: GuestCartItem[];
  add: (variantId: string, quantity: number, max: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}

/** Cart for visitors who haven't logged in yet; merged into their account at login. */
export const useGuestCartStore = create<GuestCartState>()(
  persist(
    (set) => ({
      items: [],
      add: (variantId, quantity, max) =>
        set((s) => {
          const existing = s.items.find((i) => i.variantId === variantId);
          if (existing) {
            return {
              items: s.items.map((i) =>
                i.variantId === variantId
                  ? { ...i, quantity: Math.min(i.quantity + quantity, max, 99) }
                  : i,
              ),
            };
          }
          return { items: [...s.items, { variantId, quantity: Math.min(quantity, max, 99) }] };
        }),
      setQuantity: (variantId, quantity) =>
        set((s) => ({
          items:
            quantity <= 0
              ? s.items.filter((i) => i.variantId !== variantId)
              : s.items.map((i) => (i.variantId === variantId ? { ...i, quantity } : i)),
        })),
      remove: (variantId) => set((s) => ({ items: s.items.filter((i) => i.variantId !== variantId) })),
      clear: () => set({ items: [] }),
    }),
    { name: "felt-guest-cart" },
  ),
);
