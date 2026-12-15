import {
  Check,
  CheckCircle2,
  Eye,
  Layers,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useMemo, useState } from 'react';
import {
  DEFAULT_GIFT_FORM_CONFIG,
  DEFAULT_MAIN_SITE_CONTENT,
  DuvetCategory,
  DuvetContribution,
  DuvetOrder,
  DuvetProduct,
  FIELD_LIMITS,
  GiftFormConfig,
  MainSiteContentConfig,
  OrderStatus,
  PHONE_REGEX,
  WARDS,
  compressAndUploadImage,
  getNeighbourDiscountPrice,
  normalizeKenyanPhone,
} from '../types';

interface DuvetStoreSectionProps {
  duvets: DuvetProduct[];
  villages?: string[];
  isSignedIn: boolean;
  defaultName: string;
  onRequestSignIn: () => void;
  onAddToCart: (product: DuvetProduct, quantity: number) => void;
  onOpenCart: () => void;
  onContributeDuvet: (payload: {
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
  }) => Promise<void>;
  mainContent?: MainSiteContentConfig;
  giftFormConfig?: GiftFormConfig;
  hasNeighbourGiftReward?: boolean;
  adminMode?: boolean;
  contributions?: DuvetContribution[];
  orders?: DuvetOrder[];
  onAdminSaveDuvet?: (duvet: DuvetProduct) => Promise<void>;
  onAdminDeleteDuvet?: (duvetId: string) => Promise<void>;
  onAdminUpdateOrderStatus?: (orderId: string, status: OrderStatus) => Promise<void>;
  onOpenAdminSiteContent?: (tab?: 'hero' | 'store' | 'story') => void;
}

const CATEGORIES: ('All' | DuvetCategory)[] = [
  'All',
  'Thermal Heavy',
  'All-Season',
  'Organic Cotton',
];

const CATEGORY_LABELS: Record<DuvetCategory, string> = {
  'Thermal Heavy': 'Extra Warm',
  'All-Season': 'All-Weather',
  'Organic Cotton': 'Soft Cotton',
  'Community Relief': 'All-Weather',
};

function DuvetTextileArtwork({ product }: { product: DuvetProduct }) {
  const [primary, secondary] = product.swatchColors ?? ['#B91C1C', '#18181B'];
  return (
    <div
      className="w-full h-full flex flex-col justify-between p-6 relative overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 320 240"
        className="absolute inset-0 w-full h-full opacity-20"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id={`quilt-${product.id}`} width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="white" strokeWidth="1.2" />
            <circle cx="24" cy="24" r="2" fill="white" />
          </pattern>
        </defs>
        <rect width="320" height="240" fill={`url(#quilt-${product.id})`} />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs font-mono text-white/90">
        <span>{product.sizeLabel}</span>
        <span>{product.togRating}</span>
      </div>

      <div className="relative z-10 bg-black/55 backdrop-blur-sm border border-white/15 rounded-xl p-4 text-white">
        <p className="text-[11px] font-mono uppercase tracking-wider text-red-300">
          {CATEGORY_LABELS[product.category] || product.category}
        </p>
        <p className="font-display text-lg font-bold leading-snug mt-0.5">{product.name}</p>
        <p className="text-xs text-neutral-200 mt-1">{product.fabricNote}</p>
      </div>
    </div>
  );
}

