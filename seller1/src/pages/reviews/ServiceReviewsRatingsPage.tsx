import React from 'react';
import dynamic from 'next/dynamic';

const ReviewsRatingsManagementPage = dynamic(() => import('./ReviewsRatingsManagementPage'), { ssr: false });

const ServiceReviewsRatingsPage: React.FC = () => {
  return <ReviewsRatingsManagementPage targetType="service" pageTitle="Services Reviews & Ratings" />;
};

export default ServiceReviewsRatingsPage;
