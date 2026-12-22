import React from 'react';
import { useStudio } from '@/components/StudioContext';
import { AboutPage } from '@/views/AboutPage';
import { ContactPage } from '@/views/ContactPage';
import { HomePage } from '@/views/HomePage';
import { ProjectsPage } from '@/views/ProjectsPage';
import { ServicesPage } from '@/views/ServicesPage';
import { TeamLoginPage } from '@/views/TeamLoginPage';
import { TeamPage } from '@/views/TeamPage';

export const HomeScreen: React.FC = () => {
  const studio = useStudio();
  return (
    <HomePage
      onNavigate={studio.navigate}
      onOpenProject={studio.openProject}
      projects={studio.projects}
      isLoadingProjects={studio.isLoadingProjects}
      isModalOpen={studio.isModalOpen}
      onAddProject={studio.addProject}
      onUpdateProject={studio.updateProject}
      onDeleteProject={studio.deleteProject}
      onResetProjects={studio.resetProjects}
      teamMembers={studio.teamMembers}
      isLoadingTeam={studio.isLoadingTeam}
      adminMembers={studio.adminMembers}
      isLoadingAdminMembers={studio.isLoadingAdminMembers}
      adminToken={studio.adminToken}
      adminStatus={studio.adminStatus}
      onRefreshAdminStatus={studio.refreshAdminStatus}
      onClaimAdmin={studio.claimAdmin}
      onLoginAdmin={studio.loginAdmin}
      onLogoutAdmin={studio.logoutAdmin}
      onAddTeamMember={studio.addTeamMember}
      onUpdateTeamMember={studio.updateTeamMember}
      onDeleteTeamMember={studio.deleteTeamMember}
      onToggleTeamVisibility={studio.toggleTeamVisibility}
      onReorderTeam={studio.reorderTeam}
      onResetTeam={studio.resetTeam}
    />
  );
};

export const AboutScreen: React.FC = () => {
  const studio = useStudio();
  return <AboutPage onNavigate={studio.navigate} />;
};

export const TeamScreen: React.FC = () => {
  const studio = useStudio();
  return (
    <TeamPage
      members={studio.teamMembers}
      isLoading={studio.isLoadingTeam}
      adminMembers={studio.adminMembers}
      isLoadingAdminMembers={studio.isLoadingAdminMembers}
      adminToken={studio.adminToken}
      adminStatus={studio.adminStatus}
      onRefreshAdminStatus={studio.refreshAdminStatus}
      onClaimAdmin={studio.claimAdmin}
      onLoginAdmin={studio.loginAdmin}
      onLogoutAdmin={studio.logoutAdmin}
      onAddMember={studio.addTeamMember}
      onUpdateMember={studio.updateTeamMember}
      onDeleteMember={studio.deleteTeamMember}
      onToggleVisibility={studio.toggleTeamVisibility}
      onReorderMembers={studio.reorderTeam}
      onResetDefault={studio.resetTeam}
      onNavigate={studio.navigate}
    />
  );
};

