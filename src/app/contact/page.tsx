import type { Metadata } from 'next';
import { ContactScreen } from '@/components/RouteScreens';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Start a project with FSD Web Studio via project order inquiry or direct WhatsApp consultation.',
};

export default function Page() {
  return <ContactScreen />;
}
