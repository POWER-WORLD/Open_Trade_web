import React from 'react';
import dynamic from 'next/dynamic';

const ReviewsRatingsManagementPage = dynamic(() => import('./ReviewsRatingsManagementPage'), { ssr: false });

const ProviderReviewsRatingsPage: React.FC = () => {
  return <ReviewsRatingsManagementPage targetType="provider" pageTitle="Provider Reviews & Ratings" />;
};

export default ProviderReviewsRatingsPage;
