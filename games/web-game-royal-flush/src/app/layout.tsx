import React from 'react';

import { Metadata } from 'next';

import { Providers } from '@/components/Providers';

import './global.css';

export const metadata: Metadata = {
  title: 'Royal Flush',
  description: 'WTF Studios',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
