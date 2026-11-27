"use client";

import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";

export default function NewCustomerPage() {
  return (
    <>
      <PageHeader title="New Customer" subtitle="Personal details, KYC, guarantor and Google Maps location" />
      <CustomerForm />
    </>
  );
}
