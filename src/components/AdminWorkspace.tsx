import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Newspaper,
  Pencil,
  Shield,
  ShoppingBag,
  Truck,
  User as UserIcon,
  Users,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  AdminCredentialRecord,
  AidApplication,
  AidFormConfig,
  AidStatus,
  AreaButton,
  CampaignEvent,
  CheckoutFormConfig,
  ContactFormConfig,
  ContactIssue,
  DEFAULT_MAIN_SITE_CONTENT,
  DEFAULT_NEWS_APPEARANCE_CONFIG,
  DEFAULT_SUBSCRIBE_FORM_CONFIG,
  DEFAULT_WEBSITE_FORMS_BUNDLE,
  DuvetContribution,
  DuvetOrder,
  DuvetProduct,
  EventTypeOption,
  GiftFormConfig,
  IssueStatus,
  KisiiNewsItem,
  MainSiteContentConfig,
  NewsAppearanceConfig,
  OrderStatus,
  PhoneSubscription,
  PollVote,
  SubscribeFormConfig,
  VillageOption,
  WebsiteFormsConfigBundle,
} from '../types';
import { AdminDeskModalType, AdminDeskModals } from './AdminDeskModals';
import { AdminSiteEditorTab, AdminSiteEditors } from './AdminSiteEditors';

export type AdminDashboardTab = Exclude<AdminDeskModalType, null> | AdminSiteEditorTab;

