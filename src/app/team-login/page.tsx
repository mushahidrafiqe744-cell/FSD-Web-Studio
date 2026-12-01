import type { Metadata } from 'next';
import { TeamLoginScreen } from '@/components/RouteScreens';

export const metadata: Metadata = {
  title: 'Team Login',
  description: 'FSD Web Studio team workspace and Studio Admin portal.',
};

export default function Page() {
  return <TeamLoginScreen />;
}
