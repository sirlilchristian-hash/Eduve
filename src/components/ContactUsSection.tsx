import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  ContactFormConfig,
  ContactIssue,
  DEFAULT_CONTACT_FORM_CONFIG,
  FIELD_LIMITS,
  IssueCategory,
  IssueStatus,
  PHONE_REGEX,
  WARDS,
  normalizeKenyanPhone,
} from '../types';

interface ContactUsSectionProps {
  villages?: string[];
  formConfig?: ContactFormConfig;
  isSignedIn: boolean;
  defaultName: string;
  defaultEmail?: string;
  myIssues: ContactIssue[];
  onSubmitIssue: (payload: {
    fullName: string;
    email: string;
    phoneNumber: string;
    ward: string;
    issueCategory: IssueCategory;
    referenceCode?: string;
    subject: string;
    description: string;
  }) => Promise<string>;
}

const ISSUE_CATEGORIES: IssueCategory[] = [
  'Order & Delivery Issue',
  'Free Duvet Application',
  'Event & SMS Alerts',
  'Website Bug',
  'General Inquiry',
];

const ISSUE_STATUS_LABELS: Record<IssueStatus, { label: string; style: string }> = {
  open: { label: 'Recorded · Open', style: 'bg-red-50 text-[#D91E2A] border-red-200' },
  in_progress: { label: 'Being Handled', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  resolved: { label: 'Resolved', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

export function ContactUsSection({
  villages,
  formConfig = DEFAULT_CONTACT_FORM_CONFIG,
  isSignedIn,
  defaultName,
  defaultEmail = '',
  myIssues,
  onSubmitIssue,
}: ContactUsSectionProps) {
  const villageOptions = villages && villages.length > 0 ? villages : [...WARDS];
  const [fullName, setFullName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phoneInput, setPhoneInput] = useState('');
  const [ward, setWard] = useState<string>(villageOptions[0]);
  const [issueCategory, setIssueCategory] = useState<IssueCategory>('Order & Delivery Issue');
  const [referenceCode, setReferenceCode] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  useEffect(() => {
    if (defaultName && !fullName) setFullName(defaultName);
  }, [defaultName, fullName]);

  useEffect(() => {
    if (defaultEmail && !email) setEmail(defaultEmail);
  }, [defaultEmail, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTicketId(null);

    const cleanName = (fullName || defaultName).trim();
    const cleanEmail = (email || defaultEmail).trim();
    const cleanPhone = normalizeKenyanPhone(phoneInput);
    const cleanSubject = subject.trim();
    const cleanDesc = description.trim();

    if (cleanName.length < 2 || cleanName.length > FIELD_LIMITS.displayNameMax) {
      setErrorMsg('Please enter your name (2–100 characters).');
      return;
    }
    if (!cleanEmail.includes('@') || cleanEmail.length < 3 || cleanEmail.length > 160) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      setErrorMsg('Please enter a valid phone number (for example 0712345678).');
      return;
    }
    if (cleanSubject.length < 3 || cleanSubject.length > 140) {
      setErrorMsg('Please enter a short issue subject (at least 3 characters).');
      return;
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 1500) {
      setErrorMsg('Please describe your issue in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const createdId = await onSubmitIssue({
        fullName: cleanName,
        email: cleanEmail,
        phoneNumber: cleanPhone,
        ward,
        issueCategory,
        referenceCode: referenceCode.trim() || undefined,
        subject: cleanSubject,
        description: cleanDesc,
      });
      setTicketId(createdId);
      setSubject('');
      setDescription('');
      setReferenceCode('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to record your issue.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-neutral-50 text-neutral-950 min-h-[85vh]">
      {/* Dark Hero Banner */}
      <div className="bg-neutral-950 text-white border-b border-neutral-800 py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
            {formConfig.bannerTitle}
          </h1>
          <p className="text-base sm:text-lg text-neutral-300 max-w-2xl leading-relaxed">
            {formConfig.bannerSubtitle}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Issue Form */}
          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            <div className="space-y-1 mb-6">
              <h2 className="font-display text-2xl font-extrabold text-neutral-950">
                {formConfig.formTitle}
              </h2>
              <p className="text-sm text-neutral-600">
                {formConfig.formSubtitle}
              </p>
            </div>

            {ticketId && (
              <div
                role="status"
                className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-neutral-950">
                    Issue Recorded — Reference #{ticketId.toUpperCase()}
                  </p>
                  <p className="text-xs text-neutral-700 leading-relaxed">
                    Thank you for reaching out. Our support desk has logged your issue and will
                    follow up shortly.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cnt-name" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.nameLabel}
                  </label>
                  <input
                    id="cnt-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.displayNameMax}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={formConfig.namePlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div>
                  <label htmlFor="cnt-phone" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.phoneLabel}
                  </label>
                  <input
                    id="cnt-phone"
                    type="tel"
                    required
                    maxLength={16}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder={formConfig.phonePlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm font-mono focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cnt-email" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.emailLabel}
                  </label>
                  <input
                    id="cnt-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={formConfig.emailPlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div>
                  <label htmlFor="cnt-ward" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.wardLabel}
                  </label>
                  <select
                    id="cnt-ward"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  >
                    {villageOptions.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cnt-cat" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.categoryLabel}
                  </label>
                  <select
                    id="cnt-cat"
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value as IssueCategory)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  >
                    {ISSUE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cnt-ref" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.refLabel}
                  </label>
                  <input
                    id="cnt-ref"
                    type="text"
                    maxLength={60}
                    value={referenceCode}
                    onChange={(e) => setReferenceCode(e.target.value)}
                    placeholder={formConfig.refPlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm font-mono focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cnt-subject" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {formConfig.subjectLabel}
                </label>
                <input
                  id="cnt-subject"
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={formConfig.subjectPlaceholder}
                  className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="cnt-desc" className="block text-xs font-semibold text-neutral-700">
                    {formConfig.descriptionLabel}
                  </label>
                  <span className="text-[11px] font-mono text-neutral-500">
                    {description.length}/1500
                  </span>
                </div>
                <textarea
                  id="cnt-desc"
                  rows={5}
                  required
                  minLength={10}
                  maxLength={1500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={formConfig.descriptionPlaceholder}
                  className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm leading-relaxed focus:outline-none focus:border-[#D91E2A]"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Recording Issue...' : formConfig.submitButtonLabel}</span>
              </button>
            </form>
          </div>

          {/* Right Column: Office Info & User Recorded Issues */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-neutral-950 text-white rounded-2xl p-6 sm:p-7 border border-neutral-800 space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D91E2A]">
                  Bokimonge Ward 2027 MCA Aspirant
                </p>
                <h3 className="font-display text-xl font-bold">
                  Office of Hon. Anthony Ndege Machoka
                </h3>
              </div>

              <div className="space-y-3.5 text-sm text-neutral-300">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#D91E2A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-white">Walk-in Help Desk</p>
                    <p className="text-xs text-neutral-400">
                      Gusii Civic Plaza, Ground Floor, Kisii Town
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#D91E2A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-white">Phone & SMS Desk</p>
                    <p className="font-mono text-xs text-neutral-300">+254 700 412 890</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#D91E2A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-white">Service Hours</p>
                    <p className="text-xs text-neutral-400">Monday – Saturday · 08:00 AM – 05:00 PM</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-neutral-800">
                <a
                  href="tel:+254700412890"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg bg-white text-neutral-950 hover:bg-neutral-200 text-xs font-semibold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#D91E2A]" aria-hidden="true" />
                  <span>Call Desk</span>
                </a>
                <a
                  href="https://wa.me/254700412890"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-lg bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {isSignedIn && (
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-neutral-950">
                      Your Recorded Issues ({myIssues.length})
                    </h3>
                  </div>
                </div>

                {myIssues.length === 0 ? (
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    You have no recorded issues yet. Any issue you submit here will appear with live
                    updates from our support desk.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {myIssues.map((iss) => {
                      const badge = ISSUE_STATUS_LABELS[iss.status] || ISSUE_STATUS_LABELS.open;
                      return (
                        <div
                          key={iss.id}
                          className="border border-neutral-200 rounded-xl p-3.5 space-y-1.5 bg-neutral-50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-display text-sm font-bold text-neutral-950">
                              {iss.subject}
                            </p>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded border shrink-0 ${badge.style}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-600">
                            {iss.issueCategory} · {iss.ward}
                            {iss.referenceCode ? ` · Ref: ${iss.referenceCode}` : ''}
                          </p>
                          <p className="text-xs text-neutral-700 leading-relaxed">{iss.description}</p>
                          {iss.adminNote && (
                            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 mt-1">
                              Desk Reply: {iss.adminNote}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
