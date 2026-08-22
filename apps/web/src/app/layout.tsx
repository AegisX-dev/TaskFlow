import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '../components/navbar';
import { Footer } from '../components/footer';
import { QueryProvider } from '../lib/query-provider';

export const metadata: Metadata = {
  title: 'TaskFlow — Multi-Tenant Backend & Project Management System',
  description: 'Enterprise-grade multi-tenant project management architecture featuring Fastify, PostgreSQL with full-text search, BullMQ background queues, and strict RBAC.',
  metadataBase: new URL('http://localhost:3000'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'TaskFlow Architecture & Technical Showcase',
    description: 'Explore the high-performance multi-tenant backend architecture with BullMQ queues and PostgreSQL full-text search.',
    type: 'website',
    url: 'http://localhost:3000',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'TaskFlow',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    description: 'Multi-tenant project management system with BullMQ background processing, PostgreSQL FTS, and RBAC.',
    offers: {
      '@type': 'Offer',
      price: '0.00',
      priceCurrency: 'USD',
    },
  };

  return (
    <html lang="en" className="dark">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased flex flex-col justify-between selection:bg-sky-500 selection:text-white">
        <QueryProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </QueryProvider>
      </body>
    </html>
  );
}
