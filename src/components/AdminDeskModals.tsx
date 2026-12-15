import {
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  Lock,
  Mail,
  MessageCircle,
  PackageCheck,
  PauseCircle,
  Pencil,
  Phone,
  PlayCircle,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  Users,
  Vote,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AdminCredentialRecord,
  AidApplication,
  AidStatus,
  CampaignEvent,
  ContactIssue,
  DEFAULT_MAIN_SITE_CONTENT,
  DuvetContribution,
  DuvetOrder,
  EVIDENCE_TYPE_LABELS,
  FIELD_LIMITS,
  IssueStatus,
  MainSiteContentConfig,
  OrderStatus,
  PhoneSubscription,
  PollVote,
  VULNERABILITY_LABELS,
  formatFancyEventDate,
} from '../types';

export type AdminDeskModalType =
  | 'subscribers'
  | 'applications'
  | 'orders'
  | 'siteContent'
  | 'issues'
  | 'security'
  | null;

interface AdminDeskModalsProps {
  activeModal: AdminDeskModalType;
  initialContentTab?: 'hero' | 'store' | 'story';
  events: CampaignEvent[];
  subscriptions: PhoneSubscription[];
  applications: AidApplication[];
  orders: DuvetOrder[];
  contributions: DuvetContribution[];
  issues: ContactIssue[];
  pollVotes?: PollVote[];
  mainContent: MainSiteContentConfig;
  credentialRecord?: AdminCredentialRecord | null;
  isDatabaseConnected?: boolean;
  onToggleSubscriptionStatus: (sub: PhoneSubscription) => Promise<void>;
  onDeleteSubscription: (subId: string) => Promise<void>;
  onUpdateAidStatus: (
    applicationId: string,
    status: AidStatus,
    reviewNote: string,
    approvalSentNote?: string,
  ) => Promise<void>;
  onUpdateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    deliveryDetails?: { deliveryRider?: string; deliveryNote?: string },
  ) => Promise<void>;
  onUpdateIssueStatus: (issueId: string, status: IssueStatus, adminNote?: string) => Promise<void>;
  onSaveMainContent: (cfg: MainSiteContentConfig) => Promise<void>;
  onSaveAdminCredentials?: (payload: {
    mode: 'custom' | 'reset_temp';
    username?: string;
    password?: string;
  }) => Promise<void>;
}

