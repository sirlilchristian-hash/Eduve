import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Gift,
  HeartHandshake,
  LogIn,
  LogOut,
  Minus,
  Package,
  PackageCheck,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useMemo, useState } from 'react';
import {
  AidApplication,
  CartItem,
  DuvetContribution,
  DuvetOrder,
  EVIDENCE_TYPE_LABELS,
  FIELD_LIMITS,
  PHONE_REGEX,
  PhoneSubscription,
  UserPrivateInfo,
  UserProfile,
  WARDS,
  getNeighbourDiscountPrice,
  normalizeKenyanPhone,
} from '../types';

interface LoginPageProps {
  isSignedIn: boolean;
  userEmail: string | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  subscriptions: PhoneSubscription[];
  orders: DuvetOrder[];
  applications: AidApplication[];
  contributions: DuvetContribution[];
  cart: CartItem[];
  hasNeighbourGiftReward: boolean;
  myIssuesCount?: number;
  villages?: string[];
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (payload: {
    displayName: string;
    ward: string;
    phoneNumber?: string;
    defaultAddress?: string;
  }) => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onUpdateCartQty: (productId: string, delta: number) => void;
  onRemoveCartItem: (productId: string) => void;
  onOpenCart: () => void;
}

type MemberTab = 'overview' | 'orders' | 'gifts' | 'cart' | 'aid';

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  const maybe = val as { toMillis?: () => number; seconds?: number };
  if (typeof maybe.toMillis === 'function') return maybe.toMillis();
  if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  return 0;
}

