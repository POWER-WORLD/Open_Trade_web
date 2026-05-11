import React from 'react';
import dynamic from 'next/dynamic';

const NotificationsPage = dynamic(() => import('@/components/notifications/NotificationsPage').then((mod) => mod.NotificationsPage), {
  ssr: false
});

const NotificationsPageRoute: React.FC = () => <NotificationsPage />;

export default NotificationsPageRoute;
