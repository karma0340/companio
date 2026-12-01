import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getUsersConsoleData } from "@/lib/admin/catalog-users-queries";
import { UsersManager } from "@/components/admin/users/users-manager";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const users = await getUsersConsoleData();

  return <UsersManager users={users} />;
}
