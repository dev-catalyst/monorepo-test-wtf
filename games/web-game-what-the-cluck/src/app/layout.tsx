import React from 'react';

import { Metadata } from 'next';

import './global.css';

export const metadata: Metadata = {
  title: 'What The Cluck',
  description: 'WTF Studios',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
