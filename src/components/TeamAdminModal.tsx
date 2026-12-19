import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Eye, EyeOff, KeyRound, Lock, LogOut, ShieldCheck, X } from 'lucide-react';
import type { AdminStatus, TeamMember } from '../types';
import { MagneticButton, STUDIO_EASE } from './MotionPrimitives';
import { TeamRosterManager } from './TeamRosterManager';

interface TeamAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminToken: string | null;
  adminStatus: AdminStatus;
  onRefreshStatus: () => void;
  onClaimAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLogoutAdmin: () => Promise<void>;
  adminMembers: TeamMember[];
  isLoadingAdminMembers: boolean;
  onAddMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToggleVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  onReorderMembers: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  onResetDefault: () => Promise<{ ok: boolean; error?: string }>;
}

export const TeamAdminModal: React.FC<TeamAdminModalProps> = ({
  isOpen,
  onClose,
  adminToken,
  adminStatus,
  onRefreshStatus,
  onClaimAdmin,
  onLoginAdmin,
  onLogoutAdmin,
  adminMembers,
  isLoadingAdminMembers,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onToggleVisibility,
  onReorderMembers,
  onResetDefault,
}) => {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const isAuthenticated = Boolean(adminToken && adminStatus.authenticated && adminStatus.role !== 'member');
  const needsInitialClaim = !adminStatus.envConfigured && !adminStatus.claimed;

  useEffect(() => {
    if (isOpen) {
      setAuthError('');
      onRefreshStatus();
    }
  }, [isOpen, onRefreshStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (needsInitialClaim) {
      if (passcode.length < 8) {
        setAuthError('Create a passcode with at least 8 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passcodes do not match.');
        return;
      }
      setAuthBusy(true);
      const res = await onClaimAdmin(passcode);
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.error || 'Could not set admin passcode.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      setAuthSuccess('Admin dashboard unlocked.');
    } else {
      if (!passcode.trim()) {
        setAuthError('Enter your admin passcode.');
        return;
      }
      setAuthBusy(true);
      const res = await onLoginAdmin(passcode);
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.error || 'Invalid admin passcode.');
        return;
      }
      setPasscode('');
      setAuthSuccess('Signed in to Team Admin Dashboard.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#101B16]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-admin-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.26, ease: STUDIO_EASE }}
            className="bg-white rounded-3xl border border-[#101B16]/12 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-[0_32px_90px_rgba(16,27,22,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#101B16] text-white flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#B9F6CA]/15 border border-[#B9F6CA]/35 text-[#B9F6CA] flex items-center justify-center shrink-0">
                  {isAuthenticated ? (
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B9F6CA]">FSD Web Studio</p>
                  <h3 id="team-admin-title" className="font-display font-bold text-lg text-white truncate">
                    Team Admin Dashboard
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onLogoutAdmin();
                      setAuthSuccess('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Lock Panel</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close team admin dashboard"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#F4F6F4]">
              {isAuthenticated ? (
                <TeamRosterManager
                  adminMembers={adminMembers}
                  isLoadingAdminMembers={isLoadingAdminMembers}
                  onAddMember={onAddMember}
                  onUpdateMember={onUpdateMember}
                  onDeleteMember={onDeleteMember}
                  onToggleVisibility={onToggleVisibility}
                  onReorderMembers={onReorderMembers}
                  onResetDefault={onResetDefault}
                  initialSuccessMessage={authSuccess}
                />
              ) : (
                <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#101B16]/10 p-6 sm:p-8 shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-[#101B16] text-[#B9F6CA] flex items-center justify-center mb-4">
                    <KeyRound className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h4 className="font-display font-bold text-xl text-[#101B16]">
                    {needsInitialClaim ? 'Set Up Team Admin Passcode' : 'Sign In to Manage Team'}
                  </h4>
                  <p className="mt-2 text-sm text-[#101B16]/70 leading-relaxed">
                    {needsInitialClaim
                      ? 'Create an admin passcode (8+ characters) to protect adding, editing, reordering, and hiding team profiles. You can also set TEAM_ADMIN_PASSCODE via environment variables.'
                      : 'Enter your studio admin passcode to add, edit, reorder, upload photos for, or show/hide team profiles.'}
                  </p>

                  <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="admin-passcode-input" className="block text-xs font-bold text-[#101B16] mb-1.5">
                        {needsInitialClaim ? 'Create Admin Passcode' : 'Admin Passcode'}
                      </label>
                      <div className="relative">
                        <input
                          id="admin-passcode-input"
                          type={showPasscode ? 'text' : 'password'}
                          value={passcode}
                          onChange={(e) => setPasscode(e.target.value)}
                          autoComplete={needsInitialClaim ? 'new-password' : 'current-password'}
                          placeholder={needsInitialClaim ? 'Minimum 8 characters' : 'Enter admin passcode'}
                          className="w-full h-11 pl-4 pr-11 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] border border-[#101B16]/10 focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode((prev) => !prev)}
                          aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#101B16]/60 hover:text-[#101B16] cursor-pointer"
                        >
                          {showPasscode ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {needsInitialClaim && (
                      <div>
                        <label
                          htmlFor="admin-confirm-passcode-input"
                          className="block text-xs font-bold text-[#101B16] mb-1.5"
                        >
                          Confirm Passcode
                        </label>
                        <input
                          id="admin-confirm-passcode-input"
                          type={showPasscode ? 'text' : 'password'}
                          value={confirmPasscode}
                          onChange={(e) => setConfirmPasscode(e.target.value)}
                          autoComplete="new-password"
                          placeholder="Re-enter passcode"
                          className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] border border-[#101B16]/10 focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                        />
                      </div>
                    )}

                    {authError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <MagneticButton
                      type="submit"
                      disabled={authBusy}
                      className="w-full h-11 px-5 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] disabled:opacity-60 text-[#101B16] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {authBusy
                          ? 'Verifying...'
                          : needsInitialClaim
                            ? 'Set Passcode & Unlock'
                            : 'Unlock Team Dashboard'}
                      </span>
                    </MagneticButton>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
