import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Monitor, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'mobile' | 'footer';
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header', onAction }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [appUrl, setAppUrl] = useState('');

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      setAppUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!showGuide) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGuide]);

  if (!mounted || isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'unavailable') {
        onAction?.();
        return;
      }
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    if (!appUrl || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const buttonClasses =
    variant === 'header'
      ? 'hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-bold text-[#101B16] bg-[#F4F6F4] hover:bg-[#E7F4EC] rounded-full border border-[#101B16]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'mobile'
        ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-[#101B16] bg-[#F4F6F4] hover:bg-[#E7F4EC] border border-[#101B16]/15 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        : 'inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full bg-[#B9F6CA]/15 hover:bg-[#B9F6CA] text-[#B9F6CA] hover:text-[#101B16] border border-[#B9F6CA]/35 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  const defaultTab = isIOS ? 'ios' : isAndroid ? 'android' : 'pc';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClasses}
        aria-label="Install FSD Web Studio App on PC or Mobile"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {variant === 'header' ? (
          <span>
            Install <span className="hidden xl:inline">App</span>
          </span>
        ) : (
          <span>Install App</span>
        )}
      </button>

      {showGuide &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#101B16]/75 backdrop-blur-sm"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="relative w-full max-w-md rounded-2xl bg-white text-[#101B16] border border-[#101B16]/12 shadow-[0_24px_60px_rgba(16,27,22,0.28)] p-6 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#101B16] flex items-center justify-center shrink-0">
                    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                      <path d="M8.5 9.5H23.5V13H12.5V15H20.5V18.5H12.5V23H8.5V9.5Z" fill="#FFFFFF" />
                      <rect x="19.5" y="18.5" width="4" height="4.5" rx="1" fill="#B9F6CA" />
                    </svg>
                  </div>
                  <div>
                    <h2 id="pwa-install-title" className="font-display font-bold text-lg text-[#101B16]">
                      Install FSD Studio App
                    </h2>
                    <p className="text-xs text-[#101B16]/65">Works offline on PC, Android &amp; iPhone</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#F4F6F4] text-[#101B16]/70 hover:text-[#101B16] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {isInIframe && (
                <div className="rounded-xl bg-[#F4F6F4] border border-[#101B16]/12 p-3.5 text-xs text-[#101B16]/85 space-y-2">
                  <p className="font-semibold text-[#101B16]">
                    Open directly in your browser tab to trigger one-click install:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 truncate rounded-lg bg-white px-2.5 py-1.5 border border-[#101B16]/10 text-[11px] text-[#101B16]">
                      {appUrl}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101B16] text-white text-[11px] font-semibold hover:bg-[#1a2c24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#B9F6CA]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    defaultTab === 'pc'
                      ? 'border-[#101B16] bg-[#B9F6CA]/20'
                      : 'border-[#101B16]/12 bg-[#F4F6F4]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#101B16]">
                    <Monitor className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>PC (Windows, Mac, Linux)</span>
                  </div>
                  <p className="text-xs text-[#101B16]/80 leading-relaxed">
                    In Chrome or Microsoft Edge, click the <strong>Install icon</strong> on the right side of the
                    address bar, or open menu <strong>(⋮) → Cast, save, and share → Install FSD Web Studio</strong>.
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    defaultTab === 'android'
                      ? 'border-[#101B16] bg-[#B9F6CA]/20'
                      : 'border-[#101B16]/12 bg-[#F4F6F4]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#101B16]">
                    <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Android (Chrome / Edge)</span>
                  </div>
                  <p className="text-xs text-[#101B16]/80 leading-relaxed">
                    Tap the browser menu <strong>(⋮)</strong> and choose <strong>Add to Home screen</strong> or{' '}
                    <strong>Install app</strong>.
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    defaultTab === 'ios'
                      ? 'border-[#101B16] bg-[#B9F6CA]/20'
                      : 'border-[#101B16]/12 bg-[#F4F6F4]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#101B16]">
                    <Share className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>iPhone &amp; iPad (Safari)</span>
                  </div>
                  <p className="text-xs text-[#101B16]/80 leading-relaxed">
                    Tap the <strong>Share</strong> button in Safari&apos;s toolbar, scroll down, and tap{' '}
                    <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-5 py-2.5 rounded-full bg-[#101B16] text-white text-xs font-bold hover:bg-[#1a2c24] transition-colors cursor-pointer"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-4 bottom-4 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#101B16] text-white border border-[#B9F6CA]/35 shadow-lg text-xs font-semibold"
    >
      <WifiOff className="w-4 h-4 text-[#B9F6CA] shrink-0" aria-hidden="true" />
      <span>Offline mode — showing cached studio content</span>
    </div>
  );
};
