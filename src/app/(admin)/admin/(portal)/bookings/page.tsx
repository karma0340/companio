import { getAdminBookings } from "@/lib/admin-booking-queries";
import { BookingsManager } from "@/components/admin/bookings-manager";

export const revalidate = 0; // Fresh real-time data on every load

export const metadata = {
  title: "Meetzy Operations | Bookings & Meetups Manager",
  description: "Live management of scheduled meetups, cafe venues, 4-digit PIN verification and escrow.",
};

export default async function AdminBookingsPage() {
  const data = await getAdminBookings();

  return <BookingsManager initialData={data} />;
}
