import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  courseId: string;
  slug: string;
  title: string;
  thumbnail_url?: string | null;
  price: number;
  sale_price?: number | null;
  currency: string;
}

interface CartState {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (courseId: string) => void;
  clear: () => void;
  has: (courseId: string) => boolean;
  total: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) =>
        set((s) =>
          s.items.some((i) => i.courseId === item.courseId)
            ? s
            : { items: [...s.items, item] },
        ),
      remove: (courseId) =>
        set((s) => ({ items: s.items.filter((i) => i.courseId !== courseId) })),
      clear: () => set({ items: [] }),
      has: (courseId) => get().items.some((i) => i.courseId === courseId),
      total: () =>
        get().items.reduce(
          (sum, i) => sum + Number(i.sale_price ?? i.price),
          0,
        ),
    }),
    { name: "shikkhapath-cart" },
  ),
);
