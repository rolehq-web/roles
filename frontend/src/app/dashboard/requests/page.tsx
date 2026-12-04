import type { Metadata } from 'next';
import { Requests } from '@/features/requests/components/Requests';

export const metadata: Metadata = { title: 'Requests' };

export default function RequestsPage() {
  return <Requests />;
}