export function DuvetStoreSection({
  duvets,
  villages,
  isSignedIn,
  defaultName,
  onRequestSignIn,
  onAddToCart,
  onOpenCart,
  onContributeDuvet,
  mainContent = DEFAULT_MAIN_SITE_CONTENT,
  giftFormConfig = DEFAULT_GIFT_FORM_CONFIG,
  hasNeighbourGiftReward = false,
  adminMode = false,
  contributions = [],
  orders = [],
  onAdminSaveDuvet,
  onAdminDeleteDuvet,
  onAdminUpdateOrderStatus,
  onOpenAdminSiteContent,
}: DuvetStoreSectionProps) {
  const villageOptions = villages && villages.length > 0 ? villages : [...WARDS];
  const [selectedCategory, setSelectedCategory] = useState<'All' | DuvetCategory>('All');
  const [quickViewProduct, setQuickViewProduct] = useState<DuvetProduct | null>(null);
  const [quickQty, setQuickQty] = useState(1);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Contribute in Good Faith Modal State
  const [contributeTarget, setContributeTarget] = useState<DuvetProduct | 'new' | null>(null);
  const [donorName, setDonorName] = useState(defaultName);
  const [donorPhone, setDonorPhone] = useState('');
  const [donorWard, setDonorWard] = useState<string>(villageOptions[0]);
  const [contribDuvetName, setContribDuvetName] = useState('');
  const [contribSize, setContribSize] = useState('5×6 Queen');
  const [contribWarmth, setContribWarmth] = useState('Very Warm');
  const [contribCategory, setContribCategory] = useState<DuvetCategory>('All-Season');
  const [contribQty, setContribQty] = useState(1);
  const [contribMessage, setContribMessage] = useState('');
  const [contribImageUrl, setContribImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submittingContrib, setSubmittingContrib] = useState(false);
  const [contribError, setContribError] = useState<string | null>(null);
  const [contribSuccess, setContribSuccess] = useState<string | null>(null);

  // Admin inline modal states (keeps storefront visually identical to user side)
  const [editingDuvet, setEditingDuvet] = useState<DuvetProduct | null>(null);
  const [duvetUploading, setDuvetUploading] = useState(false);
  const [savingDuvet, setSavingDuvet] = useState(false);
  const [adminDuvetError, setAdminDuvetError] = useState<string | null>(null);
  const [ledgerOpen, setLedgerOpen] = useState(false);

  const filtered = useMemo(() => {
    const visibleDuvets = duvets.filter((d) => d.category !== 'Community Relief');
    if (selectedCategory === 'All') return visibleDuvets;
    return visibleDuvets.filter((d) => d.category === selectedCategory);
  }, [duvets, selectedCategory]);

  const handleQuickAdd = (product: DuvetProduct, qty = 1) => {
    onAddToCart(product, qty);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1500);
  };

  const openContributeModal = (target: DuvetProduct | 'new') => {
    if (!isSignedIn) {
      onRequestSignIn();
      return;
    }
    setContribError(null);
    setContribSuccess(null);
    setContributeTarget(target);
    if (target === 'new') {
      setContribDuvetName('');
      setContribSize('5×6 Queen');
      setContribWarmth('Very Warm');
      setContribCategory('All-Season');
      setContribImageUrl('');
    } else {
      setContribDuvetName(target.name);
      setContribSize(target.sizeLabel);
      setContribWarmth(target.togRating);
      setContribCategory(target.category);
      setContribImageUrl(target.imageUrl || '');
    }
    setContribQty(1);
    setContribMessage('');
  };

  const handleUploadContribPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setContribError(null);
    setUploadingImage(true);
    try {
      const url = await compressAndUploadImage(file);
      setContribImageUrl(url);
    } catch (err) {
      setContribError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleContributeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContribError(null);

    if (!isSignedIn) {
      onRequestSignIn();
      return;
    }

    const cleanDonor = (donorName || defaultName).trim();
    const cleanPhone = normalizeKenyanPhone(donorPhone);
    const cleanDuvetName = contribDuvetName.trim();

    if (cleanDonor.length < 2 || cleanDonor.length > FIELD_LIMITS.displayNameMax) {
      setContribError('Please enter your name (2–100 characters).');
      return;
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      setContribError('Please enter a valid phone number (for example 0712345678).');
      return;
    }
    if (cleanDuvetName.length < 3 || cleanDuvetName.length > 120) {
      setContribError('Please enter a name for the duvet you are giving.');
      return;
    }

    setSubmittingContrib(true);
    try {
      await onContributeDuvet({
        donorName: cleanDonor,
        donorPhone: cleanPhone,
        ward: donorWard,
        duvetId: contributeTarget && contributeTarget !== 'new' ? contributeTarget.id : 'custom-gift',
        duvetName: cleanDuvetName,
        sizeLabel: contribSize,
        togRating: contribWarmth,
        category: contribCategory,
        quantity: contribQty,
        message: contribMessage.trim() || undefined,
        imageUrl: contribImageUrl || undefined,
        addAsStoreItem: contributeTarget === 'new',
      });
      setContribSuccess(
        `Thank you, ${cleanDonor}! Your gift of ${contribQty} duvet${contribQty > 1 ? 's' : ''} to a neighbour is saved. Any duvet you put in your bag is now 1/4 (25%) off the full price!`,
      );
    } catch (err) {
      setContribError(err instanceof Error ? err.message : 'Could not save your contribution.');
    } finally {
      setSubmittingContrib(false);
    }
  };

  const startNewDuvet = () => {
    setAdminDuvetError(null);
    setEditingDuvet({
      id: `duvet-${Date.now()}`,
      name: '',
      subtitle: '',
      category: 'All-Season',
      sizeLabel: '6×6 King',
      togRating: 'Very Warm',
      priceKes: 4500,
      stockCount: 25,
      imageUrl: '/src/assets/images/duvet_crimson_royal_1796992322016.jpg',
      showImage: true,
      swatchColors: ['#B91C1C', '#18181B'],
      fabricNote: 'Soft breathable cover · Durable stitching',
      communityMatch: false,
    });
  };

  const handleSaveDuvetForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDuvet || !onAdminSaveDuvet) return;
    setAdminDuvetError(null);
    setSavingDuvet(true);
    try {
      await onAdminSaveDuvet(editingDuvet);
      setEditingDuvet(null);
    } catch (err) {
      setAdminDuvetError(err instanceof Error ? err.message : 'Could not save duvet.');
    } finally {
      setSavingDuvet(false);
    }
  };

  return (
    <section id="duvets" className="bg-neutral-50 text-neutral-950 py-16 lg:py-20 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950 [text-wrap:balance]">
                {mainContent.storeTitle}
              </h2>
              {adminMode && onOpenAdminSiteContent && (
                <button
                  type="button"
                  onClick={() => onOpenAdminSiteContent('store')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-300 bg-white hover:border-[#D91E2A] hover:text-[#D91E2A] text-[11px] font-semibold text-neutral-700 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Edit Store Text</span>
                </button>
              )}
            </div>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              {mainContent.storeSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 max-w-full">
            <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-lg overflow-x-auto no-scrollbar touch-pan-x max-w-full">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:text-neutral-950'
                  }`}
                >
                  {cat === 'All' ? 'All' : CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            {adminMode && onAdminSaveDuvet && (
              <button
                type="button"
                onClick={startNewDuvet}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add New Duvet</span>
              </button>
            )}
          </div>
        </div>

        {/* Uniform 3-Column Storefront Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {filtered.map((product, index) => {
            const showPhoto = product.showImage !== false && Boolean(product.imageUrl) && !failedImages[product.id];
            const isAdded = justAddedId === product.id;
            const isFreeGift = product.isUserContribution || product.priceKes === 0;
            const discountedPrice = getNeighbourDiscountPrice(
              product.priceKes,
              !adminMode && hasNeighbourGiftReward,
            );
            const hasDiscount = !isFreeGift && !adminMode && hasNeighbourGiftReward && discountedPrice < product.priceKes;

            return (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.35, delay: index * 0.04 }}
                className="group bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative aspect-[4/3] bg-neutral-100 overflow-hidden">
                  {showPhoto ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                      }
                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <DuvetTextileArtwork product={product} />
                  )}

                  {adminMode && onAdminSaveDuvet && (
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminDuvetError(null);
                          setEditingDuvet({ ...product });
                        }}
                        aria-label={`Edit ${product.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] bg-neutral-950/90 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {onAdminDeleteDuvet && (
                        <button
                          type="button"
                          onClick={() => onAdminDeleteDuvet(product.id)}
                          aria-label={`Delete ${product.name}`}
                          className="p-2 min-h-[34px] bg-white/95 hover:bg-red-600 hover:text-white text-neutral-700 rounded-lg border border-neutral-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setQuickQty(1);
                      setQuickViewProduct(product);
                    }}
                    aria-label={`View details for ${product.name}`}
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] bg-white/95 hover:bg-neutral-950 hover:text-white text-neutral-900 text-xs font-semibold rounded-lg border border-neutral-200 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Details</span>
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <span className="font-semibold text-[#D91E2A]">
                        {isFreeGift
                          ? 'Community Gift'
                          : CATEGORY_LABELS[product.category] || product.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{product.sizeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{product.togRating}</span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-neutral-950 leading-snug">
                      {product.name}
                    </h3>

                    <p className="text-sm text-neutral-600 line-clamp-2">{product.subtitle}</p>
                    {product.contributorName && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Contributed in good faith by {product.contributorName}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-neutral-100 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <div className="font-mono text-lg font-bold text-neutral-950 tabular-nums">
                          {isFreeGift
                            ? 'Free Relief Pool'
                            : `KES ${discountedPrice.toLocaleString()}`}
                        </div>
                        {hasDiscount && (
                          <>
                            <span className="font-mono text-xs line-through text-neutral-400 tabular-nums">
                              KES {product.priceKes.toLocaleString()}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-700">
                              1/4 Off
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-xs text-neutral-500 text-right">
                        {product.communityMatch ? (
                          <span>
                            Buy 1, Give 1 Free ·{' '}
                            <span className="font-mono font-semibold text-neutral-800">
                              {product.stockCount} available
                            </span>
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-neutral-800">
                            {product.stockCount} available
                          </span>
                        )}
                      </div>
                    </div>

                    {/* In Admin mode, omit Add to Bag and Contribute buttons */}
                    {adminMode ? (
                      onAdminSaveDuvet ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAdminDuvetError(null);
                            setEditingDuvet({ ...product });
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] hover:text-[#D91E2A] text-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit Duvet</span>
                        </button>
                      ) : null
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product, 1)}
                          disabled={isFreeGift}
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isAdded
                              ? 'bg-emerald-700 text-white'
                              : 'bg-neutral-950 hover:bg-[#D91E2A] text-white'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Add to Bag</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openContributeModal(product)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] hover:text-[#D91E2A] text-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span aria-hidden="true" className="text-sm leading-none">
                            🤲
                          </span>
                          <span>Gift Neighbour</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Product Details Modal */}
      {quickViewProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white text-neutral-950 rounded-2xl max-w-3xl w-full overflow-hidden border border-neutral-200 shadow-2xl grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-6 bg-neutral-100 aspect-[4/3] md:aspect-auto min-h-[260px]">
              {quickViewProduct.showImage !== false &&
              quickViewProduct.imageUrl &&
              !failedImages[quickViewProduct.id] ? (
                <img
                  src={quickViewProduct.imageUrl}
                  alt={quickViewProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <DuvetTextileArtwork product={quickViewProduct} />
              )}
            </div>

            <div className="md:col-span-6 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-neutral-500">
                    <span className="font-semibold text-[#D91E2A]">
                      {CATEGORY_LABELS[quickViewProduct.category] || quickViewProduct.category}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{quickViewProduct.sizeLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono">{quickViewProduct.togRating}</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Close product details"
                    onClick={() => setQuickViewProduct(null)}
                    className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <h3 id="pdp-modal-title" className="font-display text-2xl font-bold text-neutral-950">
                  {quickViewProduct.name}
                </h3>

                <div className="flex flex-wrap items-baseline gap-2.5">
                  <p className="font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                    {quickViewProduct.priceKes === 0
                      ? 'Free Relief Pool'
                      : `KES ${getNeighbourDiscountPrice(quickViewProduct.priceKes, !adminMode && hasNeighbourGiftReward).toLocaleString()}`}
                  </p>
                  {quickViewProduct.priceKes > 0 && !adminMode && hasNeighbourGiftReward && (
                    <>
                      <span className="font-mono text-sm line-through text-neutral-400 tabular-nums">
                        KES {quickViewProduct.priceKes.toLocaleString()}
                      </span>
                      <span className="text-xs font-bold text-emerald-700">
                        1/4 Off · Neighbour Gift
                      </span>
                    </>
                  )}
                </div>

                <p className="text-sm text-neutral-600 leading-relaxed">
                  {quickViewProduct.subtitle}
                </p>

                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 space-y-1.5 text-xs text-neutral-700">
                  <div className="flex items-center gap-2 font-semibold text-neutral-950">
                    <Layers className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                    <span>Material & Care</span>
                  </div>
                  <p>{quickViewProduct.fabricNote}</p>
                  <p>
                    {quickViewProduct.communityMatch
                      ? 'Every purchase funds a matching free duvet for a family in need.'
                      : 'Free delivery across local wards on orders above KES 10,000.'}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {!adminMode && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-700">How Many?</span>
                    <div className="inline-flex items-center border border-neutral-300 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setQuickQty((q) => Math.max(1, q - 1))}
                        className="px-3 py-1.5 min-h-[36px] text-sm font-bold hover:bg-neutral-100 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-4 font-mono text-sm font-semibold tabular-nums">
                        {quickQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuickQty((q) => Math.min(10, q + 1))}
                        className="px-3 py-1.5 min-h-[36px] text-sm font-bold hover:bg-neutral-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                {adminMode ? (
                  onAdminSaveDuvet && (
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = quickViewProduct;
                        setQuickViewProduct(null);
                        setAdminDuvetError(null);
                        setEditingDuvet({ ...chosen });
                      }}
                      className="w-full py-3 px-4 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      <span>Edit Duvet</span>
                    </button>
                  )
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={quickViewProduct.priceKes === 0}
                      onClick={() => {
                        handleQuickAdd(quickViewProduct, quickQty);
                        setQuickViewProduct(null);
                        onOpenCart();
                      }}
                      className="py-3 px-4 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                      <span>Buy Now</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const chosen = quickViewProduct;
                        setQuickViewProduct(null);
                        openContributeModal(chosen);
                      }}
                      className="py-3 px-4 min-h-[44px] bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span aria-hidden="true" className="text-sm leading-none">
                        🤲
                      </span>
                      <span>Gift Neighbour</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Good-Faith Gift Neighbour Modal */}
      {contributeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contrib-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white text-neutral-950 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-neutral-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#D91E2A]">
                  {giftFormConfig.badgeText}
                </p>
                <h3 id="contrib-modal-title" className="font-display text-xl font-bold">
                  {contributeTarget === 'new'
                    ? giftFormConfig.formTitle
                    : `Gift Neighbour: ${contributeTarget.name}`}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close gift neighbour window"
                onClick={() => setContributeTarget(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {contribSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-3 text-center">
                <CheckCircle2 className="w-9 h-9 text-emerald-700 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-neutral-950">{contribSuccess}</p>
                <button
                  type="button"
                  onClick={() => setContributeTarget(null)}
                  className="px-5 py-2.5 bg-neutral-950 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleContributeSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="c-name" className="block text-xs font-semibold text-neutral-700 mb-1">
                      {giftFormConfig.nameLabel}
                    </label>
                    <input
                      id="c-name"
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.displayNameMax}
                      value={donorName || defaultName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder={giftFormConfig.namePlaceholder}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-phone" className="block text-xs font-semibold text-neutral-700 mb-1">
                      {giftFormConfig.phoneLabel}
                    </label>
                    <input
                      id="c-phone"
                      type="tel"
                      required
                      maxLength={16}
                      value={donorPhone}
                      onChange={(e) => setDonorPhone(e.target.value)}
                      placeholder={giftFormConfig.phonePlaceholder}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="c-ward" className="block text-xs font-semibold text-neutral-700 mb-1">
                      {giftFormConfig.wardLabel}
                    </label>
                    <select
                      id="c-ward"
                      value={donorWard}
                      onChange={(e) => setDonorWard(e.target.value)}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                    >
                      {villageOptions.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="c-qty" className="block text-xs font-semibold text-neutral-700 mb-1">
                      {giftFormConfig.qtyLabel}
                    </label>
                    <input
                      id="c-qty"
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={contribQty}
                      onChange={(e) => setContribQty(Number(e.target.value))}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                {contributeTarget === 'new' && (
                  <>
                    <div>
                      <label htmlFor="c-dname" className="block text-xs font-semibold text-neutral-700 mb-1">
                        {giftFormConfig.duvetNameLabel}
                      </label>
                      <input
                        id="c-dname"
                        type="text"
                        required
                        maxLength={120}
                        value={contribDuvetName}
                        onChange={(e) => setContribDuvetName(e.target.value)}
                        placeholder={giftFormConfig.duvetNamePlaceholder}
                        className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="c-size" className="block text-xs font-semibold text-neutral-700 mb-1">
                          {giftFormConfig.sizeLabel}
                        </label>
                        <input
                          id="c-size"
                          type="text"
                          required
                          maxLength={40}
                          value={contribSize}
                          onChange={(e) => setContribSize(e.target.value)}
                          className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="c-warmth" className="block text-xs font-semibold text-neutral-700 mb-1">
                          {giftFormConfig.warmthLabel}
                        </label>
                        <input
                          id="c-warmth"
                          type="text"
                          required
                          maxLength={40}
                          value={contribWarmth}
                          onChange={(e) => setContribWarmth(e.target.value)}
                          className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    <label className="flex items-center justify-center gap-2 border border-dashed border-neutral-300 hover:border-[#D91E2A] rounded-xl p-4 bg-neutral-50 cursor-pointer text-xs font-semibold text-neutral-700">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleUploadContribPhoto}
                        className="sr-only"
                      />
                      <UploadCloud className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                      <span>
                        {uploadingImage
                          ? 'Uploading photo...'
                          : contribImageUrl
                            ? 'Photo Attached (Click to Replace)'
                            : giftFormConfig.photoUploadLabel}
                      </span>
                    </label>
                  </>
                )}

                <div>
                  <label htmlFor="c-msg" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {giftFormConfig.noteLabel}
                  </label>
                  <textarea
                    id="c-msg"
                    rows={2}
                    maxLength={300}
                    value={contribMessage}
                    onChange={(e) => setContribMessage(e.target.value)}
                    placeholder={giftFormConfig.notePlaceholder}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>

                {contribError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {contribError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingContrib || uploadingImage}
                  className="w-full py-3 px-4 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  {submittingContrib
                    ? 'Saving Gift...'
                    : isSignedIn
                      ? giftFormConfig.submitButtonLabel
                      : giftFormConfig.signInButtonLabel}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Admin Modal: Add / Edit Duvet */}
      {adminMode && editingDuvet && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveDuvetForm}
            className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {duvets.some((d) => d.id === editingDuvet.id)
                  ? `Edit "${editingDuvet.name}"`
                  : 'Add a New Duvet to the Store'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingDuvet(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Price (KES)
                </label>
                <input
                  type="number"
                  min={0}
                  max={200000}
                  required
                  value={editingDuvet.priceKes}
                  onChange={(e) =>
                    setEditingDuvet({ ...editingDuvet, priceKes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Stock Available
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={editingDuvet.stockCount}
                  onChange={(e) =>
                    setEditingDuvet({ ...editingDuvet, stockCount: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono"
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
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  <option value="Thermal Heavy">Extra Warm</option>
                  <option value="All-Season">All-Weather</option>
                  <option value="Organic Cotton">Soft Cotton</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Size</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingDuvet.sizeLabel}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, sizeLabel: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Warmth Level
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingDuvet.togRating}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, togRating: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={editingDuvet.subtitle}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, subtitle: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Material Note
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={editingDuvet.fabricNote}
                  onChange={(e) => setEditingDuvet({ ...editingDuvet, fabricNote: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] border border-dashed border-neutral-400 rounded-lg text-xs font-semibold cursor-pointer hover:border-[#D91E2A]">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setDuvetUploading(true);
                    try {
                      const url = await compressAndUploadImage(file);
                      setEditingDuvet({ ...editingDuvet, imageUrl: url, showImage: true });
                    } catch (err) {
                      setAdminDuvetError(
                        err instanceof Error ? err.message : 'Image upload failed.',
                      );
                    } finally {
                      setDuvetUploading(false);
                    }
                  }}
                  className="sr-only"
                />
                <UploadCloud className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                <span>{duvetUploading ? 'Uploading...' : 'Upload / Change Duvet Photo'}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingDuvet.showImage !== false}
                  onChange={(e) =>
                    setEditingDuvet({ ...editingDuvet, showImage: e.target.checked })
                  }
                  className="accent-[#D91E2A]"
                />
                <span>Show photo on storefront</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingDuvet.communityMatch}
                  onChange={(e) =>
                    setEditingDuvet({ ...editingDuvet, communityMatch: e.target.checked })
                  }
                  className="accent-[#D91E2A]"
                />
                <span>Buy 1, Give 1 Free</span>
              </label>
            </div>

            {adminDuvetError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {adminDuvetError}
              </p>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={duvetUploading || savingDuvet}
                className="px-5 py-2.5 min-h-[40px] bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingDuvet ? 'Saving...' : 'Save Duvet Changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditingDuvet(null)}
                className="px-4 py-2.5 min-h-[40px] border border-neutral-300 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Modal: Contributions & Orders Ledger */}
      {adminMode && ledgerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold">
                  Contributed Duvets & Store Orders
                </h3>
                <p className="text-xs text-neutral-600">
                  Manage incoming orders and inspect community gifts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLedgerOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-display font-bold text-sm">
                  Good-Faith Contributed Duvets ({contributions.reduce((s, c) => s + c.quantity, 0)} total)
                </h4>
                {contributions.length === 0 ? (
                  <p className="text-xs text-neutral-500">No community gifts logged yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {contributions.map((c) => (
                      <div
                        key={c.id}
                        className="border border-neutral-200 rounded-xl p-3 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <p className="font-display font-bold text-xs">
                            {c.duvetName} · {c.quantity} duvet{c.quantity > 1 ? 's' : ''}
                          </p>
                          <p className="text-xs text-neutral-600">
                            From {c.donorName} ({c.donorPhone}) · {c.ward}
                          </p>
                          {c.message && (
                            <p className="text-xs text-neutral-500 italic">“{c.message}”</p>
                          )}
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

              <div className="space-y-3">
                <h4 className="font-display font-bold text-sm">
                  Store Orders ({orders.length})
                </h4>
                {orders.length === 0 ? (
                  <p className="text-xs text-neutral-500">No store orders placed yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="border border-neutral-200 rounded-xl p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-mono text-xs font-bold">
                            #{ord.orderNumber} · {ord.itemCount} duvets · KES{' '}
                            {ord.totalKes.toLocaleString()}
                          </p>
                          <span className="text-xs font-semibold uppercase text-[#D91E2A]">
                            {ord.status}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-700">{ord.itemSummary}</p>
                        <p className="text-xs text-neutral-500">
                          {ord.customerName} ({ord.phoneNumber}) · {ord.deliveryWard}
                        </p>
                        {onAdminUpdateOrderStatus && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(['confirmed', 'dispatched', 'delivered'] as OrderStatus[]).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => onAdminUpdateOrderStatus(ord.id, st)}
                                className="px-2.5 py-1 min-h-[30px] text-xs font-semibold rounded-md border border-neutral-300 hover:bg-neutral-950 hover:text-white cursor-pointer capitalize"
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
