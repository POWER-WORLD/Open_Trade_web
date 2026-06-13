import type { ReactNode } from 'react';

import '../index.css';

export const metadata = {
  title: 'openatrade Seller',
  description: 'Seller management frontend',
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