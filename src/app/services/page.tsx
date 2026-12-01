import type { Metadata } from 'next';
import { ServicesScreen } from '@/components/RouteScreens';

export const metadata: Metadata = {
  title: 'Services',
  description: 'Explore Website Development, E-Commerce, UI/UX Design, Web Applications, SEO, and Website Maintenance.',
};

export default function Page() {
  return <ServicesScreen />;
}
