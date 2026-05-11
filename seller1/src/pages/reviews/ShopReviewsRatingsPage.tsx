import React from 'react';
import dynamic from 'next/dynamic';

const ReviewsRatingsManagementPage = dynamic(() => import('./ReviewsRatingsManagementPage'), { ssr: false });

const ShopReviewsRatingsPage: React.FC = () => {
  return <ReviewsRatingsManagementPage targetType="shop" pageTitle="Shop Reviews & Ratings" />;
};

export default ShopReviewsRatingsPage;