export const TeamLoginScreen: React.FC = () => {
  const studio = useStudio();
  return (
    <TeamLoginPage
      entryMode="team"
      publicMembers={studio.teamMembers}
      projects={studio.projects}
      adminMembers={studio.adminMembers}
      currentMemberProfile={studio.currentMemberProfile}
      isLoadingAdminMembers={studio.isLoadingAdminMembers}
      adminInquiries={studio.adminInquiries}
      isLoadingInquiries={studio.isLoadingInquiries}
      adminApplications={studio.adminApplications}
      isLoadingApplications={studio.isLoadingApplications}
      pendingApplicationsCount={studio.pendingApplicationsCount}
      adminToken={studio.adminToken}
      adminStatus={studio.adminStatus}
      adminApiAvailable={studio.adminApiAvailable}
      backendState={studio.backendState}
      backendError={studio.backendError}
      onRefreshAdminStatus={studio.refreshAdminStatus}
      onClaimAdmin={studio.claimAdmin}
      onLoginAdmin={studio.loginAdmin}
      onSignupTeamMember={studio.signupTeamMember}
      onLoginTeamMember={studio.loginTeamMember}
      onUpdateOwnProfile={studio.updateOwnMemberProfile}
      onLoginWithBiometric={studio.loginWithBiometric}
      onEnrollBiometric={studio.enrollBiometric}
      onRevokeBiometric={studio.revokeBiometric}
      onLogoutAdmin={studio.logoutAdmin}
      onAddMember={studio.addTeamMember}
      onUpdateMember={studio.updateTeamMember}
      onDeleteMember={studio.deleteTeamMember}
      onToggleVisibility={studio.toggleTeamVisibility}
      onReorderMembers={studio.reorderTeam}
      onResetDefault={studio.resetTeam}
      onApproveApplication={studio.approveApplication}
      onRejectApplication={studio.rejectApplication}
      onDeleteApplication={studio.deleteApplication}
      onDownloadApplicationCv={studio.downloadApplicationCv}
      onOpenProject={studio.openProject}
      onNavigate={studio.navigate}
    />
  );
};

export const AdminScreen: React.FC = () => {
  const studio = useStudio();
  return (
    <TeamLoginPage
      entryMode="admin"
      publicMembers={studio.teamMembers}
      projects={studio.projects}
      adminMembers={studio.adminMembers}
      currentMemberProfile={studio.currentMemberProfile}
      isLoadingAdminMembers={studio.isLoadingAdminMembers}
      adminInquiries={studio.adminInquiries}
      isLoadingInquiries={studio.isLoadingInquiries}
      adminApplications={studio.adminApplications}
      isLoadingApplications={studio.isLoadingApplications}
      pendingApplicationsCount={studio.pendingApplicationsCount}
      adminToken={studio.adminToken}
      adminStatus={studio.adminStatus}
      adminApiAvailable={studio.adminApiAvailable}
      backendState={studio.backendState}
      backendError={studio.backendError}
      onRefreshAdminStatus={studio.refreshAdminStatus}
      onClaimAdmin={studio.claimAdmin}
      onLoginAdmin={studio.loginAdmin}
      onSignupTeamMember={studio.signupTeamMember}
      onLoginTeamMember={studio.loginTeamMember}
      onUpdateOwnProfile={studio.updateOwnMemberProfile}
      onLoginWithBiometric={studio.loginWithBiometric}
      onEnrollBiometric={studio.enrollBiometric}
      onRevokeBiometric={studio.revokeBiometric}
      onLogoutAdmin={studio.logoutAdmin}
      onAddMember={studio.addTeamMember}
      onUpdateMember={studio.updateTeamMember}
      onDeleteMember={studio.deleteTeamMember}
      onToggleVisibility={studio.toggleTeamVisibility}
      onReorderMembers={studio.reorderTeam}
      onResetDefault={studio.resetTeam}
      onApproveApplication={studio.approveApplication}
      onRejectApplication={studio.rejectApplication}
      onDeleteApplication={studio.deleteApplication}
      onDownloadApplicationCv={studio.downloadApplicationCv}
      onOpenProject={studio.openProject}
      onNavigate={studio.navigate}
    />
  );
};

export const ServicesScreen: React.FC = () => {
  const studio = useStudio();
  return <ServicesPage onNavigate={studio.navigate} />;
};

export const ProjectsScreen: React.FC = () => {
  const studio = useStudio();
  return (
    <ProjectsPage
      onNavigate={studio.navigate}
      onOpenProject={studio.openProject}
      projects={studio.projects}
      isLoadingProjects={studio.isLoadingProjects}
      isModalOpen={studio.isModalOpen}
      onAddProject={studio.addProject}
      onUpdateProject={studio.updateProject}
      onDeleteProject={studio.deleteProject}
      onResetProjects={studio.resetProjects}
    />
  );
};

export const ContactScreen: React.FC = () => {
  const studio = useStudio();
  return <ContactPage preselectedService={studio.preselectedService} />;
};
