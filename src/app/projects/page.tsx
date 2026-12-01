import type { Metadata } from 'next';
import { ProjectsScreen } from '@/components/RouteScreens';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Browse interactive live deployments and case studies built by FSD Web Studio.',
};

export default function Page() {
  return <ProjectsScreen />;
}
