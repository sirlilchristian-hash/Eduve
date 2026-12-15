import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flame,
  Gift,
  Headphones,
  IdCard,
  ImagePlus,
  LayoutGrid,
  MapPin,
  Minus,
  Newspaper,
  Package,
  Palette,
  Pencil,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ThumbsUp,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  AidFormConfig,
  AreaButton,
  CampaignEvent,
  CheckoutFormConfig,
  ContactFormConfig,
  DEFAULT_NEWS_APPEARANCE_CONFIG,
  DEFAULT_WEBSITE_FORMS_BUNDLE,
  DuvetCategory,
  DuvetProduct,
  EVIDENCE_TYPE_LABELS,
  EventStatus,
  EventTypeOption,
  GiftFormConfig,
  KisiiNewsItem,
  MainSiteContentConfig,
  NewsAppearanceConfig,
  NewsCategory,
  SubscribeFormConfig,
  VULNERABILITY_LABELS,
  VillageOption,
  WebsiteFormsConfigBundle,
  compressAndUploadImage,
  formatFancyEventDate,
} from '../types';

export type AdminSiteEditorTab = 'duvets' | 'events' | 'villages' | 'forms' | 'newsEdit';

interface AdminSiteEditorsProps {
  activeTab: AdminSiteEditorTab;
  duvets: DuvetProduct[];
  events: CampaignEvent[];
  areaButtons: AreaButton[];
  villages: VillageOption[];
  eventTypes: EventTypeOption[];
  subscribeFormConfig: SubscribeFormConfig;
  websiteForms?: WebsiteFormsConfigBundle;
  mainContent: MainSiteContentConfig;
  news: KisiiNewsItem[];
  newsAppearance: NewsAppearanceConfig;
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
  onSaveMainContent: (cfg: MainSiteContentConfig) => Promise<void>;
  onSaveNews: (item: KisiiNewsItem) => Promise<void>;
  onDeleteNews: (newsId: string) => Promise<void>;
  onSaveNewsAppearance: (cfg: NewsAppearanceConfig) => Promise<void>;
  onGoToNextTab?: (next: AdminSiteEditorTab) => void;
}

