import { redirect } from 'next/navigation';

interface SellerDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SellerDetailPage({ params }: SellerDetailPageProps) {
  const { id } = await params;
  redirect(`/users/${encodeURIComponent(id)}?type=seller`);
}
