import type { ReactNode } from 'react';

import '../index.css';

export const metadata = {
  title: 'openedtrade Seller',
  description: 'Seller management frontend',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
