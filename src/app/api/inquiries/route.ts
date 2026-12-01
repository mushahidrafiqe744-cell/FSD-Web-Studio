import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { readStore, type StoredInquiry, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(req: NextRequest) {
  try {
    const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim().slice(0, 40) : '';
    const businessName = typeof body.businessName === 'string' ? body.businessName.trim().slice(0, 140) : '';
    const projectType = typeof body.projectType === 'string' ? body.projectType.trim().slice(0, 100) : '';
    const budget = typeof body.budget === 'string' ? body.budget.trim().slice(0, 80) : '';
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 4000) : '';
    const selectedScopes = Array.isArray(body.selectedScopes)
      ? body.selectedScopes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 12)
      : [];

    if (name.length < 2) {
      return NextResponse.json({ error: 'Please enter your name (at least 2 characters).' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    const digits = whatsapp.replace(/[^\d]/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return NextResponse.json({ error: 'Please enter a valid WhatsApp number (7-15 digits).' }, { status: 400 });
    }
    if (businessName.length < 2) {
      return NextResponse.json({ error: 'Please enter your business or project name.' }, { status: 400 });
    }
    if (!projectType || !budget) {
      return NextResponse.json({ error: 'Project type and budget are required.' }, { status: 400 });
    }
    if (description.length < 15) {
      return NextResponse.json(
        { error: 'Please provide at least 15 characters describing your project.' },
        { status: 400 }
      );
    }

    const orderCode = `FSD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const inquiry: StoredInquiry = {
      id: crypto.randomUUID(),
      orderCode,
      name,
      email,
      whatsapp,
      businessName,
      projectType,
      budget,
      description,
      selectedScopes,
      createdAt: new Date().toISOString(),
    };

    const store = readStore();
    store.inquiries.push(inquiry);
    writeStore(store);

    let emailSent = false;
    let emailError: string | undefined;
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const rawFrom = process.env.RESEND_FROM_EMAIL?.trim() || '';
    const isPublicWebmail = /@(gmail|yahoo|outlook|hotmail|live)\.com>?$/i.test(rawFrom);
    const fromEmail = rawFrom && !isPublicWebmail ? rawFrom : 'onboarding@resend.dev';
    const recipientEmail = process.env.RESEND_TO_EMAIL?.trim() || 'mushahidrafiqe744@gmail.com';
    const needsResendKey = !resendApiKey;

    if (resendApiKey) {
      try {
        const scopesText = selectedScopes.length > 0 ? selectedScopes.join(', ') : 'Standard';
        const html = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #101B16; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="margin: 0 0 8px; color: #101B16;">New FSD Web Studio Order [${escapeHtml(orderCode)}]</h2>
            <p style="margin: 0 0 20px; color: #4b5563; font-size: 14px;">Submitted directly from the FSD Web Studio website.</p>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr><td style="padding: 8px 0; color: #6b7280; width: 140px;">Client Name</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(name)}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Client Email</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(email)}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">WhatsApp</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(whatsapp)}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Business</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(businessName)}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Project Type</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(projectType)}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Budget</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(budget)}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Key Features</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(scopesText)}</td></tr>
            </table>
            <div style="margin-top: 18px; padding: 14px; background: #f4f6f4; border-radius: 8px;">
              <p style="margin: 0 0 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #4b5563;">Project Description</p>
              <p style="margin: 0; font-size: 14px; white-space: pre-wrap;">${escapeHtml(description)}</p>
            </div>
          </div>
        `;

        const resend = new Resend(resendApiKey);
        const subject = `New Order [${orderCode}] — ${projectType} (${businessName})`;
        let sendResult = await resend.emails.send({
          from: fromEmail,
          to: recipientEmail,
          replyTo: email,
          subject,
          html,
        });

        if (sendResult.error && fromEmail !== 'onboarding@resend.dev') {
          sendResult = await resend.emails.send({
            from: 'onboarding@resend.dev',
            to: recipientEmail,
            replyTo: email,
            subject,
            html,
          });
        }

        if (sendResult.error) {
          emailSent = false;
          emailError = sendResult.error.message || 'Resend could not send this email.';
        } else {
          emailSent = true;
        }
      } catch (err) {
        emailSent = false;
        emailError = err instanceof Error ? err.message : 'Resend delivery failed.';
      }
    }

    return NextResponse.json(
      {
        ok: true,
        orderCode,
        emailSent,
        emailError,
        needsResendKey,
        recipientEmail,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Unexpected server error while sending order.',
      },
      { status: 500 }
    );
  }
}
