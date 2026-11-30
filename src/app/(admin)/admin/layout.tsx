export const metadata = {
  title: "Meetzy Operations | Admin Command Center",
  description: "Internal operations, financial ledger, KYC and safety management portal.",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
