import React from 'react';
import dynamic from 'next/dynamic';

const BookingDetailsPage = dynamic(() => import('@/components/bookings/BookingDetailsPage').then((mod) => mod.BookingDetailsPage), { ssr: false });

const BookingDetailsPageRoute: React.FC = () => <BookingDetailsPage />;

export default BookingDetailsPageRoute;
