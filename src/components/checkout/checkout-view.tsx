"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Truck,
  Wallet,
} from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  FieldError,
  Input,
  Label,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { useCartStore } from "@/store/cart";
import { useProductsStore } from "@/store/products";
import { useCouponsStore } from "@/store/coupons";
import { useOrdersStore } from "@/store/orders";
import { useCheckoutStore } from "@/store/checkout";
import { useAuthStore } from "@/store/user";
import { useAddressStore } from "@/store/addresses";
import { useCustomersStore } from "@/store/customers";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import {
  calculateCartSavings,
  calculateCartSubtotal,
  calculateCouponDiscount,
  calculateFinalTotal,
  calculateShipping,
  calculateTax,
  validateCoupon,
} from "@/lib/commerce/pricing";
import { DELIVERY_METHODS, PINCODE_ETA } from "@/lib/constants";
import { cardBrand, pincodeEta } from "@/lib/validation";
import { addressSchema, cardSchema, checkoutCustomerSchema, type AddressValues, type CardValues, type CheckoutCustomerValues } from "@/lib/schemas";
import { cn, uid } from "@/lib/utils";
import { toast } from "@/store/toasts";
import type { Address, DeliveryMethod, OrderItem, PaymentMethod, Product, Variant } from "@/data/types";

const STEPS = ["Contact", "Address", "Delivery", "Payment", "Review"] as const;

interface Line {
  product: Product;
  variant: Variant;
  qty: number;
}

export function CheckoutView() {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div className="container-page py-8">
        <Skeleton className="mb-6 h-8 w-52" />
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <Skeleton className="h-[420px] w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }
  return <CheckoutWizard />;
}

function CheckoutWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buyNowRequested = searchParams.get("buyNow") === "1";

  const step = useCheckoutStore((state) => state.step);
  const setStep = useCheckoutStore((state) => state.setStep);
  const customer = useCheckoutStore((state) => state.customer);
  const setCustomer = useCheckoutStore((state) => state.setCustomer);
  const address = useCheckoutStore((state) => state.address);
  const setAddress = useCheckoutStore((state) => state.setAddress);
  const billingAddress = useCheckoutStore((state) => state.billingAddress);
  const setBillingAddress = useCheckoutStore((state) => state.setBillingAddress);
  const billingSameAsShipping = useCheckoutStore((state) => state.billingSameAsShipping);
  const setBillingSameAsShipping = useCheckoutStore((state) => state.setBillingSameAsShipping);
  const deliveryMethod = useCheckoutStore((state) => state.deliveryMethod);
  const setDeliveryMethod = useCheckoutStore((state) => state.setDeliveryMethod);
  const paymentMethod = useCheckoutStore((state) => state.paymentMethod);
  const setPayment = useCheckoutStore((state) => state.setPayment);
  const paymentLabel = useCheckoutStore((state) => state.paymentLabel);
  const buyNowItem = useCheckoutStore((state) => state.buyNowItem);
  const setBuyNowItem = useCheckoutStore((state) => state.setBuyNowItem);
  const placedOrderId = useCheckoutStore((state) => state.placedOrderId);
  const setPlacedOrderId = useCheckoutStore((state) => state.setPlacedOrderId);
  const idempotencyKey = useCheckoutStore((state) => state.idempotencyKey);
  const setIdempotencyKey = useCheckoutStore((state) => state.setIdempotencyKey);
  const resetCheckout = useCheckoutStore((state) => state.reset);

  const cartItems = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const clearCart = useCartStore((state) => state.clear);
  const products = useProductsStore((state) => state.products);
  const coupons = useCouponsStore((state) => state.coupons);
  const incrementUsage = useCouponsStore((state) => state.incrementUsage);
  const placeOrder = useOrdersStore((state) => state.placeOrder);
  const user = useAuthStore((state) => state.user);
  const addressBook = useAddressStore((state) => state.byUser);
  const addAddress = useAddressStore((state) => state.add);
  const customers = useCustomersStore((state) => state.customers);
  const addCustomer = useCustomersStore((state) => state.addCustomer);

  const { currency, format } = useCurrency();

  const [saveAddress, setSaveAddress] = useState(true);
  const [terms, setTerms] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [upiId, setUpiId] = useState("demo@okhdfcbank");
  const [upiError, setUpiError] = useState<string | null>(null);
  const [bank, setBank] = useState("HDFC Bank");
  const [pinPreview, setPinPreview] = useState(address?.pincode ?? "");

  const lines = useMemo<Line[]>(() => {
    const fromItems = (items: typeof cartItems) =>
      items
        .filter((item) => !item.savedForLater)
        .flatMap((item) => {
          const product = products.find((candidate) => candidate.id === item.productId);
          const variant = product?.variants.find((candidate) => candidate.id === item.variantId);
          return product && variant ? [{ product, variant, qty: item.qty }] : [];
        });

    if (buyNowRequested && buyNowItem) {
      const built = fromItems([buyNowItem]);
      if (built.length > 0) return built;
    }
    return fromItems(cartItems);
  }, [buyNowRequested, buyNowItem, cartItems, products]);

  const savedAddresses = user ? addressBook[user.email] ?? [] : [];
  const preferredAddress =
    address ?? savedAddresses.find((candidate) => candidate.isDefault) ?? savedAddresses[0] ?? null;

  const customerForm = useForm<CheckoutCustomerValues>({
    resolver: zodResolver(checkoutCustomerSchema),
    defaultValues: customer ?? {
      name: user?.name ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
    },
  });

  const addressForm = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: preferredAddress
      ? {
          label: preferredAddress.label,
          line1: preferredAddress.line1,
          line2: preferredAddress.line2 ?? "",
          city: preferredAddress.city,
          state: preferredAddress.state,
          pincode: preferredAddress.pincode,
          phone: preferredAddress.phone,
          isDefault: preferredAddress.isDefault,
        }
      : { label: "Home", line1: "", line2: "", city: "", state: "", pincode: "", phone: customer?.phone ?? user?.phone ?? "", isDefault: true },
  });

  const cardForm = useForm<CardValues>({
    resolver: zodResolver(cardSchema),
    mode: "onTouched",
    defaultValues: { number: "", name: "", expiry: "", cvv: "" },
  });

  const billingForm = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: billingAddress
      ? {
          label: billingAddress.label,
          line1: billingAddress.line1,
          line2: billingAddress.line2 ?? "",
          city: billingAddress.city,
          state: billingAddress.state,
          pincode: billingAddress.pincode,
          phone: billingAddress.phone,
          isDefault: false,
        }
      : { label: "Billing", line1: "", line2: "", city: "", state: "", pincode: "", phone: customer?.phone ?? user?.phone ?? "", isDefault: false },
  });

  const priced = lines.map((line) => ({
    unitPrice: line.variant.price,
    qty: line.qty,
    mrp: line.variant.mrp,
    categoryId: line.product.categoryId,
  }));

  const subtotal = calculateCartSubtotal(priced);
  const savings = calculateCartSavings(priced);
  const tax = calculateTax(priced);
  const coupon = coupons.find((candidate) => candidate.code === couponCode);
  const couponValidation = coupon ? validateCoupon(coupon, subtotal, priced) : null;
  const activeCoupon = coupon && couponValidation?.ok ? coupon : undefined;
  const couponDiscount = activeCoupon ? calculateCouponDiscount(activeCoupon, subtotal, priced) : 0;
  const baseShipping = calculateShipping(subtotal, deliveryMethod);
  const shipping = activeCoupon?.type === "freeShipping" ? 0 : baseShipping;
  const total = calculateFinalTotal({ subtotal, couponDiscount, shipping, tax });

  if (lines.length === 0) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          description="Add a product to your bag first. If you arrived from a Buy now button, the item may no longer be in stock."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/products">
                <Button>Shop products</Button>
              </Link>
              <Link href="/cart">
                <Button variant="secondary">Open bag</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  function submitContact(values: CheckoutCustomerValues) {
    setCustomer(values);
    setStep(2);
  }

  async function submitAddress(values: AddressValues) {
    let nextBilling: Address | null = null;
    if (!billingSameAsShipping) {
      const validBilling = await billingForm.trigger();
      if (!validBilling) return;
      const b = billingForm.getValues();
      nextBilling = {
        id: billingAddress?.id ?? uid("bill"),
        label: b.label,
        line1: b.line1,
        line2: b.line2,
        city: b.city,
        state: b.state,
        pincode: b.pincode,
        phone: b.phone,
        isDefault: false,
      };
    }
    const next: Address = {
      id: preferredAddress?.id ?? uid("addr"),
      label: values.label,
      line1: values.line1,
      line2: values.line2,
      city: values.city,
      state: values.state,
      pincode: values.pincode,
      phone: values.phone,
      isDefault: Boolean(values.isDefault),
    };
    setAddress(next);
    setBillingAddress(nextBilling);
    setStep(3);
  }

  const COD_LIMIT_PAISE = 2_000_000;
  const codDisallowed = total > COD_LIMIT_PAISE;

  async function continuePayment() {
    setPaymentError(null);
    if (paymentMethod === "card") {
      const valid = await cardForm.trigger();
      if (!valid) return;
      const values = cardForm.getValues();
      const digits = values.number.replace(/\s+/g, "");
      const brand = cardBrand(digits);
      setPayment("card", `${brand} •••• ${digits.slice(-4)}`);
      setStep(5);
      return;
    }
    if (paymentMethod === "upi") {
      if (!/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
        setUpiError("Enter a valid UPI ID, such as name@bank.");
        return;
      }
      setUpiError(null);
      setPayment("upi", `UPI · ${upiId.trim()}`);
      setStep(5);
      return;
    }
    if (paymentMethod === "netbanking") {
      setPayment("netbanking", `Net banking · ${bank}`);
      setStep(5);
      return;
    }
    if (codDisallowed) {
      toast({
        title: "COD unavailable",
        description: "Cash on delivery is available only on orders up to ₹20,000.",
        variant: "error",
      });
      return;
    }
    setPayment("cod", "Cash on delivery");
    setStep(5);
  }

  function submitOrder() {
    if (placing) return;
    if (placedOrderId) {
      router.push(`/checkout/success?order=${encodeURIComponent(placedOrderId)}`);
      return;
    }
    if (!terms) {
      toast({ title: "Please accept the demo terms", variant: "error" });
      return;
    }
    if (!customer || !address) {
      toast({ title: "Missing details", description: "Complete contact and address first.", variant: "error" });
      return;
    }
    if (paymentMethod === "cod" && codDisallowed) {
      toast({ title: "Cash on delivery unavailable", description: "Orders over ₹20,000 require prepaid payment.", variant: "error" });
      setStep(4);
      return;
    }
    if (activeCoupon) {
      const validation = validateCoupon(activeCoupon, subtotal, priced);
      if (!validation.ok) {
        toast({ title: "Coupon is no longer valid", description: validation.message, variant: "error" });
        return;
      }
    }
    if (simulateFailure) {
      setPaymentError("Simulated gateway decline: authorization failed. Uncheck simulated failure or choose another method to retry.");
      toast({ title: "Payment authorization failed", description: "Retry payment or switch payment method.", variant: "error" });
      return;
    }

    setPaymentError(null);
    setPlacing(true);
    const requestKey = idempotencyKey ?? uid("idem");
    if (!idempotencyKey) setIdempotencyKey(requestKey);

    const items: OrderItem[] = lines.map((line) => ({
      productId: line.product.id,
      variantId: line.variant.id,
      name: line.product.name,
      variantName: line.variant.name,
      image: line.variant.image ?? line.product.images[0],
      unitPrice: line.variant.price,
      mrp: line.variant.mrp,
      qty: line.qty,
      categoryId: line.product.categoryId,
    }));

    try {
      const order = placeOrder({
        userId: user?.id ?? `guest-${customer.email}`,
        customerName: customer.name,
        email: customer.email,
        phone: customer.phone,
        address,
        billingAddress: billingSameAsShipping ? address : (billingAddress ?? address),
        items,
        coupon: activeCoupon,
        deliveryMethod,
        paymentMethod,
        paymentLabel,
        idempotencyKey: requestKey,
      });

      setPlacedOrderId(order.id);
      if (activeCoupon) incrementUsage(activeCoupon.code);

      if (!customers.some((c) => c.email.toLowerCase() === customer.email.trim().toLowerCase())) {
        addCustomer({
          name: customer.name,
          email: customer.email.trim().toLowerCase(),
          phone: customer.phone,
          addresses: [address],
        });
      }

      if (saveAddress && user) {
        const exists = savedAddresses.some((candidate) => candidate.id === address.id);
        if (!exists) {
          addAddress(user.email, {
            label: address.label,
            line1: address.line1,
            line2: address.line2,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            phone: address.phone,
            isDefault: address.isDefault,
          });
        }
      }

      if (buyNowRequested) setBuyNowItem(null);
      else clearCart();

      resetCheckout();
      toast({ title: "Order placed", description: order.number, variant: "success" });
      router.push(`/checkout/success?order=${encodeURIComponent(order.id)}`);
    } catch (error) {
      toast({
        title: "Could not place the order",
        description: error instanceof Error ? error.message : "Something went wrong in checkout. Please try again.",
        variant: "error",
      });
      setPlacing(false);
    }
  }

  const selectedDelivery = DELIVERY_METHODS[deliveryMethod];

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Checkout</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Almost yours</h1>
        </div>
        <Link href={buyNowRequested ? "/products" : "/cart"} className="text-sm font-semibold text-primary hover:underline">
          {buyNowRequested ? "Keep shopping" : "Back to bag"}
        </Link>
      </div>

      <ol className="mb-7 flex items-center gap-1 overflow-x-auto pb-1" aria-label="Checkout progress">
        {STEPS.map((label, index) => {
          const number = index + 1;
          const complete = step > number;
          const current = step === number;
          return (
            <li key={label} className="flex flex-1 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (number < step) setStep(number);
                }}
                disabled={number >= step}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold transition",
                  current ? "bg-primary/10 text-primary" : complete ? "text-success" : "text-muted-foreground",
                  number < step && "cursor-pointer hover:bg-surface-2"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full border text-[10px]",
                    current
                      ? "border-primary bg-primary text-primary-foreground"
                      : complete
                        ? "border-success bg-success text-white"
                        : "border-border"
                  )}
                >
                  {complete ? <Check className="h-3 w-3" aria-hidden /> : number}
                </span>
                <span className="hidden sm:inline">{label}</span>
              </button>
              {index < STEPS.length - 1 ? (
                <span className={cn("h-px flex-1", complete ? "bg-success/40" : "bg-border")} aria-hidden />
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {step === 1 ? (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-base font-semibold">Contact details</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Used only for this demo order. Nothing is emailed or sent anywhere.
              </p>
              {!user ? (
                <p className="mt-3 rounded-lg bg-primary/8 px-3 py-2 text-[11px] text-primary">
                  Checking out as a guest.{" "}
                  <Link href="/login" className="font-semibold underline">
                    Sign in
                  </Link>{" "}
                  to keep this order in your account history.
                </p>
              ) : null}
              <form onSubmit={customerForm.handleSubmit(submitContact)} className="mt-4 space-y-4" noValidate>
                <div>
                  <Label htmlFor="contact-name">Full name</Label>
                  <Input
                    id="contact-name"
                    autoComplete="name"
                    placeholder="Aarav Sharma"
                    invalid={Boolean(customerForm.formState.errors.name)}
                    {...customerForm.register("name")}
                  />
                  <FieldError>{customerForm.formState.errors.name?.message}</FieldError>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="contact-email">Email</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      invalid={Boolean(customerForm.formState.errors.email)}
                      {...customerForm.register("email")}
                    />
                    <FieldError>{customerForm.formState.errors.email?.message}</FieldError>
                  </div>
                  <div>
                    <Label htmlFor="contact-phone">Phone</Label>
                    <Input
                      id="contact-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="98765 43210"
                      invalid={Boolean(customerForm.formState.errors.phone)}
                      {...customerForm.register("phone")}
                    />
                    <FieldError>{customerForm.formState.errors.phone?.message}</FieldError>
                  </div>
                </div>
                <Button type="submit" size="lg" className="w-full sm:w-auto">
                  Continue to address <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </form>
            </section>
          ) : null}

          {step === 2 ? (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">Delivery address</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Where should this demo order go?</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Contact
                </Button>
              </div>

              {savedAddresses.length > 0 ? (
                <div className="mt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Saved addresses
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {savedAddresses.map((saved) => (
                      <button
                        key={saved.id}
                        type="button"
                        onClick={() =>
                          addressForm.reset({
                            label: saved.label,
                            line1: saved.line1,
                            line2: saved.line2 ?? "",
                            city: saved.city,
                            state: saved.state,
                            pincode: saved.pincode,
                            phone: saved.phone,
                            isDefault: saved.isDefault,
                          })
                        }
                        className={cn(
                          "rounded-xl border p-3 text-left text-xs transition",
                          preferredAddress?.id === saved.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/40"
                        )}
                      >
                        <span className="flex items-center gap-1.5 font-semibold">
                          {saved.label}
                          {saved.isDefault ? <Badge variant="primary">Default</Badge> : null}
                        </span>
                        <span className="mt-1 block text-muted-foreground">
                          {saved.line1}
                          {saved.line2 ? `, ${saved.line2}` : ""}, {saved.city}, {saved.state} {saved.pincode}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <form onSubmit={addressForm.handleSubmit(submitAddress)} className="mt-4 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="addr-label">Label</Label>
                    <Input id="addr-label" placeholder="Home, Work…" invalid={Boolean(addressForm.formState.errors.label)} {...addressForm.register("label")} />
                    <FieldError>{addressForm.formState.errors.label?.message}</FieldError>
                  </div>
                  <div>
                    <Label htmlFor="addr-phone">Phone</Label>
                    <Input id="addr-phone" type="tel" placeholder="98765 43210" invalid={Boolean(addressForm.formState.errors.phone)} {...addressForm.register("phone")} />
                    <FieldError>{addressForm.formState.errors.phone?.message}</FieldError>
                  </div>
                </div>
                <div>
                  <Label htmlFor="addr-line1">Address line 1</Label>
                  <Input id="addr-line1" placeholder="Flat, house no., building, street" invalid={Boolean(addressForm.formState.errors.line1)} {...addressForm.register("line1")} />
                  <FieldError>{addressForm.formState.errors.line1?.message}</FieldError>
                </div>
                <div>
                  <Label htmlFor="addr-line2">Address line 2 (optional)</Label>
                  <Input id="addr-line2" placeholder="Area, landmark" {...addressForm.register("line2")} />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="addr-city">City</Label>
                    <Input id="addr-city" placeholder="Bengaluru" invalid={Boolean(addressForm.formState.errors.city)} {...addressForm.register("city")} />
                    <FieldError>{addressForm.formState.errors.city?.message}</FieldError>
                  </div>
                  <div>
                    <Label htmlFor="addr-state">State</Label>
                    <Input id="addr-state" placeholder="Karnataka" invalid={Boolean(addressForm.formState.errors.state)} {...addressForm.register("state")} />
                    <FieldError>{addressForm.formState.errors.state?.message}</FieldError>
                  </div>
                  <div>
                    <Label htmlFor="addr-pin">PIN code</Label>
                    <Input
                      id="addr-pin"
                      inputMode="numeric"
                      placeholder="560001"
                      invalid={Boolean(addressForm.formState.errors.pincode)}
                      {...addressForm.register("pincode", {
                        onChange: (e) => setPinPreview(e.target.value),
                      })}
                    />
                    <FieldError>{addressForm.formState.errors.pincode?.message}</FieldError>
                    {/^\d{6}$/.test(pinPreview.trim()) ? (
                      <p className="mt-1 text-[11px] text-success">
                        {pincodeEta(pinPreview, PINCODE_ETA).message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <Checkbox label="Make this my default address" {...addressForm.register("isDefault")} />
                  {user ? (
                    <Checkbox
                      label="Save this address to my account"
                      checked={saveAddress}
                      onChange={(event) => setSaveAddress(event.target.checked)}
                    />
                  ) : null}
                  <Checkbox
                    label="Billing address same as shipping"
                    checked={billingSameAsShipping}
                    onChange={(event) => setBillingSameAsShipping(event.target.checked)}
                  />
                </div>

                {!billingSameAsShipping ? (
                  <div className="space-y-3 rounded-xl border border-border bg-surface-2/60 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Billing address
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="bill-label">Label</Label>
                        <Input id="bill-label" placeholder="Billing" invalid={Boolean(billingForm.formState.errors.label)} {...billingForm.register("label")} />
                        <FieldError>{billingForm.formState.errors.label?.message}</FieldError>
                      </div>
                      <div>
                        <Label htmlFor="bill-phone">Phone</Label>
                        <Input id="bill-phone" type="tel" invalid={Boolean(billingForm.formState.errors.phone)} {...billingForm.register("phone")} />
                        <FieldError>{billingForm.formState.errors.phone?.message}</FieldError>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="bill-line1">Address line 1</Label>
                      <Input id="bill-line1" invalid={Boolean(billingForm.formState.errors.line1)} {...billingForm.register("line1")} />
                      <FieldError>{billingForm.formState.errors.line1?.message}</FieldError>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <Label htmlFor="bill-city">City</Label>
                        <Input id="bill-city" invalid={Boolean(billingForm.formState.errors.city)} {...billingForm.register("city")} />
                        <FieldError>{billingForm.formState.errors.city?.message}</FieldError>
                      </div>
                      <div>
                        <Label htmlFor="bill-state">State</Label>
                        <Input id="bill-state" invalid={Boolean(billingForm.formState.errors.state)} {...billingForm.register("state")} />
                        <FieldError>{billingForm.formState.errors.state?.message}</FieldError>
                      </div>
                      <div>
                        <Label htmlFor="bill-pin">PIN code</Label>
                        <Input id="bill-pin" inputMode="numeric" invalid={Boolean(billingForm.formState.errors.pincode)} {...billingForm.register("pincode")} />
                        <FieldError>{billingForm.formState.errors.pincode?.message}</FieldError>
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="lg">
                    Continue to delivery <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                  <Button type="button" variant="ghost" size="lg" onClick={() => setStep(1)}>
                    Back
                  </Button>
                </div>
              </form>
            </section>
          ) : null}

          {step === 3 ? (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">Delivery method</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Demo ETAs are based on a Bengaluru warehouse.</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Address
                </Button>
              </div>

              <div className="mt-4 space-y-2">
                {(Object.values(DELIVERY_METHODS) as (typeof DELIVERY_METHODS)[DeliveryMethod][]).map((method) => {
                  const price = method.id === "pickup" ? 0 : calculateShipping(subtotal, method.id);
                  const selected = deliveryMethod === method.id;
                  return (
                    <label
                      key={method.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition",
                        selected ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                      )}
                    >
                      <input
                        type="radio"
                        name="delivery"
                        value={method.id}
                        checked={selected}
                        onChange={() => setDeliveryMethod(method.id)}
                        className="mt-1 accent-[var(--primary)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{method.label}</span>
                          <span className="text-sm font-semibold">
                            {price === 0 ? "Free" : format(price)}
                          </span>
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {method.description} · {method.eta}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="mt-5 flex gap-2">
                <Button size="lg" onClick={() => setStep(4)}>
                  Continue to payment <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
                <Button variant="ghost" size="lg" onClick={() => setStep(2)}>
                  Back
                </Button>
              </div>
            </section>
          ) : null}

          {step === 4 ? (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">Payment</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Simulated payment. No card data is stored or sent.
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(3)}>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Delivery
                </Button>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {(
                  [
                    { id: "upi", label: "UPI", description: "Pay by any UPI app", icon: Smartphone },
                    { id: "card", label: "Card", description: "Visa, Mastercard, RuPay", icon: CreditCard },
                    { id: "netbanking", label: "Net banking", description: "All major banks", icon: Wallet },
                    { id: "cod", label: "Cash on delivery", description: "Pay when it arrives", icon: Banknote },
                  ] as { id: PaymentMethod; label: string; description: string; icon: typeof Smartphone }[]
                ).map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      const nextLabel =
                        method.id === "cod"
                          ? "Cash on delivery"
                          : method.id === "upi"
                            ? `UPI · ${upiId.trim() || "demo@okhdfcbank"}`
                            : method.id === "netbanking"
                              ? `Net banking · ${bank}`
                              : "Card";
                      setPayment(method.id, nextLabel);
                    }}
                    aria-pressed={paymentMethod === method.id}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border p-3 text-left transition",
                      paymentMethod === method.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
                    )}
                  >
                    <method.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      <span className="block text-sm font-semibold">{method.label}</span>
                      <span className="block text-[11px] text-muted-foreground">{method.description}</span>
                    </span>
                  </button>
                ))}
              </div>

              {paymentMethod === "upi" ? (
                <div className="mt-4">
                  <Label htmlFor="upi-id">UPI ID</Label>
                  <Input
                    id="upi-id"
                    value={upiId}
                    onChange={(event) => {
                      setUpiId(event.target.value);
                      setUpiError(null);
                    }}
                    placeholder="name@bank"
                    invalid={Boolean(upiError)}
                  />
                  {upiError ? <FieldError>{upiError}</FieldError> : null}
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Try the prefilled demo ID, or use any format like name@okhdfcbank.
                  </p>
                </div>
              ) : null}

              {paymentMethod === "card" ? (
                <div className="mt-4 space-y-3">
                  <div>
                    <Label htmlFor="card-number">Card number</Label>
                    <Input
                      id="card-number"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="4242 4242 4242 4242"
                      invalid={Boolean(cardForm.formState.errors.number)}
                      {...cardForm.register("number")}
                    />
                    <FieldError>{cardForm.formState.errors.number?.message}</FieldError>
                  </div>
                  <div>
                    <Label htmlFor="card-name">Name on card</Label>
                    <Input
                      id="card-name"
                      autoComplete="cc-name"
                      placeholder="AARAV SHARMA"
                      invalid={Boolean(cardForm.formState.errors.name)}
                      {...cardForm.register("name")}
                    />
                    <FieldError>{cardForm.formState.errors.name?.message}</FieldError>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="card-expiry">Expiry (MM/YY)</Label>
                      <Input
                        id="card-expiry"
                        placeholder="09/29"
                        autoComplete="cc-exp"
                        invalid={Boolean(cardForm.formState.errors.expiry)}
                        {...cardForm.register("expiry")}
                      />
                      <FieldError>{cardForm.formState.errors.expiry?.message}</FieldError>
                    </div>
                    <div>
                      <Label htmlFor="card-cvv">CVV</Label>
                      <Input
                        id="card-cvv"
                        type="password"
                        inputMode="numeric"
                        placeholder="123"
                        autoComplete="cc-csc"
                        invalid={Boolean(cardForm.formState.errors.cvv)}
                        {...cardForm.register("cvv")}
                      />
                      <FieldError>{cardForm.formState.errors.cvv?.message}</FieldError>
                    </div>
                  </div>
                  <p className="flex items-center gap-1.5 rounded-lg bg-success/8 px-2.5 py-1.5 text-[11px] text-success">
                    <Lock className="h-3.5 w-3.5" aria-hidden /> Only the brand and last four digits are kept.
                  </p>
                </div>
              ) : null}

              {paymentMethod === "netbanking" ? (
                <div className="mt-4">
                  <Label htmlFor="bank">Choose your bank</Label>
                  <Select id="bank" value={bank} onChange={(event) => setBank(event.target.value)}>
                    {["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra", "Punjab National Bank"].map(
                      (name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      )
                    )}
                  </Select>
                </div>
              ) : null}

              {paymentMethod === "cod" ? (
                <p
                  className={cn(
                    "mt-4 rounded-xl border px-3 py-2.5 text-xs",
                    codDisallowed
                      ? "border-danger/30 bg-danger/10 text-danger"
                      : "border-warning/30 bg-warning/8 text-warning"
                  )}
                >
                  {codDisallowed
                    ? "Cash on delivery is unavailable on orders over ₹20,000. Please choose UPI, Card, or Net banking."
                    : "Cash on delivery is available on orders up to ₹20,000. This demo will not collect any money."}
                </p>
              ) : null}

              <div className="mt-5 flex gap-2">
                <Button size="lg" onClick={continuePayment}>
                  Review order <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
                <Button variant="ghost" size="lg" onClick={() => setStep(3)}>
                  Back
                </Button>
              </div>
            </section>
          ) : null}

          {step === 5 ? (
            <section className="space-y-4">
              <div className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base font-semibold">Review & place order</h2>
                  <Button variant="ghost" size="sm" onClick={() => setStep(4)}>
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Payment
                  </Button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <ReviewCard title="Contact" onEdit={() => setStep(1)}>
                    <p className="font-medium text-foreground">{customer?.name}</p>
                    <p>{customer?.email}</p>
                    <p>{customer?.phone}</p>
                  </ReviewCard>
                  <ReviewCard title="Ship to" onEdit={() => setStep(2)}>
                    <p className="font-medium text-foreground">{address?.label}</p>
                    <p>
                      {address?.line1}
                      {address?.line2 ? `, ${address.line2}` : ""}
                    </p>
                    <p>
                      {address?.city}, {address?.state} {address?.pincode}
                    </p>
                    <p>{address?.phone}</p>
                  </ReviewCard>
                  <ReviewCard title="Billing address" onEdit={() => setStep(2)}>
                    {billingSameAsShipping ? (
                      <p>Same as shipping address</p>
                    ) : (
                      <>
                        <p className="font-medium text-foreground">{billingAddress?.label}</p>
                        <p>{billingAddress?.line1}</p>
                        <p>
                          {billingAddress?.city}, {billingAddress?.state} {billingAddress?.pincode}
                        </p>
                      </>
                    )}
                  </ReviewCard>
                  <ReviewCard title="Delivery" onEdit={() => setStep(3)}>
                    <p className="font-medium text-foreground">{selectedDelivery.label}</p>
                    <p>{selectedDelivery.eta}</p>
                    <p>{shipping === 0 ? "Free" : format(shipping)}</p>
                  </ReviewCard>
                  <ReviewCard title="Payment" onEdit={() => setStep(4)}>
                    <p className="font-medium text-foreground">
                      {paymentMethod === "cod" ? "Cash on delivery" : paymentMethod === "upi" ? "UPI" : paymentMethod === "card" ? "Card" : "Net banking"}
                    </p>
                    <p>{paymentLabel}</p>
                  </ReviewCard>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-5">
                <h3 className="text-sm font-semibold">Items ({lines.length})</h3>
                <ul className="mt-3 divide-y divide-border">
                  {lines.map((line) => (
                    <li key={`${line.product.id}-${line.variant.id}`} className="flex items-center gap-3 py-3 first:pt-0">
                      <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-2">
                        <Image src={line.product.images[0]} alt={line.product.name} fill sizes="48px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium">{line.product.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {line.variant.name} · Qty {line.qty}
                        </p>
                      </div>
                      <p className="text-sm font-semibold">{format(line.variant.price * line.qty)}</p>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2">
                  <Checkbox
                    label="I understand this is a demo store and no real payment or delivery will happen."
                    checked={terms}
                    onChange={(event) => setTerms(event.target.checked)}
                  />
                  {paymentMethod !== "cod" ? (
                    <Checkbox
                      label="Simulate payment failure (test recovery)"
                      checked={simulateFailure}
                      onChange={(event) => {
                        setSimulateFailure(event.target.checked);
                        setPaymentError(null);
                      }}
                    />
                  ) : null}
                </div>

                {paymentError ? (
                  <div role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
                    <p className="font-semibold">Payment could not be completed</p>
                    <p className="mt-0.5">{paymentError}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSimulateFailure(false);
                          setPaymentError(null);
                        }}
                      >
                        Retry payment
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setStep(4)}>
                        Switch payment method
                      </Button>
                    </div>
                  </div>
                ) : null}

                <Button className="mt-4 w-full" size="lg" onClick={submitOrder} loading={placing} disabled={placing}>
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                  Place demo order · {format(total)}
                </Button>
                <p className="mt-2 text-center text-[10px] text-muted-foreground">
                  By placing this order you agree to the demo terms. Your cart and account stay in this browser.
                </p>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold">Order summary</h2>
            <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
              {lines.map((line) => (
                <li key={`${line.product.id}-${line.variant.id}`} className="flex items-center gap-2.5">
                  <div className="relative h-11 w-10 shrink-0 overflow-hidden rounded-md border border-border bg-surface-2">
                    <Image src={line.product.images[0]} alt={line.product.name} fill sizes="40px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[11px] font-medium">{line.product.name}</p>
                    <p className="text-[10px] text-muted-foreground">Qty {line.qty}</p>
                  </div>
                  <span className="text-[11px] font-semibold">{format(line.variant.price * line.qty)}</span>
                </li>
              ))}
            </ul>

            {activeCoupon ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-success/8 px-2.5 py-2 text-[11px] text-success">
                <Tag className="h-3.5 w-3.5" aria-hidden /> {activeCoupon.code} applied
              </div>
            ) : coupon && couponValidation && !couponValidation.ok ? (
              <p className="mt-3 rounded-lg bg-warning/8 px-2.5 py-2 text-[11px] text-warning">
                {coupon.code} cannot be used: {couponValidation.message}
              </p>
            ) : null}

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{format(subtotal)}</dd>
              </div>
              {savings > 0 ? (
                <div className="flex justify-between gap-2 text-success">
                  <dt>MRP savings</dt>
                  <dd>−{format(savings)}</dd>
                </div>
              ) : null}
              {couponDiscount > 0 ? (
                <div className="flex justify-between gap-2 text-success">
                  <dt>Coupon</dt>
                  <dd>−{format(couponDiscount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd>{shipping === 0 ? "Free" : format(shipping)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">GST</dt>
                <dd>{format(tax)}</dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-border pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>{format(total)}</dd>
              </div>
            </dl>

            <div className="mt-4 space-y-1.5 text-[11px] text-muted-foreground">
              <p className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" aria-hidden /> {selectedDelivery.eta}
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden /> Ships from Bengaluru
              </p>
              <p className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" aria-hidden /> Local demo · no network calls
              </p>
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
        <Package className="h-3.5 w-3.5" aria-hidden /> Prices in {currency} · taxes estimated at checkout
      </div>
    </div>
  );
}

function ReviewCard({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface-2/50 p-3 text-xs text-muted-foreground">
      <div className="mb-1.5 flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{title}</p>
        <button type="button" onClick={onEdit} className="text-[10px] font-semibold text-primary hover:underline">
          Edit
        </button>
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}
