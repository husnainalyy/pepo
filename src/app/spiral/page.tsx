'use client';

import dynamic from 'next/dynamic';
const CircleAnimation = dynamic(
  () => import('../../components/CircleAnimation'),
  { ssr: false }
);

export default function Page() {
  return <CircleAnimation />;
}
