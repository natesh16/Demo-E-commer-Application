"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Save, Search, User } from "lucide-react";
import { Badge, Button, EmptyState, Input, Label, Textarea } from "@/components/ui/primitives";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { useCustomersStore } from "@/store/customers";
import { useOrdersStore } from "@/store/orders";
import { useAuthStore } from "@/store/user";
import { useCurrency } from "@/hooks/use-currency";
import { orderStatusTone } from "@/lib/commerce/orders";
import { formatDate } from "@/lib/format";
import { toast } from "@/store/toasts";
import type { Customer } from "@/data/types";

export function AdminCustomers() {
  const customers = useCustomersStore((state) => state.customers);
  const orders = useOrdersStore((state) => state.orders);
  const updateNotes = useCustomersStore((state) => state.updateNotes);
  const addCustomer = useCustomersStore((state) => state.addCustomer);
  const users = useAuthStore((state) => state.users);
  const setUserStatus = useAuthStore((state) => state.setUserStatus);
  const { format } = useCurrency();

  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: "", email: "", phone: "" });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (customer) => customer.name.toLowerCase().includes(q) || customer.email.toLowerCase().includes(q)
    );
  }, [customers, query]);

  const selected = customers.find((customer) => customer.id === selectedId) ?? null;
  const selectedOrders = selected
    ? orders.filter((order) => order.email.toLowerCase() === selected.email.toLowerCase())
    : [];

  function openCustomer(customer: Customer) {
    setSelectedId(customer.id);
    setNote(customer.notes ?? "");
  }

  function ltv(customer: Customer) {
    return orders
      .filter((order) => order.email.toLowerCase() === customer.email.toLowerCase() && order.status !== "Cancelled" && order.status !== "Returned")
      .reduce((total, order) => total + order.total, 0);
  }

  if (selected) {
    const authUser = users.find((u) => u.email.toLowerCase() === selected.email.toLowerCase());
    return (
      <div>
        <Button variant="ghost" size="sm" className="mb-4" onClick={() => setSelectedId(null)}>
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All customers
        </Button>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary">
                    {selected.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <h1 className="text-lg font-semibold">{selected.name}</h1>
                    <p className="text-xs text-muted-foreground">{selected.email} · {selected.phone}</p>
                  </div>
                </div>
                {authUser ? (
                  <div className="flex items-center gap-2">
                    <Badge variant={authUser.status === "suspended" ? "danger" : "success"}>
                      {authUser.status ?? "active"}
                    </Badge>
                    {authUser.role !== "admin" ? (
                      <Button
                        size="sm"
                        variant={authUser.status === "suspended" ? "secondary" : "outline"}
                        onClick={() => {
                          const next = authUser.status === "suspended" ? "active" : "suspended";
                          setUserStatus(authUser.id, next);
                          toast({ title: `Account ${next}` });
                        }}
                      >
                        {authUser.status === "suspended" ? "Reactivate" : "Suspend"}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Customer since {formatDate(selected.createdAt)}</p>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-surface-2 p-2.5"><p className="text-sm font-semibold">{selectedOrders.length}</p><p className="text-[10px] text-muted-foreground">Orders</p></div>
                <div className="rounded-xl bg-surface-2 p-2.5"><p className="text-sm font-semibold">{format(ltv(selected))}</p><p className="text-[10px] text-muted-foreground">Lifetime value</p></div>
                <div className="rounded-xl bg-surface-2 p-2.5"><p className="text-sm font-semibold">{selected.addresses.length}</p><p className="text-[10px] text-muted-foreground">Addresses</p></div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-2 text-sm font-semibold">Admin notes</h2>
              <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="VIP, support history, preferences…" />
              <Button size="sm" className="mt-2" onClick={() => { updateNotes(selected.id, note); toast({ title: "Notes saved", variant: "success" }); }}>
                <Save className="h-3.5 w-3.5" aria-hidden /> Save notes
              </Button>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-3 text-sm font-semibold">Addresses</h2>
              {selected.addresses.length === 0 ? (
                <p className="text-xs text-muted-foreground">No addresses saved.</p>
              ) : (
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {selected.addresses.map((address) => (
                    <li key={address.id} className="rounded-xl border border-border p-2.5">
                      <span className="font-medium text-foreground">{address.label}</span>
                      {address.isDefault ? <Badge variant="primary" className="ml-1.5">Default</Badge> : null}
                      <br />
                      {address.line1}, {address.city}, {address.state} {address.pincode}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold">Order history</h2>
            {selectedOrders.length === 0 ? (
              <p className="text-xs text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {selectedOrders.slice(0, 10).map((order) => (
                  <li key={order.id} className="flex items-center justify-between gap-2">
                    <span className="min-w-0">
                      <span className="font-medium">{order.number}</span>
                      <span className="block text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
                      <span className="font-semibold">{format(order.total)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description={`${customers.length} customers · click one for lifetime value, addresses, orders and notes.`}
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden /> Add customer
          </Button>
        }
      />

      <div className="mb-4 relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email…" aria-label="Search customers" className="h-10 pl-9" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={User} title="No customers match" description="Try a different search." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">Customers</caption>
            <thead>
              <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="p-3">Customer</th>
                <th scope="col" className="p-3">Since</th>
                <th scope="col" className="p-3 text-right">Orders</th>
                <th scope="col" className="p-3 text-right">Lifetime value</th>
                <th scope="col" className="p-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((customer) => {
                const count = orders.filter((order) => order.email.toLowerCase() === customer.email.toLowerCase()).length;
                return (
                  <tr key={customer.id} onClick={() => openCustomer(customer)} className="cursor-pointer hover:bg-surface-2/50">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {customer.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span>
                          <span className="font-medium">{customer.name}</span>
                          <span className="block text-[11px] text-muted-foreground">{customer.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{formatDate(customer.createdAt)}</td>
                    <td className="p-3 text-right">{count}</td>
                    <td className="p-3 text-right font-medium">{format(ltv(customer))}</td>
                    <td className="p-3 text-xs text-muted-foreground">{customer.notes ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {addOpen ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setAddOpen(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="Add customer" className="relative w-full max-w-sm space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-lift">
            <h2 className="text-base font-semibold">Add customer</h2>
            <div>
              <Label htmlFor="new-name">Name</Label>
              <Input id="new-name" value={newCustomer.name} onChange={(event) => setNewCustomer({ ...newCustomer, name: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="new-email">Email</Label>
              <Input id="new-email" type="email" value={newCustomer.email} onChange={(event) => setNewCustomer({ ...newCustomer, email: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="new-phone">Phone</Label>
              <Input id="new-phone" value={newCustomer.phone} onChange={(event) => setNewCustomer({ ...newCustomer, phone: event.target.value })} placeholder="+91 98765 43210" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button
                onClick={() => {
                  if (newCustomer.name.trim().length < 2 || !newCustomer.email.includes("@")) {
                    toast({ title: "Enter a name and valid email", variant: "error" });
                    return;
                  }
                  addCustomer({ name: newCustomer.name.trim(), email: newCustomer.email.trim().toLowerCase(), phone: newCustomer.phone });
                  toast({ title: "Customer added", variant: "success" });
                  setAddOpen(false);
                  setNewCustomer({ name: "", email: "", phone: "" });
                }}
              >
                Add
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
