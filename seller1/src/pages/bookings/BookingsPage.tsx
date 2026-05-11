import React from 'react';
import dynamic from 'next/dynamic';

const BookingsPage = dynamic(() => import('@/components/bookings/BookingsPage').then((mod) => mod.BookingsPage), { ssr: false });

const BookingsPageRoute: React.FC = () => <BookingsPage />;

export default BookingsPageRoute;
