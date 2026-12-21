import React from 'react';
import {
  AboutScreen,
  AdminScreen,
  ContactScreen,
  HomeScreen,
  ProjectsScreen,
  ServicesScreen,
  TeamLoginScreen,
  TeamScreen,
} from '@/components/RouteScreens';
import { StudioProvider, useStudio } from '@/components/StudioContext';

const ActiveRouteView: React.FC = () => {
  const { currentPage } = useStudio();

  switch (currentPage) {
    case 'about':
      return <AboutScreen />;
    case 'team':
      return <TeamScreen />;
    case 'team-login':
      return <TeamLoginScreen />;
    case 'admin':
      return <AdminScreen />;
    case 'services':
      return <ServicesScreen />;
    case 'projects':
      return <ProjectsScreen />;
    case 'contact':
      return <ContactScreen />;
    case 'home':
    default:
      return <HomeScreen />;
  }
};

export default function App() {
  return (
    <StudioProvider>
      <ActiveRouteView />
    </StudioProvider>
  );
}
