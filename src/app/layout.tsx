import type { Metadata } from 'next';
import './globals.css';
import { CivicProvider } from '@/components/CivicProvider';

export const metadata: Metadata = {
  title: 'CivicConnect | Karnataka & Raichur Public Grievance Portal',
  description:
    'Report, track and resolve civic issues across Raichur district and all 31 districts of Karnataka.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f6f8fa] text-[#172b3a]">
        <CivicProvider>{children}</CivicProvider>
      </body>
    </html>
  );
}
