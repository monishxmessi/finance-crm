"use client";

import { useParams } from "next/navigation";
import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function EditCustomerPage() {
  const { id } = useParams<{ id: string }>();
  const c = useStore().customer(id);
  if (!c) return <p className="p-10 text-center text-muted">Customer not found</p>;
  return (
    <>
      <PageHeader title={`Edit ${c.name}`} subtitle={c.code} />
      <CustomerForm initial={c} />
    </>
  );
}