export function AdminSiteEditors({
  activeTab,
  duvets,
  events,
  areaButtons,
  villages,
  eventTypes,
  subscribeFormConfig,
  websiteForms = DEFAULT_WEBSITE_FORMS_BUNDLE,
  news,
  newsAppearance = DEFAULT_NEWS_APPEARANCE_CONFIG,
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
  onGoToNextTab,
}: AdminSiteEditorsProps) {
  // 1. Duvet editor state
  const [editingDuvet, setEditingDuvet] = useState<DuvetProduct | null>(null);
  const [duvetUploading, setDuvetUploading] = useState(false);
  const [savingDuvet, setSavingDuvet] = useState(false);
  const [duvetMsg, setDuvetMsg] = useState<string | null>(null);
  const [duvetErr, setDuvetErr] = useState<string | null>(null);

  // 2. Events & Area/Type editor state
  const [editingEvent, setEditingEvent] = useState<CampaignEvent | null>(null);
  const [eventUploading, setEventUploading] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventMsg, setEventMsg] = useState<string | null>(null);
  const [eventErr, setEventErr] = useState<string | null>(null);
  const [newAreaLabel, setNewAreaLabel] = useState('');
  const [newTypeLabel, setNewTypeLabel] = useState('');
  const [editingTypeItem, setEditingTypeItem] = useState<EventTypeOption | null>(null);

  // 3. Villages state
  const [newVillageName, setNewVillageName] = useState('');
  const [editingVillage, setEditingVillage] = useState<VillageOption | null>(null);
  const [savingVillage, setSavingVillage] = useState(false);
  const [villageMsg, setVillageMsg] = useState<string | null>(null);
  const [villageErr, setVillageErr] = useState<string | null>(null);

  // 4. Form Edit state (all 5 forms displayed in full and editable live)
  const [selectedFormTab, setSelectedFormTab] = useState<
    'subscribe' | 'aid' | 'gift' | 'contact' | 'checkout'
  >('subscribe');
  const [draftSubForm, setDraftSubForm] = useState<SubscribeFormConfig>(subscribeFormConfig);
  const [draftAidForm, setDraftAidForm] = useState<AidFormConfig>(websiteForms.aidForm);
  const [draftGiftForm, setDraftGiftForm] = useState<GiftFormConfig>(websiteForms.giftForm);
  const [draftContactForm, setDraftContactForm] = useState<ContactFormConfig>(
    websiteForms.contactForm,
  );
  const [draftCheckoutForm, setDraftCheckoutForm] = useState<CheckoutFormConfig>(
    websiteForms.checkoutForm,
  );
  const [previewChannel, setPreviewChannel] = useState<'sms' | 'whatsapp'>('sms');
  const [previewPayment, setPreviewPayment] = useState<'mpesa' | 'cod'>('mpesa');
  const [savingForm, setSavingForm] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  // 5. Eduve News Edit state
  const [draftNewsAppearance, setDraftNewsAppearance] = useState<NewsAppearanceConfig>(newsAppearance);
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [appearanceMsg, setAppearanceMsg] = useState<string | null>(null);
  const [appearanceErr, setAppearanceErr] = useState<string | null>(null);
  const [editingNews, setEditingNews] = useState<KisiiNewsItem | null>(null);
  const [newsUploading, setNewsUploading] = useState(false);
  const [savingNews, setSavingNews] = useState(false);

  useEffect(() => {
    setDraftSubForm(subscribeFormConfig);
  }, [subscribeFormConfig]);

  useEffect(() => {
    setDraftAidForm(websiteForms.aidForm);
    setDraftGiftForm(websiteForms.giftForm);
    setDraftContactForm(websiteForms.contactForm);
    setDraftCheckoutForm(websiteForms.checkoutForm);
  }, [websiteForms]);

  useEffect(() => {
    setDraftNewsAppearance(newsAppearance);
  }, [newsAppearance]);

  const activeVillages = villages.filter((v) => v.active !== false);
  const activeEventTypes = eventTypes.filter((t) => t.active !== false);
  const activeAreas = areaButtons.filter((a) => a.active !== false);

  // =========================================================================
  // 1. DUVET EDITS & ADDITION
  // =========================================================================
  if (activeTab === 'duvets') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D91E2A] text-white flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-neutral-950">
                Duvet Edits &amp; Addition
              </h2>
              <p className="text-xs text-neutral-600">
                Preview every duvet card interface, update prices or stock, or add a new duvet to
                the store.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDuvetErr(null);
                setDuvetMsg(null);
                setEditingDuvet({
                  id: `duvet-${Date.now()}`,
                  name: '',
                  subtitle: '',
                  category: 'All-Season',
                  sizeLabel: '6 × 6 King',
                  togRating: '13.5 TOG',
                  priceKes: 4500,
                  stockCount: 25,
                  imageUrl: '',
                  showImage: true,
                  swatchColors: ['#B91C1C', '#18181B'],
                  fabricNote: 'Soft breathable cover · Durable stitching',
                  communityMatch: false,
                });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Duvet</span>
            </button>
            {onGoToNextTab && (
              <button
                type="button"
                onClick={() => onGoToNextTab('events')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] bg-neutral-950 hover:bg-[#D91E2A] text-white font-display text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                <span>Next: Events Edit</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {duvetMsg && (
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{duvetMsg}</span>
          </div>
        )}
        {duvetErr && (
          <div className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {duvetErr}
          </div>
        )}

        {/* Duvet Editor Form */}
        {editingDuvet && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setDuvetErr(null);
              setDuvetMsg(null);
              setSavingDuvet(true);
              try {
                await onSaveDuvet(editingDuvet);
                setDuvetMsg(`Saved "${editingDuvet.name}" to the live Duvet Store.`);
                setEditingDuvet(null);
              } catch (err) {
                setDuvetErr(err instanceof Error ? err.message : 'Unable to save duvet.');
              } finally {
                setSavingDuvet(false);
              }
            }}
            className="bg-white border-2 border-[#D91E2A] rounded-2xl p-6 space-y-4 shadow-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-neutral-950">
                {duvets.some((d) => d.id === editingDuvet.id)
                  ? `Editing Duvet: ${editingDuvet.name}`
                  : 'Add New Duvet'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingDuvet(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Duvet Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editingDuvet.name}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, name: e.target.value })}
                  placeholder="e.g. Highland Warm Heavy Duvet"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Category
                </label>
                <select
                  value={editingDuvet.category}
                  onChange={(e) =>
                    setEditingDuvet({
                      ...editingDuvet,
                      category: e.target.value as DuvetCategory,
                    })
                  }
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  <option value="Thermal Heavy">Thermal Heavy</option>
                  <option value="All-Season">All-Season</option>
                  <option value="Organic Cotton">Organic Cotton</option>
                  <option value="Community Relief">Community Relief</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Price (Ksh)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={200000}
                  value={editingDuvet.priceKes}
                  onChange={(e) =>
                    setEditingDuvet({ ...editingDuvet, priceKes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Subtitle / Description
                </label>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={editingDuvet.subtitle}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, subtitle: e.target.value })}
                  placeholder="Warmth and comfort summary..."
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Size Label
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingDuvet.sizeLabel}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, sizeLabel: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Stock Count
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={100000}
                  value={editingDuvet.stockCount}
                  onChange={(e) =>
                    setEditingDuvet({ ...editingDuvet, stockCount: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Warmth / TOG Rating
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingDuvet.togRating}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, togRating: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Fabric Note
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={editingDuvet.fabricNote}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, fabricNote: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={editingDuvet.imageUrl || ''}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, imageUrl: e.target.value })}
                  placeholder="Photo URL or upload"
                  className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-xs font-semibold cursor-pointer shrink-0">
                  <UploadCloud className="w-3.5 h-3.5 text-[#D91E2A]" />
                  <span>{duvetUploading ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setDuvetUploading(true);
                      try {
                        const url = await compressAndUploadImage(file);
                        setEditingDuvet({ ...editingDuvet, imageUrl: url, showImage: true });
                      } catch (err) {
                        setDuvetErr(err instanceof Error ? err.message : 'Upload failed.');
                      } finally {
                        setDuvetUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-neutral-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingDuvet.showImage !== false}
                    onChange={(e) =>
                      setEditingDuvet({ ...editingDuvet, showImage: e.target.checked })
                    }
                  />
                  <span>Show Duvet Image</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingDuvet.communityMatch)}
                    onChange={(e) =>
                      setEditingDuvet({ ...editingDuvet, communityMatch: e.target.checked })
                    }
                  />
                  <span>Community Match Badge</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingDuvet || duvetUploading}
                  className="px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {savingDuvet ? 'Saving...' : 'Save Duvet'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDuvet(null)}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 font-display text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Duvet Cards Interface List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {duvets.map((duvet) => (
            <div
              key={duvet.id}
              className="bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 bg-neutral-100">
                  {duvet.showImage !== false && duvet.imageUrl ? (
                    <img
                      src={duvet.imageUrl}
                      alt={duvet.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-400 text-xs">
                      <Package className="w-8 h-8 opacity-40" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-neutral-950/85 text-white text-[11px] font-semibold rounded-md">
                    {duvet.category}
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 bg-white/95 text-neutral-900 text-[11px] font-bold rounded-md shadow-xs">
                    {duvet.stockCount} in stock
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-neutral-950">
                      {duvet.name}
                    </h3>
                    <span className="font-display text-sm font-extrabold text-[#D91E2A] shrink-0">
                      {duvet.priceKes > 0
                        ? `Ksh ${duvet.priceKes.toLocaleString()}`
                        : 'Free Relief'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 line-clamp-2">{duvet.subtitle}</p>
                  <div className="text-[11px] text-neutral-500 flex items-center gap-2 pt-1">
                    <span>{duvet.sizeLabel}</span>
                    <span>·</span>
                    <span>{duvet.togRating}</span>
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 bg-neutral-50 border-t border-neutral-200 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDuvetErr(null);
                    setDuvetMsg(null);
                    setEditingDuvet({ ...duvet });
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Duvet</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await onDeleteDuvet(duvet.id);
                      setDuvetMsg(`Removed "${duvet.name}" from store.`);
                    } catch (err) {
                      setDuvetErr(err instanceof Error ? err.message : 'Unable to delete duvet.');
                    }
                  }}
                  aria-label={`Delete ${duvet.name}`}
                  className="p-2 border border-neutral-300 hover:bg-red-50 hover:border-red-300 text-neutral-600 hover:text-red-700 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. EVENTS EDIT
  // =========================================================================
  if (activeTab === 'events') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D91E2A] text-white flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-neutral-950">Events Edit</h2>
              <p className="text-xs text-neutral-600">
                Manage scheduled community events, event type filters, and area buttons from the
                Admin Dashboard.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEventErr(null);
                setEventMsg(null);
                setEditingEvent({
                  id: `evt-${Date.now()}`,
                  title: '',
                  category: activeEventTypes[0]?.name || 'Duvet Drive',
                  ward: activeVillages[0]?.name || 'Kisii Central',
                  venue: '',
                  eventDateIso: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
                  timeLabel: '10:00 AM',
                  summary: '',
                  duvetAllocation: 200,
                  status: 'upcoming',
                  imageUrl: '',
                  showImage: false,
                });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule New Event</span>
            </button>
            {onGoToNextTab && (
              <button
                type="button"
                onClick={() => onGoToNextTab('forms')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] bg-neutral-950 hover:bg-[#D91E2A] text-white font-display text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                <span>Next: Form Edit</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {eventMsg && (
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{eventMsg}</span>
          </div>
        )}
        {eventErr && (
          <div className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {eventErr}
          </div>
        )}

        {/* Event Editor Form */}
        {editingEvent && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setEventErr(null);
              setEventMsg(null);
              setSavingEvent(true);
              try {
                await onSaveEvent(editingEvent);
                setEventMsg(`Saved event "${editingEvent.title}".`);
                setEditingEvent(null);
              } catch (err) {
                setEventErr(err instanceof Error ? err.message : 'Unable to save event.');
              } finally {
                setSavingEvent(false);
              }
            }}
            className="bg-white border-2 border-[#D91E2A] rounded-2xl p-6 space-y-4 shadow-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-neutral-950">
                {events.some((ev) => ev.id === editingEvent.id)
                  ? `Editing Event: ${editingEvent.title}`
                  : 'Create Community Event'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  placeholder="e.g. Kisii Central Family Warmth Drive"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Event Type
                </label>
                <select
                  value={editingEvent.category}
                  onChange={(e) => setEditingEvent({ ...editingEvent, category: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  {activeEventTypes.map((et) => (
                    <option key={et.id} value={et.name}>
                      {et.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Area / Village
                </label>
                <select
                  value={editingEvent.ward}
                  onChange={(e) => setEditingEvent({ ...editingEvent, ward: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  {activeVillages.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Venue</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={editingEvent.venue}
                  onChange={(e) => setEditingEvent({ ...editingEvent, venue: e.target.value })}
                  placeholder="e.g. Gusii Stadium"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={editingEvent.eventDateIso}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, eventDateIso: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Time</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  value={editingEvent.timeLabel}
                  onChange={(e) => setEditingEvent({ ...editingEvent, timeLabel: e.target.value })}
                  placeholder="e.g. 10:00 AM"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Duvet Allocation
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={50000}
                  value={editingEvent.duvetAllocation}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, duvetAllocation: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Status</label>
                <select
                  value={editingEvent.status}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, status: e.target.value as EventStatus })
                  }
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="live">Live Now</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="flex items-end gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={editingEvent.imageUrl || ''}
                  onChange={(e) => setEditingEvent({ ...editingEvent, imageUrl: e.target.value })}
                  placeholder="Optional photo URL"
                  className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                />
                <label className="inline-flex items-center gap-1 px-3 py-2 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-xs font-semibold cursor-pointer shrink-0">
                  <UploadCloud className="w-3.5 h-3.5 text-[#D91E2A]" />
                  <span>{eventUploading ? '...' : 'Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setEventUploading(true);
                      try {
                        const url = await compressAndUploadImage(file);
                        setEditingEvent({ ...editingEvent, imageUrl: url, showImage: true });
                      } finally {
                        setEventUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Event Summary (10–500 chars)
              </label>
              <textarea
                required
                minLength={10}
                maxLength={500}
                rows={2}
                value={editingEvent.summary}
                onChange={(e) => setEditingEvent({ ...editingEvent, summary: e.target.value })}
                placeholder="Describe who should attend and what community support will happen..."
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingEvent.showImage}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, showImage: e.target.checked })
                  }
                />
                <span>Display Event Banner Photo</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingEvent || eventUploading}
                  className="px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {savingEvent ? 'Saving...' : 'Save Event'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 font-display text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Event Cards Interface List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const fancy = formatFancyEventDate(ev.eventDateIso);
            return (
              <div
                key={ev.id}
                className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-12 h-12 rounded-xl bg-neutral-950 text-white flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] uppercase text-red-400 font-bold leading-none">
                          {fancy.monthShort}
                        </span>
                        <span className="font-display text-lg font-extrabold leading-tight">
                          {fancy.dayNum}
                        </span>
                      </div>
                      <div>
                        <span className="inline-block text-[11px] font-semibold text-[#D91E2A]">
                          {ev.category} · {ev.status}
                        </span>
                        <h3 className="font-display text-base font-bold text-neutral-950">
                          {ev.title}
                        </h3>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-neutral-600 line-clamp-2">{ev.summary}</p>
                  <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-neutral-800">{ev.ward}</span>
                    <span>·</span>
                    <span>{ev.venue}</span>
                    <span>·</span>
                    <span>{ev.timeLabel}</span>
                    <span>·</span>
                    <span>{ev.duvetAllocation} duvets</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => {
                      setEventErr(null);
                      setEventMsg(null);
                      setEditingEvent({ ...ev });
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Event</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await onDeleteEvent(ev.id);
                        setEventMsg(`Deleted event "${ev.title}".`);
                      } catch (err) {
                        setEventErr(err instanceof Error ? err.message : 'Unable to delete event.');
                      }
                    }}
                    aria-label={`Delete ${ev.title}`}
                    className="p-2 border border-neutral-300 hover:bg-red-50 hover:border-red-300 text-neutral-600 hover:text-red-700 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Event Types & Event Area Buttons Management */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-neutral-950">Event Type Buttons</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = newTypeLabel.trim();
                if (name.length < 2) return;
                await onSaveEventType({
                  id: `etype-${Date.now()}`,
                  name,
                  order: activeEventTypes.length,
                  active: true,
                });
                setNewTypeLabel('');
                setEventMsg(`Added event type "${name}".`);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newTypeLabel}
                onChange={(e) => setNewTypeLabel(e.target.value)}
                placeholder="Add new event type..."
                className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Add Type
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {activeEventTypes.map((et) =>
                editingTypeItem?.id === et.id ? (
                  <div key={et.id} className="flex items-center gap-1 bg-neutral-100 p-1 rounded-lg">
                    <input
                      type="text"
                      value={editingTypeItem.name}
                      onChange={(e) =>
                        setEditingTypeItem({ ...editingTypeItem, name: e.target.value })
                      }
                      className="px-2 py-1 text-xs border border-neutral-300 rounded bg-white w-32"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await onSaveEventType(editingTypeItem);
                        setEditingTypeItem(null);
                      }}
                      className="px-2 py-1 bg-[#D91E2A] text-white text-[11px] rounded cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div
                    key={et.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 rounded-lg text-xs font-semibold text-neutral-900"
                  >
                    <span>{et.name}</span>
                    <button
                      type="button"
                      onClick={() => setEditingTypeItem({ ...et })}
                      className="text-neutral-500 hover:text-neutral-950 cursor-pointer"
                      aria-label={`Rename ${et.name}`}
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEventType(et.id)}
                      className="text-neutral-400 hover:text-red-700 cursor-pointer"
                      aria-label={`Remove ${et.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ),
              )}
            </div>
          </div>

          <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-neutral-950">Event Area Buttons</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const label = newAreaLabel.trim();
                if (!label) return;
                await onSaveAreaButton({
                  id: `area-${Date.now()}`,
                  label,
                  filterValue: label,
                  order: activeAreas.length,
                  active: true,
                });
                setNewAreaLabel('');
                setEventMsg(`Added area button "${label}".`);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newAreaLabel}
                onChange={(e) => setNewAreaLabel(e.target.value)}
                placeholder="Add new area button..."
                className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Add Area
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {activeAreas.map((ab) => (
                <div
                  key={ab.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 rounded-lg text-xs font-semibold text-neutral-900"
                >
                  <span>{ab.label}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteAreaButton(ab.id)}
                    className="text-neutral-400 hover:text-red-700 cursor-pointer"
                    aria-label={`Remove ${ab.label}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. VILLAGE ADD
  // =========================================================================
  if (activeTab === 'villages') {
    return (
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D91E2A] text-white flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-neutral-950">Village Add &amp; List</h2>
              <p className="text-xs text-neutral-600">
                Add, rename, or remove village names used across all dropdowns, forms, and popups.
              </p>
            </div>
          </div>
          {onGoToNextTab && (
            <button
              type="button"
              onClick={() => onGoToNextTab('newsEdit')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] bg-neutral-950 hover:bg-[#D91E2A] text-white font-display text-xs font-semibold rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>Next: Eduve News Edit</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {villageMsg && (
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{villageMsg}</span>
          </div>
        )}
        {villageErr && (
          <div className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {villageErr}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add + Live Dropdown Preview */}
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setVillageErr(null);
                setVillageMsg(null);
                const clean = newVillageName.trim();
                if (clean.length < 2) {
                  setVillageErr('Village name must be at least 2 characters.');
                  return;
                }
                setSavingVillage(true);
                try {
                  await onSaveVillage({
                    id: `vil-${Date.now()}`,
                    name: clean,
                    order: activeVillages.length,
                    active: true,
                  });
                  setNewVillageName('');
                  setVillageMsg(`Added "${clean}" to the village list.`);
                } catch (err) {
                  setVillageErr(err instanceof Error ? err.message : 'Unable to add village.');
                } finally {
                  setSavingVillage(false);
                }
              }}
              className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-3"
            >
              <label className="block text-xs font-bold text-neutral-800">
                Add New Village / Area Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={newVillageName}
                  onChange={(e) => setNewVillageName(e.target.value)}
                  placeholder="e.g. Keroka / Ichuni"
                  className="flex-1 px-3.5 py-2.5 min-h-[42px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                />
                <button
                  type="submit"
                  disabled={savingVillage}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingVillage ? 'Adding...' : 'Add Village'}</span>
                </button>
              </div>
            </form>

            <div className="bg-neutral-950 text-white rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-semibold text-neutral-300">
                Live Dropdown Interface Preview ({activeVillages.length} villages)
              </div>
              <select className="w-full px-3.5 py-2.5 min-h-[42px] bg-neutral-900 border border-neutral-700 rounded-lg text-sm text-white">
                {activeVillages.map((v) => (
                  <option key={v.id} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Existing Villages List */}
          <div className="lg:col-span-7 space-y-2.5">
            {activeVillages.map((vil, idx) => (
              <div
                key={vil.id}
                className="flex items-center justify-between gap-3 px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl"
              >
                {editingVillage?.id === vil.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editingVillage.name}
                      onChange={(e) =>
                        setEditingVillage({ ...editingVillage, name: e.target.value })
                      }
                      className="flex-1 px-3 py-1.5 border border-neutral-300 rounded-lg text-sm bg-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (editingVillage.name.trim().length < 2) return;
                        await onSaveVillage(editingVillage);
                        setVillageMsg(`Renamed village to "${editingVillage.name.trim()}".`);
                        setEditingVillage(null);
                      }}
                      className="px-3 py-1.5 bg-[#D91E2A] text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingVillage(null)}
                      className="px-3 py-1.5 border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-md bg-neutral-200 text-neutral-700 text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-display text-sm font-bold text-neutral-950">
                        {vil.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingVillage({ ...vil })}
                        className="p-2 text-neutral-600 hover:text-neutral-950 hover:bg-neutral-200 rounded-lg cursor-pointer"
                        aria-label={`Edit ${vil.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteVillage(vil.id);
                          setVillageMsg(`Removed "${vil.name}" from villages.`);
                        }}
                        className="p-2 text-neutral-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label={`Remove ${vil.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. FORM EDIT — Whole visual forms displayed & live editable
  // =========================================================================
  if (activeTab === 'forms') {
    const formNav = [
      { id: 'subscribe' as const, label: '1. Subscribe Alerts Form', Icon: Bell },
      { id: 'aid' as const, label: '2. Free Duvet Application Form', Icon: ShieldCheck },
      { id: 'gift' as const, label: '3. Gift a Neighbour Form', Icon: Gift },
      { id: 'contact' as const, label: '4. Contact Us Issue Form', Icon: Headphones },
      { id: 'checkout' as const, label: '5. Duvet Order Checkout Form', Icon: ShoppingBag },
    ];
    const formIdx = formNav.findIndex((f) => f.id === selectedFormTab);
    const prevForm = formIdx > 0 ? formNav[formIdx - 1] : null;
    const nextForm = formIdx >= 0 && formIdx < formNav.length - 1 ? formNav[formIdx + 1] : null;

    return (
      <div className="space-y-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D91E2A] text-white flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-neutral-950">
                  Form Edit &amp; Website Form Interfaces
                </h2>
                <p className="text-xs text-neutral-600">
                  Preview the full website forms side-by-side and edit headings, field labels,
                  placeholders, and buttons. Saved updates appear immediately on the live site.
                </p>
              </div>
            </div>

            {onGoToNextTab && (
              <button
                type="button"
                onClick={() => onGoToNextTab('villages')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] bg-neutral-950 hover:bg-[#D91E2A] text-white font-display text-xs font-semibold rounded-xl transition-colors cursor-pointer self-start sm:self-auto shrink-0"
              >
                <span>Next: Village Add</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-2">
              {formNav.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelectedFormTab(id);
                    setFormMsg(null);
                    setFormErr(null);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    selectedFormTab === id
                      ? 'bg-neutral-950 text-white'
                      : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={!prevForm}
                onClick={() => {
                  if (!prevForm) return;
                  setSelectedFormTab(prevForm.id);
                  setFormMsg(null);
                  setFormErr(null);
                }}
                aria-label="Previous form"
                className="p-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-100 disabled:opacity-40 text-neutral-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!nextForm}
                onClick={() => {
                  if (!nextForm) return;
                  setSelectedFormTab(nextForm.id);
                  setFormMsg(null);
                  setFormErr(null);
                }}
                aria-label={nextForm ? `Next form: ${nextForm.label}` : 'Next form'}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
              >
                <span>{nextForm ? 'Next Form' : 'End'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {formMsg && (
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{formMsg}</span>
          </div>
        )}
        {formErr && (
          <div className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {formErr}
          </div>
        )}

        {/* FORM 1: Full Subscribe Alerts Form */}
        {selectedFormTab === 'subscribe' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-neutral-950 text-white rounded-2xl border-2 border-[#D91E2A] p-6 space-y-4 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-950 border border-red-700 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-extrabold leading-tight">
                    {draftSubForm.headingTop}{' '}
                    <span className="text-[#FF3B47]">{draftSubForm.headingHighlight}</span>
                  </h3>
                  <p className="text-xs text-neutral-400 italic">{draftSubForm.subtitle}</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-neutral-200 mb-1">
                    {draftSubForm.nameLabel}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value=""
                    placeholder={draftSubForm.namePlaceholder}
                    className="w-full px-3 py-2.5 rounded-lg bg-neutral-900 border border-red-900/60 text-neutral-200 placeholder:text-neutral-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-200 mb-1">
                    {draftSubForm.emailLabel}
                  </label>
                  <input
                    type="email"
                    readOnly
                    value=""
                    placeholder={draftSubForm.emailPlaceholder}
                    className="w-full px-3 py-2.5 rounded-lg bg-neutral-900 border border-red-900/60 text-neutral-200 placeholder:text-neutral-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-200 mb-1">
                    {draftSubForm.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    readOnly
                    value=""
                    placeholder={draftSubForm.phonePlaceholder}
                    className="w-full px-3 py-2.5 rounded-lg bg-neutral-900 border border-red-900/60 text-neutral-200 font-mono placeholder:text-neutral-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-200 mb-1">
                    {draftSubForm.villageLabel}
                  </label>
                  <select className="w-full px-3 py-2.5 rounded-lg bg-neutral-900 border border-red-900/60 text-neutral-200">
                    {activeVillages.map((v) => (
                      <option key={v.id} value={v.name}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="font-semibold text-neutral-200 mb-1.5">
                    {draftSubForm.reachPrompt}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewChannel('sms')}
                      className={`px-3 py-2.5 rounded-lg font-semibold cursor-pointer ${
                        previewChannel === 'sms'
                          ? 'bg-[#D91E2A] text-white'
                          : 'bg-neutral-900 border border-neutral-700 text-neutral-300'
                      }`}
                    >
                      {draftSubForm.smsLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewChannel('whatsapp')}
                      className={`px-3 py-2.5 rounded-lg font-semibold cursor-pointer ${
                        previewChannel === 'whatsapp'
                          ? 'bg-[#D91E2A] text-white'
                          : 'bg-neutral-900 border border-neutral-700 text-neutral-300'
                      }`}
                    >
                      {draftSubForm.whatsappLabel}
                    </button>
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-neutral-200 mb-1.5">
                    {draftSubForm.eventsLabel} ({events.length} events)
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="px-3 py-2 rounded-lg bg-neutral-900 border border-red-900/40 text-neutral-200 flex items-center gap-2"
                      >
                        <Check className="w-3.5 h-3.5 text-[#FF3B47] shrink-0" />
                        <span className="truncate">{ev.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="w-full py-3 rounded-xl bg-[#D91E2A] text-white font-display text-sm font-bold text-center">
                  {draftSubForm.submitLabel}
                </div>
                <div className="rounded-xl bg-emerald-950/60 border border-emerald-700/60 p-3 flex items-center justify-between text-[11px] text-emerald-200">
                  <span className="font-bold">{draftSubForm.successTitle}</span>
                  <span className="font-semibold text-white">{draftSubForm.successSignature}</span>
                </div>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingForm(true);
                setFormErr(null);
                setFormMsg(null);
                try {
                  await onSaveSubscribeFormConfig(draftSubForm);
                  setFormMsg('Subscribe form text and labels updated across the website.');
                } catch (err) {
                  setFormErr(err instanceof Error ? err.message : 'Unable to save form.');
                } finally {
                  setSavingForm(false);
                }
              }}
              className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 space-y-4 shadow-sm"
            >
              <h3 className="font-display text-base font-bold text-neutral-950">
                Edit Subscribe Form Fields &amp; Labels
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {(
                  [
                    ['headingTop', 'Heading Line 1'],
                    ['headingHighlight', 'Heading Highlight'],
                    ['subtitle', 'Form Subtitle'],
                    ['nameLabel', 'Name Label'],
                    ['namePlaceholder', 'Name Placeholder'],
                    ['emailLabel', 'Email Label'],
                    ['emailPlaceholder', 'Email Placeholder'],
                    ['phoneLabel', 'Phone Label'],
                    ['phonePlaceholder', 'Phone Placeholder'],
                    ['villageLabel', 'Village Label'],
                    ['reachPrompt', 'Reach Prompt'],
                    ['smsLabel', 'SMS Button Text'],
                    ['whatsappLabel', 'WhatsApp Button Text'],
                    ['eventsLabel', 'Events List Label'],
                    ['submitLabel', 'Submit Button Label'],
                    ['successTitle', 'Success Message Title'],
                    ['successSignature', 'Success Signature'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block font-semibold text-neutral-700 mb-1">{label}</label>
                    <input
                      type="text"
                      value={draftSubForm[key] || ''}
                      onChange={(e) =>
                        setDraftSubForm((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={savingForm}
                className="px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingForm ? 'Saving...' : 'Save Subscribe Form Changes'}
              </button>
            </form>
          </div>
        )}

        {/* FORM 2: Full Free Duvet Application Verification Form */}
        {selectedFormTab === 'aid' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Full Visual Mirror of AidApplicationSection */}
            <div className="lg:col-span-7 bg-neutral-50 border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#D91E2A] shrink-0" />
                <h3 className="font-display text-lg font-extrabold text-neutral-950">
                  {draftAidForm.formTitle}
                </h3>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftAidForm.nameLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftAidForm.namePlaceholder}
                      className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftAidForm.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      readOnly
                      value=""
                      placeholder={draftAidForm.phonePlaceholder}
                      className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftAidForm.familyHeadLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftAidForm.familyHeadPlaceholder}
                      className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftAidForm.wardLabel}
                    </label>
                    <select className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm">
                      {activeVillages.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftAidForm.villageLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftAidForm.villagePlaceholder}
                      className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftAidForm.householdSizeLabel}
                    </label>
                    <input
                      type="number"
                      readOnly
                      value={4}
                      className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftAidForm.duvetsNeededLabel}
                    </label>
                    <input
                      type="number"
                      readOnly
                      value={2}
                      className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-neutral-950">
                    <Phone className="w-4 h-4 text-[#D91E2A]" />
                    <span>{draftAidForm.elderSectionTitle}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-neutral-700 mb-1">
                        {draftAidForm.elderNameLabel}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value=""
                        placeholder={draftAidForm.elderNamePlaceholder}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-neutral-700 mb-1">
                        {draftAidForm.elderPhoneLabel}
                      </label>
                      <input
                        type="tel"
                        readOnly
                        value=""
                        placeholder={draftAidForm.elderPhonePlaceholder}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    {draftAidForm.categoryLabel}
                  </label>
                  <select className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm">
                    {Object.entries(VULNERABILITY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    {draftAidForm.summaryLabel}
                  </label>
                  <textarea
                    rows={3}
                    readOnly
                    value=""
                    placeholder={draftAidForm.summaryPlaceholder}
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-xs leading-relaxed"
                  />
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-neutral-950">
                    <IdCard className="w-4 h-4 text-[#D91E2A]" />
                    <span>{draftAidForm.docsSectionTitle}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="border border-dashed border-neutral-300 rounded-xl p-3 bg-neutral-50 text-center space-y-1">
                      <UploadCloud className="w-4 h-4 text-[#D91E2A] mx-auto" />
                      <p className="font-semibold text-neutral-900">
                        {draftAidForm.idCardUploadTitle}
                      </p>
                      <p className="text-[11px] text-neutral-500">Front photo of National ID</p>
                    </div>
                    <div className="border border-dashed border-neutral-300 rounded-xl p-3 bg-neutral-50 text-center space-y-1">
                      <UploadCloud className="w-4 h-4 text-[#D91E2A] mx-auto" />
                      <p className="font-semibold text-neutral-900">
                        {draftAidForm.birthCertsUploadTitle}
                      </p>
                      <p className="text-[11px] text-neutral-500">Clear photo of certificates</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-neutral-700 mb-1">
                        {draftAidForm.proofTypeLabel}
                      </label>
                      <select className="w-full px-2.5 py-2 border border-neutral-300 rounded-lg text-xs bg-white">
                        {Object.entries(EVIDENCE_TYPE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-neutral-700 mb-1">
                        {draftAidForm.proofCaptionLabel}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value=""
                        placeholder={draftAidForm.proofCaptionPlaceholder}
                        className="w-full px-2.5 py-2 border border-neutral-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                  <div className="border border-dashed border-neutral-300 rounded-xl p-3 bg-neutral-50 text-center space-y-1">
                    <ImagePlus className="w-5 h-5 text-[#D91E2A] mx-auto" />
                    <p className="font-semibold text-neutral-900">{draftAidForm.proofUploadTitle}</p>
                  </div>
                </div>

                <div className="w-full py-3 rounded-lg bg-[#D91E2A] text-white text-sm font-semibold text-center">
                  {draftAidForm.submitButtonLabel}
                </div>
                <p className="text-[11px] text-neutral-500 text-center">
                  Signed-out CTA: {draftAidForm.signInButtonLabel}
                </p>
              </div>
            </div>

            {/* Editable Fields for Aid Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingForm(true);
                setFormErr(null);
                setFormMsg(null);
                try {
                  await onSaveWebsiteFormConfig(draftAidForm);
                  setFormMsg(
                    'Free Duvet Application form saved and synced live to the user page.',
                  );
                } catch (err) {
                  setFormErr(err instanceof Error ? err.message : 'Unable to save aid form.');
                } finally {
                  setSavingForm(false);
                }
              }}
              className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-5 space-y-3 shadow-sm text-xs"
            >
              <h3 className="font-display text-base font-bold text-neutral-950">
                Edit Free Duvet Application Form
              </h3>
              <div className="grid grid-cols-1 gap-2.5 max-h-[680px] overflow-y-auto pr-1">
                {(
                  [
                    ['formTitle', 'Form Title'],
                    ['nameLabel', 'Applicant Name Label'],
                    ['namePlaceholder', 'Applicant Name Placeholder'],
                    ['phoneLabel', 'Phone Label'],
                    ['phonePlaceholder', 'Phone Placeholder'],
                    ['familyHeadLabel', 'Family Head Label'],
                    ['familyHeadPlaceholder', 'Family Head Placeholder'],
                    ['wardLabel', 'Area / Ward Label'],
                    ['villageLabel', 'Village / Estate Label'],
                    ['villagePlaceholder', 'Village / Estate Placeholder'],
                    ['householdSizeLabel', 'Household Size Label'],
                    ['duvetsNeededLabel', 'Duvets Needed Label'],
                    ['elderSectionTitle', 'Village Elder Box Title'],
                    ['elderNameLabel', 'Elder Name Label'],
                    ['elderNamePlaceholder', 'Elder Name Placeholder'],
                    ['elderPhoneLabel', 'Elder Phone Label'],
                    ['elderPhonePlaceholder', 'Elder Phone Placeholder'],
                    ['categoryLabel', 'Vulnerability Question Label'],
                    ['summaryLabel', 'Story / Summary Label'],
                    ['summaryPlaceholder', 'Story / Summary Placeholder'],
                    ['docsSectionTitle', 'Documents Box Title'],
                    ['idCardUploadTitle', 'ID Upload Card Title'],
                    ['birthCertsUploadTitle', 'Birth Certs Upload Title'],
                    ['proofTypeLabel', 'Proof Type Dropdown Label'],
                    ['proofCaptionLabel', 'Proof Note Label'],
                    ['proofCaptionPlaceholder', 'Proof Note Placeholder'],
                    ['proofUploadTitle', 'Home / Letter Upload Title'],
                    ['submitButtonLabel', 'Submit Button Text'],
                    ['signInButtonLabel', 'Guest Sign-In Button Text'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block font-semibold text-neutral-700 mb-1">{label}</label>
                    <input
                      type="text"
                      value={String(draftAidForm[key] || '')}
                      onChange={(e) =>
                        setDraftAidForm((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={savingForm}
                className="w-full px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingForm ? 'Saving...' : 'Save Application Form Changes'}
              </button>
            </form>
          </div>
        )}

        {/* FORM 3: Full Gift a Neighbour Modal Form */}
        {selectedFormTab === 'gift' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Full Visual Mirror of DuvetStoreSection Gift Modal */}
            <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 space-y-4 shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#D91E2A]">
                    {draftGiftForm.badgeText}
                  </p>
                  <h3 className="font-display text-xl font-bold text-neutral-950">
                    {draftGiftForm.formTitle}
                  </h3>
                </div>
                <span className="p-1.5 rounded-lg bg-neutral-100 text-neutral-500">
                  <X className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftGiftForm.nameLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftGiftForm.namePlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftGiftForm.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      readOnly
                      value=""
                      placeholder={draftGiftForm.phonePlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftGiftForm.wardLabel}
                    </label>
                    <select className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white">
                      {activeVillages.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftGiftForm.qtyLabel}
                    </label>
                    <input
                      type="number"
                      readOnly
                      value={1}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    {draftGiftForm.duvetNameLabel}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value=""
                    placeholder={draftGiftForm.duvetNamePlaceholder}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftGiftForm.sizeLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value="6 x 6 King"
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftGiftForm.warmthLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value="13.5 TOG Heavy"
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 border border-dashed border-neutral-300 rounded-xl p-4 bg-neutral-50 font-semibold text-neutral-700">
                  <UploadCloud className="w-4 h-4 text-[#D91E2A]" />
                  <span>{draftGiftForm.photoUploadLabel}</span>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    {draftGiftForm.noteLabel}
                  </label>
                  <textarea
                    rows={2}
                    readOnly
                    value=""
                    placeholder={draftGiftForm.notePlaceholder}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div className="w-full py-3 rounded-lg bg-[#D91E2A] text-white text-sm font-semibold text-center">
                  {draftGiftForm.submitButtonLabel}
                </div>
                <p className="text-[11px] text-neutral-500 text-center">
                  Signed-out CTA: {draftGiftForm.signInButtonLabel}
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingForm(true);
                setFormErr(null);
                setFormMsg(null);
                try {
                  await onSaveWebsiteFormConfig(draftGiftForm);
                  setFormMsg('Gift a Neighbour form saved and synced live to the Duvet Store.');
                } catch (err) {
                  setFormErr(err instanceof Error ? err.message : 'Unable to save gift form.');
                } finally {
                  setSavingForm(false);
                }
              }}
              className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 space-y-3 shadow-sm text-xs"
            >
              <h3 className="font-display text-base font-bold text-neutral-950">
                Edit Gift a Neighbour Form Fields &amp; Labels
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    ['badgeText', 'Top Red Highlight Line'],
                    ['formTitle', 'Modal Heading'],
                    ['nameLabel', 'Your Name Label'],
                    ['namePlaceholder', 'Your Name Placeholder'],
                    ['phoneLabel', 'Phone Label'],
                    ['phonePlaceholder', 'Phone Placeholder'],
                    ['wardLabel', 'Area / Ward Label'],
                    ['qtyLabel', 'Quantity Label'],
                    ['duvetNameLabel', 'Duvet Description Label'],
                    ['duvetNamePlaceholder', 'Duvet Description Placeholder'],
                    ['sizeLabel', 'Size Field Label'],
                    ['warmthLabel', 'Warmth Field Label'],
                    ['photoUploadLabel', 'Photo Upload Prompt'],
                    ['noteLabel', 'Note Label'],
                    ['notePlaceholder', 'Note Placeholder'],
                    ['submitButtonLabel', 'Submit Button Text'],
                    ['signInButtonLabel', 'Guest Sign-In Text'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className={key === 'submitButtonLabel' || key === 'badgeText' ? 'sm:col-span-2' : ''}>
                    <label className="block font-semibold text-neutral-700 mb-1">{label}</label>
                    <input
                      type="text"
                      value={String(draftGiftForm[key] || '')}
                      onChange={(e) =>
                        setDraftGiftForm((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={savingForm}
                className="px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingForm ? 'Saving...' : 'Save Gift Neighbour Form Changes'}
              </button>
            </form>
          </div>
        )}

        {/* FORM 4: Full Contact Us Issue Form */}
        {selectedFormTab === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Full Visual Mirror of ContactUsSection */}
            <div className="lg:col-span-7 bg-neutral-50 border border-neutral-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-neutral-950 text-white p-5 space-y-1.5 border-b border-neutral-800">
                <h3 className="font-display text-2xl font-extrabold">{draftContactForm.bannerTitle}</h3>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  {draftContactForm.bannerSubtitle}
                </p>
              </div>
              <div className="p-5 sm:p-6 bg-white space-y-4 text-xs">
                <div>
                  <h4 className="font-display text-lg font-extrabold text-neutral-950">
                    {draftContactForm.formTitle}
                  </h4>
                  <p className="text-neutral-600">{draftContactForm.formSubtitle}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftContactForm.nameLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftContactForm.namePlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftContactForm.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      readOnly
                      value=""
                      placeholder={draftContactForm.phonePlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftContactForm.emailLabel}
                    </label>
                    <input
                      type="email"
                      readOnly
                      value=""
                      placeholder={draftContactForm.emailPlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftContactForm.wardLabel}
                    </label>
                    <select className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white">
                      {activeVillages.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftContactForm.categoryLabel}
                    </label>
                    <select className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white">
                      <option>Order &amp; Delivery Issue</option>
                      <option>Free Duvet Application</option>
                      <option>Event &amp; SMS Alerts</option>
                      <option>Website Bug</option>
                      <option>General Inquiry</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      {draftContactForm.refLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftContactForm.refPlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    {draftContactForm.subjectLabel}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value=""
                    placeholder={draftContactForm.subjectPlaceholder}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    {draftContactForm.descriptionLabel}
                  </label>
                  <textarea
                    rows={3}
                    readOnly
                    value=""
                    placeholder={draftContactForm.descriptionPlaceholder}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                  />
                </div>

                <div className="w-full py-3 rounded-lg bg-[#D91E2A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2">
                  <Send className="w-4 h-4" />
                  <span>{draftContactForm.submitButtonLabel}</span>
                </div>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingForm(true);
                setFormErr(null);
                setFormMsg(null);
                try {
                  await onSaveWebsiteFormConfig(draftContactForm);
                  setFormMsg('Contact Us Issue form saved and synced live to the Contact page.');
                } catch (err) {
                  setFormErr(err instanceof Error ? err.message : 'Unable to save contact form.');
                } finally {
                  setSavingForm(false);
                }
              }}
              className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-5 space-y-3 shadow-sm text-xs"
            >
              <h3 className="font-display text-base font-bold text-neutral-950">
                Edit Contact Us Issue Form
              </h3>
              <div className="grid grid-cols-1 gap-2.5 max-h-[680px] overflow-y-auto pr-1">
                {(
                  [
                    ['bannerTitle', 'Page Banner Title'],
                    ['bannerSubtitle', 'Page Banner Description'],
                    ['formTitle', 'Form Heading'],
                    ['formSubtitle', 'Form Instructions'],
                    ['nameLabel', 'Full Name Label'],
                    ['namePlaceholder', 'Full Name Placeholder'],
                    ['phoneLabel', 'Phone Label'],
                    ['phonePlaceholder', 'Phone Placeholder'],
                    ['emailLabel', 'Email Label'],
                    ['emailPlaceholder', 'Email Placeholder'],
                    ['wardLabel', 'Area / Ward Label'],
                    ['categoryLabel', 'Category Label'],
                    ['refLabel', 'Reference # Label'],
                    ['refPlaceholder', 'Reference # Placeholder'],
                    ['subjectLabel', 'Subject Label'],
                    ['subjectPlaceholder', 'Subject Placeholder'],
                    ['descriptionLabel', 'Description Label'],
                    ['descriptionPlaceholder', 'Description Placeholder'],
                    ['submitButtonLabel', 'Submit Button Text'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block font-semibold text-neutral-700 mb-1">{label}</label>
                    <input
                      type="text"
                      value={String(draftContactForm[key] || '')}
                      onChange={(e) =>
                        setDraftContactForm((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={savingForm}
                className="w-full px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingForm ? 'Saving...' : 'Save Contact Form Changes'}
              </button>
            </form>
          </div>
        )}

        {/* FORM 5: Full Duvet Order Checkout Form */}
        {selectedFormTab === 'checkout' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Full Visual Mirror of CartDrawer Checkout */}
            <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-lg max-w-md mx-auto w-full">
              <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#D91E2A]" />
                  <h3 className="font-display text-base font-bold text-neutral-950">
                    {draftCheckoutForm.drawerTitle}
                  </h3>
                </div>
                <X className="w-4 h-4 text-neutral-400" />
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between border border-neutral-200 rounded-xl p-3">
                  <div>
                    <p className="font-display font-bold text-sm text-neutral-950">
                      {duvets[0]?.name || 'Highland Warm Heavy Duvet'}
                    </p>
                    <p className="text-neutral-500">
                      {duvets[0]?.sizeLabel || '6 × 6 King'} · {duvets[0]?.togRating || '13.5 TOG'}
                    </p>
                    <p className="font-mono font-bold text-neutral-950 mt-0.5">
                      KES {(duvets[0]?.priceKes || 4500).toLocaleString()}
                    </p>
                  </div>
                  <div className="inline-flex items-center border border-neutral-300 rounded-lg px-2 py-1 gap-2">
                    <Minus className="w-3 h-3" />
                    <span className="font-mono font-bold">1</span>
                    <Plus className="w-3 h-3" />
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-neutral-200">
                  <h4 className="font-display font-bold text-sm text-neutral-950">
                    {draftCheckoutForm.formTitle}
                  </h4>

                  <div>
                    <label className="block font-medium text-neutral-700 mb-1">
                      {draftCheckoutForm.nameLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftCheckoutForm.namePlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-medium text-neutral-700 mb-1">
                        {draftCheckoutForm.phoneLabel}
                      </label>
                      <input
                        type="tel"
                        readOnly
                        value=""
                        placeholder={draftCheckoutForm.phonePlaceholder}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-neutral-700 mb-1">
                        {draftCheckoutForm.wardLabel}
                      </label>
                      <select className="w-full px-2.5 py-2 border border-neutral-300 rounded-lg text-xs bg-white">
                        {activeVillages.map((v) => (
                          <option key={v.id} value={v.name}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-neutral-700 mb-1">
                      {draftCheckoutForm.addressLabel}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value=""
                      placeholder={draftCheckoutForm.addressPlaceholder}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <span className="block font-medium text-neutral-700 mb-1.5">
                      {draftCheckoutForm.paymentPrompt}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewPayment('mpesa')}
                        className={`py-2 px-3 rounded-lg border font-semibold cursor-pointer ${
                          previewPayment === 'mpesa'
                            ? 'bg-neutral-950 text-white border-neutral-950'
                            : 'bg-white text-neutral-700 border-neutral-300'
                        }`}
                      >
                        {draftCheckoutForm.mpesaLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewPayment('cod')}
                        className={`py-2 px-3 rounded-lg border font-semibold cursor-pointer ${
                          previewPayment === 'cod'
                            ? 'bg-neutral-950 text-white border-neutral-950'
                            : 'bg-white text-neutral-700 border-neutral-300'
                        }`}
                      >
                        {draftCheckoutForm.codLabel}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-neutral-200 bg-neutral-50 space-y-2.5 text-xs">
                <div className="flex justify-between font-bold text-sm text-neutral-950">
                  <span>Total</span>
                  <span className="font-mono">
                    KES {((duvets[0]?.priceKes || 4500) + 350).toLocaleString()}
                  </span>
                </div>
                <div className="w-full py-2.5 rounded-lg bg-[#D91E2A] text-white text-sm font-semibold text-center">
                  {draftCheckoutForm.submitButtonLabel} · KES{' '}
                  {((duvets[0]?.priceKes || 4500) + 350).toLocaleString()}
                </div>
                <p className="text-[11px] text-neutral-500 text-center">
                  Guest CTA: {draftCheckoutForm.signInButtonLabel}
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingForm(true);
                setFormErr(null);
                setFormMsg(null);
                try {
                  await onSaveWebsiteFormConfig(draftCheckoutForm);
                  setFormMsg(
                    'Duvet Checkout form saved and synced live to the shopping bag drawer.',
                  );
                } catch (err) {
                  setFormErr(err instanceof Error ? err.message : 'Unable to save checkout form.');
                } finally {
                  setSavingForm(false);
                }
              }}
              className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 space-y-3 shadow-sm text-xs"
            >
              <h3 className="font-display text-base font-bold text-neutral-950">
                Edit Duvet Order Checkout Form Fields &amp; Labels
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    ['drawerTitle', 'Drawer Heading'],
                    ['formTitle', 'Delivery Section Title'],
                    ['nameLabel', 'Recipient Name Label'],
                    ['namePlaceholder', 'Recipient Name Placeholder'],
                    ['phoneLabel', 'Phone Number Label'],
                    ['phonePlaceholder', 'Phone Number Placeholder'],
                    ['wardLabel', 'Area / Ward Label'],
                    ['addressLabel', 'Landmark / Address Label'],
                    ['addressPlaceholder', 'Landmark / Address Placeholder'],
                    ['paymentPrompt', 'Payment Question Prompt'],
                    ['mpesaLabel', 'M-Pesa Button Label'],
                    ['codLabel', 'Pay on Delivery Button Label'],
                    ['submitButtonLabel', 'Confirm Order Button Text'],
                    ['signInButtonLabel', 'Guest Sign-In Button Text'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block font-semibold text-neutral-700 mb-1">{label}</label>
                    <input
                      type="text"
                      value={String(draftCheckoutForm[key] || '')}
                      onChange={(e) =>
                        setDraftCheckoutForm((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={savingForm}
                className="px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingForm ? 'Saving...' : 'Save Checkout Form Changes'}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 5. EDUVE NEWS EDIT — Card Design + Force Trending Story + Article Editor
  // =========================================================================
  const previewStory =
    news.find((n) => n.id === draftNewsAppearance.forcedTrendingNewsId) || news[0];
  const cornerClass =
    draftNewsAppearance.cardCorners === 'sharp'
      ? 'rounded-none'
      : draftNewsAppearance.cardCorners === 'soft'
        ? 'rounded-lg'
        : 'rounded-2xl';

  return (
    <div className="space-y-6">
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#D91E2A] text-white flex items-center justify-center">
            <Newspaper className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">Eduve News Edit</h2>
            <p className="text-xs text-neutral-600">
              Customize how Eduve News cards look, force a Lead Trending Story, or publish and edit
              articles.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setAppearanceErr(null);
            setAppearanceMsg(null);
            setEditingNews({
              id: `news-${Date.now()}`,
              title: '',
              category: 'Development',
              sourceLabel: 'Gusii News Wire · Just now',
              timeAgoText: 'Just now',
              imageUrl: '/src/assets/images/hero_eduve_rally_1796992321998.jpg',
              summary: '',
              content: '',
              featured: false,
              externalLinks: [{ label: 'Kisii County Portal', url: 'https://kisii.go.ke' }],
            });
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-xl cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Publish News Story</span>
        </button>
      </div>

      {appearanceMsg && (
        <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{appearanceMsg}</span>
        </div>
      )}
      {appearanceErr && (
        <div className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {appearanceErr}
        </div>
      )}

      {/* Card Design & Force Trending Controls + Live Card Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingAppearance(true);
            setAppearanceErr(null);
            setAppearanceMsg(null);
            try {
              await onSaveNewsAppearance(draftNewsAppearance);
              setAppearanceMsg('Eduve News card appearance and trending setting saved.');
            } catch (err) {
              setAppearanceErr(err instanceof Error ? err.message : 'Unable to save news layout.');
            } finally {
              setSavingAppearance(false);
            }
          }}
          className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center gap-2 font-display text-base font-bold text-neutral-950">
            <Palette className="w-4 h-4 text-[#D91E2A]" />
            <span>Card Look &amp; Forced Trending Story</span>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-neutral-800">
              Force a Trending Lead Story
            </label>
            <select
              value={draftNewsAppearance.forcedTrendingNewsId}
              onChange={(e) =>
                setDraftNewsAppearance({
                  ...draftNewsAppearance,
                  forcedTrendingNewsId: e.target.value,
                })
              }
              className="w-full px-3.5 py-2.5 min-h-[42px] border border-neutral-300 rounded-xl text-sm bg-white"
            >
              <option value="">Automatic (Most Liked &amp; Trending in 3 Days)</option>
              {news.map((item) => (
                <option key={item.id} value={item.id}>
                  Force Trending: {item.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">Card Layout</label>
              <select
                value={draftNewsAppearance.cardLayout}
                onChange={(e) =>
                  setDraftNewsAppearance({
                    ...draftNewsAppearance,
                    cardLayout: e.target.value as NewsAppearanceConfig['cardLayout'],
                  })
                }
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg bg-white text-sm"
              >
                <option value="grid">Standard Grid Cards</option>
                <option value="compact">Compact Horizontal</option>
                <option value="editorial">Dark Editorial Cards</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">Card Corners</label>
              <select
                value={draftNewsAppearance.cardCorners}
                onChange={(e) =>
                  setDraftNewsAppearance({
                    ...draftNewsAppearance,
                    cardCorners: e.target.value as NewsAppearanceConfig['cardCorners'],
                  })
                }
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg bg-white text-sm"
              >
                <option value="rounded">Rounded</option>
                <option value="soft">Soft</option>
                <option value="sharp">Sharp</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">Accent Color</label>
              <div className="flex items-center gap-2 pt-1">
                {['#D91E2A', '#171717', '#B91C1C', '#0F766E'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraftNewsAppearance({ ...draftNewsAppearance, accentHex: hex })}
                    style={{ backgroundColor: hex }}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      draftNewsAppearance.accentHex === hex
                        ? 'border-neutral-950 scale-110'
                        : 'border-white shadow-xs'
                    }`}
                    aria-label={`Set accent ${hex}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs font-medium text-neutral-800 pt-1">
            {(
              [
                ['showImages', 'Show Story Photos'],
                ['showCategoryBadge', 'Show Category Pill'],
                ['showSourceLabel', 'Show Source Name'],
                ['showTimeTag', 'Show Time Label'],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftNewsAppearance[field]}
                  onChange={(e) =>
                    setDraftNewsAppearance({ ...draftNewsAppearance, [field]: e.target.checked })
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingAppearance}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>{savingAppearance ? 'Saving Design...' : 'Save News Card Design'}</span>
          </button>
        </form>

        {/* Live News Card Preview */}
        <div className="lg:col-span-5 space-y-2">
          <div className="text-xs font-bold text-neutral-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#D91E2A]" />
            <span>Live Card Interface Preview</span>
          </div>
          {previewStory && (
            <div
              className={`border overflow-hidden shadow-sm ${cornerClass} ${
                draftNewsAppearance.cardLayout === 'editorial'
                  ? 'bg-neutral-950 text-white border-neutral-800'
                  : 'bg-white text-neutral-950 border-neutral-200'
              }`}
            >
              {draftNewsAppearance.showImages && previewStory.imageUrl && (
                <div className="relative h-40 bg-neutral-800">
                  <img
                    src={previewStory.imageUrl}
                    alt={previewStory.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {draftNewsAppearance.showCategoryBadge && (
                    <span
                      style={{ backgroundColor: draftNewsAppearance.accentHex }}
                      className="absolute top-3 left-3 px-2.5 py-0.5 text-white text-[11px] font-semibold rounded-md"
                    >
                      {previewStory.category}
                    </span>
                  )}
                </div>
              )}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] opacity-75">
                  {draftNewsAppearance.showSourceLabel && <span>{previewStory.sourceLabel}</span>}
                  {draftNewsAppearance.showTimeTag && <span>{previewStory.timeAgoText || 'Recent'}</span>}
                </div>
                <h4 className="font-display text-base font-bold leading-snug">
                  {previewStory.title}
                </h4>
                <p className="text-xs opacity-80 line-clamp-2">{previewStory.summary}</p>
                <div className="flex items-center justify-between pt-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{previewStory.likeCount ?? 12}</span>
                  </span>
                  <span
                    style={{ color: draftNewsAppearance.accentHex }}
                    className="font-bold"
                  >
                    Read Story →
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Article Editor Form */}
      {editingNews && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingNews(true);
            setAppearanceErr(null);
            try {
              await onSaveNews(editingNews);
              setAppearanceMsg(`Saved story "${editingNews.title}".`);
              setEditingNews(null);
            } catch (err) {
              setAppearanceErr(err instanceof Error ? err.message : 'Unable to save news story.');
            } finally {
              setSavingNews(false);
            }
          }}
          className="bg-white border-2 border-[#D91E2A] rounded-2xl p-6 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-neutral-950">
              {news.some((n) => n.id === editingNews.id)
                ? `Edit Story: ${editingNews.title}`
                : 'Publish New Story'}
            </h3>
            <button
              type="button"
              onClick={() => setEditingNews(null)}
              className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Title</label>
              <input
                type="text"
                required
                maxLength={160}
                value={editingNews.title}
                onChange={(e) => setEditingNews({ ...editingNews, title: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Category</label>
              <select
                value={editingNews.category}
                onChange={(e) =>
                  setEditingNews({ ...editingNews, category: e.target.value as NewsCategory })
                }
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
              >
                <option value="Development">Development</option>
                <option value="Education & Bursary">Education &amp; Bursary</option>
                <option value="Community">Community</option>
                <option value="Agriculture & Trade">Agriculture &amp; Trade</option>
                <option value="County Assembly">County Assembly</option>
                <option value="Civic Outreach">Civic Outreach</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Source</label>
              <input
                type="text"
                required
                value={editingNews.sourceLabel}
                onChange={(e) => setEditingNews({ ...editingNews, sourceLabel: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Time Tag</label>
              <input
                type="text"
                value={editingNews.timeAgoText || ''}
                onChange={(e) => setEditingNews({ ...editingNews, timeAgoText: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-end gap-2">
              <input
                type="text"
                value={editingNews.imageUrl || ''}
                onChange={(e) => setEditingNews({ ...editingNews, imageUrl: e.target.value })}
                placeholder="Image URL"
                className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
              <label className="inline-flex items-center gap-1 px-3 py-2 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-xs font-semibold cursor-pointer">
                <UploadCloud className="w-3.5 h-3.5 text-[#D91E2A]" />
                <span>{newsUploading ? '...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setNewsUploading(true);
                    try {
                      const url = await compressAndUploadImage(file);
                      setEditingNews({ ...editingNews, imageUrl: url });
                    } finally {
                      setNewsUploading(false);
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">Summary</label>
            <textarea
              required
              rows={2}
              value={editingNews.summary}
              onChange={(e) => setEditingNews({ ...editingNews, summary: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Full Story Content
            </label>
            <textarea
              required
              rows={4}
              value={editingNews.content}
              onChange={(e) => setEditingNews({ ...editingNews, content: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={savingNews || newsUploading}
              className="px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-xs font-semibold rounded-lg cursor-pointer"
            >
              {savingNews ? 'Saving...' : 'Save Story'}
            </button>
            <button
              type="button"
              onClick={() => setEditingNews(null)}
              className="px-4 py-2.5 border border-neutral-300 text-neutral-700 font-display text-xs font-semibold rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Stories List with Quick Force Trending + Edit + Delete */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {news.map((item) => {
          const isForcedTrending = draftNewsAppearance.forcedTrendingNewsId === item.id;
          return (
            <div
              key={item.id}
              className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#D91E2A]">{item.category}</span>
                  {isForcedTrending && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#D91E2A] text-white text-[10px] font-bold rounded">
                      <Flame className="w-3 h-3" />
                      <span>Forced Trending</span>
                    </span>
                  )}
                </div>
                <h4 className="font-display text-sm font-bold text-neutral-950 line-clamp-2">
                  {item.title}
                </h4>
                <p className="text-xs text-neutral-600 line-clamp-2">{item.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={async () => {
                    const nextCfg: NewsAppearanceConfig = {
                      ...draftNewsAppearance,
                      forcedTrendingNewsId: isForcedTrending ? '' : item.id,
                    };
                    setDraftNewsAppearance(nextCfg);
                    await onSaveNewsAppearance(nextCfg);
                    setAppearanceMsg(
                      isForcedTrending
                        ? 'Cleared forced trending story (back to automatic).'
                        : `"${item.title}" forced as Lead Trending Story!`,
                    );
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer ${
                    isForcedTrending
                      ? 'bg-[#D91E2A] text-white'
                      : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>{isForcedTrending ? 'Unforce' : 'Force Trending'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingNews({ ...item })}
                  className="p-1.5 border border-neutral-300 hover:bg-neutral-100 rounded-lg text-neutral-700 cursor-pointer"
                  aria-label={`Edit ${item.title}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteNews(item.id);
                    setAppearanceMsg(`Deleted "${item.title}".`);
                  }}
                  className="p-1.5 border border-neutral-300 hover:bg-red-50 rounded-lg text-neutral-600 hover:text-red-700 cursor-pointer"
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
