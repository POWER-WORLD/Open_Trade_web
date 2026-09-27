import { redirect } from 'next/navigation';

interface BuyerDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BuyerDetailPage({ params }: BuyerDetailPageProps) {
  const { id } = await params;
  redirect(`/users/${encodeURIComponent(id)}?type=buyer`);
}
