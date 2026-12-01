import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Manrope } from 'next/font/google';
import { StudioProvider } from '@/components/StudioContext';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23101B16'/%3E%3Cpath d='M8.5 9.5H23.5V13H12.5V15H20.5V18.5H12.5V23H8.5V9.5Z' fill='%23FFFFFF'/%3E%3Crect x='19.5' y='18.5' width='4' height='4.5' rx='1' fill='%23B9F6CA'/%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: {
    default: 'FSD Web Studio — Building Digital Futures.',
    template: '%s | FSD Web Studio',
  },
  description:
    'FSD Web Studio builds modern websites, e-commerce platforms, UI/UX systems, and custom web applications that grow your business.',
  openGraph: {
    title: 'FSD Web Studio — Building Digital Futures.',
    description:
      'We turn ideas into powerful websites, digital products and experiences that help your business move forward.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
  icons: {
    icon: FAVICON_DATA_URI,
  },
};

export const viewport: Viewport = {
  themeColor: '#101B16',
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: 'FSD Web Studio',
  slogan: 'Building Digital Futures.',
  description:
    'Web development and digital solutions agency specializing in website development, e-commerce, UI/UX design, web applications, and SEO optimization.',
  email: 'fsdwebstudio35@gmail.com',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-white text-[#101B16] antialiased selection:bg-[#B9F6CA] selection:text-[#101B16]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <StudioProvider>{children}</StudioProvider>
      </body>
    </html>
  );
}
