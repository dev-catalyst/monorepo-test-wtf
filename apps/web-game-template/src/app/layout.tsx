import { Providers } from '@/components/Providers';

import './global.css';

export const metadata = {
  title: 'Game Template',
  description: 'Casino game template',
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
