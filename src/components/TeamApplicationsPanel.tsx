import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Clock,
  Download,
  FileText,
  Globe,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { normalizeExternalUrl } from '../data/studioData';
import type { TeamApplicationStatus, TeamApplicationSummary } from '../types';
import { StudioImage } from './MotionPrimitives';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

interface TeamApplicationsPanelProps {
  applications: TeamApplicationSummary[];
  isLoading: boolean;
  onApprove: (id: string, adminNote?: string) => Promise<{ ok: boolean; error?: string }>;
  onReject: (id: string, adminNote?: string) => Promise<{ ok: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onDownloadCv: (id: string, fallbackFileName: string) => Promise<{ ok: boolean; error?: string }>;
}

export const TeamApplicationsPanel: React.FC<TeamApplicationsPanelProps> = ({
  applications,
  isLoading,
  onApprove,
  onReject,
  onDelete,
  onDownloadCv,
}) => {
  const [filter, setFilter] = useState<'all' | TeamApplicationStatus>('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const pendingCount = applications.filter((a) => a.status === 'pending').length;
  const approvedCount = applications.filter((a) => a.status === 'approved').length;
  const rejectedCount = applications.filter((a) => a.status === 'rejected').length;

  const filtered = filter === 'all' ? applications : applications.filter((a) => a.status === filter);

  const runAction = async (
    id: string,
    action: () => Promise<{ ok: boolean; error?: string }>,
    successMsg: string
  ) => {
    setFeedback(null);
    setBusyId(id);
    const res = await action();
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Action failed. Please try again.' });
      return;
    }
    setFeedback({ type: 'ok', text: successMsg });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#101B16]/10 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[#101B16]">New Team Applications</h2>
          <p className="text-xs text-[#101B16]/65 mt-0.5">
            Applicants appear on the public team page only after you review their CV, photo, and portfolio and click Approve.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${applications.length})` },
              { id: 'pending', label: `Pending (${pendingCount})` },
              { id: 'approved', label: `Approved (${approvedCount})` },
              { id: 'rejected', label: `Rejected (${rejectedCount})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === item.id
                  ? 'bg-[#101B16] text-[#B9F6CA]'
                  : 'bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16]/80'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? (
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-[#101B16]/10 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#101B16]/10 p-12 text-center space-y-3">
          <UserCheck className="w-8 h-8 text-[#101B16]/35 mx-auto" aria-hidden="true" />
          <p className="font-display font-bold text-base text-[#101B16]">
            {filter === 'all' ? 'No team applications yet' : `No ${filter} applications`}
          </p>
          <p className="text-sm text-[#101B16]/65 max-w-md mx-auto">
            New members who apply from the Team Login / Apply form will appear here with their CV, photo, phone, email, and portfolio link.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const isBusy = busyId === app.id;
            const portfolioHref = normalizeExternalUrl(app.portfolioUrl);
            const digitsOnly = app.phone.replace(/\D/g, '');
            const whatsappHref = digitsOnly
              ? `https://wa.me/${digitsOnly}?text=${encodeURIComponent(
                  `Hello ${app.fullName}, regarding your application for ${app.jobTitle} at FSD Web Studio.`
                )}`
              : undefined;
            const submittedDate = new Date(app.createdAt).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={app.id}
                className="bg-white rounded-2xl border border-[#101B16]/10 p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#101B16]/8">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#101B16] border border-[#101B16]/10 shrink-0 flex items-center justify-center text-[#B9F6CA] font-display font-extrabold text-lg">
                      {app.photoUrl ? (
                        <StudioImage
                          src={app.photoUrl}
                          alt={app.fullName}
                          fallbackTitle={app.fullName}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        getInitials(app.fullName)
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-lg text-[#101B16]">
                          {app.fullName}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                            app.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : app.status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {app.status === 'pending' && <Clock className="w-3 h-3" aria-hidden="true" />}
                          {app.status === 'approved' && <Check className="w-3 h-3" aria-hidden="true" />}
                          {app.status === 'rejected' && <X className="w-3 h-3" aria-hidden="true" />}
                          <span>{app.status}</span>
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-[#5B21B6] mt-0.5">
                        Applying for: {app.jobTitle}
                      </p>
                      <p className="text-xs text-[#101B16]/60 mt-0.5">Submitted {submittedDate}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          app.id,
                          () => onDownloadCv(app.id, app.cvFileName),
                          `Downloaded ${app.cvFileName}.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#101B16] hover:bg-[#1e3128] text-[#B9F6CA] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download CV ({formatBytes(app.cvSizeBytes)})</span>
                    </button>

                    {portfolioHref && (
                      <a
                        href={portfolioHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16] text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Portfolio</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  <a
                    href={`mailto:${app.email}`}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F4F6F4] hover:bg-[#e9eee9] text-[#101B16] transition-colors min-w-0"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#101B16]/65 shrink-0" aria-hidden="true" />
                    <span className="truncate font-medium">{app.email}</span>
                  </a>

                  <a
                    href={`tel:${app.phone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F4F6F4] hover:bg-[#e9eee9] text-[#101B16] transition-colors min-w-0"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#101B16]/65 shrink-0" aria-hidden="true" />
                    <span className="truncate font-medium">{app.phone}</span>
                  </a>

                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F4F6F4] text-[#101B16] min-w-0">
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#101B16]/65 shrink-0" aria-hidden="true" />
                      <span className="truncate font-medium">{app.cvFileName}</span>
                    </span>
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline shrink-0"
                      >
                        <MessageCircle className="w-3 h-3" aria-hidden="true" />
                        <span>WA</span>
                      </a>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[#101B16]/80 leading-relaxed whitespace-pre-wrap">
                  {app.bio}
                </p>

                {app.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {app.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-full bg-[#B9F6CA]/40 text-[#101B16] text-[11px] font-semibold"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                {app.adminNote && app.status !== 'pending' && (
                  <p className="text-xs text-[#101B16]/70 bg-[#F4F6F4] px-3 py-2 rounded-xl">
                    <span className="font-bold text-[#101B16]">Admin Note: </span>
                    {app.adminNote}
                  </p>
                )}

                <div className="pt-3 border-t border-[#101B16]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {app.status === 'pending' ? (
                    <>
                      <input
                        type="text"
                        value={notes[app.id] ?? ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [app.id]: e.target.value }))}
                        placeholder="Optional note (e.g. Welcome aboard, or reason if rejecting)"
                        className="flex-1 h-9 px-3 text-xs rounded-xl bg-[#F4F6F4] border border-[#101B16]/10 text-[#101B16] placeholder:text-[#101B16]/45 focus:outline-none focus:border-[#101B16]/40"
                      />
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              app.id,
                              () => onApprove(app.id, notes[app.id]),
                              `${app.fullName} approved and added to the public team.`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>Approve & Add to Team</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              app.id,
                              () => onReject(app.id, notes[app.id]),
                              `${app.fullName}'s application marked as rejected.`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between w-full gap-3 text-xs text-[#101B16]/60">
                      <span>
                        {app.status === 'approved'
                          ? 'Approved and published to Team Roster.'
                          : 'Application rejected.'}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            app.id,
                            () => onDelete(app.id),
                            `Deleted ${app.fullName}'s application record.`
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4F6F4] hover:bg-red-50 hover:text-red-700 text-[#101B16]/70 font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Remove Record</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
