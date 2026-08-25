import { create } from "zustand";

type CartItem = {
  serviceId?: number;
  service?: string;
  duration: number;
  price: number;
  quantity: number;
  subtotal: number;
  empty?: boolean;
};

type CartState = {
  items: CartItem[];
  serviceOptions: any[];
  setServiceOptions: (services: any[]) => void;
  setItems: (items: CartItem[]) => void;
  addEmptyItem: () => void;
  selectService: (index: number, service: any) => void;
  updateQuantity: (index: number, quantity: number) => void;
  removeItem: (index: number) => void;
  clearCart: () => void;
  totalAmount: () => number;
  totalItems: () => number;
  totalDuration: () => number;
};

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  serviceOptions: [],

  setServiceOptions: (services) => set({ serviceOptions: services }),

  setItems: (items) => set({ items }),

  addEmptyItem: () =>
    set((state) => ({
      items: [
        ...state.items,
        {
          duration: 0,
          price: 0,
          quantity: 1,
          subtotal: 0,
          empty: true,
        },
      ],
    })),

  selectService: (index, service) =>
    set((state) => {
      const items = [...state.items];
      items[index] = {
        serviceId: service.id,
        service: service.name,
        duration: Number(service.duration || 0),
        price: Number(service.price || 0),
        quantity: 1,
        subtotal: Number(service.price || 0),
        empty: false,
      };
      return { items };
    }),

  updateQuantity: (index, quantity) => {
    if (quantity < 1) return;
    set((state) => {
      const items = [...state.items];
      const item = items[index];
      items[index] = {
        ...item,
        quantity,
        subtotal: item.price * quantity,
      };
      return { items };
    });
  },

  removeItem: (index) =>
    set((state) => ({
      items: state.items.filter((_, i) => i !== index),
    })),

  clearCart: () => set({ items: [] }),

  totalAmount: () =>
    get()
      .items.filter((i) => !i.empty && i.serviceId)
      .reduce((sum, i) => sum + i.subtotal, 0),

  totalItems: () =>
    get()
      .items.filter((i) => !i.empty && i.serviceId)
      .reduce((sum, i) => sum + i.quantity, 0),

  totalDuration: () =>
    get()
      .items.filter((i) => !i.empty && i.serviceId)
      .reduce((sum, i) => sum + i.duration * i.quantity, 0),
}));