interface AdminWorkspaceProps {
  isSignedIn: boolean;
  isVerifiedAdmin: boolean;
  isCredentialAuthenticated: boolean;
  adminUsername: string | null;
  credentialRecord?: AdminCredentialRecord | null;
  userEmail: string | null;
  displayName?: string | null;
  events: CampaignEvent[];
  duvets: DuvetProduct[];
  areaButtons: AreaButton[];
  villages: VillageOption[];
  eventTypes: EventTypeOption[];
  subscribeFormConfig: SubscribeFormConfig;
  websiteForms?: WebsiteFormsConfigBundle;
  news: KisiiNewsItem[];
  newsAppearance: NewsAppearanceConfig;
  applications: AidApplication[];
  orders: DuvetOrder[];
  contributions: DuvetContribution[];
  subscriptions: PhoneSubscription[];
  issues: ContactIssue[];
  pollVotes: PollVote[];
  mainContent: MainSiteContentConfig;
  initialTab?: AdminDashboardTab;
  initialContentSubTab?: 'hero' | 'store' | 'story';
  onBackToSite: () => void;
  onGoToMemberAccount: () => void;
  onAdminCredentialSignIn: (username: string, password: string) => Promise<void>;
  onAdminGoogleSignIn: () => Promise<void>;
  onSaveAdminCredentials: (payload: {
    mode: 'custom' | 'reset_temp';
    username?: string;
    password?: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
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
  onUpdateIssueStatus: (
    issueId: string,
    status: IssueStatus,
    adminNote?: string,
  ) => Promise<void>;
  onSaveMainContent: (cfg: MainSiteContentConfig) => Promise<void>;
  onSaveDuvet: (duvet: DuvetProduct) => Promise<void>;
  onDeleteDuvet: (duvetId: string) => Promise<void>;
  onSaveEvent: (ev: CampaignEvent) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
  onSaveAreaButton: (btn: AreaButton) => Promise<void>;
  onDeleteAreaButton: (areaId: string) => Promise<void>;
  onSaveVillage: (village: VillageOption) => Promise<void>;
  onDeleteVillage: (villageId: string) => Promise<void>;
  onSaveEventType: (eventType: EventTypeOption) => Promise<void>;
  onDeleteEventType: (typeId: string) => Promise<void>;
  onSaveSubscribeFormConfig: (cfg: SubscribeFormConfig) => Promise<void>;
  onSaveWebsiteFormConfig: (
    cfg: AidFormConfig | GiftFormConfig | ContactFormConfig | CheckoutFormConfig,
  ) => Promise<void>;
  onSaveNews: (item: KisiiNewsItem) => Promise<void>;
  onDeleteNews: (newsId: string) => Promise<void>;
  onSaveNewsAppearance: (cfg: NewsAppearanceConfig) => Promise<void>;
}

export function AdminWorkspace({
  isSignedIn,
  isVerifiedAdmin,
  isCredentialAuthenticated,
  adminUsername,
  credentialRecord = null,
  userEmail,
  displayName,
  events,
  duvets,
  areaButtons,
  villages,
  eventTypes,
  subscribeFormConfig = DEFAULT_SUBSCRIBE_FORM_CONFIG,
  websiteForms = DEFAULT_WEBSITE_FORMS_BUNDLE,
  news,
  newsAppearance = DEFAULT_NEWS_APPEARANCE_CONFIG,
  applications,
  orders,
  contributions,
  subscriptions,
  issues,
  pollVotes,
  mainContent = DEFAULT_MAIN_SITE_CONTENT,
  initialTab = 'subscribers',
  initialContentSubTab = 'hero',
  onBackToSite,
  onGoToMemberAccount,
  onAdminCredentialSignIn,
  onAdminGoogleSignIn,
  onSaveAdminCredentials,
  onSignOut,
  onToggleSubscriptionStatus,
  onDeleteSubscription,
  onUpdateAidStatus,
  onUpdateOrderStatus,
  onUpdateIssueStatus,
  onSaveMainContent,
  onSaveDuvet,
  onDeleteDuvet,
  onSaveEvent,
  onDeleteEvent,
  onSaveAreaButton,
  onDeleteAreaButton,
  onSaveVillage,
  onDeleteVillage,
  onSaveEventType,
  onDeleteEventType,
  onSaveSubscribeFormConfig,
  onSaveWebsiteFormConfig,
  onSaveNews,
  onDeleteNews,
  onSaveNewsAppearance,
}: AdminWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<AdminDashboardTab>(initialTab);
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModeInfo, setAuthModeInfo] = useState<'any' | 'custom'>('any');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (isCredentialAuthenticated) return;
    let cancelled = false;
    fetch('/api/admin/auth-mode')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { usernameMode?: 'any' | 'custom' } | null) => {
        if (!cancelled && data?.usernameMode) {
          setAuthModeInfo(data.usernameMode);
        }
      })
      .catch(() => {
        // default to temporary mode message
      });
    return () => {
      cancelled = true;
    };
  }, [isCredentialAuthenticated]);

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanUser = usernameInput.trim();
    if (!cleanUser) {
      setAuthError('Please enter an administrator username.');
      return;
    }
    if (!passwordInput) {
      setAuthError('Please enter your administrator password or PIN.');
      return;
    }

    setSigningIn(true);
    try {
      await onAdminCredentialSignIn(cleanUser, passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Invalid administrator username or password/PIN.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleConnect = async () => {
    setAuthError(null);
    setLinkingGoogle(true);
    try {
      await onAdminGoogleSignIn();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Admin connection did not finish.');
    } finally {
      setLinkingGoogle(false);
    }
  };

  // Show Username + Password/PIN Sign-In screen whenever not authenticated via Footer Admin Access
  if (!isCredentialAuthenticated) {
    return (
      <section className="bg-neutral-50 text-neutral-950 py-14 lg:py-20 min-h-[78vh]">
        <div className="max-w-md mx-auto px-4">
          <div className="bg-white border border-neutral-200 rounded-2xl p-7 sm:p-8 space-y-5 shadow-sm">
            <div className="flex items-center gap-2.5 text-[#D91E2A]">
              <Shield className="w-6 h-6" aria-hidden="true" />
              <span className="font-display text-sm font-bold">Admin Access</span>
            </div>

            <div className="space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
                Sign In to Admin Dashboard
              </h1>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {authModeInfo === 'custom'
                  ? 'Enter your encrypted administrator username and password to continue.'
                  : 'Enter any administrator username and your PIN to access the Admin Dashboard.'}
              </p>
            </div>

            {isSignedIn && !isVerifiedAdmin && (
              <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span>Signed in as regular member ({userEmail}).</span>
                <button
                  type="button"
                  onClick={onGoToMemberAccount}
                  className="font-semibold underline text-amber-950 cursor-pointer shrink-0"
                >
                  Member Dashboard
                </button>
              </div>
            )}

            {authError && (
              <p
                role="alert"
                className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
              >
                {authError}
              </p>
            )}

            <form onSubmit={handleCredentialSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-login-username"
                  className="block text-xs font-semibold text-neutral-700"
                >
                  Username
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-login-username"
                    type="text"
                    autoComplete="username"
                    required
                    maxLength={60}
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="Enter username"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] border border-neutral-300 rounded-xl text-sm text-neutral-950 focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs font-semibold text-neutral-700"
                >
                  Password / PIN
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    maxLength={128}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter password or PIN"
                    className="w-full pl-10 pr-10 py-2.5 min-h-[44px] border border-neutral-300 rounded-xl text-sm text-neutral-950 focus:outline-none focus:border-[#D91E2A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={signingIn}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{signingIn ? 'Verifying...' : 'Sign In'}</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] border border-neutral-300 text-neutral-800 font-display text-sm font-semibold rounded-xl hover:bg-neutral-100 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    );
  }

  const adminTabs: Array<{
    id: AdminDashboardTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'subscribers', label: `Subscribers (${subscriptions.length})`, Icon: Users },
    { id: 'orders', label: `Orders & Delivery (${orders.length})`, Icon: Truck },
    {
      id: 'applications',
      label: `Applications & Approvals (${applications.length})`,
      Icon: ClipboardList,
    },
    { id: 'issues', label: `User Issues (${issues.length})`, Icon: Headphones },
    { id: 'siteContent', label: 'Edit Site Text', Icon: Pencil },
    { id: 'duvets', label: 'Duvet Edits & Addition', Icon: ShoppingBag },
    { id: 'events', label: 'Events Edit', Icon: CalendarDays },
    { id: 'forms', label: 'Form Edit', Icon: FileText },
    { id: 'villages', label: 'Village Add', Icon: MapPin },
    { id: 'newsEdit', label: 'Eduve News Edit', Icon: Newspaper },
    { id: 'security', label: 'Admin Security', Icon: KeyRound },
  ];

  const isSiteEditorTab =
    activeTab === 'duvets' ||
    activeTab === 'events' ||
    activeTab === 'forms' ||
    activeTab === 'villages' ||
    activeTab === 'newsEdit';

  const currentTabIndex = adminTabs.findIndex((t) => t.id === activeTab);
  const nextTabItem =
    currentTabIndex >= 0 && currentTabIndex < adminTabs.length - 1
      ? adminTabs[currentTabIndex + 1]
      : null;

  const scrollTabsBar = (dir: -1 | 1) => {
    tabsScrollRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  return (
    <section className="bg-neutral-50 text-neutral-950 py-10 lg:py-14 min-h-[82vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Clean Light Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
              Admin Dashboard
            </h1>
            <p className="text-sm text-neutral-600">
              Signed in as{' '}
              <span className="font-semibold text-neutral-900">
                {adminUsername || displayName || userEmail || 'Administrator'}
              </span>
              {isVerifiedAdmin && userEmail ? ` · Database connected (${userEmail})` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-900 font-display text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>View Website</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-neutral-950 hover:bg-[#D91E2A] text-white font-display text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Optional Google Admin Link Notice if Firestore Admin Auth isn't linked yet */}
        {!isVerifiedAdmin && (
          <div className="bg-white border border-amber-300 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-[#D91E2A] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="font-display text-sm font-bold text-neutral-950">
                  Connect Database Admin Account to Sync Live Records
                </h2>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {isSignedIn
                    ? `Currently signed into Google as ${userEmail}, which is not an authorized database admin. Connect your authorized administrator Google account to load Subscribers, Orders, Applications & save encrypted credentials to Firestore.`
                    : 'Connect your authorized administrator Google account once to load live Subscribers, Orders, Applications, Issues, and sync encrypted credentials to Firestore.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleConnect}
              disabled={linkingGoogle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white font-display text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{linkingGoogle ? 'Connecting...' : 'Connect Google Admin'}</span>
            </button>
          </div>
        )}

        {authError && (
          <p
            role="alert"
            className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
          >
            {authError}
          </p>
        )}

        {/* Clean Typography Tab Bar with Left/Right Arrows & Step-Next Button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollTabsBar(-1)}
            aria-label="Scroll tabs left"
            className="p-2.5 min-h-[44px] bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-700 hover:text-neutral-950 rounded-xl transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={tabsScrollRef}
            className="flex-1 flex items-center gap-1.5 p-1.5 bg-neutral-200/75 rounded-xl overflow-x-auto no-scrollbar touch-pan-x max-w-full"
          >
            {adminTabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] font-display text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === id
                    ? 'bg-neutral-950 text-white shadow-sm'
                    : 'text-neutral-700 hover:text-neutral-950 hover:bg-white/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              scrollTabsBar(1);
              if (nextTabItem) {
                setActiveTab(nextTabItem.id);
              }
            }}
            title={nextTabItem ? `Next: ${nextTabItem.label}` : 'Scroll tabs right'}
            aria-label={nextTabItem ? `Go to next section: ${nextTabItem.label}` : 'Scroll tabs right'}
            className="inline-flex items-center gap-1 px-3 py-2.5 min-h-[44px] bg-neutral-950 hover:bg-[#D91E2A] text-white font-display text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            {nextTabItem && <span className="hidden sm:inline">{nextTabItem.label}</span>}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Inline Admin Management Panels */}
        {isSiteEditorTab ? (
          <AdminSiteEditors
            activeTab={activeTab as AdminSiteEditorTab}
            duvets={duvets}
            events={events}
            areaButtons={areaButtons}
            villages={villages}
            eventTypes={eventTypes}
            subscribeFormConfig={subscribeFormConfig}
            websiteForms={websiteForms}
            mainContent={mainContent}
            news={news}
            newsAppearance={newsAppearance}
            onSaveDuvet={onSaveDuvet}
            onDeleteDuvet={onDeleteDuvet}
            onSaveEvent={onSaveEvent}
            onDeleteEvent={onDeleteEvent}
            onSaveAreaButton={onSaveAreaButton}
            onDeleteAreaButton={onDeleteAreaButton}
            onSaveVillage={onSaveVillage}
            onDeleteVillage={onDeleteVillage}
            onSaveEventType={onSaveEventType}
            onDeleteEventType={onDeleteEventType}
            onSaveSubscribeFormConfig={onSaveSubscribeFormConfig}
            onSaveWebsiteFormConfig={onSaveWebsiteFormConfig}
            onSaveMainContent={onSaveMainContent}
            onSaveNews={onSaveNews}
            onDeleteNews={onDeleteNews}
            onSaveNewsAppearance={onSaveNewsAppearance}
            onGoToNextTab={(next) => setActiveTab(next)}
          />
        ) : (
          <AdminDeskModals
            activeModal={activeTab as Exclude<AdminDeskModalType, null>}
            initialContentTab={initialContentSubTab}
            events={events}
            subscriptions={subscriptions}
            applications={applications}
            orders={orders}
            contributions={contributions}
            issues={issues}
            pollVotes={pollVotes}
            mainContent={mainContent}
            credentialRecord={credentialRecord}
            isDatabaseConnected={isVerifiedAdmin}
            onToggleSubscriptionStatus={onToggleSubscriptionStatus}
            onDeleteSubscription={onDeleteSubscription}
            onUpdateAidStatus={onUpdateAidStatus}
            onUpdateOrderStatus={onUpdateOrderStatus}
            onUpdateIssueStatus={onUpdateIssueStatus}
            onSaveMainContent={onSaveMainContent}
            onSaveAdminCredentials={onSaveAdminCredentials}
          />
        )}
      </div>
    </section>
  );
}
