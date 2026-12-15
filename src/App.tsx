import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CalendarDays,
  Headphones,
  Newspaper,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AboutUsSection } from './components/AboutUsSection';
import { AdminDashboardTab, AdminWorkspace } from './components/AdminWorkspace';
import { AidApplicationSection } from './components/AidApplicationSection';
import { CartDrawer } from './components/CartDrawer';
import { ContactUsSection } from './components/ContactUsSection';
import { DuvetStoreSection } from './components/DuvetStoreSection';
import { EventsSection } from './components/EventsSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { KisiiNewsSection } from './components/KisiiNewsSection';
import { LoginPage } from './components/LoginPage';
import { Navbar } from './components/Navbar';
import { WelcomePopups } from './components/WelcomePopups';
import {
  DUVET_CATALOG,
  INITIAL_AREA_BUTTONS,
  INITIAL_EVENTS,
  INITIAL_EVENT_TYPES,
  INITIAL_KISII_NEWS,
  INITIAL_VILLAGES,
} from './data/seedData';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
import {
  AdminCredentialRecord,
  AidApplication,
  AidFormConfig,
  AidStatus,
  AppSection,
  AreaButton,
  CampaignEvent,
  CartItem,
  CheckoutFormConfig,
  ContactFormConfig,
  ContactIssue,
  DEFAULT_AID_FORM_CONFIG,
  DEFAULT_CHECKOUT_FORM_CONFIG,
  DEFAULT_CONTACT_FORM_CONFIG,
  DEFAULT_GIFT_FORM_CONFIG,
  DEFAULT_MAIN_SITE_CONTENT,
  DEFAULT_NEWS_APPEARANCE_CONFIG,
  DEFAULT_SUBSCRIBE_FORM_CONFIG,
  DEFAULT_WEBSITE_FORMS_BUNDLE,
  DuvetCategory,
  DuvetContribution,
  DuvetOrder,
  DuvetProduct,
  EventTypeOption,
  EvidenceDocumentType,
  GiftFormConfig,
  IssueCategory,
  IssueStatus,
  KisiiNewsItem,
  MainSiteContentConfig,
  NewsAppearanceConfig,
  OrderStatus,
  PhoneSubscription,
  PollVote,
  SiteNotification,
  SiteNotificationKind,
  SubscribeFormConfig,
  UserPrivateInfo,
  UserProfile,
  VillageOption,
  VulnerabilityCategory,
  WARDS,
  WebsiteFormsConfigBundle,
  getNeighbourDiscountPrice,
  parseEventTargetMs,
} from './types';

function makeSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now()}${Math.floor(Math.random() * 10000)}`;
  return `${prefix}-${randomPart}`;
}

function getTimestampMillis(val: unknown): number {
  return (val as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
}

function sortByNewest<T extends { createdAt?: unknown }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
}

const ADMIN_SESSION_STORAGE_KEY = 'eduve_admin_portal_active';

export default function App() {
  const [activeView, setActiveView] = useState<AppSection>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [adminPortalActive, setAdminPortalActive] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [adminBearerToken, setAdminBearerToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [adminCredentialRecord, setAdminCredentialRecord] =
    useState<AdminCredentialRecord | null>(null);
  const pendingAdminLoginRef = useRef(false);
  const isAdmin = isVerifiedAdmin && adminPortalActive && Boolean(adminBearerToken);

  // Live Firestore Events, Area Buttons, Villages, Event Types, Form Config, Duvets & Eduve News merged cleanly with defaults
  const [firestoreEvents, setFirestoreEvents] = useState<CampaignEvent[]>([]);
  const [deletedEventIds, setDeletedEventIds] = useState<Record<string, boolean>>({});
  const [firestoreAreaButtons, setFirestoreAreaButtons] = useState<AreaButton[]>([]);
  const [firestoreVillages, setFirestoreVillages] = useState<VillageOption[]>([]);
  const [firestoreEventTypes, setFirestoreEventTypes] = useState<EventTypeOption[]>([]);
  const [subscribeFormConfig, setSubscribeFormConfig] = useState<SubscribeFormConfig>(
    DEFAULT_SUBSCRIBE_FORM_CONFIG,
  );
  const [websiteForms, setWebsiteForms] = useState<WebsiteFormsConfigBundle>(
    DEFAULT_WEBSITE_FORMS_BUNDLE,
  );
  const [mainContent, setMainContent] = useState<MainSiteContentConfig>(DEFAULT_MAIN_SITE_CONTENT);
  const [newsAppearance, setNewsAppearance] = useState<NewsAppearanceConfig>(
    DEFAULT_NEWS_APPEARANCE_CONFIG,
  );
  const [adminAccountTab, setAdminAccountTab] = useState<AdminDashboardTab>('subscribers');
  const [adminContentTab, setAdminContentTab] = useState<'hero' | 'store' | 'story'>('hero');
  const [firestoreDuvets, setFirestoreDuvets] = useState<DuvetProduct[]>([]);
  const [deletedDuvetIds, setDeletedDuvetIds] = useState<Record<string, boolean>>({});
  const [firestoreNews, setFirestoreNews] = useState<KisiiNewsItem[]>([]);
  const [deletedNewsIds, setDeletedNewsIds] = useState<Record<string, boolean>>({});

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [subscriptions, setSubscriptions] = useState<PhoneSubscription[]>([]);
  const [orders, setOrders] = useState<DuvetOrder[]>([]);
  const [applications, setApplications] = useState<AidApplication[]>([]);
  const [contributions, setContributions] = useState<DuvetContribution[]>([]);
  const [contactIssues, setContactIssues] = useState<ContactIssue[]>([]);
  const [localGiftRewardUid, setLocalGiftRewardUid] = useState<string | null>(null);

  const [adminApplications, setAdminApplications] = useState<AidApplication[]>([]);
  const [adminOrders, setAdminOrders] = useState<DuvetOrder[]>([]);
  const [adminContributions, setAdminContributions] = useState<DuvetContribution[]>([]);
  const [adminSubscriptions, setAdminSubscriptions] = useState<PhoneSubscription[]>([]);
  const [adminContactIssues, setAdminContactIssues] = useState<ContactIssue[]>([]);
  const [adminPollVotes, setAdminPollVotes] = useState<PollVote[]>([]);
  const [siteNotifications, setSiteNotifications] = useState<SiteNotification[]>([]);

  const logSiteNotification = async (
    actorUid: string,
    kind: SiteNotificationKind,
    message: string,
  ) => {
    const cleanMsg = message.trim().slice(0, 220);
    if (cleanMsg.length < 4) return;
    const notifId = makeSafeId('ntf');
    try {
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        actorUid,
        kind,
        message: cleanMsg,
        createdAt: serverTimestamp(),
      });
    } catch {
      // keep main action resilient if notification logging fails
    }
  };

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('eduve_bag_v1');
      if (saved) return JSON.parse(saved) as CartItem[];
    } catch {
      // ignore storage failure
    }
    return [];
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [welcomePopupsDone, setWelcomePopupsDone] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('eduve_bag_v1', JSON.stringify(cart));
    } catch {
      // ignore storage failure
    }
  }, [cart]);

  // Public real-time listeners for Events & Duvets so Admin edits update all visitors immediately
  useEffect(() => {
    const unsubEvents = onSnapshot(
      query(collection(db, 'events'), limit(40)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CampaignEvent, 'id'>),
        }));
        setFirestoreEvents(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'events'),
    );

    const unsubDuvets = onSnapshot(
      query(collection(db, 'duvets'), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data() as Omit<
            DuvetProduct,
            'id' | 'swatchColors' | 'fabricNote' | 'communityMatch'
          > &
            Partial<Pick<DuvetProduct, 'swatchColors' | 'fabricNote' | 'communityMatch'>>;
          return {
            id: d.id,
            ...raw,
            swatchColors: raw.swatchColors ?? (['#B91C1C', '#18181B'] as [string, string]),
            fabricNote: raw.fabricNote ?? 'Soft breathable cover · Durable stitching',
            communityMatch: raw.communityMatch ?? false,
          };
        });
        setFirestoreDuvets(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'duvets'),
    );

    const unsubNews = onSnapshot(
      query(collection(db, 'news'), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<KisiiNewsItem, 'id'>),
        }));
        setFirestoreNews(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'news'),
    );

    const unsubAreaButtons = onSnapshot(
      query(collection(db, 'areaButtons'), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AreaButton, 'id'>),
        }));
        setFirestoreAreaButtons(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'areaButtons'),
    );

    const unsubVillages = onSnapshot(
      query(collection(db, 'villages'), limit(60)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<VillageOption, 'id'>),
        }));
        setFirestoreVillages(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'villages'),
    );

    const unsubEventTypes = onSnapshot(
      query(collection(db, 'eventTypes'), limit(40)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EventTypeOption, 'id'>),
        }));
        setFirestoreEventTypes(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'eventTypes'),
    );

    const unsubFormConfig = onSnapshot(
      doc(db, 'siteSettings', 'subscribeForm'),
      (snap) => {
        if (snap.exists()) {
          setSubscribeFormConfig({
            ...DEFAULT_SUBSCRIBE_FORM_CONFIG,
            ...(snap.data() as Partial<SubscribeFormConfig>),
            id: snap.id,
          });
        } else {
          setSubscribeFormConfig(DEFAULT_SUBSCRIBE_FORM_CONFIG);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'siteSettings/subscribeForm'),
    );

    const unsubMainContent = onSnapshot(
      doc(db, 'siteContent', 'mainContent'),
      (snap) => {
        if (snap.exists()) {
          const raw = snap.data() as Partial<MainSiteContentConfig>;
          const hasLegacyLeader = (val?: string) =>
            typeof val === 'string' && /samuel\s+nyang/i.test(val);
          setMainContent({
            ...DEFAULT_MAIN_SITE_CONTENT,
            ...raw,
            heroLeader: hasLegacyLeader(raw.heroLeader)
              ? DEFAULT_MAIN_SITE_CONTENT.heroLeader
              : raw.heroLeader || DEFAULT_MAIN_SITE_CONTENT.heroLeader,
            heroRegion:
              raw.heroRegion === 'Kisii & Nearby Wards'
                ? DEFAULT_MAIN_SITE_CONTENT.heroRegion
                : raw.heroRegion || DEFAULT_MAIN_SITE_CONTENT.heroRegion,
            storyEyebrow:
              raw.storyEyebrow === 'Our Story'
                ? DEFAULT_MAIN_SITE_CONTENT.storyEyebrow
                : raw.storyEyebrow || DEFAULT_MAIN_SITE_CONTENT.storyEyebrow,
            storyTitle: hasLegacyLeader(raw.storyTitle)
              ? DEFAULT_MAIN_SITE_CONTENT.storyTitle
              : raw.storyTitle || DEFAULT_MAIN_SITE_CONTENT.storyTitle,
            storyBody: hasLegacyLeader(raw.storyBody)
              ? DEFAULT_MAIN_SITE_CONTENT.storyBody
              : raw.storyBody || DEFAULT_MAIN_SITE_CONTENT.storyBody,
            id: snap.id,
          });
        } else {
          setMainContent(DEFAULT_MAIN_SITE_CONTENT);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'siteContent/mainContent'),
    );

    const unsubNewsAppearance = onSnapshot(
      doc(db, 'newsConfig', 'appearance'),
      (snap) => {
        if (snap.exists()) {
          setNewsAppearance({
            ...DEFAULT_NEWS_APPEARANCE_CONFIG,
            ...(snap.data() as Partial<NewsAppearanceConfig>),
            id: snap.id,
          });
        } else {
          setNewsAppearance(DEFAULT_NEWS_APPEARANCE_CONFIG);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'newsConfig/appearance'),
    );

    const unsubFormConfigs = onSnapshot(
      query(collection(db, 'formConfigs'), limit(10)),
      (snap) => {
        const nextBundle: WebsiteFormsConfigBundle = {
          aidForm: { ...DEFAULT_AID_FORM_CONFIG },
          giftForm: { ...DEFAULT_GIFT_FORM_CONFIG },
          contactForm: { ...DEFAULT_CONTACT_FORM_CONFIG },
          checkoutForm: { ...DEFAULT_CHECKOUT_FORM_CONFIG },
        };
        for (const d of snap.docs) {
          if (d.id === 'aidForm') {
            nextBundle.aidForm = {
              ...DEFAULT_AID_FORM_CONFIG,
              ...(d.data() as Partial<AidFormConfig>),
              id: 'aidForm',
            };
          } else if (d.id === 'giftForm') {
            nextBundle.giftForm = {
              ...DEFAULT_GIFT_FORM_CONFIG,
              ...(d.data() as Partial<GiftFormConfig>),
              id: 'giftForm',
            };
          } else if (d.id === 'contactForm') {
            nextBundle.contactForm = {
              ...DEFAULT_CONTACT_FORM_CONFIG,
              ...(d.data() as Partial<ContactFormConfig>),
              id: 'contactForm',
            };
          } else if (d.id === 'checkoutForm') {
            nextBundle.checkoutForm = {
              ...DEFAULT_CHECKOUT_FORM_CONFIG,
              ...(d.data() as Partial<CheckoutFormConfig>),
              id: 'checkoutForm',
            };
          }
        }
        setWebsiteForms(nextBundle);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'formConfigs'),
    );

    const unsubNotifications = onSnapshot(
      query(collection(db, 'notifications'), limit(30)),
      (snap) => {
        setSiteNotifications(
          sortByNewest(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SiteNotification, 'id'>),
            })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'notifications'),
    );

    return () => {
      unsubEvents();
      unsubDuvets();
      unsubNews();
      unsubAreaButtons();
      unsubVillages();
      unsubEventTypes();
      unsubFormConfig();
      unsubMainContent();
      unsubNewsAppearance();
      unsubFormConfigs();
      unsubNotifications();
    };
  }, []);

  const events = useMemo(() => {
    const map = new Map<string, CampaignEvent>();
    for (const ev of INITIAL_EVENTS) {
      if (!deletedEventIds[ev.id]) map.set(ev.id, ev);
    }
    for (const ev of firestoreEvents) {
      map.set(ev.id, ev);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.eventDateIso.localeCompare(b.eventDateIso),
    );
  }, [firestoreEvents, deletedEventIds]);

  // Automatically pick the latest scheduled event (most recently created/published active Firestore event) for HeroSection
  const heroNextEvent = useMemo(() => {
    const activeFirestore = firestoreEvents.filter((e) => e.status !== 'completed');
    if (activeFirestore.length > 0) {
      const sortedLatest = [...activeFirestore].sort((a, b) => {
        const createdDiff = getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
        if (createdDiff !== 0) return createdDiff;
        const updatedDiff = getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt);
        if (updatedDiff !== 0) return updatedDiff;
        return b.eventDateIso.localeCompare(a.eventDateIso);
      });
      return sortedLatest[0];
    }
    const now = Date.now();
    return (
      events.find(
        (e) =>
          e.status !== 'completed' && parseEventTargetMs(e.eventDateIso, e.timeLabel) > now,
      ) ??
      events.find((e) => e.status !== 'completed') ??
      events[0] ??
      INITIAL_EVENTS[0]
    );
  }, [firestoreEvents, events]);

  const areaButtons = useMemo(() => {
    const map = new Map<string, AreaButton>();
    for (const b of INITIAL_AREA_BUTTONS) {
      map.set(b.id, b);
    }
    for (const b of firestoreAreaButtons) {
      map.set(b.id, b);
    }
    return Array.from(map.values())
      .filter((b) => b.active !== false)
      .sort((a, b) => a.order - b.order);
  }, [firestoreAreaButtons]);

  const villages = useMemo(() => {
    const map = new Map<string, VillageOption>();
    for (const v of INITIAL_VILLAGES) {
      map.set(v.id, v);
    }
    for (const v of firestoreVillages) {
      map.set(v.id, v);
    }
    return Array.from(map.values())
      .filter((v) => v.active !== false)
      .sort((a, b) => a.order - b.order);
  }, [firestoreVillages]);

  const villageNames = useMemo(() => {
    const names = villages.map((v) => v.name);
    return names.length > 0 ? names : [...WARDS];
  }, [villages]);

  const eventTypes = useMemo(() => {
    const map = new Map<string, EventTypeOption>();
    for (const t of INITIAL_EVENT_TYPES) {
      map.set(t.id, t);
    }
    for (const t of firestoreEventTypes) {
      map.set(t.id, t);
    }
    return Array.from(map.values())
      .filter((t) => t.active !== false)
      .sort((a, b) => a.order - b.order);
  }, [firestoreEventTypes]);

  const duvets = useMemo(() => {
    const map = new Map<string, DuvetProduct>();
    for (const d of DUVET_CATALOG) {
      if (!deletedDuvetIds[d.id]) map.set(d.id, d);
    }
    for (const d of firestoreDuvets) {
      map.set(d.id, d);
    }
    return Array.from(map.values());
  }, [firestoreDuvets, deletedDuvetIds]);

  // Stacked in LIFO: last in, first to be seen on top
  const news = useMemo(() => {
    const map = new Map<string, KisiiNewsItem>();
    for (const item of INITIAL_KISII_NEWS) {
      if (!deletedNewsIds[item.id]) map.set(item.id, item);
    }
    for (const item of firestoreNews) {
      map.set(item.id, item);
    }
    return Array.from(map.values()).sort((a, b) => {
      const tA = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      const tB = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      if (tA !== tB) return tB - tA;
      return b.id.localeCompare(a.id);
    });
  }, [firestoreNews, deletedNewsIds]);

  // Auth listener & sequential member profile bootstrap
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsVerifiedAdmin(false);
        setAdminPortalActive(false);
        pendingAdminLoginRef.current = false;
        try {
          sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
        } catch {
          // ignore
        }
        setProfile(null);
        setPrivateInfo(null);
        setSubscriptions([]);
        setOrders([]);
        setApplications([]);
        setContributions([]);
        setContactIssues([]);
        setLocalGiftRewardUid(null);
        setAdminApplications([]);
        setAdminOrders([]);
        setAdminContributions([]);
        setAdminSubscriptions([]);
        setAdminContactIssues([]);
        setAdminPollVotes([]);
        return;
      }

      let verified =
        Boolean(nextUser.emailVerified) &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (!verified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          verified = adminSnap.exists();
        } catch {
          verified = false;
        }
      }
      setIsVerifiedAdmin(verified);

      if (pendingAdminLoginRef.current) {
        pendingAdminLoginRef.current = false;
        if (verified) {
          setAdminPortalActive(true);
          try {
            sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, '1');
          } catch {
            // ignore
          }
        } else {
          setAdminPortalActive(false);
          try {
            sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
      }

      const userRef = doc(db, 'users', nextUser.uid);
      const privateRef = doc(db, 'users', nextUser.uid, 'private', 'contact');
      try {
        const userSnap = await getDoc(userRef);
        const isFirstRegistration = !userSnap.exists();
        const cleanDisplay = (nextUser.displayName || 'Eduve Member').slice(0, 100);
        if (isFirstRegistration) {
          await setDoc(userRef, {
            uid: nextUser.uid,
            displayName: cleanDisplay,
            ward: WARDS[0],
            ...(nextUser.photoURL ? { photoUrl: nextUser.photoURL.slice(0, 500) } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        const privateSnap = await getDoc(privateRef);
        if (!privateSnap.exists()) {
          await setDoc(privateRef, {
            ownerId: nextUser.uid,
            email: (nextUser.email || 'member@eduve.ke').slice(0, 160),
            updatedAt: serverTimestamp(),
          });
        }
        if (isFirstRegistration && nextUser.emailVerified) {
          await logSiteNotification(
            nextUser.uid,
            'member',
            `${cleanDisplay} registered to eduve`,
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${nextUser.uid}`);
      }
    });

    return unsubscribe;
  }, []);

  // Scoped user listeners
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`),
    );

    const unsubPrivate = onSnapshot(
      doc(db, 'users', uid, 'private', 'contact'),
      (snap) => {
        if (snap.exists()) setPrivateInfo(snap.data() as UserPrivateInfo);
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}/private/contact`),
    );

    const unsubSubs = onSnapshot(
      query(collection(db, 'subscriptions'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setSubscriptions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PhoneSubscription, 'id'>) })),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'subscriptions'),
    );

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setOrders(
          sortByNewest(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DuvetOrder, 'id'>) })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'orders'),
    );

    const unsubAid = onSnapshot(
      query(collection(db, 'aidApplications'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setApplications(
          sortByNewest(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AidApplication, 'id'>) })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'aidApplications'),
    );

    const unsubContrib = onSnapshot(
      query(collection(db, 'contributions'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setContributions(
          sortByNewest(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<DuvetContribution, 'id'>),
            })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'contributions'),
    );

    const unsubIssues = onSnapshot(
      query(collection(db, 'contactIssues'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setContactIssues(
          sortByNewest(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ContactIssue, 'id'>),
            })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'contactIssues'),
    );

    return () => {
      unsubProfile();
      unsubPrivate();
      unsubSubs();
      unsubOrders();
      unsubAid();
      unsubContrib();
      unsubIssues();
    };
  }, [authReady, uid]);

  // Admin oversight listeners
  useEffect(() => {
    if (!authReady || !uid || !isAdmin) return;

    const unsubAdminAid = onSnapshot(
      query(collection(db, 'aidApplications'), limit(100)),
      (snap) => {
        setAdminApplications(
          sortByNewest(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AidApplication, 'id'>) })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'aidApplications'),
    );

    const unsubAdminOrders = onSnapshot(
      query(collection(db, 'orders'), limit(100)),
      (snap) => {
        setAdminOrders(
          sortByNewest(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DuvetOrder, 'id'>) })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'orders'),
    );

    const unsubAdminContrib = onSnapshot(
      query(collection(db, 'contributions'), limit(100)),
      (snap) => {
        setAdminContributions(
          sortByNewest(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<DuvetContribution, 'id'>),
            })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'contributions'),
    );

    const unsubAdminSubs = onSnapshot(
      query(collection(db, 'subscriptions'), limit(100)),
      (snap) => {
        setAdminSubscriptions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PhoneSubscription, 'id'>) })),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'subscriptions'),
    );

    const unsubAdminIssues = onSnapshot(
      query(collection(db, 'contactIssues'), limit(100)),
      (snap) => {
        setAdminContactIssues(
          sortByNewest(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ContactIssue, 'id'>),
            })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'contactIssues'),
    );

    const unsubAdminPollVotes = onSnapshot(
      query(collection(db, 'pollVotes'), limit(200)),
      (snap) => {
        setAdminPollVotes(
          sortByNewest(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PollVote, 'id'>),
            })),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'pollVotes'),
    );

    return () => {
      unsubAdminAid();
      unsubAdminOrders();
      unsubAdminContrib();
      unsubAdminSubs();
      unsubAdminIssues();
      unsubAdminPollVotes();
    };
  }, [authReady, uid, isAdmin]);

  const syncAdminCredentialToFirestore = async (
    record: AdminCredentialRecord,
    actorEmail?: string | null,
  ) => {
    const credRef = doc(db, 'adminCredentials', 'primary');
    try {
      const snap = await getDoc(credRef);
      const baseData = {
        id: 'primary',
        usernameMode: record.usernameMode,
        encryptedUsername: record.encryptedUsername.slice(0, 500),
        encryptedPassword: record.encryptedPassword.slice(0, 500),
        usernameHash: record.usernameHash.slice(0, 300),
        passwordHash: record.passwordHash.slice(0, 300),
        encryptionCipher: (record.encryptionCipher || 'AES-256-GCM + SCRYPT').slice(0, 80),
        ...(actorEmail ? { updatedBy: actorEmail.slice(0, 160) } : {}),
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        await updateDoc(credRef, baseData);
      } else {
        await setDoc(credRef, { ...baseData, createdAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'adminCredentials/primary');
    }
  };

  useEffect(() => {
    if (isVerifiedAdmin && adminCredentialRecord && adminBearerToken) {
      void syncAdminCredentialToFirestore(adminCredentialRecord, user?.email ?? null);
    }
  }, [isVerifiedAdmin, adminCredentialRecord, adminBearerToken, user?.email]);

  // Prevent normal signed-in users from landing on the Admin view unless explicitly initiated via Footer Admin Access
  useEffect(() => {
    if (user && !isVerifiedAdmin && activeView === 'admin' && !adminBearerToken) {
      setActiveView('login');
      return;
    }
    if (user && isVerifiedAdmin && !adminPortalActive && !adminBearerToken && activeView === 'admin') {
      setActiveView('login');
    }
  }, [user, isVerifiedAdmin, adminPortalActive, adminBearerToken, activeView]);

  const handleNavigate = (section: AppSection) => {
    if (section === 'admin') {
      // Signed-in normal users have zero access to admin controls in any manner
      if (user && !isVerifiedAdmin && !adminBearerToken) {
        return;
      }
      setActiveView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (section === 'login') {
      setActiveView(isAdmin ? 'admin' : 'login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (section === 'news' || section === 'contact' || section === 'about') {
      setActiveView(section);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      activeView === 'login' ||
      activeView === 'admin' ||
      activeView === 'news' ||
      activeView === 'contact' ||
      activeView === 'about'
    ) {
      setActiveView(section);
      window.setTimeout(() => {
        const el = document.getElementById(section === 'home' ? 'top' : section);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }

    setActiveView(section);
    const el = document.getElementById(section === 'home' ? 'top' : section);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  // Every Google sign-in outside the Footer Admin Access button always opens as a normal user
  const handleGoogleSignIn = async () => {
    pendingAdminLoginRef.current = false;
    setAdminPortalActive(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    await signInWithPopup(auth, googleProvider);
  };

  // Only Footer "Admin Access" sign-in activates the Admin Dashboard session
  const handleAdminCredentialSignIn = async (username: string, password: string) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = (await res.json()) as {
      token?: string;
      username?: string;
      credentialRecord?: AdminCredentialRecord;
      error?: string;
    };
    if (!res.ok || !data.token || !data.credentialRecord) {
      throw new Error(data.error || 'Invalid administrator username or password/PIN.');
    }
    setAdminBearerToken(data.token);
    setAdminUsername(data.username || username);
    setAdminCredentialRecord(data.credentialRecord);
    setAdminPortalActive(true);
    try {
      sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    if (isVerifiedAdmin) {
      await syncAdminCredentialToFirestore(data.credentialRecord, user?.email ?? null);
    }
  };

  const handleAdminSaveCredentials = async (payload: {
    mode: 'custom' | 'reset_temp';
    username?: string;
    password?: string;
  }) => {
    if (!adminBearerToken) {
      throw new Error('Admin session expired. Please sign in again.');
    }
    const res = await fetch('/api/admin/credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminBearerToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      credentialRecord?: AdminCredentialRecord;
      error?: string;
    };
    if (!res.ok || !data.credentialRecord) {
      throw new Error(data.error || 'Failed to save encrypted admin credentials.');
    }
    setAdminCredentialRecord(data.credentialRecord);
    if (payload.mode === 'custom' && payload.username) {
      setAdminUsername(payload.username);
    }
    if (isVerifiedAdmin) {
      await syncAdminCredentialToFirestore(data.credentialRecord, user?.email ?? null);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    pendingAdminLoginRef.current = true;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      pendingAdminLoginRef.current = false;
      throw err;
    }
  };

  const handleSignOut = async () => {
    pendingAdminLoginRef.current = false;
    setAdminPortalActive(false);
    setAdminBearerToken(null);
    setAdminUsername(null);
    setAdminCredentialRecord(null);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (auth.currentUser) {
      await signOut(auth);
    }
    if (activeView === 'admin') {
      setActiveView('home');
    }
  };

  const handleSaveProfile = async (payload: {
    displayName: string;
    ward: string;
    phoneNumber?: string;
    defaultAddress?: string;
  }) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    const privateRef = doc(db, 'users', user.uid, 'private', 'contact');
    try {
      await updateDoc(userRef, {
        displayName: payload.displayName,
        ward: payload.ward,
        updatedAt: serverTimestamp(),
      });
      const privSnap = await getDoc(privateRef);
      const privData = {
        email: user.email || privateInfo?.email || 'member@eduve.ke',
        ...(payload.phoneNumber ? { phoneNumber: payload.phoneNumber } : {}),
        ...(payload.defaultAddress ? { defaultAddress: payload.defaultAddress } : {}),
        updatedAt: serverTimestamp(),
      };
      if (privSnap.exists()) {
        await updateDoc(privateRef, privData);
      } else {
        await setDoc(privateRef, { ownerId: user.uid, ...privData });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleSubmitSubscription = async (payload: {
    fullName: string;
    email?: string;
    phoneNumber: string;
    villageName: string;
    eventIds: string[];
    channel: 'sms' | 'whatsapp' | 'both';
  }) => {
    const ownerId = user?.uid ?? `guest_${makeSafeId('g')}`;
    const subId = makeSafeId('sub');
    try {
      await setDoc(doc(db, 'subscriptions', subId), {
        ownerId,
        fullName: payload.fullName,
        ...(payload.email ? { email: payload.email } : {}),
        phoneNumber: payload.phoneNumber,
        ward: payload.villageName,
        eventIds: payload.eventIds,
        channel: payload.channel,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (user) {
        await logSiteNotification(
          user.uid,
          'subscription',
          `${payload.fullName} has subscribed`,
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `subscriptions/${subId}`);
    }
  };

  const handleToggleSubscriptionStatus = async (sub: PhoneSubscription) => {
    const nextStatus = sub.status === 'active' ? 'paused' : 'active';
    try {
      await updateDoc(doc(db, 'subscriptions', sub.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `subscriptions/${sub.id}`);
    }
  };

  const handleAddToCart = (product: DuvetProduct, quantity: number) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(20, i.quantity + quantity) }
            : i,
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const hasNeighbourGiftReward =
    contributions.length > 0 || (Boolean(user) && localGiftRewardUid === user?.uid);

  const handlePlaceOrder = async (payload: {
    customerName: string;
    phoneNumber: string;
    deliveryWard: string;
    deliveryAddress: string;
    paymentMethod: 'mpesa' | 'cod';
  }): Promise<string> => {
    if (!user) throw new Error('Sign in required');
    const orderId = makeSafeId('ord');
    const orderNumber = `EDU-${Math.floor(1000 + Math.random() * 9000)}`;
    const subtotal = cart.reduce(
      (sum, i) =>
        sum + getNeighbourDiscountPrice(i.product.priceKes, hasNeighbourGiftReward) * i.quantity,
      0,
    );
    const deliveryFee = subtotal >= 10000 ? 0 : 350;
    const totalKes = subtotal + deliveryFee;
    const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
    const itemIds = cart.map((i) => i.product.id).slice(0, 10);
    const itemSummary = cart
      .map((i) => `${i.product.name} ×${i.quantity}`)
      .join(', ')
      .slice(0, 500);

    try {
      const email = (user.email || privateInfo?.email || '').trim().slice(0, 160);
      await setDoc(doc(db, 'orders', orderId), {
        ownerId: user.uid,
        orderNumber,
        customerName: payload.customerName,
        ...(email ? { customerEmail: email } : {}),
        phoneNumber: payload.phoneNumber,
        deliveryWard: payload.deliveryWard,
        deliveryAddress: payload.deliveryAddress,
        itemIds,
        itemSummary,
        itemCount,
        totalKes,
        paymentMethod: payload.paymentMethod,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logSiteNotification(
        user.uid,
        'order',
        `${payload.customerName} ordered ${itemCount} duvet${itemCount > 1 ? 's' : ''}`,
      );
      return orderNumber;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleContributeDuvet = async (payload: {
    donorName: string;
    donorPhone: string;
    ward: string;
    duvetId: string;
    duvetName: string;
    sizeLabel: string;
    togRating: string;
    category: DuvetCategory;
    quantity: number;
    message?: string;
    imageUrl?: string;
    addAsStoreItem: boolean;
  }) => {
    if (!user) return;
    const contribId = makeSafeId('gift');
    try {
      await setDoc(doc(db, 'contributions', contribId), {
        ownerId: user.uid,
        donorName: payload.donorName,
        donorPhone: payload.donorPhone,
        ward: payload.ward,
        duvetId: payload.duvetId,
        duvetName: payload.duvetName,
        quantity: payload.quantity,
        ...(payload.message ? { message: payload.message } : {}),
        ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (payload.addAsStoreItem) {
        const giftDuvetId = makeSafeId('giftduv');
        await setDoc(doc(db, 'duvets', giftDuvetId), {
          id: giftDuvetId,
          name: payload.duvetName,
          subtitle: payload.message || `Community gift from ${payload.ward} for families in need`,
          category: payload.category,
          sizeLabel: payload.sizeLabel,
          togRating: payload.togRating,
          priceKes: 0,
          stockCount: payload.quantity,
          imageUrl: payload.imageUrl || '',
          showImage: Boolean(payload.imageUrl),
          fabricNote: 'Community gift · Ready for verified family dispatch',
          communityMatch: false,
          isUserContribution: true,
          contributorName: payload.donorName,
          contributorUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (payload.duvetId && payload.duvetId !== 'custom-gift') {
        const duvetRef = doc(db, 'duvets', payload.duvetId);
        const existingSnap = await getDoc(duvetRef);
        const addedQty = Math.max(1, Math.min(100, Number(payload.quantity) || 1));
        if (existingSnap.exists()) {
          const currStock = Number(
            (existingSnap.data() as { stockCount?: number }).stockCount ?? 0,
          );
          await updateDoc(duvetRef, {
            stockCount: currStock + addedQty,
            updatedAt: serverTimestamp(),
          });
        } else {
          const seedDuvet = DUVET_CATALOG.find((d) => d.id === payload.duvetId);
          if (seedDuvet) {
            await setDoc(duvetRef, {
              id: seedDuvet.id,
              name: seedDuvet.name,
              subtitle: seedDuvet.subtitle,
              category: seedDuvet.category,
              sizeLabel: seedDuvet.sizeLabel,
              togRating: seedDuvet.togRating,
              priceKes: seedDuvet.priceKes,
              stockCount: seedDuvet.stockCount + addedQty,
              imageUrl: seedDuvet.imageUrl || '',
              showImage: seedDuvet.showImage !== false,
              fabricNote: seedDuvet.fabricNote,
              communityMatch: Boolean(seedDuvet.communityMatch),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      setLocalGiftRewardUid(user.uid);

      await logSiteNotification(
        user.uid,
        'duvet',
        payload.addAsStoreItem
          ? `${payload.duvetName} was added by ${payload.donorName}`
          : `${payload.donorName} gifted ${payload.quantity} ${payload.duvetName} to a neighbour`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `contributions/${contribId}`);
    }
  };

  const handleSubmitAidApplication = async (payload: {
    applicantName: string;
    applicantPhone: string;
    familyHeadName: string;
    ward: string;
    villageOrEstate: string;
    householdSize: number;
    vulnerabilityCategory: VulnerabilityCategory;
    situationSummary: string;
    evidenceUrl: string;
    evidenceDocumentType: EvidenceDocumentType;
    evidenceCaption: string;
    idCardUrl: string;
    birthCertsUrl: string;
    elderName: string;
    elderPhone: string;
    duvetQuantityRequested: number;
  }) => {
    if (!user) return;
    const appId = makeSafeId('aid');
    try {
      const applicantEmail = (user.email || privateInfo?.email || '').trim().slice(0, 160);
      await setDoc(doc(db, 'aidApplications', appId), {
        ownerId: user.uid,
        applicantName: payload.applicantName,
        ...(applicantEmail ? { applicantEmail } : {}),
        applicantPhone: payload.applicantPhone,
        familyHeadName: payload.familyHeadName,
        ward: payload.ward,
        villageOrEstate: payload.villageOrEstate,
        householdSize: payload.householdSize,
        vulnerabilityCategory: payload.vulnerabilityCategory,
        situationSummary: payload.situationSummary,
        evidenceUrl: payload.evidenceUrl,
        evidenceDocumentType: payload.evidenceDocumentType,
        evidenceCaption: payload.evidenceCaption,
        idCardUrl: payload.idCardUrl,
        birthCertsUrl: payload.birthCertsUrl,
        elderName: payload.elderName,
        elderPhone: payload.elderPhone,
        duvetQuantityRequested: payload.duvetQuantityRequested,
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logSiteNotification(
        user.uid,
        'application',
        `${payload.applicantName} from ${payload.villageOrEstate} applied for a duvet`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `aidApplications/${appId}`);
    }
  };

  // Admin Handlers
  const handleAdminSaveDuvet = async (duvet: DuvetProduct) => {
    const duvetRef = doc(db, 'duvets', duvet.id);
    try {
      const existingSnap = await getDoc(duvetRef);
      const data = {
        id: duvet.id,
        name: duvet.name.trim(),
        subtitle: duvet.subtitle.trim(),
        category: duvet.category,
        sizeLabel: duvet.sizeLabel.trim(),
        togRating: duvet.togRating.trim(),
        priceKes: Number(duvet.priceKes),
        stockCount: Number(duvet.stockCount),
        imageUrl: duvet.imageUrl || '',
        showImage: duvet.showImage !== false,
        fabricNote: duvet.fabricNote.slice(0, 180),
        communityMatch: Boolean(duvet.communityMatch),
        updatedAt: serverTimestamp(),
      };
      const prevDuvet = duvets.find((d) => d.id === duvet.id);
      if (existingSnap.exists()) {
        await updateDoc(duvetRef, data);
      } else {
        await setDoc(duvetRef, { ...data, createdAt: serverTimestamp() });
      }
      if (user) {
        if (!prevDuvet) {
          await logSiteNotification(user.uid, 'duvet', `${data.name} was added`);
        } else if (data.priceKes < prevDuvet.priceKes) {
          const drop = prevDuvet.priceKes - data.priceKes;
          await logSiteNotification(
            user.uid,
            'price',
            `${data.name} price has been lowered by Ksh ${drop.toLocaleString()}`,
          );
        } else if (data.priceKes > prevDuvet.priceKes) {
          await logSiteNotification(
            user.uid,
            'price',
            `${data.name} price was updated to Ksh ${data.priceKes.toLocaleString()}`,
          );
        } else {
          await logSiteNotification(user.uid, 'duvet', `${data.name} was updated`);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `duvets/${duvet.id}`);
    }
  };

  const handleAdminDeleteDuvet = async (duvetId: string) => {
    try {
      const duvetRef = doc(db, 'duvets', duvetId);
      const snap = await getDoc(duvetRef);
      if (snap.exists()) {
        await deleteDoc(duvetRef);
      }
      setDeletedDuvetIds((prev) => ({ ...prev, [duvetId]: true }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `duvets/${duvetId}`);
    }
  };

  const handleAdminSaveEvent = async (ev: CampaignEvent) => {
    const evRef = doc(db, 'events', ev.id);
    try {
      const existingSnap = await getDoc(evRef);
      const data = {
        id: ev.id,
        title: ev.title.trim(),
        category: ev.category,
        ward: ev.ward,
        venue: ev.venue.trim(),
        eventDateIso: ev.eventDateIso,
        timeLabel: ev.timeLabel.trim(),
        summary: ev.summary.trim(),
        duvetAllocation: Number(ev.duvetAllocation),
        status: ev.status,
        imageUrl: ev.imageUrl || '',
        showImage: Boolean(ev.showImage),
        updatedAt: serverTimestamp(),
      };
      const prevEvent = events.find((e) => e.id === ev.id);
      if (existingSnap.exists()) {
        await updateDoc(evRef, data);
      } else {
        await setDoc(evRef, { ...data, createdAt: serverTimestamp() });
      }
      if (user) {
        await logSiteNotification(
          user.uid,
          'event',
          prevEvent
            ? `Event updated: ${data.title}`
            : `New event was added: ${data.title}`,
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `events/${ev.id}`);
    }
  };

  const handleAdminDeleteEvent = async (eventId: string) => {
    try {
      const evRef = doc(db, 'events', eventId);
      const snap = await getDoc(evRef);
      if (snap.exists()) {
        await deleteDoc(evRef);
      }
      setDeletedEventIds((prev) => ({ ...prev, [eventId]: true }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `events/${eventId}`);
    }
  };

  const handleAdminSaveAreaButton = async (btn: AreaButton) => {
    const areaRef = doc(db, 'areaButtons', btn.id);
    try {
      const snap = await getDoc(areaRef);
      const data = {
        id: btn.id,
        label: btn.label.trim().slice(0, 80),
        filterValue: (btn.filterValue || btn.label).trim().slice(0, 140),
        order: Number.isFinite(btn.order) ? btn.order : 0,
        active: btn.active !== false,
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        await updateDoc(areaRef, data);
      } else {
        await setDoc(areaRef, { ...data, createdAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `areaButtons/${btn.id}`);
    }
  };

  const handleAdminDeleteAreaButton = async (areaId: string) => {
    const existingBtn = areaButtons.find((b) => b.id === areaId);
    const areaRef = doc(db, 'areaButtons', areaId);
    try {
      const snap = await getDoc(areaRef);
      const isSeeded = INITIAL_AREA_BUTTONS.some((b) => b.id === areaId);
      if (isSeeded) {
        if (snap.exists()) {
          await updateDoc(areaRef, { active: false, updatedAt: serverTimestamp() });
        } else {
          await setDoc(areaRef, {
            id: areaId,
            label: existingBtn?.label || areaId,
            filterValue: existingBtn?.filterValue || areaId,
            order: existingBtn?.order ?? 0,
            active: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else if (snap.exists()) {
        await deleteDoc(areaRef);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `areaButtons/${areaId}`);
    }
  };

  const handleAdminSaveVillage = async (village: VillageOption) => {
    const vilRef = doc(db, 'villages', village.id);
    try {
      const snap = await getDoc(vilRef);
      const data = {
        id: village.id,
        name: village.name.trim().slice(0, 80),
        order: Number.isFinite(village.order) ? village.order : 0,
        active: village.active !== false,
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        await updateDoc(vilRef, data);
      } else {
        await setDoc(vilRef, { ...data, createdAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `villages/${village.id}`);
    }
  };

  const handleAdminDeleteVillage = async (villageId: string) => {
    const existingVil = villages.find((v) => v.id === villageId);
    const vilRef = doc(db, 'villages', villageId);
    try {
      const snap = await getDoc(vilRef);
      const isSeeded = INITIAL_VILLAGES.some((v) => v.id === villageId);
      if (isSeeded) {
        if (snap.exists()) {
          await updateDoc(vilRef, { active: false, updatedAt: serverTimestamp() });
        } else {
          await setDoc(vilRef, {
            id: villageId,
            name: existingVil?.name || villageId,
            order: existingVil?.order ?? 0,
            active: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else if (snap.exists()) {
        await deleteDoc(vilRef);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `villages/${villageId}`);
    }
  };

  const handleAdminSaveEventType = async (eventType: EventTypeOption) => {
    const typeRef = doc(db, 'eventTypes', eventType.id);
    try {
      const snap = await getDoc(typeRef);
      const data = {
        id: eventType.id,
        name: eventType.name.trim().slice(0, 80),
        ...(eventType.legacyKey ? { legacyKey: eventType.legacyKey.slice(0, 80) } : {}),
        order: Number.isFinite(eventType.order) ? eventType.order : 0,
        active: eventType.active !== false,
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        await updateDoc(typeRef, data);
      } else {
        await setDoc(typeRef, { ...data, createdAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `eventTypes/${eventType.id}`);
    }
  };

  const handleAdminDeleteEventType = async (typeId: string) => {
    const existingType = eventTypes.find((t) => t.id === typeId);
    const typeRef = doc(db, 'eventTypes', typeId);
    try {
      const snap = await getDoc(typeRef);
      const isSeeded = INITIAL_EVENT_TYPES.some((t) => t.id === typeId);
      if (isSeeded) {
        if (snap.exists()) {
          await updateDoc(typeRef, { active: false, updatedAt: serverTimestamp() });
        } else {
          await setDoc(typeRef, {
            id: typeId,
            name: existingType?.name || typeId,
            ...(existingType?.legacyKey ? { legacyKey: existingType.legacyKey } : {}),
            order: existingType?.order ?? 0,
            active: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else if (snap.exists()) {
        await deleteDoc(typeRef);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `eventTypes/${typeId}`);
    }
  };

  const handleAdminReorderAreaButtons = async (reordered: AreaButton[]) => {
    try {
      const currentMap = new Map(areaButtons.map((b) => [b.id, b.order]));
      const changed = reordered.filter((btn) => currentMap.get(btn.id) !== btn.order);
      await Promise.all(changed.map((btn) => handleAdminSaveAreaButton(btn)));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'areaButtons');
    }
  };

  const handleAdminReorderEventTypes = async (reordered: EventTypeOption[]) => {
    try {
      const currentMap = new Map(eventTypes.map((t) => [t.id, t.order]));
      const changed = reordered.filter((t) => currentMap.get(t.id) !== t.order);
      await Promise.all(changed.map((t) => handleAdminSaveEventType(t)));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'eventTypes');
    }
  };

  const handleSubmitContactIssue = async (payload: {
    fullName: string;
    email: string;
    phoneNumber: string;
    ward: string;
    issueCategory: IssueCategory;
    referenceCode?: string;
    subject: string;
    description: string;
  }): Promise<string> => {
    const issueId = makeSafeId('iss');
    const ownerId = user?.uid ?? `guest_${makeSafeId('g')}`;
    const cleanRef = payload.referenceCode?.trim().slice(0, 60);
    try {
      await setDoc(doc(db, 'contactIssues', issueId), {
        id: issueId,
        ownerId,
        fullName: payload.fullName.trim().slice(0, 100),
        email: payload.email.trim().slice(0, 160),
        phoneNumber: payload.phoneNumber,
        ward: payload.ward.trim().slice(0, 80),
        issueCategory: payload.issueCategory,
        ...(cleanRef ? { referenceCode: cleanRef } : {}),
        subject: payload.subject.trim().slice(0, 140),
        description: payload.description.trim().slice(0, 1500),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (user) {
        await logSiteNotification(
          user.uid,
          'issue',
          `${payload.fullName.trim()} reported an issue: ${payload.subject.trim().slice(0, 80)}`,
        );
      }
      return issueId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `contactIssues/${issueId}`);
    }
  };

  const handleAdminUpdateIssueStatus = async (
    issueId: string,
    status: IssueStatus,
    adminNote?: string,
  ) => {
    try {
      const cleanNote = adminNote?.trim().slice(0, 400);
      await updateDoc(doc(db, 'contactIssues', issueId), {
        status,
        ...(cleanNote ? { adminNote: cleanNote } : {}),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `contactIssues/${issueId}`);
    }
  };

  const handleSubmitPollVote = async (choice: 'yes' | 'no') => {
    const voteId = makeSafeId('vote');
    const ownerId = user?.uid ?? `guest_${makeSafeId('g')}`;
    const cleanVoter = (profile?.displayName || user?.displayName || '').trim().slice(0, 100);
    try {
      await setDoc(doc(db, 'pollVotes', voteId), {
        id: voteId,
        ownerId,
        choice,
        ...(cleanVoter ? { voterName: cleanVoter } : {}),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `pollVotes/${voteId}`);
    }
  };

  const handleAdminSaveSubscribeFormConfig = async (cfg: SubscribeFormConfig) => {
    const cfgRef = doc(db, 'siteSettings', 'subscribeForm');
    try {
      const clean = (val: string, maxLen: number, fallback: string) =>
        (val.trim() || fallback).slice(0, maxLen);
      await setDoc(cfgRef, {
        id: 'subscribeForm',
        headingTop: clean(cfg.headingTop, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.headingTop),
        headingHighlight: clean(cfg.headingHighlight, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.headingHighlight),
        subtitle: clean(cfg.subtitle, 200, DEFAULT_SUBSCRIBE_FORM_CONFIG.subtitle),
        nameLabel: clean(cfg.nameLabel, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.nameLabel),
        namePlaceholder: clean(cfg.namePlaceholder, 100, DEFAULT_SUBSCRIBE_FORM_CONFIG.namePlaceholder),
        emailLabel: clean(cfg.emailLabel, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.emailLabel),
        emailPlaceholder: clean(cfg.emailPlaceholder, 100, DEFAULT_SUBSCRIBE_FORM_CONFIG.emailPlaceholder),
        phoneLabel: clean(cfg.phoneLabel, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.phoneLabel),
        phonePlaceholder: clean(cfg.phonePlaceholder, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.phonePlaceholder),
        villageLabel: clean(cfg.villageLabel, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.villageLabel),
        reachPrompt: clean(cfg.reachPrompt, 120, DEFAULT_SUBSCRIBE_FORM_CONFIG.reachPrompt),
        smsLabel: clean(cfg.smsLabel, 40, DEFAULT_SUBSCRIBE_FORM_CONFIG.smsLabel),
        whatsappLabel: clean(cfg.whatsappLabel, 40, DEFAULT_SUBSCRIBE_FORM_CONFIG.whatsappLabel),
        eventsLabel: clean(cfg.eventsLabel, 100, DEFAULT_SUBSCRIBE_FORM_CONFIG.eventsLabel),
        submitLabel: clean(cfg.submitLabel, 60, DEFAULT_SUBSCRIBE_FORM_CONFIG.submitLabel),
        successTitle: clean(cfg.successTitle, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.successTitle),
        successSignature: clean(cfg.successSignature, 80, DEFAULT_SUBSCRIBE_FORM_CONFIG.successSignature),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteSettings/subscribeForm');
    }
  };

  const handleAdminSaveWebsiteFormConfig = async (
    cfg: AidFormConfig | GiftFormConfig | ContactFormConfig | CheckoutFormConfig,
  ) => {
    const clean = (val: unknown, maxLen: number, fallback: string) => {
      const str = typeof val === 'string' ? val.trim() : '';
      return (str || fallback).slice(0, maxLen);
    };
    const ref = doc(db, 'formConfigs', cfg.id);
    try {
      if (cfg.id === 'aidForm') {
        const d = DEFAULT_AID_FORM_CONFIG;
        await setDoc(ref, {
          id: 'aidForm',
          formTitle: clean(cfg.formTitle, 140, d.formTitle),
          nameLabel: clean(cfg.nameLabel, 80, d.nameLabel),
          namePlaceholder: clean(cfg.namePlaceholder, 100, d.namePlaceholder),
          phoneLabel: clean(cfg.phoneLabel, 80, d.phoneLabel),
          phonePlaceholder: clean(cfg.phonePlaceholder, 80, d.phonePlaceholder),
          familyHeadLabel: clean(cfg.familyHeadLabel, 80, d.familyHeadLabel),
          familyHeadPlaceholder: clean(cfg.familyHeadPlaceholder, 100, d.familyHeadPlaceholder),
          wardLabel: clean(cfg.wardLabel, 80, d.wardLabel),
          villageLabel: clean(cfg.villageLabel, 80, d.villageLabel),
          villagePlaceholder: clean(cfg.villagePlaceholder, 100, d.villagePlaceholder),
          householdSizeLabel: clean(cfg.householdSizeLabel, 80, d.householdSizeLabel),
          duvetsNeededLabel: clean(cfg.duvetsNeededLabel, 80, d.duvetsNeededLabel),
          elderSectionTitle: clean(cfg.elderSectionTitle, 120, d.elderSectionTitle),
          elderNameLabel: clean(cfg.elderNameLabel, 80, d.elderNameLabel),
          elderNamePlaceholder: clean(cfg.elderNamePlaceholder, 100, d.elderNamePlaceholder),
          elderPhoneLabel: clean(cfg.elderPhoneLabel, 80, d.elderPhoneLabel),
          elderPhonePlaceholder: clean(cfg.elderPhonePlaceholder, 80, d.elderPhonePlaceholder),
          categoryLabel: clean(cfg.categoryLabel, 100, d.categoryLabel),
          summaryLabel: clean(cfg.summaryLabel, 100, d.summaryLabel),
          summaryPlaceholder: clean(cfg.summaryPlaceholder, 300, d.summaryPlaceholder),
          docsSectionTitle: clean(cfg.docsSectionTitle, 140, d.docsSectionTitle),
          idCardUploadTitle: clean(cfg.idCardUploadTitle, 100, d.idCardUploadTitle),
          birthCertsUploadTitle: clean(cfg.birthCertsUploadTitle, 100, d.birthCertsUploadTitle),
          proofTypeLabel: clean(cfg.proofTypeLabel, 100, d.proofTypeLabel),
          proofCaptionLabel: clean(cfg.proofCaptionLabel, 100, d.proofCaptionLabel),
          proofCaptionPlaceholder: clean(cfg.proofCaptionPlaceholder, 140, d.proofCaptionPlaceholder),
          proofUploadTitle: clean(cfg.proofUploadTitle, 120, d.proofUploadTitle),
          submitButtonLabel: clean(cfg.submitButtonLabel, 80, d.submitButtonLabel),
          signInButtonLabel: clean(cfg.signInButtonLabel, 80, d.signInButtonLabel),
          updatedAt: serverTimestamp(),
        });
      } else if (cfg.id === 'giftForm') {
        const d = DEFAULT_GIFT_FORM_CONFIG;
        await setDoc(ref, {
          id: 'giftForm',
          badgeText: clean(cfg.badgeText, 120, d.badgeText),
          formTitle: clean(cfg.formTitle, 120, d.formTitle),
          nameLabel: clean(cfg.nameLabel, 80, d.nameLabel),
          namePlaceholder: clean(cfg.namePlaceholder, 100, d.namePlaceholder),
          phoneLabel: clean(cfg.phoneLabel, 80, d.phoneLabel),
          phonePlaceholder: clean(cfg.phonePlaceholder, 80, d.phonePlaceholder),
          wardLabel: clean(cfg.wardLabel, 80, d.wardLabel),
          qtyLabel: clean(cfg.qtyLabel, 80, d.qtyLabel),
          duvetNameLabel: clean(cfg.duvetNameLabel, 100, d.duvetNameLabel),
          duvetNamePlaceholder: clean(cfg.duvetNamePlaceholder, 140, d.duvetNamePlaceholder),
          sizeLabel: clean(cfg.sizeLabel, 60, d.sizeLabel),
          warmthLabel: clean(cfg.warmthLabel, 60, d.warmthLabel),
          photoUploadLabel: clean(cfg.photoUploadLabel, 120, d.photoUploadLabel),
          noteLabel: clean(cfg.noteLabel, 80, d.noteLabel),
          notePlaceholder: clean(cfg.notePlaceholder, 200, d.notePlaceholder),
          submitButtonLabel: clean(cfg.submitButtonLabel, 100, d.submitButtonLabel),
          signInButtonLabel: clean(cfg.signInButtonLabel, 100, d.signInButtonLabel),
          updatedAt: serverTimestamp(),
        });
      } else if (cfg.id === 'contactForm') {
        const d = DEFAULT_CONTACT_FORM_CONFIG;
        await setDoc(ref, {
          id: 'contactForm',
          bannerTitle: clean(cfg.bannerTitle, 80, d.bannerTitle),
          bannerSubtitle: clean(cfg.bannerSubtitle, 400, d.bannerSubtitle),
          formTitle: clean(cfg.formTitle, 120, d.formTitle),
          formSubtitle: clean(cfg.formSubtitle, 300, d.formSubtitle),
          nameLabel: clean(cfg.nameLabel, 80, d.nameLabel),
          namePlaceholder: clean(cfg.namePlaceholder, 100, d.namePlaceholder),
          phoneLabel: clean(cfg.phoneLabel, 80, d.phoneLabel),
          phonePlaceholder: clean(cfg.phonePlaceholder, 80, d.phonePlaceholder),
          emailLabel: clean(cfg.emailLabel, 80, d.emailLabel),
          emailPlaceholder: clean(cfg.emailPlaceholder, 100, d.emailPlaceholder),
          wardLabel: clean(cfg.wardLabel, 80, d.wardLabel),
          categoryLabel: clean(cfg.categoryLabel, 80, d.categoryLabel),
          refLabel: clean(cfg.refLabel, 100, d.refLabel),
          refPlaceholder: clean(cfg.refPlaceholder, 100, d.refPlaceholder),
          subjectLabel: clean(cfg.subjectLabel, 80, d.subjectLabel),
          subjectPlaceholder: clean(cfg.subjectPlaceholder, 140, d.subjectPlaceholder),
          descriptionLabel: clean(cfg.descriptionLabel, 80, d.descriptionLabel),
          descriptionPlaceholder: clean(cfg.descriptionPlaceholder, 300, d.descriptionPlaceholder),
          submitButtonLabel: clean(cfg.submitButtonLabel, 80, d.submitButtonLabel),
          updatedAt: serverTimestamp(),
        });
      } else {
        const d = DEFAULT_CHECKOUT_FORM_CONFIG;
        await setDoc(ref, {
          id: 'checkoutForm',
          drawerTitle: clean(cfg.drawerTitle, 80, d.drawerTitle),
          formTitle: clean(cfg.formTitle, 120, d.formTitle),
          nameLabel: clean(cfg.nameLabel, 80, d.nameLabel),
          namePlaceholder: clean(cfg.namePlaceholder, 100, d.namePlaceholder),
          phoneLabel: clean(cfg.phoneLabel, 80, d.phoneLabel),
          phonePlaceholder: clean(cfg.phonePlaceholder, 80, d.phonePlaceholder),
          wardLabel: clean(cfg.wardLabel, 80, d.wardLabel),
          addressLabel: clean(cfg.addressLabel, 120, d.addressLabel),
          addressPlaceholder: clean(cfg.addressPlaceholder, 160, d.addressPlaceholder),
          paymentPrompt: clean(cfg.paymentPrompt, 120, d.paymentPrompt),
          mpesaLabel: clean(cfg.mpesaLabel, 60, d.mpesaLabel),
          codLabel: clean(cfg.codLabel, 60, d.codLabel),
          submitButtonLabel: clean(cfg.submitButtonLabel, 80, d.submitButtonLabel),
          signInButtonLabel: clean(cfg.signInButtonLabel, 100, d.signInButtonLabel),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `formConfigs/${cfg.id}`);
    }
  };

  const handleAdminSaveNews = async (item: KisiiNewsItem) => {
    const newsRef = doc(db, 'news', item.id);
    try {
      const snap = await getDoc(newsRef);
      const cleanLinks = (item.externalLinks || [])
        .map((l) => ({
          label: l.label.trim().slice(0, 80),
          url: l.url.trim().slice(0, 500),
        }))
        .filter((l) => l.label.length >= 2 && l.url.startsWith('http'));

      const data = {
        id: item.id,
        title: item.title.trim().slice(0, 160),
        category: item.category,
        sourceLabel: item.sourceLabel.trim().slice(0, 80),
        summary: item.summary.trim().slice(0, 400),
        content: item.content.trim().slice(0, 5000),
        ...(item.imageUrl ? { imageUrl: item.imageUrl.slice(0, 500) } : {}),
        ...(cleanLinks.length > 0 ? { externalLinks: cleanLinks.slice(0, 8) } : {}),
        ...(item.timeAgoText ? { timeAgoText: item.timeAgoText.slice(0, 40) } : {}),
        ...(typeof item.featured === 'boolean' ? { featured: item.featured } : {}),
        updatedAt: serverTimestamp(),
      };

      if (snap.exists()) {
        await updateDoc(newsRef, data);
      } else {
        await setDoc(newsRef, { ...data, createdAt: serverTimestamp() });
      }

      if (user) {
        await logSiteNotification(
          user.uid,
          'event',
          `News published: ${data.title.slice(0, 80)}`,
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `news/${item.id}`);
    }
  };

  const handleAdminDeleteNews = async (newsId: string) => {
    try {
      const newsRef = doc(db, 'news', newsId);
      const snap = await getDoc(newsRef);
      if (snap.exists()) {
        await deleteDoc(newsRef);
      }
      setDeletedNewsIds((prev) => ({ ...prev, [newsId]: true }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${newsId}`);
    }
  };

  const handleUpdateNewsLikeCount = async (newsId: string, newLikeCount: number) => {
    try {
      const newsRef = doc(db, 'news', newsId);
      await updateDoc(newsRef, {
        likeCount: newLikeCount,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `news/${newsId}`);
    }
  };

  const handleAdminUpdateAidStatus = async (
    applicationId: string,
    status: AidStatus,
    reviewNote: string,
    approvalSentNote?: string,
  ) => {
    try {
      const targetApp = adminApplications.find((a) => a.id === applicationId);
      const cleanApprovalMsg =
        approvalSentNote !== undefined
          ? approvalSentNote.trim().slice(0, 400)
          : status === 'approved'
            ? `Approved for ${targetApp?.duvetQuantityRequested ?? 1} free duvet(s). Confirmation sent to ${targetApp?.applicantPhone || 'applicant phone'}${targetApp?.applicantEmail ? ` & ${targetApp.applicantEmail}` : ''}.`
            : undefined;
      await updateDoc(doc(db, 'aidApplications', applicationId), {
        status,
        reviewNote: reviewNote.slice(0, 400),
        ...(cleanApprovalMsg ? { approvalSentNote: cleanApprovalMsg } : {}),
        updatedAt: serverTimestamp(),
      });
      if (user && targetApp) {
        const who = targetApp.familyHeadName || targetApp.applicantName;
        const msg =
          status === 'declined'
            ? `${who}'s application was declined`
            : status === 'approved'
              ? `${who}'s duvet application was approved`
              : status === 'dispatched'
                ? `${who} received ${targetApp.duvetQuantityRequested} free duvet${targetApp.duvetQuantityRequested > 1 ? 's' : ''}`
                : `${who}'s duvet application is being reviewed`;
        await logSiteNotification(user.uid, 'application', msg);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `aidApplications/${applicationId}`);
    }
  };

  const handleAdminUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    deliveryDetails?: { deliveryRider?: string; deliveryNote?: string },
  ) => {
    try {
      const targetOrder = adminOrders.find((o) => o.id === orderId);
      const rider = deliveryDetails?.deliveryRider?.trim().slice(0, 120);
      const note = deliveryDetails?.deliveryNote?.trim().slice(0, 240);
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        ...(rider ? { deliveryRider: rider } : {}),
        ...(note ? { deliveryNote: note } : {}),
        updatedAt: serverTimestamp(),
      });
      if (user && targetOrder && (status === 'dispatched' || status === 'delivered')) {
        await logSiteNotification(
          user.uid,
          'order',
          status === 'dispatched'
            ? `Order #${targetOrder.orderNumber} for ${targetOrder.customerName} is out for delivery`
            : `Order #${targetOrder.orderNumber} was delivered to ${targetOrder.customerName}`,
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleAdminDeleteSubscription = async (subId: string) => {
    try {
      await deleteDoc(doc(db, 'subscriptions', subId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `subscriptions/${subId}`);
    }
  };

  const handleAdminSaveMainContent = async (cfg: MainSiteContentConfig) => {
    const ref = doc(db, 'siteContent', 'mainContent');
    try {
      const clean = (val: string, maxLen: number, fallback: string) =>
        (val.trim() || fallback).slice(0, maxLen);
      await setDoc(ref, {
        id: 'mainContent',
        heroEyebrow: clean(cfg.heroEyebrow, 100, DEFAULT_MAIN_SITE_CONTENT.heroEyebrow),
        heroLeader: clean(cfg.heroLeader, 100, DEFAULT_MAIN_SITE_CONTENT.heroLeader),
        heroRegion: clean(cfg.heroRegion, 100, DEFAULT_MAIN_SITE_CONTENT.heroRegion),
        heroTitle: clean(cfg.heroTitle, 160, DEFAULT_MAIN_SITE_CONTENT.heroTitle),
        heroSubtitle: clean(cfg.heroSubtitle, 400, DEFAULT_MAIN_SITE_CONTENT.heroSubtitle),
        heroSubscribeLabel: clean(
          cfg.heroSubscribeLabel,
          60,
          DEFAULT_MAIN_SITE_CONTENT.heroSubscribeLabel,
        ),
        heroAidLabel: clean(cfg.heroAidLabel, 60, DEFAULT_MAIN_SITE_CONTENT.heroAidLabel),
        storeEyebrow: clean(cfg.storeEyebrow, 100, DEFAULT_MAIN_SITE_CONTENT.storeEyebrow),
        storeTitle: clean(cfg.storeTitle, 160, DEFAULT_MAIN_SITE_CONTENT.storeTitle),
        storeSubtitle: clean(cfg.storeSubtitle, 400, DEFAULT_MAIN_SITE_CONTENT.storeSubtitle),
        storyEyebrow: clean(cfg.storyEyebrow, 100, DEFAULT_MAIN_SITE_CONTENT.storyEyebrow),
        storyTitle: clean(cfg.storyTitle, 160, DEFAULT_MAIN_SITE_CONTENT.storyTitle),
        storyBody: clean(cfg.storyBody, 1000, DEFAULT_MAIN_SITE_CONTENT.storyBody),
        integrityTitle: clean(cfg.integrityTitle, 100, DEFAULT_MAIN_SITE_CONTENT.integrityTitle),
        integrityBody: clean(cfg.integrityBody, 500, DEFAULT_MAIN_SITE_CONTENT.integrityBody),
        step1Title: clean(cfg.step1Title, 80, DEFAULT_MAIN_SITE_CONTENT.step1Title),
        step1Body: clean(cfg.step1Body, 240, DEFAULT_MAIN_SITE_CONTENT.step1Body),
        step2Title: clean(cfg.step2Title, 80, DEFAULT_MAIN_SITE_CONTENT.step2Title),
        step2Body: clean(cfg.step2Body, 240, DEFAULT_MAIN_SITE_CONTENT.step2Body),
        step3Title: clean(cfg.step3Title, 80, DEFAULT_MAIN_SITE_CONTENT.step3Title),
        step3Body: clean(cfg.step3Body, 240, DEFAULT_MAIN_SITE_CONTENT.step3Body),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteContent/mainContent');
    }
  };

  const handleAdminSaveNewsAppearance = async (cfg: NewsAppearanceConfig) => {
    const ref = doc(db, 'newsConfig', 'appearance');
    try {
      await setDoc(ref, {
        id: 'appearance',
        forcedTrendingNewsId: (cfg.forcedTrendingNewsId || '').trim().slice(0, 100),
        cardLayout: cfg.cardLayout,
        cardCorners: cfg.cardCorners,
        showImages: Boolean(cfg.showImages),
        showCategoryBadge: Boolean(cfg.showCategoryBadge),
        showSourceLabel: Boolean(cfg.showSourceLabel),
        showTimeTag: Boolean(cfg.showTimeTag),
        accentHex: (cfg.accentHex || '#D91E2A').trim().slice(0, 16),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'newsConfig/appearance');
    }
  };

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const defaultDisplayName = profile?.displayName || user?.displayName || '';
  const effectiveAdminMode = false;
  const freeDuvetsCount =
    14820 +
    (isAdmin
      ? adminApplications
          .filter((a) => a.status === 'approved' || a.status === 'dispatched')
          .reduce((sum, a) => sum + a.duvetQuantityRequested, 0)
      : siteNotifications.filter((n) => n.kind === 'application' && n.message.includes('received'))
          .length);
  const subscribersCount =
    18450 +
    (isAdmin
      ? adminSubscriptions.filter((s) => s.status === 'active').length
      : siteNotifications.filter((n) => n.kind === 'subscription').length);
  const upcomingMeetingsCount = events.filter((e) => e.status !== 'completed').length;

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-950 overflow-x-clip w-full pb-14 md:pb-0">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={totalBagCount}
        onOpenCart={() => setCartOpen(true)}
        isSignedIn={Boolean(user)}
      />

      <main className="flex-1">
        {activeView === 'admin' ? (
          <AdminWorkspace
            isSignedIn={Boolean(user)}
            isVerifiedAdmin={isVerifiedAdmin}
            isCredentialAuthenticated={Boolean(adminBearerToken)}
            adminUsername={adminUsername}
            credentialRecord={adminCredentialRecord}
            userEmail={user?.email ?? null}
            displayName={profile?.displayName ?? user?.displayName ?? null}
            events={events}
            duvets={duvets}
            areaButtons={areaButtons}
            villages={villages}
            eventTypes={eventTypes}
            subscribeFormConfig={subscribeFormConfig}
            websiteForms={websiteForms}
            news={news}
            newsAppearance={newsAppearance}
            applications={adminApplications}
            orders={adminOrders}
            contributions={adminContributions}
            subscriptions={adminSubscriptions}
            issues={adminContactIssues}
            pollVotes={adminPollVotes}
            mainContent={mainContent}
            initialTab={adminAccountTab}
            initialContentSubTab={adminContentTab}
            onBackToSite={() => handleNavigate('home')}
            onGoToMemberAccount={() => {
              setActiveView('login');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAdminCredentialSignIn={handleAdminCredentialSignIn}
            onAdminGoogleSignIn={handleAdminGoogleSignIn}
            onSaveAdminCredentials={handleAdminSaveCredentials}
            onSignOut={handleSignOut}
            onToggleSubscriptionStatus={handleToggleSubscriptionStatus}
            onDeleteSubscription={handleAdminDeleteSubscription}
            onUpdateAidStatus={handleAdminUpdateAidStatus}
            onUpdateOrderStatus={handleAdminUpdateOrderStatus}
            onUpdateIssueStatus={handleAdminUpdateIssueStatus}
            onSaveMainContent={handleAdminSaveMainContent}
            onSaveDuvet={handleAdminSaveDuvet}
            onDeleteDuvet={handleAdminDeleteDuvet}
            onSaveEvent={handleAdminSaveEvent}
            onDeleteEvent={handleAdminDeleteEvent}
            onSaveAreaButton={handleAdminSaveAreaButton}
            onDeleteAreaButton={handleAdminDeleteAreaButton}
            onSaveVillage={handleAdminSaveVillage}
            onDeleteVillage={handleAdminDeleteVillage}
            onSaveEventType={handleAdminSaveEventType}
            onDeleteEventType={handleAdminDeleteEventType}
            onSaveSubscribeFormConfig={handleAdminSaveSubscribeFormConfig}
            onSaveWebsiteFormConfig={handleAdminSaveWebsiteFormConfig}
            onSaveNews={handleAdminSaveNews}
            onDeleteNews={handleAdminDeleteNews}
            onSaveNewsAppearance={handleAdminSaveNewsAppearance}
          />
        ) : activeView === 'login' ? (
          <LoginPage
            isSignedIn={Boolean(user)}
            userEmail={user?.email ?? null}
            profile={profile}
            privateInfo={privateInfo}
            subscriptions={subscriptions}
            orders={orders}
            applications={applications}
            contributions={contributions}
            cart={cart}
            hasNeighbourGiftReward={hasNeighbourGiftReward}
            myIssuesCount={contactIssues.length}
            villages={villageNames}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onSaveProfile={handleSaveProfile}
            onCancelOrder={handleCancelOrder}
            onUpdateCartQty={handleUpdateCartQty}
            onRemoveCartItem={handleRemoveCartItem}
            onOpenCart={() => setCartOpen(true)}
          />
        ) : activeView === 'news' ? (
          <KisiiNewsSection
            news={news}
            firestoreNewsIds={firestoreNews.map((n) => n.id)}
            newsAppearance={newsAppearance}
            isAdmin={isAdmin}
            adminMode={effectiveAdminMode}
            onSaveNews={handleAdminSaveNews}
            onDeleteNews={handleAdminDeleteNews}
            onUpdateLikeCount={handleUpdateNewsLikeCount}
          />
        ) : activeView === 'about' ? (
          <AboutUsSection
            mainContent={mainContent}
            villagesCount={villageNames.length}
            freeDuvetsCount={freeDuvetsCount}
            subscribersCount={subscribersCount}
            upcomingEventsCount={upcomingMeetingsCount}
            onNavigate={handleNavigate}
          />
        ) : activeView === 'contact' ? (
          <ContactUsSection
            villages={villageNames}
            formConfig={websiteForms.contactForm}
            isSignedIn={Boolean(user)}
            defaultName={defaultDisplayName}
            defaultEmail={user?.email || privateInfo?.email || ''}
            myIssues={contactIssues}
            onSubmitIssue={handleSubmitContactIssue}
          />
        ) : (
          <>
            <HeroSection
              nextEvent={heroNextEvent}
              events={events}
              freeDuvetsCount={freeDuvetsCount}
              subscribersCount={subscribersCount}
              upcomingMeetingsCount={upcomingMeetingsCount}
              notifications={siteNotifications}
              mainContent={mainContent}
              adminMode={effectiveAdminMode}
              onOpenAdminAccount={() => {
                setAdminAccountTab('subscribers');
                handleNavigate('login');
              }}
              onOpenAdminSiteContent={(tab = 'hero') => {
                setAdminContentTab(tab);
                setAdminAccountTab('siteContent');
                handleNavigate('login');
              }}
              onSubscribeClick={() => handleNavigate('events')}
              onShopClick={() => handleNavigate('duvets')}
              onApplyAidClick={() => handleNavigate('aid')}
            />
            <EventsSection
              events={events}
              areaButtons={areaButtons}
              villages={villages}
              eventTypes={eventTypes}
              subscribeFormConfig={subscribeFormConfig}
              defaultName={defaultDisplayName}
              onSubmitSubscription={handleSubmitSubscription}
              adminMode={effectiveAdminMode}
              onAdminSaveEvent={handleAdminSaveEvent}
              onAdminDeleteEvent={handleAdminDeleteEvent}
              onAdminSaveAreaButton={handleAdminSaveAreaButton}
              onAdminDeleteAreaButton={handleAdminDeleteAreaButton}
              onAdminReorderAreaButtons={handleAdminReorderAreaButtons}
              onAdminSaveVillage={handleAdminSaveVillage}
              onAdminDeleteVillage={handleAdminDeleteVillage}
              onAdminSaveEventType={handleAdminSaveEventType}
              onAdminDeleteEventType={handleAdminDeleteEventType}
              onAdminReorderEventTypes={handleAdminReorderEventTypes}
              onAdminSaveSubscribeFormConfig={handleAdminSaveSubscribeFormConfig}
            />
            <DuvetStoreSection
              duvets={duvets}
              villages={villageNames}
              isSignedIn={Boolean(user)}
              defaultName={defaultDisplayName}
              onRequestSignIn={() => handleNavigate('login')}
              onAddToCart={handleAddToCart}
              onOpenCart={() => setCartOpen(true)}
              onContributeDuvet={handleContributeDuvet}
              hasNeighbourGiftReward={hasNeighbourGiftReward}
              mainContent={mainContent}
              giftFormConfig={websiteForms.giftForm}
              adminMode={effectiveAdminMode}
              contributions={adminContributions}
              orders={adminOrders}
              onAdminSaveDuvet={handleAdminSaveDuvet}
              onAdminDeleteDuvet={handleAdminDeleteDuvet}
              onAdminUpdateOrderStatus={handleAdminUpdateOrderStatus}
              onOpenAdminSiteContent={(tab = 'store') => {
                setAdminContentTab(tab);
                setAdminAccountTab('siteContent');
                handleNavigate('login');
              }}
            />
            <AidApplicationSection
              villages={villageNames}
              isSignedIn={Boolean(user)}
              defaultName={defaultDisplayName}
              onRequestSignIn={() => handleNavigate('login')}
              onSubmitApplication={handleSubmitAidApplication}
              mainContent={mainContent}
              formConfig={websiteForms.aidForm}
              adminMode={effectiveAdminMode}
              onOpenAdminSiteContent={(tab = 'story') => {
                setAdminContentTab(tab);
                setAdminAccountTab('siteContent');
                handleNavigate('login');
              }}
            />
          </>
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        isAdminSession={Boolean(adminBearerToken)}
        adminMode={effectiveAdminMode}
      />

      {authReady && !welcomePopupsDone && !isAdmin && !adminPortalActive && activeView !== 'admin' && (
        <WelcomePopups
          villages={villageNames}
          hasNeighbourGiftReward={hasNeighbourGiftReward}
          onGoToStore={() => handleNavigate('duvets')}
          onGoToFreeDuvet={() => handleNavigate('aid')}
          onGoToNews={() => handleNavigate('news')}
          onSelectOriginVillage={(village) => {
            try {
              localStorage.setItem('eduve_visitor_village', village);
            } catch {
              // ignore storage error
            }
          }}
          onSubmitPollVote={handleSubmitPollVote}
          onFinish={() => setWelcomePopupsDone(true)}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        villages={villageNames}
        formConfig={websiteForms.checkoutForm}
        hasNeighbourGiftReward={hasNeighbourGiftReward}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        isSignedIn={Boolean(user)}
        defaultName={defaultDisplayName}
        onRequestSignIn={() => {
          setCartOpen(false);
          handleNavigate('login');
        }}
        onPlaceOrder={handlePlaceOrder}
      />

      {/* Smartphone Bottom Navigation Dock for thumb-friendly mobile maneuvering */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-neutral-950/95 backdrop-blur-md border-t border-neutral-800 text-white grid grid-cols-6"
      >
        {(
          [
            { section: 'news' as AppSection, label: 'News', Icon: Newspaper },
            { section: 'events' as AppSection, label: 'Events', Icon: CalendarDays },
            { section: 'duvets' as AppSection, label: 'Duvets', Icon: ShoppingBag },
            { section: 'aid' as AppSection, label: 'Apply Now', Icon: ShieldCheck },
            { section: 'contact' as AppSection, label: 'Contact', Icon: Headphones },
            {
              section: 'login' as AppSection,
              label: user ? 'Account' : 'Login',
              Icon: UserIcon,
            },
          ] as const
        ).map(({ section, label, Icon }) => {
          const isActive =
            activeView === section ||
            (section === 'events' && activeView === 'home');
          return (
            <button
              key={section}
              type="button"
              onClick={() => handleNavigate(section)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive ? 'text-[#FF3B47]' : 'text-neutral-300 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
