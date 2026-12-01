import type { Metadata } from 'next';
import { AboutScreen } from '@/components/RouteScreens';

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn about FSD Web Studio, our mission, engineering discipline, and global digital footprint.',
};

export default function Page() {
  return <AboutScreen />;
}
