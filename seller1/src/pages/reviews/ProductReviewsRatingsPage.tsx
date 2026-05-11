import React from 'react';
import dynamic from 'next/dynamic';

const ReviewsRatingsManagementPage = dynamic(() => import('./ReviewsRatingsManagementPage'), { ssr: false });

const ProductReviewsRatingsPage: React.FC = () => {
  return <ReviewsRatingsManagementPage targetType="product" pageTitle="Products Reviews & Ratings" />;
};

export default ProductReviewsRatingsPage;