const AID_STATUS_LABELS: Record<AidStatus, string> = {
  submitted: 'Pending Approval',
  under_review: 'Pending Approval',
  approved: 'Approved',
  dispatched: 'Delivered',
  declined: 'Declined',
};

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  dispatched: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function buildWhatsappHref(phone: string, text: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const intl = digits.startsWith('0') ? `254${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

export function AdminDeskModals({
  activeModal,
  initialContentTab = 'hero',
  events,
  subscriptions,
  applications,
  orders,
  contributions,
  issues,
  pollVotes = [],
  mainContent,
  credentialRecord = null,
  isDatabaseConnected = false,
  onToggleSubscriptionStatus,
  onDeleteSubscription,
  onUpdateAidStatus,
  onUpdateOrderStatus,
  onUpdateIssueStatus,
  onSaveMainContent,
  onSaveAdminCredentials,
}: AdminDeskModalsProps) {
  // Subscribers state
  const [subSearch, setSubSearch] = useState('');
  const [subChannelFilter, setSubChannelFilter] = useState<'all' | 'sms' | 'whatsapp' | 'both'>('all');

  // Applications state
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | AidStatus>('all');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [approvalFeedback, setApprovalFeedback] = useState<string | null>(null);
  const [busyAppId, setBusyAppId] = useState<string | null>(null);
  const [inspectDoc, setInspectDoc] = useState<{
    title: string;
    subtitle: string;
    imageUrl: string;
  } | null>(null);

  // Orders & Delivery state
  const [ordersSubTab, setOrdersSubTab] = useState<'orders' | 'contributions'>('orders');
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [riderInputs, setRiderInputs] = useState<Record<string, string>>({});
  const [deliveryNotes, setDeliveryNotes] = useState<Record<string, string>>({});
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  // Main Site Content editor state
  const [contentTab, setContentTab] = useState<'hero' | 'store' | 'story'>(initialContentTab);
  const [draftContent, setDraftContent] = useState<MainSiteContentConfig>(mainContent);
  const [savingContent, setSavingContent] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const [contentSavedMsg, setContentSavedMsg] = useState<string | null>(null);

  // User Issues state
  const [issueFilter, setIssueFilter] = useState<'all' | IssueStatus>('all');
  const [issueNotes, setIssueNotes] = useState<Record<string, string>>({});
  const [issueFeedback, setIssueFeedback] = useState<string | null>(null);
  const [busyIssueId, setBusyIssueId] = useState<string | null>(null);

  // Admin Security Credentials state
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [savingCreds, setSavingCreds] = useState(false);
  const [credsError, setCredsError] = useState<string | null>(null);
  const [credsSuccess, setCredsSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (activeModal === 'siteContent') {
      setDraftContent({ ...mainContent });
      setContentTab(initialContentTab);
      setContentError(null);
      setContentSavedMsg(null);
    }
    if (activeModal === 'applications') {
      setApprovalFeedback(null);
    }
    if (activeModal === 'orders') {
      setOrderFeedback(null);
    }
    if (activeModal === 'issues') {
      setIssueFeedback(null);
    }
  }, [activeModal, initialContentTab, mainContent]);

  const eventMap = useMemo(() => {
    const map = new Map<string, CampaignEvent>();
    events.forEach((ev) => map.set(ev.id, ev));
    return map;
  }, [events]);

  const filteredSubscriptions = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return subscriptions.filter((s) => {
      const chOk = subChannelFilter === 'all' || s.channel === subChannelFilter;
      if (!chOk) return false;
      if (!q) return true;
      return (
        (s.fullName || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.phoneNumber || '').toLowerCase().includes(q) ||
        (s.ward || '').toLowerCase().includes(q)
      );
    });
  }, [subscriptions, subSearch, subChannelFilter]);

  const filteredApplications = useMemo(() => {
    if (appStatusFilter === 'all') return applications;
    return applications.filter((a) => a.status === appStatusFilter);
  }, [applications, appStatusFilter]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const filteredIssues = useMemo(() => {
    if (issueFilter === 'all') return issues;
    return issues.filter((iss) => iss.status === issueFilter);
  }, [issues, issueFilter]);

  const totalContributed = contributions.reduce((sum, c) => sum + c.quantity, 0);
  const totalBought = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.itemCount, 0);
  const totalSupplied = applications
    .filter((a) => a.status === 'approved' || a.status === 'dispatched')
    .reduce((sum, a) => sum + a.duvetQuantityRequested, 0);
  const activeSubsCount = subscriptions.filter((s) => s.status === 'active').length;
  const pollYesCount = pollVotes.filter((v) => v.choice === 'yes').length;
  const pollNoCount = pollVotes.filter((v) => v.choice === 'no').length;

  if (!activeModal) return null;

  const handleIssueAction = async (issue: ContactIssue, nextStatus: IssueStatus) => {
    setBusyIssueId(issue.id);
    setIssueFeedback(null);
    const note = (issueNotes[issue.id] ?? issue.adminNote ?? '').trim();
    try {
      await onUpdateIssueStatus(issue.id, nextStatus, note || undefined);
      setIssueFeedback(
        `Ticket for ${issue.fullName} updated to ${nextStatus === 'resolved' ? 'Resolved' : nextStatus === 'in_progress' ? 'In Progress' : 'Open'}.`,
      );
    } finally {
      setBusyIssueId(null);
    }
  };

  const handleApplicationAction = async (app: AidApplication, nextStatus: AidStatus) => {
    setBusyAppId(app.id);
    setApprovalFeedback(null);
    const defaultNote =
      nextStatus === 'declined'
        ? 'Proof unclear — please resubmit with clearer photo or chief letter.'
        : nextStatus === 'approved'
          ? `Approved for ${app.duvetQuantityRequested} free duvet${app.duvetQuantityRequested > 1 ? 's' : ''}. Our team will contact ${app.applicantPhone} for collection/delivery.`
          : nextStatus === 'dispatched'
            ? `Delivered ${app.duvetQuantityRequested} free duvet${app.duvetQuantityRequested > 1 ? 's' : ''} to ${app.familyHeadName}.`
            : 'Application is currently being verified with your village elder.';

    const finalNote = (reviewNotes[app.id] ?? app.reviewNote ?? defaultNote).trim() || defaultNote;
    const sentSummary =
      nextStatus === 'approved' || nextStatus === 'dispatched' || nextStatus === 'declined'
        ? `Sent to ${app.applicantPhone}${app.applicantEmail ? ` & ${app.applicantEmail}` : ''}: ${finalNote}`
        : undefined;

    try {
      await onUpdateAidStatus(app.id, nextStatus, finalNote, sentSummary);
      setApprovalFeedback(
        `${AID_STATUS_LABELS[nextStatus]} updated for ${app.familyHeadName}. Notification recorded for ${app.applicantPhone}${app.applicantEmail ? ` and ${app.applicantEmail}` : ''}.`,
      );
    } finally {
      setBusyAppId(null);
    }
  };

  const handleOrderAction = async (ord: DuvetOrder, nextStatus: OrderStatus) => {
    setBusyOrderId(ord.id);
    setOrderFeedback(null);
    const rider = (riderInputs[ord.id] ?? ord.deliveryRider ?? '').trim();
    const note = (deliveryNotes[ord.id] ?? ord.deliveryNote ?? '').trim();
    const effectiveNote =
      note ||
      (nextStatus === 'dispatched'
        ? `Delivery service initiated for #${ord.orderNumber} to ${ord.deliveryWard}.`
        : nextStatus === 'delivered'
          ? `Delivered to ${ord.customerName} in ${ord.deliveryWard}.`
          : undefined);
    try {
      await onUpdateOrderStatus(ord.id, nextStatus, {
        deliveryRider: rider || undefined,
        deliveryNote: effectiveNote,
      });
      setOrderFeedback(
        `Order #${ord.orderNumber} updated to "${ORDER_STATUS_LABELS[nextStatus]}". Buyer tracking updated for ${ord.customerName} (${ord.phoneNumber}).`,
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSaveSiteContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setContentError(null);
    setContentSavedMsg(null);
    setSavingContent(true);
    try {
      await onSaveMainContent(draftContent);
      setContentSavedMsg('Website text and details updated successfully.');
    } catch (err) {
      setContentError(err instanceof Error ? err.message : 'Unable to save website text.');
    } finally {
      setSavingContent(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. SUBSCRIBERS & PROGRAM OVERVIEW PANEL */}
      {activeModal === 'subscribers' && (
        <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-neutral-950 text-white px-6 py-5 border-b border-neutral-800">
            <h3 className="font-display text-xl font-bold">
              All Subscribers & Saved Phone Reminders ({subscriptions.length})
            </h3>
          </div>

          <div className="p-6 space-y-6">
            {/* Key Stats Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>Active Subscribers</span>
                  <Users className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                </div>
                <div className="font-display text-2xl font-extrabold tabular-nums">{activeSubsCount}</div>
                <p className="text-xs text-neutral-500">{subscriptions.length} total saved</p>
              </div>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>Contributed Duvets</span>
                  <Heart className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                </div>
                <div className="font-display text-2xl font-extrabold tabular-nums">{totalContributed}</div>
                <p className="text-xs text-neutral-500">{contributions.length} community gifts</p>
              </div>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>Bought Duvets</span>
                  <ShoppingBag className="w-4 h-4 text-neutral-800" aria-hidden="true" />
                </div>
                <div className="font-display text-2xl font-extrabold tabular-nums">{totalBought}</div>
                <p className="text-xs text-neutral-500">{orders.length} store orders</p>
              </div>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>Free Duvets Supplied</span>
                  <PackageCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                </div>
                <div className="font-display text-2xl font-extrabold tabular-nums">{totalSupplied}</div>
                <p className="text-xs text-neutral-500">{applications.length} total applications</p>
              </div>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1 col-span-2 lg:col-span-1">
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>Anthony 2027 Poll</span>
                  <Vote className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                </div>
                <div className="font-display text-xl font-extrabold tabular-nums">
                  {pollYesCount} Yes · {pollNoCount} No
                </div>
                <p className="text-xs text-neutral-500">{pollVotes.length} total responses</p>
              </div>
            </div>

            {/* Search & Channel Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search by name, phone, email, or village..."
                  className="w-full pl-9 pr-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg">
                {(
                  [
                    ['all', 'All Channels'],
                    ['sms', 'SMS'],
                    ['whatsapp', 'WhatsApp'],
                    ['both', 'Both'],
                  ] as ['all' | 'sms' | 'whatsapp' | 'both', string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSubChannelFilter(key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      subChannelFilter === key
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-700 hover:text-neutral-950'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Subscriber Cards */}
            {filteredSubscriptions.length === 0 ? (
              <div className="border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-600">
                No subscriber records match your search.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSubscriptions.map((sub) => {
                  const chosenEvents = sub.eventIds.map((id) => eventMap.get(id)).filter(Boolean);
                  return (
                    <div
                      key={sub.id}
                      className="border border-neutral-200 rounded-xl p-4 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-base text-neutral-950">
                            {sub.fullName}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-neutral-100 text-neutral-800">
                            {sub.ward}
                          </span>
                          <span className="text-xs font-semibold text-[#D91E2A]">
                            {sub.channel === 'both' ? 'SMS + WhatsApp' : sub.channel.toUpperCase()}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              sub.status === 'active' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            · {sub.status === 'active' ? 'Active' : 'Paused'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-700">
                          <span className="inline-flex items-center gap-1 font-semibold text-neutral-900">
                            <Phone className="w-3.5 h-3.5 text-[#D91E2A]" aria-hidden="true" />
                            {sub.phoneNumber}
                          </span>
                          {sub.email ? (
                            <a
                              href={`mailto:${sub.email}`}
                              className="inline-flex items-center gap-1 text-neutral-700 hover:text-[#D91E2A] underline"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#D91E2A]" aria-hidden="true" />
                              {sub.email}
                            </a>
                          ) : (
                            <span className="text-neutral-400">No email entered</span>
                          )}
                        </div>

                        <div className="text-xs text-neutral-600">
                          <span className="font-semibold text-neutral-800">
                            Subscribed Events ({sub.eventIds.length}):
                          </span>{' '}
                          {chosenEvents.length > 0
                            ? chosenEvents
                                .map((ev) => `${ev!.title} (${formatFancyEventDate(ev!.eventDateIso).shortLabel})`)
                                .join(' · ')
                            : sub.eventIds.join(', ')}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={`sms:${sub.phoneNumber}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100 text-neutral-800"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>SMS</span>
                        </a>
                        <a
                          href={buildWhatsappHref(
                            sub.phoneNumber,
                            `Hello ${sub.fullName}, this is an update from eduve (${sub.ward}).`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100 text-neutral-800"
                        >
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => onToggleSubscriptionStatus(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-950 hover:text-white cursor-pointer"
                        >
                          {sub.status === 'active' ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Turn On</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSubscription(sub.id)}
                          aria-label={`Delete subscriber ${sub.fullName}`}
                          className="p-2 min-h-[34px] border border-neutral-300 rounded-lg text-neutral-500 hover:text-red-700 hover:border-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. APPLICATIONS & APPROVALS PANEL */}
      {activeModal === 'applications' && (
        <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-neutral-950 text-white px-6 py-5 border-b border-neutral-800">
            <h3 className="font-display text-xl font-bold">
              All Applications & Approval Messaging ({applications.length})
            </h3>
          </div>

          <div className="p-6 space-y-5">
            {approvalFeedback && (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{approvalFeedback}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-neutral-100 rounded-lg w-fit">
              {(
                [
                  ['all', `All (${applications.length})`],
                  ['submitted', 'Pending Approval'],
                  ['approved', 'Approved'],
                  ['dispatched', 'Delivered'],
                  ['declined', 'Declined'],
                ] as ['all' | AidStatus, string][]
              ).map(([st, label]) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAppStatusFilter(st)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                    appStatusFilter === st
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:text-neutral-950'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredApplications.length === 0 ? (
              <div className="border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-600">
                No family applications in this category.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredApplications.map((app) => {
                  const defaultApprovalText = `Hello ${app.applicantName}, your free duvet application for ${app.familyHeadName} (${app.duvetQuantityRequested} duvet${app.duvetQuantityRequested > 1 ? 's' : ''}) in ${app.ward} has been approved by eduve administration.`;
                  const noteDraft = reviewNotes[app.id] ?? app.reviewNote ?? '';

                  return (
                    <div
                      key={app.id}
                      className="border border-neutral-200 rounded-xl p-5 bg-neutral-50/70 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-display font-bold text-lg text-neutral-950">
                              {app.familyHeadName}
                            </h4>
                            <span className="text-xs font-semibold text-[#D91E2A]">
                              · {app.duvetQuantityRequested} Duvet
                              {app.duvetQuantityRequested > 1 ? 's' : ''} Needed
                            </span>
                          </div>
                          <p className="text-xs text-neutral-700">
                            <span className="font-semibold">Area:</span> {app.ward} ({app.villageOrEstate}) ·{' '}
                            <span className="font-semibold">Household:</span> {app.householdSize} people ·{' '}
                            <span className="font-semibold">Category:</span>{' '}
                            {VULNERABILITY_LABELS[app.vulnerabilityCategory]}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-800 pt-0.5">
                            <span>
                              <span className="font-semibold">Applicant:</span> {app.applicantName}
                            </span>
                            <span className="font-semibold text-neutral-950">
                              Phone: {app.applicantPhone}
                            </span>
                            {app.applicantEmail && (
                              <span className="text-neutral-700">
                                Email: {app.applicantEmail}
                              </span>
                            )}
                          </div>
                          {(app.elderName || app.elderPhone) && (
                            <p className="text-xs text-neutral-800">
                              <span className="font-semibold">Village Elder:</span>{' '}
                              {app.elderName || 'Elder'} ·{' '}
                              <span className="font-semibold text-[#D91E2A]">
                                {app.elderPhone || 'Not provided'}
                              </span>
                            </p>
                          )}
                        </div>

                        <span className="px-3 py-1 rounded-md bg-neutral-950 text-white text-xs font-semibold shrink-0 self-start">
                          {AID_STATUS_LABELS[app.status] || app.status}
                        </span>
                      </div>

                      <p className="text-sm text-neutral-800 bg-white border border-neutral-200 rounded-lg p-3.5 leading-relaxed">
                        {app.situationSummary}
                      </p>

                      {/* Proof Thumbnails */}
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setInspectDoc({
                              title: `${app.familyHeadName} — Supporting Proof`,
                              subtitle: `${EVIDENCE_TYPE_LABELS[app.evidenceDocumentType]} · ${app.evidenceCaption}`,
                              imageUrl: app.evidenceUrl,
                            })
                          }
                          className="inline-flex items-center gap-2 p-1.5 pr-3 bg-white border border-neutral-300 hover:border-[#D91E2A] rounded-lg cursor-pointer"
                        >
                          <img
                            src={app.evidenceUrl}
                            alt={app.evidenceCaption}
                            referrerPolicy="no-referrer"
                            className="w-12 h-10 object-cover rounded"
                          />
                          <span className="text-xs font-semibold text-neutral-900 inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5 text-[#D91E2A]" />
                            Supporting Proof
                          </span>
                        </button>

                        {app.idCardUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectDoc({
                                title: `${app.applicantName} — National ID Card`,
                                subtitle: `Submitted for ${app.familyHeadName}`,
                                imageUrl: app.idCardUrl!,
                              })
                            }
                            className="inline-flex items-center gap-2 p-1.5 pr-3 bg-white border border-neutral-300 hover:border-[#D91E2A] rounded-lg cursor-pointer"
                          >
                            <img
                              src={app.idCardUrl}
                              alt="ID Card"
                              referrerPolicy="no-referrer"
                              className="w-12 h-10 object-cover rounded"
                            />
                            <span className="text-xs font-semibold text-neutral-900 inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5 text-[#D91E2A]" />
                              ID Card Copy
                            </span>
                          </button>
                        )}

                        {app.birthCertsUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectDoc({
                                title: `${app.familyHeadName} — Birth Certificates`,
                                subtitle: `Family of ${app.householdSize} · ${app.ward}`,
                                imageUrl: app.birthCertsUrl!,
                              })
                            }
                            className="inline-flex items-center gap-2 p-1.5 pr-3 bg-white border border-neutral-300 hover:border-[#D91E2A] rounded-lg cursor-pointer"
                          >
                            <img
                              src={app.birthCertsUrl}
                              alt="Birth Certificates"
                              referrerPolicy="no-referrer"
                              className="w-12 h-10 object-cover rounded"
                            />
                            <span className="text-xs font-semibold text-neutral-900 inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5 text-[#D91E2A]" />
                              Birth Certificates
                            </span>
                          </button>
                        )}
                      </div>

                      {app.approvalSentNote && (
                        <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-3 py-2">
                          <span className="font-semibold">Last Message Status:</span>{' '}
                          {app.approvalSentNote}
                        </div>
                      )}

                      {/* Review Note + Approval Actions + Direct Email / Phone Notification Buttons */}
                      <div className="space-y-2.5 pt-2 border-t border-neutral-200">
                        <input
                          type="text"
                          maxLength={FIELD_LIMITS.reviewNoteMax}
                          value={noteDraft}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Write approval or review message to send to phone & email..."
                          className="w-full px-3.5 py-2 min-h-[38px] bg-white border border-neutral-300 rounded-lg text-xs"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={busyAppId === app.id}
                              onClick={() => handleApplicationAction(app, 'approved')}
                              className="px-3.5 py-2 min-h-[36px] text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
                            >
                              Approve & Notify
                            </button>
                            <button
                              type="button"
                              disabled={busyAppId === app.id}
                              onClick={() => handleApplicationAction(app, 'dispatched')}
                              className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-700 hover:text-white cursor-pointer"
                            >
                              Mark Supplied
                            </button>
                            <button
                              type="button"
                              disabled={busyAppId === app.id}
                              onClick={() => handleApplicationAction(app, 'declined')}
                              className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border border-red-300 bg-white text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {app.applicantEmail && (
                              <a
                                href={`mailto:${app.applicantEmail}?subject=${encodeURIComponent(
                                  `eduve Duvet Application Update — ${app.familyHeadName}`,
                                )}&body=${encodeURIComponent(noteDraft || defaultApprovalText)}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] text-neutral-900"
                              >
                                <Mail className="w-3.5 h-3.5 text-[#D91E2A]" />
                                <span>Send Email</span>
                              </a>
                            )}
                            <a
                              href={`sms:${app.applicantPhone}?body=${encodeURIComponent(
                                noteDraft || defaultApprovalText,
                              )}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] text-neutral-900"
                            >
                              <Send className="w-3.5 h-3.5 text-[#D91E2A]" />
                              <span>Send SMS</span>
                            </a>
                            <a
                              href={buildWhatsappHref(
                                app.applicantPhone,
                                noteDraft || defaultApprovalText,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] text-neutral-900"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#D91E2A]" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. ORDERS & DELIVERY SERVICES PANEL */}
      {activeModal === 'orders' && (
        <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-neutral-950 text-white px-6 py-5 border-b border-neutral-800">
            <h3 className="font-display text-xl font-bold">
              Customer Orders & Delivery Services ({orders.length})
            </h3>
          </div>

          <div className="p-6 space-y-5">
            {orderFeedback && (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs font-semibold">
                <Truck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{orderFeedback}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setOrdersSubTab('orders')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    ordersSubTab === 'orders'
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:text-neutral-950'
                  }`}
                >
                  Customer Orders ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersSubTab('contributions')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    ordersSubTab === 'contributions'
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:text-neutral-950'
                  }`}
                >
                  Contributed Duvets ({contributions.length})
                </button>
              </div>

              {ordersSubTab === 'orders' && (
                <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg">
                  {(
                    [
                      ['all', 'All'],
                      ['pending', 'Pending'],
                      ['confirmed', 'Confirmed'],
                      ['dispatched', 'Out for Delivery'],
                      ['delivered', 'Delivered'],
                    ] as ['all' | OrderStatus, string][]
                  ).map(([st, label]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        orderFilter === st
                          ? 'bg-[#D91E2A] text-white'
                          : 'text-neutral-700 hover:text-neutral-950'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {ordersSubTab === 'orders' ? (
              filteredOrders.length === 0 ? (
                <div className="border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-600">
                  No store orders found.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((ord) => {
                    const riderVal = riderInputs[ord.id] ?? ord.deliveryRider ?? '';
                    const noteVal = deliveryNotes[ord.id] ?? ord.deliveryNote ?? '';
                    const customerMsg = `Hello ${ord.customerName}, your eduve duvet order #${ord.orderNumber} (${ord.itemSummary}) status is now: ${ORDER_STATUS_LABELS[ord.status]}.${riderVal ? ` Rider: ${riderVal}.` : ''} ${noteVal || ''}`.trim();

                    return (
                      <div
                        key={ord.id}
                        className="border border-neutral-200 rounded-xl p-5 bg-neutral-50/70 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-bold text-neutral-950">
                                Order #{ord.orderNumber}
                              </span>
                              <span className="text-xs font-bold text-[#D91E2A]">
                                · KES {ord.totalKes.toLocaleString()}
                              </span>
                              <span className="text-xs px-2.5 py-0.5 rounded bg-neutral-200 text-neutral-800 font-semibold">
                                {ord.paymentMethod === 'mpesa' ? 'M-Pesa' : 'Pay on Delivery'}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-neutral-900">
                              {ord.itemSummary} ({ord.itemCount} item{ord.itemCount > 1 ? 's' : ''})
                            </p>
                            <p className="text-xs text-neutral-700">
                              <span className="font-semibold">Customer:</span> {ord.customerName} ·{' '}
                              <span className="font-medium">{ord.phoneNumber}</span>
                              {ord.customerEmail ? ` · ${ord.customerEmail}` : ''}
                            </p>
                            <p className="text-xs text-neutral-700">
                              <span className="font-semibold">Delivery Location:</span>{' '}
                              {ord.deliveryWard} — {ord.deliveryAddress}
                            </p>
                          </div>

                          <span className="px-3 py-1 rounded-md bg-neutral-950 text-white text-xs font-semibold shrink-0 self-start">
                            {ORDER_STATUS_LABELS[ord.status] || ord.status}
                          </span>
                        </div>

                        {/* Delivery Service Initiation Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                              Delivery Rider / Courier & Contact
                            </label>
                            <input
                              type="text"
                              maxLength={120}
                              value={riderVal}
                              onChange={(e) =>
                                setRiderInputs((prev) => ({ ...prev, [ord.id]: e.target.value }))
                              }
                              placeholder="e.g. Rider James (0722 000 111)"
                              className="w-full px-3 py-2 min-h-[38px] bg-white border border-neutral-300 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                              Delivery Tracking Update for Buyer
                            </label>
                            <input
                              type="text"
                              maxLength={240}
                              value={noteVal}
                              onChange={(e) =>
                                setDeliveryNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))
                              }
                              placeholder="e.g. Dispatched from Kisii office, arriving by 3 PM"
                              className="w-full px-3 py-2 min-h-[38px] bg-white border border-neutral-300 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={busyOrderId === ord.id}
                              onClick={() => handleOrderAction(ord, 'confirmed')}
                              className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border border-neutral-300 bg-white hover:bg-neutral-950 hover:text-white cursor-pointer"
                            >
                              Confirm Order
                            </button>
                            <button
                              type="button"
                              disabled={busyOrderId === ord.id}
                              onClick={() => handleOrderAction(ord, 'dispatched')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg bg-[#D91E2A] hover:bg-[#B91C1C] text-white cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Initiate Delivery</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyOrderId === ord.id}
                              onClick={() => handleOrderAction(ord, 'delivered')}
                              className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
                            >
                              Mark Delivered
                            </button>
                            <button
                              type="button"
                              disabled={busyOrderId === ord.id}
                              onClick={() => handleOrderAction(ord, 'cancelled')}
                              className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border border-red-300 bg-white text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {ord.customerEmail && (
                              <a
                                href={`mailto:${ord.customerEmail}?subject=${encodeURIComponent(
                                  `eduve Delivery Update — Order #${ord.orderNumber}`,
                                )}&body=${encodeURIComponent(customerMsg)}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] text-neutral-900"
                              >
                                <Mail className="w-3.5 h-3.5 text-[#D91E2A]" />
                                <span>Email Buyer</span>
                              </a>
                            )}
                            <a
                              href={`sms:${ord.phoneNumber}?body=${encodeURIComponent(customerMsg)}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] text-neutral-900"
                            >
                              <Send className="w-3.5 h-3.5 text-[#D91E2A]" />
                              <span>SMS Buyer</span>
                            </a>
                            <a
                              href={buildWhatsappHref(ord.phoneNumber, customerMsg)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] text-neutral-900"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#D91E2A]" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : contributions.length === 0 ? (
              <div className="border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-600">
                No contributed duvets logged yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {contributions.map((c) => (
                  <div
                    key={c.id}
                    className="border border-neutral-200 rounded-xl p-4 flex items-start justify-between gap-3 bg-white"
                  >
                    <div className="space-y-1">
                      <p className="font-display font-bold text-sm text-neutral-950">
                        {c.duvetName} · +{c.quantity} duvet{c.quantity > 1 ? 's' : ''}
                      </p>
                      <p className="text-xs text-neutral-700">
                        From {c.donorName} ({c.donorPhone}) · {c.ward}
                      </p>
                      {c.message && <p className="text-xs text-neutral-500 italic">“{c.message}”</p>}
                    </div>
                    {c.imageUrl && (
                      <img
                        src={c.imageUrl}
                        alt={c.duvetName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-md object-cover border border-neutral-200 shrink-0"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. EDIT MAIN WEBSITE TEXT & INFORMATION PANEL */}
      {activeModal === 'siteContent' && (
        <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-neutral-950 text-white px-6 py-5 flex items-center gap-2.5 border-b border-neutral-800">
            <Pencil className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
            <h3 className="font-display text-xl font-bold">Edit Main Site Texts & Details</h3>
          </div>

          <form onSubmit={handleSaveSiteContent} className="p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg w-fit">
              {(
                [
                  ['hero', 'Top Hero Banner'],
                  ['story', 'Our Story & 3 Steps'],
                  ['store', 'Duvet Store Intro'],
                ] as ['hero' | 'story' | 'store', string][]
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setContentTab(tabKey)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                    contentTab === tabKey
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:text-neutral-950'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {contentTab === 'hero' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Top Tagline
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftContent.heroEyebrow}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, heroEyebrow: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Leader Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftContent.heroLeader}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, heroLeader: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Area Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftContent.heroRegion}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, heroRegion: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Main Hero Headline
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={draftContent.heroTitle}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, heroTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Hero Description Text
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={400}
                    value={draftContent.heroSubtitle}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, heroSubtitle: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Subscribe Button Text
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={draftContent.heroSubscribeLabel}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, heroSubscribeLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Apply for Duvet Button Text
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={draftContent.heroAidLabel}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, heroAidLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {contentTab === 'story' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Section Eyebrow
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftContent.storyEyebrow}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, storyEyebrow: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Integrity Box Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={draftContent.integrityTitle}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, integrityTitle: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Our Story Heading
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={draftContent.storyTitle}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, storyTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Our Story Main Paragraph
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={1000}
                    value={draftContent.storyBody}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, storyBody: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Integrity Box Description
                  </label>
                  <textarea
                    rows={2}
                    required
                    maxLength={500}
                    value={draftContent.integrityBody}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, integrityBody: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-200">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-700">
                      Step 1 Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftContent.step1Title}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, step1Title: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                    <label className="block text-xs font-semibold text-neutral-700">
                      Step 1 Text
                    </label>
                    <textarea
                      rows={2}
                      required
                      maxLength={240}
                      value={draftContent.step1Body}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, step1Body: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-700">
                      Step 2 Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftContent.step2Title}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, step2Title: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                    <label className="block text-xs font-semibold text-neutral-700">
                      Step 2 Text
                    </label>
                    <textarea
                      rows={2}
                      required
                      maxLength={240}
                      value={draftContent.step2Body}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, step2Body: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-700">
                      Step 3 Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftContent.step3Title}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, step3Title: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                    <label className="block text-xs font-semibold text-neutral-700">
                      Step 3 Text
                    </label>
                    <textarea
                      rows={2}
                      required
                      maxLength={240}
                      value={draftContent.step3Body}
                      onChange={(e) =>
                        setDraftContent({ ...draftContent, step3Body: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {contentTab === 'store' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Duvet Store Tagline
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={draftContent.storeEyebrow}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, storeEyebrow: e.target.value })
                    }
                    className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Duvet Store Heading
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={draftContent.storeTitle}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, storeTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Duvet Store Subtitle
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={360}
                    value={draftContent.storeSubtitle}
                    onChange={(e) =>
                      setDraftContent({ ...draftContent, storeSubtitle: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
              </div>
            )}

            {contentError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {contentError}
              </p>
            )}
            {contentSavedMsg && (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{contentSavedMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setDraftContent({ ...DEFAULT_MAIN_SITE_CONTENT })}
                className="px-4 py-2 min-h-[38px] border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg hover:bg-neutral-50 cursor-pointer"
              >
                Reset to Defaults
              </button>
              <button
                type="submit"
                disabled={savingContent}
                className="px-5 py-2 min-h-[38px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingContent ? 'Saving...' : 'Save Site Texts'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. USER ISSUES & SUPPORT DESK PANEL */}
      {activeModal === 'issues' && (
        <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-neutral-950 text-white px-6 py-5 border-b border-neutral-800">
            <h3 className="font-display text-xl font-bold">
              Recorded User Issues & Inquiries ({issues.length})
            </h3>
          </div>

          <div className="p-6 space-y-5">
            {issueFeedback && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{issueFeedback}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg w-fit">
              {(
                [
                  ['all', `All (${issues.length})`],
                  ['open', `Open (${issues.filter((i) => i.status === 'open').length})`],
                  [
                    'in_progress',
                    `In Progress (${issues.filter((i) => i.status === 'in_progress').length})`,
                  ],
                  [
                    'resolved',
                    `Resolved (${issues.filter((i) => i.status === 'resolved').length})`,
                  ],
                ] as ['all' | IssueStatus, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIssueFilter(key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    issueFilter === key
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:text-neutral-950'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredIssues.length === 0 ? (
              <div className="border border-neutral-200 rounded-xl p-10 text-center bg-neutral-50 text-sm text-neutral-600">
                No user issues recorded in this status.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredIssues.map((iss) => {
                  const isBusy = busyIssueId === iss.id;
                  const replyDraft = issueNotes[iss.id] ?? iss.adminNote ?? '';
                  const mailHref = `mailto:${encodeURIComponent(iss.email)}?subject=${encodeURIComponent(
                    `Re: ${iss.subject} (eduve Support)`,
                  )}&body=${encodeURIComponent(
                    replyDraft ||
                      `Hello ${iss.fullName}, we received your report regarding "${iss.subject}".`,
                  )}`;
                  const smsHref = `sms:${iss.phoneNumber}?body=${encodeURIComponent(
                    replyDraft ||
                      `eduve Support: Thank you ${iss.fullName}, we are handling your issue (${iss.subject}).`,
                  )}`;
                  const waHref = buildWhatsappHref(
                    iss.phoneNumber,
                    replyDraft ||
                      `Hello ${iss.fullName}, this is eduve Support regarding your report: ${iss.subject}`,
                  );

                  return (
                    <div
                      key={iss.id}
                      className="border border-neutral-200 rounded-xl p-5 bg-white space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-display font-bold text-base text-neutral-950">
                              {iss.subject}
                            </h4>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                                iss.status === 'resolved'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : iss.status === 'in_progress'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-red-50 text-[#D91E2A] border border-red-200'
                              }`}
                            >
                              {iss.status === 'resolved'
                                ? 'Resolved'
                                : iss.status === 'in_progress'
                                  ? 'In Progress'
                                  : 'Open'}
                            </span>
                            <span className="text-xs font-medium text-neutral-600 bg-neutral-100 px-2.5 py-0.5 rounded">
                              {iss.issueCategory}
                            </span>
                            {iss.referenceCode && (
                              <span className="text-xs font-medium text-neutral-700 bg-neutral-100 px-2.5 py-0.5 rounded">
                                Ref: {iss.referenceCode}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-600">
                            <span className="font-semibold text-neutral-900">{iss.fullName}</span> ·{' '}
                            {iss.ward} ·{' '}
                            <span className="font-medium text-neutral-800">{iss.phoneNumber}</span> ·{' '}
                            <span>{iss.email}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <a
                            href={mailHref}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-neutral-300 rounded-md hover:bg-neutral-50 text-neutral-800"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#D91E2A]" />
                            <span>Email</span>
                          </a>
                          <a
                            href={smsHref}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-neutral-300 rounded-md hover:bg-neutral-50 text-neutral-800"
                          >
                            <Phone className="w-3.5 h-3.5 text-neutral-700" />
                            <span>SMS</span>
                          </a>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-neutral-300 rounded-md hover:bg-neutral-50 text-neutral-800"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>

                      <p className="text-sm text-neutral-700 leading-relaxed bg-neutral-50 border border-neutral-200 rounded-lg p-3">
                        {iss.description}
                      </p>

                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-neutral-700">
                          Admin Response Note
                        </label>
                        <input
                          type="text"
                          maxLength={400}
                          value={replyDraft}
                          onChange={(e) =>
                            setIssueNotes((prev) => ({ ...prev, [iss.id]: e.target.value }))
                          }
                          placeholder="Write resolution details or follow-up note..."
                          className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-xs focus:outline-none focus:border-[#D91E2A]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {iss.status !== 'in_progress' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleIssueAction(iss, 'in_progress')}
                            className="px-3.5 py-2 min-h-[36px] bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Mark In Progress
                          </button>
                        )}
                        {iss.status !== 'resolved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleIssueAction(iss, 'resolved')}
                            className="px-3.5 py-2 min-h-[36px] bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Mark Resolved
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleIssueAction(iss, 'open')}
                            className="px-3.5 py-2 min-h-[36px] border border-neutral-300 hover:bg-neutral-50 text-neutral-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Reopen Ticket
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. ADMIN SECURITY & ENCRYPTED CREDENTIALS                             */}
      {/* ===================================================================== */}
      {activeModal === 'security' && (
        <div className="bg-white text-neutral-950 rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D91E2A] text-white flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-950">
                  Admin Login Credentials &amp; Database Encryption
                </h3>
                <p className="text-xs text-neutral-600">
                  Encrypt and store administrator username and password/PIN in the database.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <div className="text-xs font-semibold text-neutral-500">Login Mode</div>
                <div className="font-display text-base font-bold text-neutral-950">
                  {credentialRecord?.usernameMode === 'custom'
                    ? 'Custom Encrypted Username & Password'
                    : 'Any Username + Temporary PIN'}
                </div>
              </div>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <div className="text-xs font-semibold text-neutral-500">Encryption Standard</div>
                <div className="font-display text-base font-bold text-emerald-700 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{credentialRecord?.encryptionCipher || 'AES-256-GCM + SCRYPT'}</span>
                </div>
              </div>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <div className="text-xs font-semibold text-neutral-500">Database Sync Status</div>
                <div className="font-display text-base font-bold text-neutral-950">
                  {isDatabaseConnected
                    ? 'Synced & Encrypted in Firestore'
                    : 'Encrypted on Server (Connect Google to sync Firestore)'}
                </div>
              </div>
            </div>

            {credentialRecord && (
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#D91E2A]" />
                  <span>Stored Ciphertext Preview (Database Record)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-neutral-600">
                  <div className="bg-white border border-neutral-200 rounded-lg p-3 break-all">
                    <span className="font-semibold text-neutral-800 block mb-0.5">
                      Encrypted Username:
                    </span>
                    {credentialRecord.encryptedUsername.slice(0, 44)}...
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-lg p-3 break-all">
                    <span className="font-semibold text-neutral-800 block mb-0.5">
                      Encrypted Password / Hash:
                    </span>
                    {credentialRecord.passwordHash.slice(0, 44)}...
                  </div>
                </div>
              </div>
            )}

            {credsError && (
              <div
                role="alert"
                className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
              >
                {credsError}
              </div>
            )}

            {credsSuccess && (
              <div className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{credsSuccess}</span>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!onSaveAdminCredentials) return;
                setCredsError(null);
                setCredsSuccess(null);

                const cleanUser = newUsername.trim();
                if (cleanUser.length < 2) {
                  setCredsError('Please enter a username of at least 2 characters.');
                  return;
                }
                if (newPassword.length < 4) {
                  setCredsError('Password or PIN must be at least 4 characters.');
                  return;
                }
                if (newPassword !== confirmPassword) {
                  setCredsError('Password and confirmation do not match.');
                  return;
                }

                setSavingCreds(true);
                try {
                  await onSaveAdminCredentials({
                    mode: 'custom',
                    username: cleanUser,
                    password: newPassword,
                  });
                  setNewUsername('');
                  setNewPassword('');
                  setConfirmPassword('');
                  setCredsSuccess(
                    'Admin username and password have been encrypted and saved to the database.',
                  );
                } catch (err) {
                  setCredsError(
                    err instanceof Error ? err.message : 'Unable to save encrypted credentials.',
                  );
                } finally {
                  setSavingCreds(false);
                }
              }}
              className="space-y-4 border-t border-neutral-200 pt-5"
            >
              <h4 className="font-display text-base font-bold text-neutral-950">
                Set Custom Encrypted Username &amp; Password
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-new-username"
                    className="block text-xs font-semibold text-neutral-700"
                  >
                    New Admin Username
                  </label>
                  <input
                    id="admin-new-username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="e.g. anthony_admin"
                    className="w-full px-3.5 py-2.5 min-h-[42px] border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-new-password"
                    className="block text-xs font-semibold text-neutral-700"
                  >
                    New Password / PIN
                  </label>
                  <div className="relative">
                    <input
                      id="admin-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={4}
                      maxLength={128}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 4 characters"
                      className="w-full px-3.5 py-2.5 pr-10 min-h-[42px] border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-confirm-password"
                    className="block text-xs font-semibold text-neutral-700"
                  >
                    Confirm Password / PIN
                  </label>
                  <input
                    id="admin-confirm-password"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 min-h-[42px] border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={savingCreds || !onSaveAdminCredentials}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white font-display text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>{savingCreds ? 'Encrypting & Saving...' : 'Encrypt & Save Credentials'}</span>
                </button>

                {credentialRecord?.usernameMode === 'custom' && onSaveAdminCredentials && (
                  <button
                    type="button"
                    disabled={savingCreds}
                    onClick={async () => {
                      setCredsError(null);
                      setCredsSuccess(null);
                      setSavingCreds(true);
                      try {
                        await onSaveAdminCredentials({ mode: 'reset_temp' });
                        setCredsSuccess(
                          'Temporary login mode restored (any username with temporary PIN).',
                        );
                      } catch (err) {
                        setCredsError(
                          err instanceof Error ? err.message : 'Unable to restore temporary mode.',
                        );
                      } finally {
                        setSavingCreds(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] border border-neutral-300 hover:bg-neutral-100 text-neutral-800 font-display text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Temporary PIN Mode</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Document Preview for Applications */}
      {inspectDoc && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
        >
          <div className="bg-white text-neutral-950 rounded-2xl max-w-2xl w-full overflow-hidden p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg">{inspectDoc.title}</h3>
                <p className="text-xs text-neutral-600">{inspectDoc.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectDoc(null)}
                className="p-2 bg-neutral-950 text-white rounded-lg cursor-pointer"
                aria-label="Close document preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={inspectDoc.imageUrl}
              alt={inspectDoc.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain rounded-lg bg-neutral-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
