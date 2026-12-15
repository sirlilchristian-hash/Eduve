export type AppSection = 'home' | 'events' | 'duvets' | 'aid' | 'news' | 'about' | 'contact' | 'login' | 'admin';

export type NewsCategory =
  | 'Community'
  | 'Development'
  | 'Education & Bursary'
  | 'County Assembly'
  | 'Agriculture & Trade'
  | 'Civic Outreach';

export interface ExternalNewsLink {
  label: string;
  url: string;
}

export interface KisiiNewsItem {
  id: string;
  title: string;
  category: NewsCategory;
  summary: string;
  content: string;
  sourceLabel: string;
  imageUrl?: string;
  externalLinks?: ExternalNewsLink[];
  timeAgoText?: string;
  featured?: boolean;
  likeCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EventCategory = string;
export type EventStatus = 'upcoming' | 'live' | 'completed';

export type DuvetCategory = 'Thermal Heavy' | 'All-Season' | 'Organic Cotton' | 'Community Relief';

export type VulnerabilityCategory =
  | 'elderly'
  | 'single_parent'
  | 'disability'
  | 'flood_displaced'
  | 'orphan_care';

export type EvidenceDocumentType =
  | 'household_photo'
  | 'chief_letter'
  | 'clinic_or_school_note';

export type AidStatus = 'submitted' | 'under_review' | 'approved' | 'dispatched' | 'declined';
export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';

export const PHONE_REGEX = /^[+]?[0-9]{9,15}$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const FIELD_LIMITS = {
  displayNameMax: 100,
  wardMax: 80,
  phoneMin: 9,
  phoneMax: 16,
  addressMin: 4,
  addressMax: 240,
  villageMin: 2,
  villageMax: 140,
  summaryMin: 20,
  summaryMax: 1200,
  captionMin: 5,
  captionMax: 300,
  reviewNoteMax: 400,
  eventIdsMax: 20,
} as const;

export const WARDS = [
  'Bokimonge',
  'Kisii Central',
  'Bobaracho',
  'Keumbu',
  'Masimba',
  'Kitutu Central',
  'Nyaribari Chache',
  'Suneka / Bonchari',
  'Ogembo / Bomachoge',
  'Marani',
] as const;

export const VULNERABILITY_LABELS: Record<VulnerabilityCategory, string> = {
  elderly: 'Elderly Person Living Alone or Needing Care',
  single_parent: 'Single Parent Raising Children',
  disability: 'Family Member Living with Disability',
  flood_displaced: 'Home Damaged by Rain or Floods',
  orphan_care: 'Grandparent or Child-Led Household',
};

export const EVIDENCE_TYPE_LABELS: Record<EvidenceDocumentType, string> = {
  household_photo: 'Photo of the Home or Bedding Need',
  chief_letter: 'Letter from Area Chief or Village Elder',
  clinic_or_school_note: 'Note from Local Clinic or School',
};

export interface CampaignEvent {
  id: string;
  title: string;
  category: EventCategory;
  ward: string;
  venue: string;
  eventDateIso: string;
  timeLabel: string;
  summary: string;
  duvetAllocation: number;
  status: EventStatus;
  imageUrl?: string;
  showImage: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AreaButton {
  id: string;
  label: string;
  filterValue: string;
  order: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VillageOption {
  id: string;
  name: string;
  order: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventTypeOption {
  id: string;
  name: string;
  legacyKey?: string;
  order: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscribeFormConfig {
  id: string;
  headingTop: string;
  headingHighlight: string;
  subtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  villageLabel: string;
  reachPrompt: string;
  smsLabel: string;
  whatsappLabel: string;
  eventsLabel: string;
  submitLabel: string;
  successTitle: string;
  successSignature: string;
  updatedAt?: unknown;
}

export const DEFAULT_SUBSCRIBE_FORM_CONFIG: SubscribeFormConfig = {
  id: 'subscribeForm',
  headingTop: 'Subscribe by',
  headingHighlight: 'selecting events',
  subtitle: 'Stay informed. Never miss an important update!',
  nameLabel: 'Your Name',
  namePlaceholder: 'e.g. Mary Moraa',
  emailLabel: 'Your Email Address',
  emailPlaceholder: 'e.g. mary@gmail.com',
  phoneLabel: 'Your Phone Number',
  phonePlaceholder: '0712 345 678',
  villageLabel: 'Village Name',
  reachPrompt: 'How should we reach/text you?',
  smsLabel: 'SMS',
  whatsappLabel: 'WhatsApp',
  eventsLabel: 'Choose Events to Follow',
  submitLabel: 'Subscribe',
  successTitle: 'You’re Subscribed!',
  successSignature: 'Vote Anthony',
};

export interface AidFormConfig {
  id: 'aidForm';
  formTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  familyHeadLabel: string;
  familyHeadPlaceholder: string;
  wardLabel: string;
  villageLabel: string;
  villagePlaceholder: string;
  householdSizeLabel: string;
  duvetsNeededLabel: string;
  elderSectionTitle: string;
  elderNameLabel: string;
  elderNamePlaceholder: string;
  elderPhoneLabel: string;
  elderPhonePlaceholder: string;
  categoryLabel: string;
  summaryLabel: string;
  summaryPlaceholder: string;
  docsSectionTitle: string;
  idCardUploadTitle: string;
  birthCertsUploadTitle: string;
  proofTypeLabel: string;
  proofCaptionLabel: string;
  proofCaptionPlaceholder: string;
  proofUploadTitle: string;
  submitButtonLabel: string;
  signInButtonLabel: string;
  updatedAt?: unknown;
}

export const DEFAULT_AID_FORM_CONFIG: AidFormConfig = {
  id: 'aidForm',
  formTitle: 'Apply for free Duvet — Verification Form',
  nameLabel: 'Your Full Name',
  namePlaceholder: 'e.g. Grace Kemunto',
  phoneLabel: 'Your Phone Number',
  phonePlaceholder: '0712345678',
  familyHeadLabel: 'Name of Family Head / Guardian',
  familyHeadPlaceholder: 'e.g. Mama Esther Kwamboka',
  wardLabel: 'Area / Ward',
  villageLabel: 'Village or Estate',
  villagePlaceholder: "e.g. Boitang'are",
  householdSizeLabel: 'People in Home',
  duvetsNeededLabel: 'Duvets Needed (1–6)',
  elderSectionTitle: 'Village Elder Details for Verification',
  elderNameLabel: 'Village Elder’s Name',
  elderNamePlaceholder: 'e.g. Mzee Peter Nyakundi',
  elderPhoneLabel: 'Village Elder’s Phone Number',
  elderPhonePlaceholder: '0722334455',
  categoryLabel: 'Who Needs Help Most?',
  summaryLabel: 'Tell Us About the Family’s Need',
  summaryPlaceholder:
    'Explain honestly why this family needs free duvets (for example: elderly grandmother caring for three young grandchildren).',
  docsSectionTitle: 'Upload Required Documents for Integrity Review',
  idCardUploadTitle: '1. Copy of Your ID Card',
  birthCertsUploadTitle: '2. Family Birth Certificates',
  proofTypeLabel: '3. Additional Proof Type',
  proofCaptionLabel: 'Short Note About This Photo or Letter',
  proofCaptionPlaceholder: 'e.g. Chief letter & home roof photo',
  proofUploadTitle: '3. Upload Home Photo or Elder Letter',
  submitButtonLabel: 'Submit Application for Review',
  signInButtonLabel: 'Sign in with Google to Apply',
};

export interface GiftFormConfig {
  id: 'giftForm';
  badgeText: string;
  formTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  wardLabel: string;
  qtyLabel: string;
  duvetNameLabel: string;
  duvetNamePlaceholder: string;
  sizeLabel: string;
  warmthLabel: string;
  photoUploadLabel: string;
  noteLabel: string;
  notePlaceholder: string;
  submitButtonLabel: string;
  signInButtonLabel: string;
  updatedAt?: unknown;
}

export const DEFAULT_GIFT_FORM_CONFIG: GiftFormConfig = {
  id: 'giftForm',
  badgeText: 'Gift Neighbour · Unlock 1/4 Off Your Duvet',
  formTitle: 'Gift a Duvet to a Neighbour',
  nameLabel: 'Your Name',
  namePlaceholder: 'Full name',
  phoneLabel: 'Phone Number',
  phonePlaceholder: '0712345678',
  wardLabel: 'Your Area / Ward',
  qtyLabel: 'Number of Duvets',
  duvetNameLabel: 'Duvet Name / Description',
  duvetNamePlaceholder: 'e.g. Heavy Blue Family Duvet (New)',
  sizeLabel: 'Size',
  warmthLabel: 'Warmth Level',
  photoUploadLabel: 'Optional: Upload Duvet Photo',
  noteLabel: 'Short Note (Optional)',
  notePlaceholder: 'e.g. Drop-off at Kisii office on Saturday morning.',
  submitButtonLabel: 'Confirm Gift Neighbour (Unlock 1/4 Off)',
  signInButtonLabel: 'Sign in with Google to Gift Neighbour',
};

export interface ContactFormConfig {
  id: 'contactForm';
  bannerTitle: string;
  bannerSubtitle: string;
  formTitle: string;
  formSubtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  wardLabel: string;
  categoryLabel: string;
  refLabel: string;
  refPlaceholder: string;
  subjectLabel: string;
  subjectPlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  submitButtonLabel: string;
  updatedAt?: unknown;
}

export const DEFAULT_CONTACT_FORM_CONFIG: ContactFormConfig = {
  id: 'contactForm',
  bannerTitle: 'Contact Us',
  bannerSubtitle:
    'Report an order, delivery, application, SMS reminder, or website issue. Every submission is recorded directly with the administration team.',
  formTitle: 'Record Your Issue or Inquiry',
  formSubtitle:
    'Fill in your details below so our team can trace your request and respond via email, SMS, or phone.',
  nameLabel: 'Your Full Name',
  namePlaceholder: 'e.g. Mary Moraa',
  phoneLabel: 'Phone Number',
  phonePlaceholder: '0712345678',
  emailLabel: 'Email Address',
  emailPlaceholder: 'you@gmail.com',
  wardLabel: 'Area / Ward',
  categoryLabel: 'Issue Category',
  refLabel: 'Order or Reference # (Optional)',
  refPlaceholder: 'e.g. EDU-4821',
  subjectLabel: 'Subject',
  subjectPlaceholder: 'Short summary of the issue',
  descriptionLabel: 'Describe the Issue',
  descriptionPlaceholder:
    'Explain what happened, including any dates, location details, or delivery stage...',
  submitButtonLabel: 'Submit & Record Issue',
};

export interface CheckoutFormConfig {
  id: 'checkoutForm';
  drawerTitle: string;
  formTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  wardLabel: string;
  addressLabel: string;
  addressPlaceholder: string;
  paymentPrompt: string;
  mpesaLabel: string;
  codLabel: string;
  submitButtonLabel: string;
  signInButtonLabel: string;
  updatedAt?: unknown;
}

export const DEFAULT_CHECKOUT_FORM_CONFIG: CheckoutFormConfig = {
  id: 'checkoutForm',
  drawerTitle: 'Your Duvet Bag',
  formTitle: 'Where Should We Deliver?',
  nameLabel: 'Your Name',
  namePlaceholder: 'Full name',
  phoneLabel: 'Phone Number',
  phonePlaceholder: '0712345678',
  wardLabel: 'Area / Ward',
  addressLabel: 'Estate, Market, or Stage Landmark',
  addressPlaceholder: 'e.g. Opposite Keumbu Stage, Plot 14',
  paymentPrompt: 'How Would You Like to Pay?',
  mpesaLabel: 'Pay with M-Pesa',
  codLabel: 'Pay on Delivery',
  submitButtonLabel: 'Confirm Order',
  signInButtonLabel: 'Sign in to Proceed to Payment',
};

export interface WebsiteFormsConfigBundle {
  aidForm: AidFormConfig;
  giftForm: GiftFormConfig;
  contactForm: ContactFormConfig;
  checkoutForm: CheckoutFormConfig;
}

export const DEFAULT_WEBSITE_FORMS_BUNDLE: WebsiteFormsConfigBundle = {
  aidForm: DEFAULT_AID_FORM_CONFIG,
  giftForm: DEFAULT_GIFT_FORM_CONFIG,
  contactForm: DEFAULT_CONTACT_FORM_CONFIG,
  checkoutForm: DEFAULT_CHECKOUT_FORM_CONFIG,
};

export interface MainSiteContentConfig {
  id: string;
  heroEyebrow: string;
  heroLeader: string;
  heroRegion: string;
  heroTitle: string;
  heroSubtitle: string;
  heroSubscribeLabel: string;
  heroAidLabel: string;
  storeEyebrow: string;
  storeTitle: string;
  storeSubtitle: string;
  storyEyebrow: string;
  storyTitle: string;
  storyBody: string;
  integrityTitle: string;
  integrityBody: string;
  step1Title: string;
  step1Body: string;
  step2Title: string;
  step2Body: string;
  step3Title: string;
  step3Body: string;
  updatedAt?: unknown;
}

export const DEFAULT_MAIN_SITE_CONTENT: MainSiteContentConfig = {
  id: 'mainContent',
  heroEyebrow: 'Community Support & Warmth',
  heroLeader: 'Hon. Anthony Ndege Machoka · Bokimonge Ward 2027 MCA Aspirant',
  heroRegion: 'Bokimonge Ward & Nearby Wards',
  heroTitle: 'Warmth for every home, open service in every area.',
  heroSubtitle:
    'See upcoming community meetings and subscribe with your phone number, buy quality duvets or donate one in good faith, and apply for free duvets for families in need.',
  heroSubscribeLabel: 'Subscribe',
  heroAidLabel: 'Apply for free Duvet',
  storeEyebrow: 'Duvet Store & Community Giving',
  storeTitle: 'Buy Quality Duvets or Gift a Neighbour in Good Faith',
  storeSubtitle:
    'Shop warm, durable duvets for your home or click Gift Neighbour to donate a duvet and unlock 1/4 (25%) off any duvet you buy for yourself.',
  storyEyebrow: 'Our Story · Bokimonge Ward 2027 MCA Aspirant',
  storyTitle: 'Hon. Anthony Ndege Machoka — Bokimonge Ward 2027 MCA Aspirant',
  storyBody:
    'Born and raised in Bokimonge Ward, Hon. Anthony Ndege Machoka (Bokimonge Ward 2027 MCA Aspirant) grew up witnessing how biting highland nights weigh heaviest on elderly grandparents, widows, and young families. Long before seeking public office, Anthony walked village paths listening to neighbours and rallying friends, local elders, and well-wishers to share warm duvets, keep children in school, and stand with vulnerable homes in dignity. Today, through honest leadership and transparent community action, he continues to unite Bokimonge and neighbouring wards so help reaches genuine families openly and directly.',
  integrityTitle: 'Integrity Comes First',
  integrityBody:
    'All we ask for when applying is honesty and integrity. Applications that do not meet our integrity threshold are declined by our administration so every free duvet reaches a family that truly needs it.',
  step1Title: '1. Copy of ID Card',
  step1Body: 'Submit a clear copy of your National ID card to confirm your identity.',
  step2Title: '2. Birth Certificates',
  step2Body: 'Upload birth certificates of the family members who need warmth.',
  step3Title: '3. Village Elder',
  step3Body: 'Provide your village elder’s phone number so our admin can verify and review.',
};

export interface DuvetProduct {
  id: string;
  name: string;
  subtitle: string;
  category: DuvetCategory;
  sizeLabel: string;
  togRating: string;
  priceKes: number;
  stockCount: number;
  imageUrl?: string;
  showImage?: boolean;
  swatchColors: [string, string];
  fabricNote: string;
  communityMatch: boolean;
  isUserContribution?: boolean;
  contributorName?: string;
  contributorUid?: string;
}

export interface DuvetContribution {
  id: string;
  ownerId: string;
  donorName: string;
  donorPhone: string;
  ward: string;
  duvetId: string;
  duvetName: string;
  quantity: number;
  message?: string;
  imageUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  product: DuvetProduct;
  quantity: number;
}

export interface PhoneSubscription {
  id: string;
  ownerId: string;
  fullName: string;
  email?: string;
  phoneNumber: string;
  ward: string;
  eventIds: string[];
  channel: 'sms' | 'whatsapp' | 'both';
  status: 'active' | 'paused';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DuvetOrder {
  id: string;
  ownerId: string;
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  phoneNumber: string;
  deliveryWard: string;
  deliveryAddress: string;
  itemIds: string[];
  itemSummary: string;
  itemCount: number;
  totalKes: number;
  paymentMethod: 'mpesa' | 'cod';
  status: OrderStatus;
  deliveryRider?: string;
  deliveryNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AidApplication {
  id: string;
  ownerId: string;
  applicantName: string;
  applicantEmail?: string;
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
  idCardUrl?: string;
  birthCertsUrl?: string;
  elderName?: string;
  elderPhone?: string;
  duvetQuantityRequested: number;
  status: AidStatus;
  reviewNote?: string;
  approvalSentNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  ward: string;
  photoUrl?: string;
}

export interface UserPrivateInfo {
  ownerId: string;
  email: string;
  phoneNumber?: string;
  defaultAddress?: string;
}

export function normalizeKenyanPhone(raw: string): string {
  const stripped = raw.replace(/[\s\-()]/g, '');
  if (/^0[17][0-9]{8}$/.test(stripped)) {
    return `+254${stripped.slice(1)}`;
  }
  if (/^254[17][0-9]{8}$/.test(stripped)) {
    return `+${stripped}`;
  }
  return stripped;
}

export type SiteNotificationKind =
  | 'event'
  | 'duvet'
  | 'price'
  | 'subscription'
  | 'application'
  | 'member'
  | 'order'
  | 'issue';

export interface SiteNotification {
  id: string;
  actorUid: string;
  message: string;
  kind: SiteNotificationKind;
  createdAt?: unknown;
}

export type IssueCategory =
  | 'Order & Delivery Issue'
  | 'Free Duvet Application'
  | 'Event & SMS Alerts'
  | 'Website Bug'
  | 'General Inquiry';

export type IssueStatus = 'open' | 'in_progress' | 'resolved';

export interface ContactIssue {
  id: string;
  ownerId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  ward: string;
  issueCategory: IssueCategory;
  referenceCode?: string;
  subject: string;
  description: string;
  status: IssueStatus;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PollVote {
  id: string;
  ownerId: string;
  choice: 'yes' | 'no';
  voterName?: string;
  createdAt?: unknown;
}

export interface AdminCredentialRecord {
  id: string;
  usernameMode: 'any' | 'custom';
  encryptedUsername: string;
  encryptedPassword: string;
  usernameHash: string;
  passwordHash: string;
  encryptionCipher: string;
  updatedBy?: string;
  updatedAtIso?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NewsAppearanceConfig {
  id: string;
  cardLayout: 'grid' | 'compact' | 'editorial';
  cardCorners: 'soft' | 'rounded' | 'sharp';
  showImages: boolean;
  showCategoryBadge: boolean;
  showSourceLabel: boolean;
  showTimeTag: boolean;
  accentHex: string;
  forcedTrendingNewsId: string;
  updatedAt?: unknown;
}

export const DEFAULT_NEWS_APPEARANCE_CONFIG: NewsAppearanceConfig = {
  id: 'appearance',
  cardLayout: 'grid',
  cardCorners: 'rounded',
  showImages: true,
  showCategoryBadge: true,
  showSourceLabel: true,
  showTimeTag: true,
  accentHex: '#D91E2A',
  forcedTrendingNewsId: '',
};

export function getNeighbourDiscountPrice(priceKes: number, hasGiftReward: boolean): number {
  if (!hasGiftReward || priceKes <= 0) return priceKes;
  return Math.round(priceKes * 0.75);
}

export function formatFancyEventDate(isoDate: string): {
  weekday: string;
  monthLong: string;
  monthShort: string;
  dayNum: string;
  year: string;
  fullLabel: string;
  shortLabel: string;
} {
  const parsed = new Date(`${isoDate}T10:00:00+03:00`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      weekday: 'Scheduled',
      monthLong: '',
      monthShort: '',
      dayNum: '--',
      year: '',
      fullLabel: isoDate,
      shortLabel: isoDate,
    };
  }
  const weekday = parsed.toLocaleDateString('en-US', { weekday: 'long' });
  const weekdayShort = parsed.toLocaleDateString('en-US', { weekday: 'short' });
  const monthLong = parsed.toLocaleDateString('en-US', { month: 'long' });
  const monthShort = parsed.toLocaleDateString('en-US', { month: 'short' });
  const dayNum = String(parsed.getDate());
  const year = String(parsed.getFullYear());
  return {
    weekday,
    monthLong,
    monthShort,
    dayNum,
    year,
    fullLabel: `${weekday}, ${dayNum} ${monthLong} ${year}`,
    shortLabel: `${weekdayShort}, ${dayNum} ${monthShort} ${year}`,
  };
}

export function parseEventTargetMs(eventDateIso: string, timeLabel?: string): number {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec((eventDateIso || '').trim());
  if (!dateMatch) {
    const fallback = Date.parse(eventDateIso);
    return Number.isNaN(fallback) ? 0 : fallback;
  }

  let hours = 9;
  let minutes = 0;

  const cleanTime = (timeLabel || '').trim();
  const timeMatch = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i.exec(cleanTime);
  if (timeMatch) {
    let parsedHour = Number(timeMatch[1]);
    const parsedMin = timeMatch[2] ? Number(timeMatch[2]) : 0;
    const meridiem = timeMatch[3]?.toLowerCase();

    if (meridiem === 'pm' && parsedHour < 12) {
      parsedHour += 12;
    } else if (meridiem === 'am' && parsedHour === 12) {
      parsedHour = 0;
    }

    if (parsedHour >= 0 && parsedHour <= 23 && parsedMin >= 0 && parsedMin <= 59) {
      hours = parsedHour;
      minutes = parsedMin;
    }
  }

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const isoString = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}T${hh}:${mm}:00+03:00`;
  const ms = Date.parse(isoString);
  return Number.isNaN(ms) ? 0 : ms;
}

export async function compressAndUploadImage(file: File): Promise<string> {
  const compressed = await new Promise<{ mimeType: string; dataBase64: string }>(
    (resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const maxDim = 1200;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Image processing is not available in this browser.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          URL.revokeObjectURL(objectUrl);
          resolve({ mimeType: 'image/jpeg', dataBase64: dataUrl });
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not open the selected photo.'));
      };
      img.src = objectUrl;
    },
  );

  const response = await fetch('/api/evidence/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(compressed),
  });
  const json = await response.json();
  if (!response.ok || typeof json.evidenceUrl !== 'string') {
    throw new Error(json.error || 'Photo upload failed.');
  }
  return json.evidenceUrl;
}
