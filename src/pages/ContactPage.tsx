import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  MessageCircle,
  RefreshCw,
  Send,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  SERVICE_BRIEFS,
  SERVICES,
  STUDIO_IMAGES,
  STUDIO_INFO,
} from '../data/studioData';
import type { InquiryFormData } from '../types';
import {
  AnimatedText,
  MagneticButton,
  MagneticLink,
  ScrollReveal,
  STUDIO_EASE,
  StudioImage,
  useSupportsHover,
} from '../components/MotionPrimitives';

const SERVICE_TITLES = SERVICES.map((s) => s.title);

interface ContactPageProps {
  preselectedService?: string;
}

interface InquiryErrors {
  name?: string;
  email?: string;
  whatsapp?: string;
  businessName?: string;
  projectType?: string;
  budget?: string;
  description?: string;
}

interface OrderResult {
  orderCode: string;
  emailSent: boolean;
  emailNotice?: string;
  recipientEmail: string;
}

export const ContactPage: React.FC<ContactPageProps> = ({ preselectedService = '' }) => {
  const supportsHover = useSupportsHover();
  const initialService =
    preselectedService && SERVICE_BRIEFS[preselectedService] ? preselectedService : SERVICES[0].title;
  const initialBrief = SERVICE_BRIEFS[initialService];

  const [formData, setFormData] = useState<InquiryFormData>({
    name: '',
    email: '',
    whatsapp: '',
    businessName: '',
    projectType: initialService,
    budget: initialBrief.budgetOptions[1],
    description: '',
    selectedScopes: [initialBrief.scopeTags[0]],
  });

  const [errors, setErrors] = useState<InquiryErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<InquiryFormData | null>(null);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);

  const currentBrief = SERVICE_BRIEFS[formData.projectType] ?? SERVICE_BRIEFS[SERVICES[0].title];
  const heroImage =
    SERVICES.find((s) => s.title === currentBrief.serviceTitle)?.image || STUDIO_IMAGES.aboutWorkspace;

  const selectService = (serviceTitle: string) => {
    const brief = SERVICE_BRIEFS[serviceTitle] ?? SERVICE_BRIEFS[SERVICES[0].title];
    setSubmittedData(null);
    setOrderResult(null);
    setSubmitError('');
    setErrors({});
    setFormData((prev) => ({
      ...prev,
      projectType: serviceTitle,
      budget: brief.budgetOptions[1] ?? brief.budgetOptions[0],
      selectedScopes: [brief.scopeTags[0]],
    }));
  };

  useEffect(() => {
    if (preselectedService && SERVICE_BRIEFS[preselectedService]) {
      selectService(preselectedService);
    }
  }, [preselectedService]);

  const validate = (data: InquiryFormData): InquiryErrors => {
    const next: InquiryErrors = {};
    if (!data.name.trim() || data.name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!data.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    const digits = data.whatsapp.replace(/[^\d]/g, '');
    if (!data.whatsapp.trim() || digits.length < 7 || digits.length > 15) {
      next.whatsapp = 'Please enter a valid WhatsApp number with country code (7–15 digits).';
    }
    if (!data.businessName.trim() || data.businessName.trim().length < 2) {
      next.businessName = 'Please enter your business or project name.';
    }
    if (!data.projectType) {
      next.projectType = 'Please select a project type.';
    }
    if (!data.budget) {
      next.budget = 'Please choose an estimated budget range.';
    }
    if (!data.description.trim() || data.description.trim().length < 15) {
      next.description = 'Please enter at least 15 characters describing your project.';
    }
    return next;
  };

  const handleFieldChange = (field: keyof InquiryFormData, value: string) => {
    if (field === 'projectType') {
      selectService(value);
      return;
    }
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof InquiryErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const toggleScope = (tag: string) => {
    setFormData((prev) => {
      const exists = prev.selectedScopes.includes(tag);
      return {
        ...prev,
        selectedScopes: exists
          ? prev.selectedScopes.filter((item) => item !== tag)
          : [...prev.selectedScopes, tag],
      };
    });
  };

  const formatWhatsAppSummary = (data: InquiryFormData) =>
    [
      `Hello ${STUDIO_INFO.brandName},`,
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `WhatsApp: ${data.whatsapp}`,
      `Business: ${data.businessName}`,
      `Project Type: ${data.projectType}`,
      `Budget: ${data.budget}`,
      `Scope: ${data.selectedScopes.join(', ') || 'Standard'}`,
      `Description: ${data.description}`,
    ].join('\n');

  const formatEmailSummary = (data: InquiryFormData, orderCode?: string) =>
    [
      `Hello ${STUDIO_INFO.brandName},`,
      '',
      ...(orderCode ? [`Order Reference: ${orderCode}`] : []),
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `WhatsApp: ${data.whatsapp}`,
      `Business: ${data.businessName}`,
      `Project Type: ${data.projectType}`,
      `Budget: ${data.budget}`,
      `Key Features: ${data.selectedScopes.join(', ') || 'Standard'}`,
      '',
      'Project Description:',
      data.description,
    ].join('\n');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const validationErrors = validate(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      let orderCode = `FSD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      let emailSent = false;
      let emailNotice: string | undefined;
      let recipientEmail = STUDIO_INFO.email;

      try {
        const apiController = new AbortController();
        const apiTimer = window.setTimeout(() => apiController.abort(), 5000);
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
          signal: apiController.signal,
        }).finally(() => window.clearTimeout(apiTimer));

        const contentType = res.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');
        const payload = isJson ? await res.json().catch(() => ({})) : {};

        if (!res.ok && res.status === 400 && isJson && payload.error) {
          setSubmitError(payload.error);
          return;
        }

        if (res.ok && payload.orderCode) {
          orderCode = payload.orderCode;
        }
        if (res.ok && payload.recipientEmail) {
          recipientEmail = payload.recipientEmail;
        }
        emailSent = Boolean(res.ok && payload.emailSent);
      } catch {
        // Express backend unavailable (e.g. static Vercel host) - proceed with direct email delivery
      }

      if (!emailSent) {
        try {
          const fsController = new AbortController();
          const fsTimer = window.setTimeout(() => fsController.abort(), 8000);
          const fsRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(recipientEmail)}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            signal: fsController.signal,
            body: JSON.stringify({
              name: formData.name,
              email: formData.email,
              whatsapp: formData.whatsapp,
              business: formData.businessName,
              projectType: formData.projectType,
              budget: formData.budget,
              features: formData.selectedScopes.join(', ') || 'Standard',
              message: formData.description,
              orderCode,
              _subject: `New Order [${orderCode}] — ${formData.projectType} (${formData.businessName})`,
              _replyto: formData.email,
              _template: 'table',
              _captcha: 'false',
            }),
          }).finally(() => window.clearTimeout(fsTimer));

          const fsPayload = await fsRes.json().catch(() => ({}));
          if (fsRes.ok && (fsPayload.success === true || fsPayload.success === 'true')) {
            emailSent = true;
          } else if (typeof fsPayload.message === 'string' && fsPayload.message.trim()) {
            emailNotice = fsPayload.message.trim();
          }
        } catch {
          // Fallback to direct mailto / WhatsApp buttons below
        }
      }

      setOrderResult({
        orderCode,
        emailSent,
        emailNotice,
        recipientEmail,
      });
      setSubmittedData(formData);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedData(null);
    setOrderResult(null);
    setSubmitError('');
    setFormData((prev) => ({
      ...prev,
      name: '',
      email: '',
      whatsapp: '',
      businessName: '',
      description: '',
    }));
    setErrors({});
  };

  const quickWhatsAppUrl = buildWhatsAppUrl(
    `Hello ${STUDIO_INFO.brandName}, I am interested in ${formData.projectType} (${formData.budget}).`
  );
  const orderWhatsAppUrl = submittedData ? buildWhatsAppUrl(formatWhatsAppSummary(submittedData)) : quickWhatsAppUrl;
  const emailBody = submittedData
    ? formatEmailSummary(submittedData, orderResult?.orderCode)
    : formatEmailSummary(formData);

  const handleCopyOrder = async () => {
    try {
      await navigator.clipboard.writeText(emailBody);
      setCopiedOrder(true);
      window.setTimeout(() => setCopiedOrder(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO_INFO.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // ignore clipboard errors
    }
    const nameInput = document.getElementById('contact-name') as HTMLInputElement | null;
    if (nameInput) {
      nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInput.focus();
    }
  };

  const handleResendEmail = async () => {
    if (!submittedData || resendingEmail) return;
    setResendingEmail(true);
    const code = orderResult?.orderCode || `FSD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const recipient = orderResult?.recipientEmail || STUDIO_INFO.email;
    try {
      const fsController = new AbortController();
      const fsTimer = window.setTimeout(() => fsController.abort(), 8000);
      const fsRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(recipient)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: fsController.signal,
        body: JSON.stringify({
          name: submittedData.name,
          email: submittedData.email,
          whatsapp: submittedData.whatsapp,
          business: submittedData.businessName,
          projectType: submittedData.projectType,
          budget: submittedData.budget,
          features: submittedData.selectedScopes.join(', ') || 'Standard',
          message: submittedData.description,
          orderCode: code,
          _subject: `New Order [${code}] — ${submittedData.projectType} (${submittedData.businessName})`,
          _replyto: submittedData.email,
          _template: 'table',
          _captcha: 'false',
        }),
      }).finally(() => window.clearTimeout(fsTimer));

      const fsPayload = await fsRes.json().catch(() => ({}));
      if (fsRes.ok && (fsPayload.success === true || fsPayload.success === 'true')) {
        setOrderResult({
          orderCode: code,
          emailSent: true,
          emailNotice: undefined,
          recipientEmail: recipient,
        });
      } else {
        setOrderResult({
          orderCode: code,
          emailSent: false,
          emailNotice:
            typeof fsPayload.message === 'string' && fsPayload.message.trim()
              ? fsPayload.message.trim()
              : 'Could not reach email relay right now. Please try again in a moment.',
          recipientEmail: recipient,
        });
      }
    } catch {
      setOrderResult({
        orderCode: code,
        emailSent: false,
        emailNotice: 'Network error while sending email. Please click Retry Send Email or use WhatsApp.',
        recipientEmail: recipient,
      });
    } finally {
      setResendingEmail(false);
    }
  };

  const inputBaseClass =
    'w-full h-12 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] placeholder:text-[#101B16]/45 focus:outline-none focus:ring-2 transition-all duration-200';

  return (
    <div className="bg-white text-[#101B16]">
      <section className="pt-10 pb-8 lg:pt-14 lg:pb-10 border-b border-[#101B16]/10 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/60 mb-2.5">
              Select Project Type
            </p>
            <div
              role="tablist"
              aria-label="Project inquiry categories"
              className="flex items-center gap-2 overflow-x-auto py-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
            >
              {SERVICE_TITLES.map((title) => {
                const selected = formData.projectType === title;
                return (
                  <button
                    key={title}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => selectService(title)}
                    className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selected ? 'text-white' : 'bg-[#F4F6F4] text-[#101B16] hover:bg-[#e5eae5]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="contact-service-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-[#101B16] rounded-full"
                      />
                    )}
                    <span className="relative z-10">
                      <AnimatedText text={title} trigger="mount" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentBrief.serviceTitle}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: STUDIO_EASE }}
                className="lg:col-span-7"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-2">
                  <AnimatedText text={currentBrief.kicker} trigger="mount" />
                </p>
                <h1
                  className="font-display font-extrabold text-[#101B16] tracking-tight leading-[1.08] text-balance"
                  style={{ fontSize: 'clamp(2.2rem, 4vw, 3.25rem)' }}
                >
                  <AnimatedText text={currentBrief.headline} trigger="mount" delay={0.04} stagger={0.018} />
                </h1>
                <p className="mt-4 text-base sm:text-lg text-[#101B16]/75 leading-relaxed">
                  <AnimatedText text={currentBrief.subheadline} trigger="mount" delay={0.18} />
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="lg:col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentBrief.serviceTitle}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25, ease: STUDIO_EASE }}
                  className="group relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#101B16] border border-[#101B16]/10 shadow-md"
                >
                  <StudioImage
                    src={heroImage}
                    alt={`${currentBrief.serviceTitle} project preview`}
                    loading="eager"
                    fallbackTitle={currentBrief.serviceTitle}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#101B16]/80 via-[#101B16]/20 to-transparent"
                  />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-2 text-white">
                    <span className="font-display font-bold text-sm">{currentBrief.serviceTitle}</span>
                    <span className="text-xs font-semibold text-[#B9F6CA]">
                      {currentBrief.budgetOptions[1] ?? currentBrief.budgetOptions[0]}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-[#F4F6F4]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <ScrollReveal direction="right" className="lg:col-span-7">
              <div className="rounded-2xl bg-white border border-[#101B16]/10 p-6 sm:p-8 lg:p-9 shadow-[0_6px_28px_rgba(16,27,22,0.05)]">
                <AnimatePresence mode="wait">
                  {submittedData ? (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.97, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97, y: -12 }}
                      transition={{ duration: 0.28, ease: STUDIO_EASE }}
                      className="space-y-6"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-[#B9F6CA] text-[#101B16] flex items-center justify-center">
                        <Check className="w-6 h-6" aria-hidden="true" />
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/60">
                          <AnimatedText
                            text={orderResult?.orderCode ? `Order Recorded · ${orderResult.orderCode}` : 'Order Prepared'}
                            trigger="mount"
                          />
                        </p>
                        <h2 className="font-display font-extrabold text-2xl text-[#101B16] mt-1">
                          <AnimatedText text={`Thank you, ${submittedData.name}`} trigger="mount" />
                        </h2>
                        <p className="mt-2 text-sm sm:text-base text-[#101B16]/75 leading-relaxed">
                          {orderResult?.emailSent ? (
                            <>
                              Your order for <span className="font-bold text-[#101B16]">{submittedData.projectType}</span>{' '}
                              has been sent directly from the website to{' '}
                              <span className="font-bold text-[#101B16]">{orderResult.recipientEmail}</span>.
                            </>
                          ) : (
                            <>
                              Your order for <span className="font-bold text-[#101B16]">{submittedData.projectType}</span>{' '}
                              has been recorded (Ref:{' '}
                              <span className="font-mono font-bold text-[#101B16]">{orderResult?.orderCode}</span>) for{' '}
                              <span className="font-bold text-[#101B16]">
                                {orderResult?.recipientEmail || STUDIO_INFO.email}
                              </span>
                              .
                            </>
                          )}
                        </p>
                        {!orderResult?.emailSent && orderResult?.emailNotice && (
                          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                            <span className="font-bold">Email Status:</span> {orderResult.emailNotice} — Check{' '}
                            <span className="font-semibold">{orderResult.recipientEmail}</span> Inbox/Spam once to
                            activate FormSubmit, then click <span className="font-semibold">Retry Send Email</span>{' '}
                            below.
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl bg-[#F4F6F4] p-5 space-y-2.5 text-sm">
                        {orderResult?.orderCode && (
                          <div className="flex justify-between gap-4">
                            <span className="text-[#101B16]/65">Order Reference</span>
                            <span className="font-mono font-bold text-[#101B16] text-right">
                              {orderResult.orderCode}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between gap-4">
                          <span className="text-[#101B16]/65">Business</span>
                          <span className="font-semibold text-[#101B16] text-right">{submittedData.businessName}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#101B16]/65">Project Type</span>
                          <span className="font-semibold text-[#101B16] text-right">{submittedData.projectType}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#101B16]/65">Budget</span>
                          <span className="font-semibold text-[#101B16] tabular-nums text-right">
                            {submittedData.budget}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#101B16]/65">WhatsApp</span>
                          <span className="font-semibold text-[#101B16] tabular-nums text-right">
                            {submittedData.whatsapp}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#101B16] text-white p-4">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#B9F6CA]">
                            Order Summary ({orderResult?.recipientEmail || STUDIO_INFO.email})
                          </p>
                          <button
                            type="button"
                            onClick={handleCopyOrder}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                          >
                            {copiedOrder ? (
                              <>
                                <Check className="w-3 h-3 text-[#B9F6CA]" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="text-xs text-white/85 whitespace-pre-wrap font-sans leading-relaxed">
                          {formatEmailSummary(submittedData, orderResult?.orderCode)}
                        </pre>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {!orderResult?.emailSent && (
                          <MagneticButton
                            type="button"
                            disabled={resendingEmail}
                            onClick={handleResendEmail}
                            className="group h-12 px-6 rounded-full bg-[#101B16] hover:bg-[#1c2e26] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <RefreshCw
                              className={`w-4 h-4 text-[#B9F6CA] ${resendingEmail ? 'animate-spin' : ''}`}
                              aria-hidden="true"
                            />
                            <AnimatedText
                              text={resendingEmail ? 'Sending Email...' : 'Retry Send Email'}
                              trigger="mount"
                            />
                          </MagneticButton>
                        )}

                        <MagneticLink
                          href={orderWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group h-12 px-6 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-sm font-bold inline-flex items-center gap-2 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          <AnimatedText text="Send on WhatsApp" trigger="mount" />
                          <ArrowUpRight
                            className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </MagneticLink>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={resetForm}
                          className="h-12 px-6 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16] text-sm font-bold transition-colors cursor-pointer"
                        >
                          <AnimatedText text="New Order" trigger="mount" />
                        </motion.button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-5"
                    >
                      <div className="pb-4 border-b border-[#101B16]/10 flex items-center justify-between gap-4">
                        <h2 className="font-display font-bold text-xl sm:text-2xl text-[#101B16]">
                          <AnimatedText text={currentBrief.formHeading} trigger="mount" />
                        </h2>
                        <span className="text-xs text-[#101B16]/55 whitespace-nowrap">* Required</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="contact-name" className="block text-xs font-bold text-[#101B16] mb-1.5">
                            Name *
                          </label>
                          <input
                            id="contact-name"
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleFieldChange('name', e.target.value)}
                            placeholder="Your full name"
                            aria-invalid={Boolean(errors.name)}
                            className={`${inputBaseClass} ${
                              errors.name
                                ? 'ring-2 ring-red-600/50 bg-red-50'
                                : 'focus:ring-[#101B16]/35 focus:bg-white focus:shadow-[0_4px_14px_rgba(16,27,22,0.06)]'
                            }`}
                          />
                          <AnimatePresence>
                            {errors.name && (
                              <motion.p
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700"
                              >
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{errors.name}</span>
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>

                        <div>
                          <label htmlFor="contact-email" className="block text-xs font-bold text-[#101B16] mb-1.5">
                            Email *
                          </label>
                          <input
                            id="contact-email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => handleFieldChange('email', e.target.value)}
                            placeholder="you@company.com"
                            aria-invalid={Boolean(errors.email)}
                            className={`${inputBaseClass} ${
                              errors.email
                                ? 'ring-2 ring-red-600/50 bg-red-50'
                                : 'focus:ring-[#101B16]/35 focus:bg-white focus:shadow-[0_4px_14px_rgba(16,27,22,0.06)]'
                            }`}
                          />
                          <AnimatePresence>
                            {errors.email && (
                              <motion.p
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700"
                              >
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{errors.email}</span>
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="contact-whatsapp" className="block text-xs font-bold text-[#101B16] mb-1.5">
                            WhatsApp Number *
                          </label>
                          <input
                            id="contact-whatsapp"
                            type="tel"
                            value={formData.whatsapp}
                            onChange={(e) => handleFieldChange('whatsapp', e.target.value)}
                            placeholder="+1 555 234 5678"
                            aria-invalid={Boolean(errors.whatsapp)}
                            className={`${inputBaseClass} ${
                              errors.whatsapp
                                ? 'ring-2 ring-red-600/50 bg-red-50'
                                : 'focus:ring-[#101B16]/35 focus:bg-white focus:shadow-[0_4px_14px_rgba(16,27,22,0.06)]'
                            }`}
                          />
                          <AnimatePresence>
                            {errors.whatsapp && (
                              <motion.p
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700"
                              >
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{errors.whatsapp}</span>
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>

                        <div>
                          <label
                            htmlFor="contact-businessName"
                            className="block text-xs font-bold text-[#101B16] mb-1.5"
                          >
                            Business Name *
                          </label>
                          <input
                            id="contact-businessName"
                            type="text"
                            value={formData.businessName}
                            onChange={(e) => handleFieldChange('businessName', e.target.value)}
                            placeholder="Your company or brand"
                            aria-invalid={Boolean(errors.businessName)}
                            className={`${inputBaseClass} ${
                              errors.businessName
                                ? 'ring-2 ring-red-600/50 bg-red-50'
                                : 'focus:ring-[#101B16]/35 focus:bg-white focus:shadow-[0_4px_14px_rgba(16,27,22,0.06)]'
                            }`}
                          />
                          <AnimatePresence>
                            {errors.businessName && (
                              <motion.p
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700"
                              >
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{errors.businessName}</span>
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="contact-projectType"
                            className="block text-xs font-bold text-[#101B16] mb-1.5"
                          >
                            Project Type *
                          </label>
                          <select
                            id="contact-projectType"
                            value={formData.projectType}
                            onChange={(e) => handleFieldChange('projectType', e.target.value)}
                            className="w-full h-12 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/35 focus:bg-white transition-all"
                          >
                            {SERVICE_TITLES.map((title) => (
                              <option key={title} value={title}>
                                {title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="contact-budget" className="block text-xs font-bold text-[#101B16] mb-1.5">
                            Budget *
                          </label>
                          <select
                            id="contact-budget"
                            value={formData.budget}
                            onChange={(e) => handleFieldChange('budget', e.target.value)}
                            className="w-full h-12 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/35 focus:bg-white transition-all tabular-nums"
                          >
                            {currentBrief.budgetOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-bold text-[#101B16] mb-2">Key Features Needed</span>
                        <div className="flex flex-wrap gap-2">
                          {currentBrief.scopeTags.map((tag) => {
                            const selected = formData.selectedScopes.includes(tag);
                            return (
                              <motion.button
                                key={tag}
                                type="button"
                                whileTap={{ scale: 0.95 }}
                                onClick={() => toggleScope(tag)}
                                aria-pressed={selected}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#101B16] text-[#B9F6CA]'
                                    : 'bg-[#F4F6F4] text-[#101B16] hover:bg-[#e5eae5]'
                                }`}
                              >
                                {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                                <span>{tag}</span>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="contact-description" className="block text-xs font-bold text-[#101B16]">
                            Project Description *
                          </label>
                          <span className="text-[11px] text-[#101B16]/50 tabular-nums">
                            {formData.description.length} chars
                          </span>
                        </div>
                        <textarea
                          id="contact-description"
                          rows={4}
                          value={formData.description}
                          onChange={(e) => handleFieldChange('description', e.target.value)}
                          placeholder={currentBrief.descriptionPlaceholder}
                          aria-invalid={Boolean(errors.description)}
                          className={`w-full p-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] placeholder:text-[#101B16]/45 focus:outline-none focus:ring-2 transition-all duration-200 resize-y ${
                            errors.description
                              ? 'ring-2 ring-red-600/50 bg-red-50'
                              : 'focus:ring-[#101B16]/35 focus:bg-white focus:shadow-[0_4px_14px_rgba(16,27,22,0.06)]'
                          }`}
                        />
                        <AnimatePresence>
                          {errors.description && (
                            <motion.p
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700"
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{errors.description}</span>
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      {submitError && (
                        <p className="flex items-center gap-1.5 text-xs text-red-700">
                          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{submitError}</span>
                        </p>
                      )}

                      <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <MagneticButton
                          type="submit"
                          disabled={submitting}
                          className="group h-12 px-5 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] disabled:opacity-60 text-[#101B16] text-sm font-bold inline-flex items-center justify-center gap-2 border border-[#101B16]/10 shadow-sm hover:shadow-[0_10px_24px_rgba(185,246,202,0.48)] transition-all whitespace-nowrap cursor-pointer"
                        >
                          <Send
                            className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                          <AnimatedText
                            text={submitting ? 'Sending Order...' : 'Submit & Send Order'}
                            trigger="mount"
                          />
                          {!submitting && (
                            <ArrowRight
                              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          )}
                        </MagneticButton>

                        <MagneticLink
                          href={quickWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group h-12 px-5 rounded-full bg-[#101B16] hover:bg-[#1c2e26] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                        >
                          <MessageCircle
                            className="w-4 h-4 text-[#B9F6CA] transition-transform duration-200 group-hover:scale-110"
                            aria-hidden="true"
                          />
                          <AnimatedText text="WhatsApp Direct" trigger="mount" />
                        </MagneticLink>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.08} className="lg:col-span-5 space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentBrief.serviceTitle}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: STUDIO_EASE }}
                  whileHover={supportsHover ? { y: -3 } : undefined}
                  className="rounded-2xl bg-white border border-[#101B16]/10 p-6 sm:p-7 space-y-4 shadow-[0_4px_20px_rgba(16,27,22,0.03)] hover:shadow-[0_14px_30px_rgba(16,27,22,0.07)] transition-shadow"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/60">
                    <AnimatedText text={`${currentBrief.serviceTitle} Scope`} trigger="mount" />
                  </p>
                  <h3 className="font-display font-bold text-xl text-[#101B16]">
                    <AnimatedText text="Included in This Service" trigger="mount" />
                  </h3>
                  <ul className="space-y-3">
                    {currentBrief.includedHighlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2.5 text-sm text-[#101B16]/80">
                        <span className="w-5 h-5 rounded-full bg-[#B9F6CA] text-[#101B16] flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </span>
                        <AnimatedText text={highlight} trigger="mount" />
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>

              <motion.div
                whileHover={supportsHover ? { y: -3 } : undefined}
                transition={{ duration: 0.22, ease: STUDIO_EASE }}
                className="relative overflow-hidden rounded-2xl bg-[#101B16] text-white p-6 sm:p-7 space-y-4 shadow-[0_8px_28px_rgba(16,27,22,0.12)]"
              >
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <StudioImage src={STUDIO_IMAGES.ctaBackdrop} alt="" className="w-full h-full object-cover opacity-25" />
                  <div className="absolute inset-0 bg-gradient-to-br from-[#101B16]/94 via-[#101B16]/88 to-[#101B16]/94" />
                </div>

                <div className="relative space-y-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA]">
                    <AnimatedText text="WhatsApp Consultation" />
                  </p>
                  <h3 className="font-display font-bold text-xl">
                    <AnimatedText text={`Chat Directly With ${STUDIO_INFO.brandName}`} />
                  </h3>
                  <p className="text-sm text-white/80 leading-relaxed">
                    <AnimatedText text={currentBrief.whatsappPitch} />
                  </p>
                  <MagneticLink
                    href={quickWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group h-11 px-5 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors w-full"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <AnimatedText text="Chat on WhatsApp" />
                    <ArrowUpRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </MagneticLink>
                  <p className="text-xs text-white/70 tabular-nums">{STUDIO_INFO.whatsappDisplay}</p>
                </div>
              </motion.div>

              <motion.div
                whileHover={supportsHover ? { y: -3 } : undefined}
                transition={{ duration: 0.22, ease: STUDIO_EASE }}
                className="rounded-2xl bg-white border border-[#101B16]/10 p-6 sm:p-7 space-y-3 shadow-[0_4px_20px_rgba(16,27,22,0.03)] hover:shadow-[0_14px_30px_rgba(16,27,22,0.07)] transition-shadow"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/60">
                  <AnimatedText text="Email Inquiry" />
                </p>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="w-full group p-4 rounded-xl bg-[#F4F6F4] hover:bg-[#e5eae5] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Mail className="w-4 h-4 text-[#101B16] shrink-0" aria-hidden="true" />
                    <span className="text-sm font-bold text-[#101B16] truncate">{STUDIO_INFO.email}</span>
                  </div>
                  <span className="text-xs font-semibold text-[#101B16]/70 inline-flex items-center gap-1 shrink-0">
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </span>
                </button>
                <p className="text-xs text-[#101B16]/60">
                  <AnimatedText text={STUDIO_INFO.hours} />
                </p>
              </motion.div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </div>
  );
};
