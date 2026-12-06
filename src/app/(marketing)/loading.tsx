import React from 'react';
import { Navbar } from '@/components/layout/navbar';
import { PageShellLoader } from '@/components/ui/page-shell-loader';

export default function MarketingLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Navbar />
      <PageShellLoader variant="explore" label="Loading Meetzy.club..." />
    </div>
  );
}
