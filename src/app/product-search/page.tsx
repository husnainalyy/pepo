'use client';

import dynamic from 'next/dynamic';
import ProtectedRoute from '@/components/ProtectedRoute';

const ProductSearchDashboard = dynamic(
  () => import('./components/ProductSearchDashboard'),
  { ssr: false }
);

export default function ProductSearchPage() {
  return (
    <ProtectedRoute>
      <ProductSearchDashboard />
    </ProtectedRoute>
  );
}
