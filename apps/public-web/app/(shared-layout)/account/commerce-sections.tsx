"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput } from "@tcg/ui-web/components/patterns/auth-input";
import { Surface } from "@tcg/ui-web/components/primitives/surface";
import { AlertDialog } from "@tcg/ui-web/components/radix/alert-dialog";
import { api } from "../../../src/lib/clients/adonis";
import {
  formatMoney,
  formatStatus,
  orderItemTitle,
  type Order,
} from "./order-utils";
type Address = {
  id: string;
  first_name: string;
  last_name: string;
  address_1: string;
  address_2: string | null;
  city: string;
  province: string | null;
  postal_code: string | null;
  country_code: string;
  phone: string | null;
};
type AddressInput = Omit<Address, "id">;
const addressFields = [
  ["first_name", "First name", true],
  ["last_name", "Last name", true],
  ["address_1", "Address line 1", true],
  ["address_2", "Address line 2", false],
  ["city", "City", true],
  ["province", "Governorate / region", false],
  ["postal_code", "Postal code", false],
  ["country_code", "Country code (e.g. EG)", true],
  ["phone", "Phone", false],
] as const;

function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <p>Commerce is temporarily unavailable. Please try again.</p>
      <Button variant="outline" className="mt-4" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

export function OrdersSection({ userId }: { userId: string }) {
  const [offset, setOffset] = useState(0);
  const orders = useQuery({
    queryKey: ["account-orders", userId, offset],
    queryFn: async () =>
      (
        await api.http.get<{ orders: Order[]; count: number }>(
          "/account/commerce/orders",
          { params: { offset } },
        )
      ).data,
    retry: false,
    staleTime: 0,
  });
  return (
    <Surface className="rounded-xl p-5 sm:p-7">
      {orders.isPending ? (
        <BrandLoader label="Loading orders…" />
      ) : orders.isError ? (
        <ErrorState retry={() => void orders.refetch()} />
      ) : orders.data.orders.length === 0 ? (
        <p>You have no orders associated with this account yet.</p>
      ) : (
        <>
          <ul className="divide-y divide-wax-line">
            {orders.data.orders.map((order) => (
              <li key={order.id} className="py-5 first:pt-0">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-display text-lg font-semibold">
                      Your order #
                      {String(order.customer_order_number).padStart(2, "0")}
                    </p>
                    <p className="mt-1 text-sm text-wax-muted">
                      {new Date(order.created_at).toLocaleDateString()} ·{" "}
                      {formatStatus(order.fulfillment_status || order.status)}
                    </p>
                    {order.items?.length ? (
                      <ul className="mt-3 space-y-1 text-sm">
                        {order.items.slice(0, 2).map((item) => (
                          <li key={item.id} className="truncate">
                            {orderItemTitle(item)}{" "}
                            <span className="text-wax-muted">
                              × {item.quantity}
                            </span>
                          </li>
                        ))}
                        {order.items.length > 2 && (
                          <li className="text-sm text-wax-muted">
                            +{order.items.length - 2} more items
                          </li>
                        )}
                      </ul>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-4">
                    {order.total != null && (
                      <p className="font-semibold tabular-nums">
                        {formatMoney(order.total, order.currency_code)}
                      </p>
                    )}
                    <Button asChild variant="outline">
                      <Link
                        href={`/account/orders/${encodeURIComponent(order.id)}`}
                      >
                        View details
                      </Link>
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex gap-3">
            <Button
              variant="outline"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - 20))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={offset + 20 >= orders.data.count}
              onClick={() => setOffset(offset + 20)}
            >
              Next
            </Button>
          </div>
        </>
      )}
    </Surface>
  );
}

export function AddressesSection({ userId }: { userId: string }) {
  const client = useQueryClient();
  const key = ["account-addresses", userId];
  const addresses = useQuery({
    queryKey: key,
    queryFn: async () =>
      (
        await api.http.get<{ addresses: Address[] }>(
          "/account/commerce/addresses",
        )
      ).data.addresses,
    retry: false,
    staleTime: 0,
  });
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationFn: async ({ id, data }: { id?: string; data?: AddressInput }) => {
      if (!data && id)
        return api.http.delete(
          `/account/commerce/addresses/${encodeURIComponent(id)}`,
        );
      return id
        ? api.http.put(
            `/account/commerce/addresses/${encodeURIComponent(id)}`,
            data,
          )
        : api.http.post("/account/commerce/addresses", data);
    },
    onSuccess: async (_, variables) => {
      setEditing(null);
      setNotice(variables.data ? "Address saved." : "Address deleted.");
      await client.invalidateQueries({ queryKey: key });
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(
      addressFields.map(([name]) => [
        name,
        String(form.get(name) ?? "").trim(),
      ]),
    ) as AddressInput;
    data.country_code = data.country_code.toLowerCase();
    mutation.mutate({
      id: editing && editing !== "new" ? editing.id : undefined,
      data,
    });
  }
  return (
    <Surface className="rounded-xl p-5 sm:p-7">
      {addresses.isPending ? (
        <BrandLoader label="Loading addresses…" />
      ) : addresses.isError ? (
        <ErrorState retry={() => void addresses.refetch()} />
      ) : (
        <>
          {addresses.data.length === 0 ? (
            <p>No saved addresses yet.</p>
          ) : (
            <ul className="divide-y divide-wax-line">
              {addresses.data.map((address) => (
                <li
                  key={address.id}
                  className="flex flex-wrap justify-between gap-4 py-4 first:pt-0"
                >
                  <div>
                    <p className="wrap-break-word font-semibold">
                      {address.first_name} {address.last_name}
                    </p>
                    <p className="wrap-break-word text-sm text-wax-muted">
                      {[
                        address.address_1,
                        address.address_2,
                        address.city,
                        address.province,
                        address.postal_code,
                        address.country_code.toUpperCase(),
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditing(address);
                        setNotice("");
                        mutation.reset();
                      }}
                    >
                      Edit
                    </Button>
                    <AlertDialog.Root>
                      <AlertDialog.Trigger asChild>
                        <Button
                          variant="outline"
                          disabled={mutation.isPending}
                          aria-label={`Delete address for ${address.first_name} ${address.last_name}`}
                        >
                          Delete
                        </Button>
                      </AlertDialog.Trigger>
                      <AlertDialog.Content>
                        <AlertDialog.Title>
                          Delete this address?
                        </AlertDialog.Title>
                        <AlertDialog.Description>
                          This saved address will be removed from your account.
                        </AlertDialog.Description>
                        <div className="mt-6 flex flex-wrap justify-end gap-3">
                          <AlertDialog.Cancel asChild>
                            <Button type="button" variant="outline">
                              Cancel
                            </Button>
                          </AlertDialog.Cancel>
                          <AlertDialog.Action asChild>
                            <Button
                              type="button"
                              onClick={() =>
                                mutation.mutate({ id: address.id })
                              }
                            >
                              Delete address
                            </Button>
                          </AlertDialog.Action>
                        </div>
                      </AlertDialog.Content>
                    </AlertDialog.Root>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!editing && (
            <Button
              className="mt-5"
              onClick={() => {
                setEditing("new");
                setNotice("");
                mutation.reset();
              }}
            >
              Add address
            </Button>
          )}
          {editing && (
            <form
              onSubmit={submit}
              className="mt-6 grid gap-4 border-t border-wax-line pt-6 sm:grid-cols-2"
            >
              <h3 className="font-display text-lg font-semibold sm:col-span-2">
                {editing === "new" ? "Add address" : "Edit address"}
              </h3>
              {addressFields.map(([name, label, required]) => (
                <AuthField key={name} id={`address-${name}`} label={label}>
                  <AuthInput
                    id={`address-${name}`}
                    name={name}
                    required={required}
                    maxLength={
                      name === "country_code"
                        ? 2
                        : name === "phone" || name === "postal_code"
                          ? 32
                          : 255
                    }
                    minLength={name === "country_code" ? 2 : undefined}
                    defaultValue={
                      editing === "new"
                        ? name === "country_code"
                          ? "EG"
                          : ""
                        : (editing[name] ?? "")
                    }
                  />
                </AuthField>
              ))}
              <div className="flex flex-wrap gap-3 sm:col-span-2">
                <Button type="submit" loading={mutation.isPending}>
                  Save address
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={mutation.isPending}
                  onClick={() => {
                    setEditing(null);
                    mutation.reset();
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </>
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm">
          {notice}
        </p>
      )}
      {mutation.isError && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          Couldn’t update the address. Check the details and try again.
        </p>
      )}
    </Surface>
  );
}
