import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession, verifyAdminAccessKey } from '@/lib/admin/auth';
import { AdminLoginForm } from '@/components/admin/auth/admin-login-form';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams?: { key?: string };
}) {
  const session = await getAdminSession();
  if (session) {
    redirect('/admin');
  }

  const key = typeof searchParams?.key === 'string' ? searchParams.key : '';
  if (!verifyAdminAccessKey(key)) {
    notFound();
  }

  return <AdminLoginForm accessKey={key} />;
}
