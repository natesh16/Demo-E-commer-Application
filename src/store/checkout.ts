"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Address,
  CartItem,
  DeliveryMethod,
  PaymentMethod,
} from "@/data/types";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";

export interface CheckoutCustomer {
  name: string;
  email: string;
  phone: string;
}

interface CheckoutState {
  step: number;
  customer: CheckoutCustomer | null;
  address: Address | null;
  billingAddress: Address | null;
  billingSameAsShipping: boolean;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  couponCode: string | null;
  buyNowItem: CartItem | null;
  placedOrderId: string | null;
  idempotencyKey: string | null;
  setStep: (step: number) => void;
  setCustomer: (customer: CheckoutCustomer) => void;
  setAddress: (address: Address) => void;
  setBillingAddress: (address: Address | null) => void;
  setBillingSameAsShipping: (same: boolean) => void;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  setPayment: (method: PaymentMethod, label: string) => void;
  setCouponCode: (code: string | null) => void;
  setBuyNowItem: (item: CartItem | null) => void;
  setPlacedOrderId: (id: string | null) => void;
  setIdempotencyKey: (key: string | null) => void;
  reset: () => void;
}

const initial = {
  step: 1,
  customer: null as CheckoutCustomer | null,
  address: null as Address | null,
  billingAddress: null as Address | null,
  billingSameAsShipping: true,
  deliveryMethod: "standard" as DeliveryMethod,
  paymentMethod: "upi" as PaymentMethod,
  paymentLabel: "UPI · demo@okhdfcbank",
  couponCode: null as string | null,
  buyNowItem: null as CartItem | null,
  placedOrderId: null as string | null,
  idempotencyKey: null as string | null,
};

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set) => ({
      ...initial,
      setStep: (step) => set({ step }),
      setCustomer: (customer) => set({ customer }),
      setAddress: (address) => set({ address }),
      setBillingAddress: (billingAddress) => set({ billingAddress }),
      setBillingSameAsShipping: (billingSameAsShipping) => set({ billingSameAsShipping }),
      setDeliveryMethod: (deliveryMethod) => set({ deliveryMethod }),
      setPayment: (paymentMethod, paymentLabel) => set({ paymentMethod, paymentLabel }),
      setCouponCode: (couponCode) => set({ couponCode }),
      setBuyNowItem: (buyNowItem) => set({ buyNowItem }),
      setPlacedOrderId: (placedOrderId) => set({ placedOrderId }),
      setIdempotencyKey: (idempotencyKey) => set({ idempotencyKey }),
      reset: () => set({ ...initial }),
    }),
    {
      name: STORAGE_KEYS.checkout,
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) => ({ ...initial, ...(persisted as Partial<CheckoutState>) }),
    }
  )
);
