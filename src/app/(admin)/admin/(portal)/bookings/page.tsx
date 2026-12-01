import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getBookingsConsoleData } from "@/lib/admin/bookings-queries";
import { BookingsManager } from "@/components/admin/bookings/bookings-manager";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const bookings = await getBookingsConsoleData();

  return <BookingsManager bookings={bookings} />;
}