function formatRecordDate(val: unknown): string {
  const ms = toMillis(val);
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAidStatus(status: AidApplication['status']): string {
  switch (status) {
    case 'approved':
      return 'Confirmed & Approved';
    case 'dispatched':
      return 'Given & Delivered';
    case 'declined':
      return 'Declined';
    default:
      return 'Pending Approval';
  }
}

export function LoginPage({
  isSignedIn,
  userEmail,
  profile,
  privateInfo,
  subscriptions,
  orders,
  applications,
  contributions,
  cart,
  hasNeighbourGiftReward,
  myIssuesCount = 0,
  villages,
  onGoogleSignIn,
  onSignOut,
  onSaveProfile,
  onCancelOrder,
  onUpdateCartQty,
  onRemoveCartItem,
  onOpenCart,
}: LoginPageProps) {
  const villageOptions = villages && villages.length > 0 ? villages : [...WARDS];
  const [memberTab, setMemberTab] = useState<MemberTab>('overview');
  const [orderSortAsc, setOrderSortAsc] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [ward, setWard] = useState(profile?.ward || villageOptions[0]);
  const [phoneInput, setPhoneInput] = useState(privateInfo?.phoneNumber || '');
  const [addressInput, setAddressInput] = useState(privateInfo?.defaultAddress || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      const diff = toMillis(b.createdAt) - toMillis(a.createdAt);
      return orderSortAsc ? -diff : diff;
    });
  }, [orders, orderSortAsc]);

  const sortedGifts = useMemo(() => {
    return [...contributions].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }, [contributions]);

  const sortedApplications = useMemo(() => {
    return [...applications].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }, [applications]);

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotalKes = cart.reduce(
    (sum, item) =>
      sum + getNeighbourDiscountPrice(item.product.priceKes, hasNeighbourGiftReward) * item.quantity,
    0,
  );

  const totalGivenDuvets = contributions.reduce((sum, c) => sum + c.quantity, 0);
  const totalAppliedFreeDuvets = applications.reduce(
    (sum, a) => sum + a.duvetQuantityRequested,
    0,
  );

  const confirmedFreeDuvets = applications
    .filter((a) => a.status === 'approved')
    .reduce((sum, a) => sum + a.duvetQuantityRequested, 0);
  const confirmedOrderedDuvets = orders
    .filter((o) => o.status === 'confirmed' || o.status === 'dispatched')
    .reduce((sum, o) => sum + o.itemCount, 0);
  const totalConfirmedDuvets = confirmedFreeDuvets + confirmedOrderedDuvets;

  const deliveredFreeDuvets = applications
    .filter((a) => a.status === 'dispatched')
    .reduce((sum, a) => sum + a.duvetQuantityRequested, 0);
  const deliveredOrderedDuvets = orders
    .filter((o) => o.status === 'delivered')
    .reduce((sum, o) => sum + o.itemCount, 0);
  const totalDeliveredDuvets = deliveredFreeDuvets + deliveredOrderedDuvets;

  const handleSignInClick = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in could not finish.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    setAuthError(null);

    const cleanName = (displayName || profile?.displayName || '').trim();
    const cleanPhone = phoneInput.trim() ? normalizeKenyanPhone(phoneInput) : undefined;
    if (cleanName.length < 1 || cleanName.length > FIELD_LIMITS.displayNameMax) {
      setAuthError('Please enter your name (1–100 characters).');
      return;
    }
    if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
      setAuthError('Please enter a valid phone number (for example 0712345678).');
      return;
    }

    setSavingProfile(true);
    try {
      await onSaveProfile({
        displayName: cleanName,
        ward,
        phoneNumber: cleanPhone,
        defaultAddress: addressInput.trim() || undefined,
      });
      setProfileNotice('Your details have been saved.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not save your details.');
    } finally {
      setSavingProfile(false);
    }
  };

  // =========================================================================
  // LOGGED OUT VISITOR SIGN-IN VIEW (Always signs in as a normal user)
  // =========================================================================
  if (!isSignedIn) {
    return (
      <section className="bg-neutral-950 text-white py-16 lg:py-24 min-h-[78vh] flex items-center">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-neutral-800 shadow-2xl"
          >
            <div className="lg:col-span-6 bg-[#D91E2A] text-white p-8 sm:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
              <div className="relative z-10 space-y-4">
                <p className="font-display text-xs font-semibold uppercase tracking-widest text-red-100">
                  eduve Member Account
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight [text-wrap:balance]">
                  One account for event texts, duvet orders, gifts, and family help.
                </h1>
                <p className="text-sm text-red-50 leading-relaxed">
                  Join Hon. Anthony Ndege Machoka — Bokimonge Ward 2027 MCA Aspirant — in bringing
                  warmth, honesty, and practical care to homes across Bokimonge and nearby Kisii
                  wards. Born of a grassroots promise to stand with elders, widows, and young
                  families, your account lets you track orders by date, neighbour gifts, cart items,
                  and free duvet applications.
                </p>
              </div>

              <div className="relative z-10 space-y-3 border-t border-red-400/40 pt-6 text-xs text-red-50">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Save and check your SMS and WhatsApp event reminders</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Track your duvet orders by date and saved cart items</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>See confirmed, given, and delivered duvets on your applications</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white text-neutral-950 p-8 sm:p-10 flex flex-col justify-center gap-6">
              <div className="space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
                  Sign in to Your Account
                </h2>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Sign in quickly with your Google account. Your phone number, orders, and family
                  applications stay private to your member dashboard.
                </p>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
                >
                  {authError}
                </p>
              )}

              <button
                type="button"
                onClick={handleSignInClick}
                disabled={signingIn}
                className="w-full py-3.5 px-5 min-h-[48px] bg-neutral-950 hover:bg-[#D91E2A] disabled:opacity-60 text-white font-display text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-3 cursor-pointer"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing you in...' : 'Continue with Google'}</span>
              </button>

              <p className="text-xs text-neutral-500 leading-relaxed">
                Signing in lets you save phone reminders, buy or gift duvets, and send proof
                for families needing help.
              </p>
            </div>
          </motion.div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // LOGGED IN NORMAL USER DASHBOARD (Zero Admin Controls or Live Site Editing)
  // =========================================================================
  const memberTabs: Array<{
    id: MemberTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Overview & Profile', Icon: UserCheck },
    { id: 'orders', label: `Orders by Date (${orders.length})`, Icon: Package },
    { id: 'gifts', label: `My Gifts (${contributions.length})`, Icon: Gift },
    { id: 'cart', label: `Cart Items (${cartItemCount})`, Icon: ShoppingBag },
    { id: 'aid', label: `Free Duvets & Applications (${applications.length})`, Icon: HeartHandshake },
  ];

  return (
    <section className="bg-neutral-50 text-neutral-950 py-10 lg:py-14 min-h-[78vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Clean Member Header with User Name & Comprehensive Duvet Summary */}
        <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Community Member</span>
                <span className="text-neutral-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-neutral-600 font-medium">
                  {profile?.ward || villageOptions[0]}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
                {profile?.displayName || userEmail}
              </h1>
              <p className="text-sm text-neutral-500">
                {userEmail}
                {myIssuesCount > 0 ? ` · ${myIssuesCount} support inquiry sent` : ''}
                {' · '}Hon. Anthony Ndege Machoka — Bokimonge Ward 2027 MCA Aspirant
              </p>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-neutral-950 hover:bg-[#D91E2A] text-white font-display text-sm font-semibold rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Member Summary Strip: Cart, Orders, Gifts, Applied Free Duvets, Confirmed, Delivered */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setMemberTab('cart')}
              className="text-left rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3.5 py-3 transition-colors cursor-pointer"
            >
              <p className="text-xs text-neutral-500">Cart Items</p>
              <p className="font-display text-xl font-extrabold text-neutral-950 mt-0.5 tabular-nums">
                {cartItemCount}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMemberTab('orders')}
              className="text-left rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3.5 py-3 transition-colors cursor-pointer"
            >
              <p className="text-xs text-neutral-500">My Orders</p>
              <p className="font-display text-xl font-extrabold text-neutral-950 mt-0.5 tabular-nums">
                {orders.length}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMemberTab('gifts')}
              className="text-left rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3.5 py-3 transition-colors cursor-pointer"
            >
              <p className="text-xs text-neutral-500">Duvets Given</p>
              <p className="font-display text-xl font-extrabold text-[#D91E2A] mt-0.5 tabular-nums">
                {totalGivenDuvets}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMemberTab('aid')}
              className="text-left rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3.5 py-3 transition-colors cursor-pointer"
            >
              <p className="text-xs text-neutral-500">Applied Free</p>
              <p className="font-display text-xl font-extrabold text-neutral-950 mt-0.5 tabular-nums">
                {totalAppliedFreeDuvets}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMemberTab('aid')}
              className="text-left rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3.5 py-3 transition-colors cursor-pointer"
            >
              <p className="text-xs text-neutral-500">Confirmed Duvets</p>
              <p className="font-display text-xl font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                {totalConfirmedDuvets}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMemberTab('aid')}
              className="text-left rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3.5 py-3 transition-colors cursor-pointer"
            >
              <p className="text-xs text-neutral-500">Delivered Duvets</p>
              <p className="font-display text-xl font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                {totalDeliveredDuvets}
              </p>
            </button>
          </div>
        </div>

        {/* Member Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 bg-neutral-200/75 rounded-xl overflow-x-auto no-scrollbar touch-pan-x max-w-full">
          {memberTabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMemberTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] font-display text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                memberTab === id
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'text-neutral-700 hover:text-neutral-950 hover:bg-white/60'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW, PROFILE, CART PREVIEW & REMINDERS */}
        {memberTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleProfileSubmit}
              className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold">Your Profile & Area</h2>
              </div>

              <div>
                <label
                  htmlFor="prof-name"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  Your Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.displayNameMax}
                  value={displayName || profile?.displayName || ''}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[42px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="prof-ward"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  Your Area / Ward
                </label>
                <select
                  id="prof-ward"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[42px] border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  {villageOptions.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="prof-phone"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  maxLength={16}
                  value={phoneInput || privateInfo?.phoneNumber || ''}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="0712345678"
                  className="w-full px-3.5 py-2.5 min-h-[42px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="prof-addr"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  Default Delivery Landmark
                </label>
                <input
                  id="prof-addr"
                  type="text"
                  maxLength={FIELD_LIMITS.addressMax}
                  value={addressInput || privateInfo?.defaultAddress || ''}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Optional estate or market pickup point"
                  className="w-full px-3.5 py-2.5 min-h-[42px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              {authError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}
              {profileNotice && (
                <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{profileNotice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 min-h-[42px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-sm font-semibold rounded-lg cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save My Details'}
              </button>
            </form>

            <div className="lg:col-span-6 space-y-6">
              {/* Saved Cart Items Preview */}
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold">Your Cart Items ({cartItemCount})</h2>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={onOpenCart}
                      className="text-xs font-semibold text-[#D91E2A] hover:underline cursor-pointer"
                    >
                      Open Bag & Checkout
                    </button>
                  )}
                </div>
                {cart.length === 0 ? (
                  <p className="text-sm text-neutral-600">
                    Your cart is currently empty. Visit the Duvet Store to add duvets to your bag.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {cart.map((item) => {
                      const unitKes = getNeighbourDiscountPrice(
                        item.product.priceKes,
                        hasNeighbourGiftReward,
                      );
                      return (
                        <div
                          key={item.product.id}
                          className="border border-neutral-200 rounded-xl p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-display font-bold text-sm text-neutral-950 truncate">
                              {item.product.name}
                            </p>
                            <p className="text-xs text-neutral-600">
                              {item.quantity} × KES {unitKes.toLocaleString()}
                            </p>
                          </div>
                          <span className="font-display text-sm font-bold text-neutral-950 shrink-0 tabular-nums">
                            KES {(unitKes * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                    <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-sm font-bold">
                      <span>Cart Subtotal</span>
                      <span className="text-[#D91E2A] tabular-nums">
                        KES {cartSubtotalKes.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Saved Phone Reminders */}
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold">Saved Phone Reminders</h2>
                {subscriptions.length === 0 ? (
                  <p className="text-sm text-neutral-600">
                    No phone numbers saved yet. Visit the Events section to register your number
                    for text reminders.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {subscriptions.map((sub) => (
                      <div
                        key={sub.id}
                        className="border border-neutral-200 rounded-xl p-4 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-neutral-950">
                            {sub.phoneNumber}
                          </p>
                          <p className="text-xs text-neutral-600">
                            {sub.ward} · {sub.channel.toUpperCase()} · {sub.eventIds.length} events
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                            sub.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {sub.status === 'active' ? 'Active' : 'Paused'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS ACCORDING TO DATE */}
        {memberTab === 'orders' && (
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">Your Duvet Orders by Date</h2>
                <p className="text-xs text-neutral-600">
                  Track confirmed, out-for-delivery, and delivered duvets ordered with your account.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setOrderSortAsc(false)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    !orderSortAsc ? 'bg-neutral-950 text-white' : 'text-neutral-700'
                  }`}
                >
                  Newest First
                </button>
                <button
                  type="button"
                  onClick={() => setOrderSortAsc(true)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    orderSortAsc ? 'bg-neutral-950 text-white' : 'text-neutral-700'
                  }`}
                >
                  Oldest First
                </button>
              </div>
            </div>

            {sortedOrders.length === 0 ? (
              <p className="text-sm text-neutral-600">You have not ordered any duvets yet.</p>
            ) : (
              <div className="space-y-4">
                {sortedOrders.map((ord) => {
                  const steps: Array<{ key: string; label: string }> = [
                    { key: 'pending', label: 'Order Placed' },
                    { key: 'confirmed', label: 'Confirmed' },
                    { key: 'dispatched', label: 'Out for Delivery' },
                    { key: 'delivered', label: 'Delivered' },
                  ];
                  const activeIdx = steps.findIndex((s) => s.key === ord.status);

                  return (
                    <div
                      key={ord.id}
                      className="border border-neutral-200 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                            <span className="inline-flex items-center gap-1 font-semibold text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded">
                              <Calendar className="w-3 h-3 text-[#D91E2A]" aria-hidden="true" />
                              {formatRecordDate(ord.createdAt)}
                            </span>
                            <span className="font-display font-bold text-neutral-950">
                              Order #{ord.orderNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#D91E2A]">
                              {ord.status === 'dispatched'
                                ? 'Out for Delivery'
                                : ord.status === 'delivered'
                                  ? 'Delivered'
                                  : ord.status === 'confirmed'
                                    ? 'Confirmed'
                                    : ord.status === 'cancelled'
                                      ? 'Cancelled'
                                      : 'Pending'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {ord.paymentMethod === 'mpesa' ? 'M-Pesa' : 'Pay on Delivery'}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-neutral-900">
                            {ord.itemSummary}
                          </p>
                          <p className="text-xs text-neutral-600">
                            Deliver to {ord.deliveryWard} ({ord.deliveryAddress}) ·{' '}
                            {ord.phoneNumber}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-display text-base font-bold tabular-nums">
                            KES {ord.totalKes.toLocaleString()}
                          </span>
                          {ord.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => onCancelOrder(ord.id)}
                              className="px-3 py-1.5 min-h-[36px] text-xs font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>

                      {ord.status === 'cancelled' ? (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                          This order was cancelled.
                        </p>
                      ) : (
                        <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-3 space-y-2.5">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {steps.map((step, idx) => {
                              const done = activeIdx >= idx;
                              return (
                                <div
                                  key={step.key}
                                  className={`px-2.5 py-2 rounded-md border text-xs font-semibold flex items-center gap-1.5 ${
                                    done
                                      ? 'bg-neutral-950 border-neutral-950 text-white'
                                      : 'bg-white border-neutral-200 text-neutral-400'
                                  }`}
                                >
                                  <span>{idx + 1}.</span>
                                  <span>{step.label}</span>
                                </div>
                              );
                            })}
                          </div>
                          {(ord.deliveryRider || ord.deliveryNote) && (
                            <div className="flex items-start gap-2 text-xs text-neutral-700 pt-1">
                              <Truck
                                className="w-4 h-4 text-[#D91E2A] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <div>
                                {ord.deliveryRider && (
                                  <p className="font-semibold text-neutral-950">
                                    Rider / Courier: {ord.deliveryRider}
                                  </p>
                                )}
                                {ord.deliveryNote && <p>{ord.deliveryNote}</p>}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HIS GIFTS (NEIGHBOUR CONTRIBUTIONS) */}
        {memberTab === 'gifts' && (
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">
                  Your Neighbour Gifts ({totalGivenDuvets} Duvet{totalGivenDuvets === 1 ? '' : 's'}{' '}
                  Given)
                </h2>
                <p className="text-xs text-neutral-600">
                  Duvets you have gifted to families and neighbours in need.
                </p>
              </div>
              {hasNeighbourGiftReward && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>1/4-Off Duvet Store Reward Unlocked</span>
                </span>
              )}
            </div>

            {sortedGifts.length === 0 ? (
              <p className="text-sm text-neutral-600">
                You have not gifted any duvets to a neighbour yet. Visit the Duvet Store and click
                Gift Neighbour to donate warmth and unlock 1/4 off your own purchase.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedGifts.map((gift) => (
                  <div
                    key={gift.id}
                    className="border border-neutral-200 rounded-xl p-4 flex items-start justify-between gap-3 bg-neutral-50/70"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1 font-semibold text-neutral-700 bg-white border border-neutral-200 px-2 py-0.5 rounded">
                          <Calendar className="w-3 h-3 text-[#D91E2A]" aria-hidden="true" />
                          {formatRecordDate(gift.createdAt)}
                        </span>
                        <span className="font-semibold text-emerald-700">
                          +{gift.quantity} Gifted
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-neutral-950">
                        {gift.duvetName}
                      </h3>
                      <p className="text-xs text-neutral-600">
                        Ward: {gift.ward} · Contact: {gift.donorPhone}
                      </p>
                      {gift.message && (
                        <p className="text-xs text-neutral-700 italic">“{gift.message}”</p>
                      )}
                    </div>
                    {gift.imageUrl && (
                      <img
                        src={gift.imageUrl}
                        alt={gift.duvetName}
                        referrerPolicy="no-referrer"
                        className="w-16 h-14 object-cover rounded-lg border border-neutral-200 shrink-0"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: HIS CART ITEMS */}
        {memberTab === 'cart' && (
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">
                  Your Cart Items ({cartItemCount})
                </h2>
                <p className="text-xs text-neutral-600">
                  Review duvets saved in your bag or adjust quantities before placing an order.
                </p>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-sm font-semibold rounded-lg cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Proceed to Checkout</span>
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="text-sm text-neutral-600">
                Your shopping bag has no items right now.
              </p>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => {
                  const discountedUnit = getNeighbourDiscountPrice(
                    item.product.priceKes,
                    hasNeighbourGiftReward,
                  );
                  const hasDiscount =
                    hasNeighbourGiftReward && discountedUnit < item.product.priceKes;

                  return (
                    <div
                      key={item.product.id}
                      className="border border-neutral-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <h3 className="font-display font-bold text-base text-neutral-950">
                          {item.product.name}
                        </h3>
                        <p className="text-xs text-neutral-600">
                          {item.product.sizeLabel} · {item.product.togRating}
                        </p>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#D91E2A]">
                            KES {discountedUnit.toLocaleString()} each
                          </span>
                          {hasDiscount && (
                            <span className="line-through text-neutral-400">
                              KES {item.product.priceKes.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4">
                        <div className="inline-flex items-center border border-neutral-300 rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.product.id, -1)}
                            aria-label={`Decrease quantity for ${item.product.name}`}
                            className="p-2 min-w-[36px] min-h-[36px] hover:bg-neutral-100 cursor-pointer flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-sm font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.product.id, 1)}
                            aria-label={`Increase quantity for ${item.product.name}`}
                            className="p-2 min-w-[36px] min-h-[36px] hover:bg-neutral-100 cursor-pointer flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-display font-bold text-sm tabular-nums min-w-[88px] text-right">
                          KES {(discountedUnit * item.quantity).toLocaleString()}
                        </span>

                        <button
                          type="button"
                          onClick={() => onRemoveCartItem(item.product.id)}
                          aria-label={`Remove ${item.product.name} from cart`}
                          className="p-2 text-neutral-400 hover:text-red-700 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 flex items-center justify-between">
                  <span className="text-sm font-semibold text-neutral-700">
                    Total in Bag ({cartItemCount} item{cartItemCount === 1 ? '' : 's'})
                  </span>
                  <span className="font-display text-lg font-extrabold text-neutral-950 tabular-nums">
                    KES {cartSubtotalKes.toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: HIS APPLIED FREE DUVETS, CONFIRMED, GIVEN, DELIVERED & APPLICATIONS */}
        {memberTab === 'aid' && (
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold">
                Free Duvets & Family Applications
              </h2>
              <p className="text-xs text-neutral-600">
                Track all free duvets you applied for, confirmed approvals, given gifts, and
                delivered duvets.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1">
                <p className="text-xs font-semibold text-neutral-600">Applied Free Duvets</p>
                <p className="font-display text-2xl font-extrabold text-neutral-950 tabular-nums">
                  {totalAppliedFreeDuvets}
                </p>
                <p className="text-xs text-neutral-500">
                  Across {applications.length} application{applications.length === 1 ? '' : 's'}
                </p>
              </div>
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                  <span>Confirmed Duvets</span>
                  <PackageCheck className="w-4 h-4" aria-hidden="true" />
                </div>
                <p className="font-display text-2xl font-extrabold text-emerald-900 tabular-nums">
                  {totalConfirmedDuvets}
                </p>
                <p className="text-xs text-emerald-800/80">
                  {confirmedFreeDuvets} approved free · {confirmedOrderedDuvets} confirmed orders
                </p>
              </div>
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                  <span>Given & Delivered Duvets</span>
                  <Truck className="w-4 h-4" aria-hidden="true" />
                </div>
                <p className="font-display text-2xl font-extrabold text-emerald-900 tabular-nums">
                  {totalDeliveredDuvets + totalGivenDuvets}
                </p>
                <p className="text-xs text-emerald-800/80">
                  {totalDeliveredDuvets} delivered · {totalGivenDuvets} gifted by you
                </p>
              </div>
            </div>

            {sortedApplications.length === 0 ? (
              <p className="text-sm text-neutral-600">
                You have not sent any free duvet requests yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedApplications.map((app) => (
                  <div
                    key={app.id}
                    className="border border-neutral-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
                          <Calendar className="w-3 h-3 text-[#D91E2A]" aria-hidden="true" />
                          <span>{formatRecordDate(app.createdAt)}</span>
                        </div>
                        <h3 className="font-display font-bold text-base">{app.familyHeadName}</h3>
                        <p className="text-xs text-neutral-600">
                          {app.ward} · {app.villageOrEstate} · {app.householdSize} people ·{' '}
                          <span className="font-semibold text-neutral-900">
                            {app.duvetQuantityRequested} free duvet
                            {app.duvetQuantityRequested > 1 ? 's' : ''} applied
                          </span>
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md shrink-0 ${
                          app.status === 'approved' || app.status === 'dispatched'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : app.status === 'declined'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-neutral-100 text-neutral-800 border border-neutral-200'
                        }`}
                      >
                        {formatAidStatus(app.status)}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-700 leading-relaxed">
                      {app.situationSummary}
                    </p>
                    <div className="flex items-center gap-3 pt-2 border-t border-neutral-100">
                      <img
                        src={app.evidenceUrl}
                        alt={app.evidenceCaption}
                        referrerPolicy="no-referrer"
                        className="w-16 h-12 object-cover rounded-md border border-neutral-200 shrink-0"
                      />
                      <div className="text-xs text-neutral-600 min-w-0">
                        <p className="font-semibold text-neutral-900">
                          {EVIDENCE_TYPE_LABELS[app.evidenceDocumentType]}
                        </p>
                        <p className="truncate">{app.evidenceCaption}</p>
                      </div>
                    </div>
                    {app.approvalSentNote && (
                      <p className="text-xs bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-emerald-900 font-medium">
                        Official Message: {app.approvalSentNote}
                      </p>
                    )}
                    {app.reviewNote && (
                      <p className="text-xs bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-neutral-800">
                        Team Note: {app.reviewNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
