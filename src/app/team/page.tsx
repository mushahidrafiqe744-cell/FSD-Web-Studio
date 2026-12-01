import type { Metadata } from 'next';
import { TeamScreen } from '@/components/RouteScreens';

export const metadata: Metadata = {
  title: 'Our Team',
  description: 'Meet the FSD Web Studio developers, UI/UX designers, SEO specialists, and digital marketing strategists.',
};

export default function Page() {
  return <TeamScreen />;
}
