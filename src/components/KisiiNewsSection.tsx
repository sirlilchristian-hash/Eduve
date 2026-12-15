import {
  ArrowRight,
  BookOpen,
  Calendar,
  ExternalLink,
  Flame,
  Globe2,
  Link2,
  Newspaper,
  Pencil,
  Plus,
  Search,
  Share2,
  Tag,
  ThumbsUp,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_NEWS_APPEARANCE_CONFIG,
  KisiiNewsItem,
  NewsAppearanceConfig,
  NewsCategory,
  compressAndUploadImage,
} from '../types';

interface KisiiNewsSectionProps {
  news: KisiiNewsItem[];
  firestoreNewsIds?: string[];
  newsAppearance?: NewsAppearanceConfig;
  isAdmin: boolean;
  adminMode?: boolean;
  onSaveNews?: (item: KisiiNewsItem) => Promise<void>;
  onDeleteNews?: (newsId: string) => Promise<void>;
  onUpdateLikeCount?: (newsId: string, newLikeCount: number) => Promise<void>;
}

const CATEGORIES: ('All' | NewsCategory)[] = [
  'All',
  'Development',
  'Education & Bursary',
  'Community',
  'Agriculture & Trade',
  'County Assembly',
  'Civic Outreach',
];

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

function isWithinThreeDays(item: KisiiNewsItem): boolean {
  const millis = (item.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.();
  if (typeof millis === 'number' && millis > 0) {
    return Date.now() - millis <= THREE_DAYS_MS;
  }
  const text = (item.timeAgoText || item.sourceLabel || '').toLowerCase();
  const dayMatch = text.match(/(\d+)\s*(?:d|day|days)\b/);
  if (dayMatch) {
    return Number(dayMatch[1]) <= 3;
  }
  if (/\b(week|weeks|month|months|year|years)\b/.test(text)) {
    return false;
  }
  return true;
}

export function KisiiNewsSection({
  news,
  firestoreNewsIds = [],
  newsAppearance = DEFAULT_NEWS_APPEARANCE_CONFIG,
  isAdmin,
  adminMode = false,
  onSaveNews,
  onDeleteNews,
  onUpdateLikeCount,
}: KisiiNewsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | NewsCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStory, setActiveStory] = useState<KisiiNewsItem | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Admin News Editor Modal state
  const [editingNews, setEditingNews] = useState<KisiiNewsItem | null>(null);
  const [newsUploading, setNewsUploading] = useState(false);
  const [savingNews, setSavingNews] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);

  const [likedMap, setLikedMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('eduve_news_liked_map_v1');
      if (saved) return JSON.parse(saved) as Record<string, boolean>;
    } catch {
      // ignore storage errors
    }
    return {};
  });

  const [localLikes, setLocalLikes] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('eduve_news_local_likes_v1');
      if (saved) return JSON.parse(saved) as Record<string, number>;
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem('eduve_news_liked_map_v1', JSON.stringify(likedMap));
    } catch {
      // ignore
    }
  }, [likedMap]);

  useEffect(() => {
    try {
      localStorage.setItem('eduve_news_local_likes_v1', JSON.stringify(localLikes));
    } catch {
      // ignore
    }
  }, [localLikes]);

  const firestoreIdSet = useMemo(() => new Set(firestoreNewsIds), [firestoreNewsIds]);

  const getEffectiveLikes = (item: KisiiNewsItem): number => {
    if (firestoreIdSet.has(item.id) && typeof item.likeCount === 'number') {
      return item.likeCount;
    }
    if (typeof localLikes[item.id] === 'number') {
      return localLikes[item.id];
    }
    return item.likeCount ?? 12;
  };

  // Stacked in LIFO: last in (newest created) appears first on top
  const sortedNews = useMemo(() => {
    return [...news].sort((a, b) => {
      const tA = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      const tB = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      if (tA !== tB) return tB - tA;
      return b.id.localeCompare(a.id);
    });
  }, [news]);

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedNews.filter((item) => {
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.sourceLabel.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [sortedNews, selectedCategory, searchQuery]);

  // Top Story is admin-forced trending story when set, or most liked and trending within 3 days
  const featuredStory = useMemo(() => {
    if (filteredNews.length === 0) return undefined;
    if (newsAppearance.forcedTrendingNewsId) {
      const forcedInFilter = filteredNews.find(
        (item) => item.id === newsAppearance.forcedTrendingNewsId,
      );
      if (forcedInFilter) return forcedInFilter;
      if (selectedCategory === 'All' && !searchQuery.trim()) {
        const forcedAny = sortedNews.find(
          (item) => item.id === newsAppearance.forcedTrendingNewsId,
        );
        if (forcedAny) return forcedAny;
      }
    }
    const recentCandidates = filteredNews.filter(isWithinThreeDays);
    const pool = recentCandidates.length > 0 ? recentCandidates : filteredNews;
    return [...pool].sort((a, b) => {
      const likesDiff = getEffectiveLikes(b) - getEffectiveLikes(a);
      if (likesDiff !== 0) return likesDiff;
      const tA = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      const tB = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      return tB - tA;
    })[0];
  }, [
    filteredNews,
    sortedNews,
    selectedCategory,
    searchQuery,
    newsAppearance.forcedTrendingNewsId,
    localLikes,
    firestoreIdSet,
  ]);

  const remainingStories = filteredNews.filter((item) => item.id !== featuredStory?.id);

  const handleLikeToggle = async (item: KisiiNewsItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const isLiked = Boolean(likedMap[item.id]);
    const currentLikes = getEffectiveLikes(item);
    const nextCount = isLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1;

    setLikedMap((prev) => ({ ...prev, [item.id]: !isLiked }));
    setLocalLikes((prev) => ({ ...prev, [item.id]: nextCount }));

    if (onUpdateLikeCount && firestoreIdSet.has(item.id)) {
      try {
        await onUpdateLikeCount(item.id, nextCount);
      } catch {
        setLikedMap((prev) => ({ ...prev, [item.id]: isLiked }));
        setLocalLikes((prev) => ({ ...prev, [item.id]: currentLikes }));
      }
    }
  };

  const handleShare = async (item: KisiiNewsItem) => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: item.summary,
          url: window.location.href,
        });
        return;
      } catch {
        // user cancelled or share unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(`${item.title} — ${window.location.href}`);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const startNewNews = () => {
    setNewsError(null);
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
      externalLinks: [{ label: 'Kisii County Government Portal', url: 'https://kisii.go.ke' }],
    });
  };

  const handleSaveNewsForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews || !onSaveNews) return;
    setNewsError(null);
    setSavingNews(true);
    try {
      await onSaveNews(editingNews);
      setEditingNews(null);
    } catch (err) {
      setNewsError(err instanceof Error ? err.message : 'Could not publish news story.');
    } finally {
      setSavingNews(false);
    }
  };

  const handleAddExternalLink = () => {
    if (!editingNews) return;
    const current = editingNews.externalLinks || [];
    setEditingNews({
      ...editingNews,
      externalLinks: [...current, { label: '', url: 'https://' }],
    });
  };

  const handleUpdateExternalLink = (index: number, field: 'label' | 'url', val: string) => {
    if (!editingNews) return;
    const current = [...(editingNews.externalLinks || [])];
    if (!current[index]) return;
    current[index] = { ...current[index], [field]: val };
    setEditingNews({ ...editingNews, externalLinks: current });
  };

  const handleRemoveExternalLink = (index: number) => {
    if (!editingNews) return;
    const current = (editingNews.externalLinks || []).filter((_, i) => i !== index);
    setEditingNews({ ...editingNews, externalLinks: current });
  };

  const showAdminActions = isAdmin && adminMode;
  const accentHex = newsAppearance.accentHex || '#D91E2A';
  const cornerClass =
    newsAppearance.cardCorners === 'sharp'
      ? 'rounded-none'
      : newsAppearance.cardCorners === 'soft'
        ? 'rounded-lg'
        : 'rounded-2xl';
  const isEditorialLayout = newsAppearance.cardLayout === 'editorial';
  const isCompactLayout = newsAppearance.cardLayout === 'compact';

  return (
    <div className="bg-neutral-50 text-neutral-950 min-h-[85vh]">
      {/* Dedicated Page Hero Banner */}
      <div className="bg-neutral-950 text-white border-b border-neutral-800 py-14 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
            Eduve News
          </h1>

          <p className="text-base sm:text-lg text-neutral-300 max-w-2xl leading-relaxed">
            Constituency updates, development progress, bursary announcements, and community
            stories from Kisii County.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="relative w-full sm:w-auto sm:min-w-[280px]">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Eduve news..."
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs font-medium text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#D91E2A]"
              />
            </div>

            {isAdmin && onSaveNews && (
              <button
                type="button"
                onClick={startNewNews}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <Newspaper className="w-4 h-4" />
                <span>Publish News Article</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x pb-4 mb-8">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-neutral-950 text-white shadow-sm'
                    : 'bg-white text-neutral-700 hover:text-neutral-950 hover:bg-neutral-200/80 border border-neutral-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Stories Presentation Grid */}
        {filteredNews.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-2xl p-16 text-center space-y-3">
            <Newspaper className="w-12 h-12 text-neutral-300 mx-auto" />
            <h3 className="font-display text-lg font-bold text-neutral-900">
              No news stories found
            </h3>
            <p className="text-xs text-neutral-500 max-w-md mx-auto">
              There are no published news items matching your search or selected category. Try
              clearing your filters.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Lead Hero Headline Card: Admin Forced Trending or Most Liked in 3 Days */}
            {featuredStory && (() => {
              const isLiked = Boolean(likedMap[featuredStory.id]);
              const likesCount = getEffectiveLikes(featuredStory);
              const isForcedTrending =
                Boolean(newsAppearance.forcedTrendingNewsId) &&
                featuredStory.id === newsAppearance.forcedTrendingNewsId;
              return (
                <motion.article
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  onClick={() => setActiveStory(featuredStory)}
                  className={`group border overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer grid grid-cols-1 lg:grid-cols-12 ${cornerClass} ${
                    isEditorialLayout
                      ? 'bg-neutral-950 text-white border-neutral-800 hover:border-neutral-600'
                      : 'bg-white text-neutral-950 border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  {newsAppearance.showImages && (
                    <div className="lg:col-span-7 bg-neutral-900 relative aspect-[16/10] lg:aspect-auto min-h-[280px] lg:min-h-[380px] overflow-hidden">
                      {featuredStory.imageUrl ? (
                        <img
                          src={featuredStory.imageUrl}
                          alt={featuredStory.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-neutral-900 to-neutral-800 flex items-center justify-center p-8 text-neutral-400">
                          <Newspaper className="w-16 h-16 opacity-30" />
                        </div>
                      )}
                      <div
                        style={{ backgroundColor: accentHex }}
                        className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 text-white text-xs font-bold rounded-md shadow-md tracking-wide"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>
                          {isForcedTrending
                            ? 'Trending Lead Story'
                            : 'Top Story · Trending 3 Days'}
                        </span>
                      </div>

                      {showAdminActions && onSaveNews && (
                        <div className="absolute top-4 right-4 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setNewsError(null);
                              setEditingNews({ ...featuredStory });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-950/90 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          {onDeleteNews && (
                            <button
                              type="button"
                              aria-label={`Delete ${featuredStory.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteNews(featuredStory.id);
                              }}
                              className="p-1.5 bg-white/95 hover:bg-red-600 hover:text-white text-neutral-700 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className={`${
                      newsAppearance.showImages ? 'lg:col-span-5' : 'lg:col-span-12'
                    } p-6 sm:p-8 flex flex-col justify-between gap-6`}
                  >
                    <div className="space-y-3">
                      {!newsAppearance.showImages && (
                        <div
                          style={{ backgroundColor: accentHex }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-white text-xs font-bold rounded-md tracking-wide"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>
                            {isForcedTrending
                              ? 'Trending Lead Story'
                              : 'Top Story · Trending 3 Days'}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs opacity-80">
                        <div className="flex items-center gap-2 flex-wrap">
                          {newsAppearance.showCategoryBadge && (
                            <span style={{ color: accentHex }} className="font-semibold">
                              {featuredStory.category}
                            </span>
                          )}
                          {newsAppearance.showCategoryBadge &&
                            newsAppearance.showSourceLabel && <span aria-hidden="true">·</span>}
                          {newsAppearance.showSourceLabel && (
                            <span
                              className={`font-medium ${
                                isEditorialLayout ? 'text-neutral-200' : 'text-neutral-700'
                              }`}
                            >
                              {featuredStory.sourceLabel}
                            </span>
                          )}
                        </div>
                        {newsAppearance.showTimeTag && featuredStory.timeAgoText && (
                          <span className="text-[11px] opacity-75">
                            {featuredStory.timeAgoText}
                          </span>
                        )}
                      </div>

                      <h3
                        className={`font-display text-2xl sm:text-3xl font-extrabold leading-tight transition-colors ${
                          isEditorialLayout
                            ? 'text-white group-hover:text-red-400'
                            : 'text-neutral-950 group-hover:text-[#D91E2A]'
                        }`}
                      >
                        {featuredStory.title}
                      </h3>

                      <p
                        className={`text-sm leading-relaxed line-clamp-3 ${
                          isEditorialLayout ? 'text-neutral-300' : 'text-neutral-600'
                        }`}
                      >
                        {featuredStory.summary}
                      </p>
                    </div>

                    <div
                      className={`pt-4 border-t flex items-center justify-between gap-4 ${
                        isEditorialLayout ? 'border-neutral-800' : 'border-neutral-100'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isLiked}
                        onClick={(e) => handleLikeToggle(featuredStory, e)}
                        style={isLiked ? { backgroundColor: accentHex } : undefined}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                          isLiked
                            ? 'text-white shadow-sm'
                            : isEditorialLayout
                              ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-100'
                              : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
                        }`}
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                        <span>{likesCount}</span>
                      </button>

                      <span
                        style={{ color: isEditorialLayout ? '#FF6B73' : accentHex }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold group-hover:underline"
                      >
                        <span>Read Full Story</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </div>
                </motion.article>
              );
            })()}

            {/* Stories Grid */}
            <div
              className={
                isCompactLayout
                  ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              }
            >
              {remainingStories.map((item, idx) => {
                const isLiked = Boolean(likedMap[item.id]);
                const likesCount = getEffectiveLikes(item);

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.35, delay: idx * 0.04 }}
                    onClick={() => setActiveStory(item)}
                    className={`group border overflow-hidden flex ${
                      isCompactLayout ? 'flex-col sm:flex-row' : 'flex-col justify-between'
                    } shadow-xs hover:shadow-md transition-all cursor-pointer ${cornerClass} ${
                      isEditorialLayout
                        ? 'bg-neutral-950 text-white border-neutral-800 hover:border-neutral-600'
                        : 'bg-white text-neutral-950 border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    {newsAppearance.showImages && (
                      <div
                        className={`relative bg-neutral-100 overflow-hidden shrink-0 ${
                          isCompactLayout
                            ? 'sm:w-44 aspect-[16/10] sm:aspect-auto'
                            : 'aspect-[16/10]'
                        }`}
                      >
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-neutral-200 to-neutral-100 flex items-center justify-center p-6 text-neutral-400">
                            <Newspaper className="w-12 h-12 opacity-30" />
                          </div>
                        )}
                        {newsAppearance.showCategoryBadge && (
                          <div
                            style={{ backgroundColor: accentHex }}
                            className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 text-white text-[11px] font-semibold rounded-md shadow-xs"
                          >
                            <Tag className="w-3 h-3" />
                            <span>{item.category}</span>
                          </div>
                        )}

                        {showAdminActions && onSaveNews && (
                          <div className="absolute top-3 right-3 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setNewsError(null);
                                setEditingNews({ ...item });
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-neutral-950/90 hover:bg-[#D91E2A] text-white text-[11px] font-semibold rounded-md cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            {onDeleteNews && (
                              <button
                                type="button"
                                aria-label={`Delete ${item.title}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteNews(item.id);
                                }}
                                className="p-1.5 bg-white/95 hover:bg-red-600 hover:text-white text-neutral-700 rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        {!newsAppearance.showImages && newsAppearance.showCategoryBadge && (
                          <span
                            style={{ backgroundColor: accentHex }}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 text-white text-[11px] font-semibold rounded-md"
                          >
                            {item.category}
                          </span>
                        )}

                        {(newsAppearance.showSourceLabel || newsAppearance.showTimeTag) && (
                          <div className="flex items-center justify-between text-xs opacity-80">
                            {newsAppearance.showSourceLabel ? (
                              <span
                                className={`font-medium truncate ${
                                  isEditorialLayout ? 'text-neutral-300' : 'text-neutral-700'
                                }`}
                              >
                                {item.sourceLabel}
                              </span>
                            ) : (
                              <span />
                            )}
                            {newsAppearance.showTimeTag && item.timeAgoText && (
                              <span className="text-[11px] shrink-0 opacity-70">
                                {item.timeAgoText}
                              </span>
                            )}
                          </div>
                        )}

                        <h4
                          className={`font-display text-base font-bold leading-snug transition-colors line-clamp-2 ${
                            isEditorialLayout
                              ? 'text-white group-hover:text-red-400'
                              : 'text-neutral-950 group-hover:text-[#D91E2A]'
                          }`}
                        >
                          {item.title}
                        </h4>

                        <p
                          className={`text-xs sm:text-sm line-clamp-2 leading-relaxed ${
                            isEditorialLayout ? 'text-neutral-300' : 'text-neutral-600'
                          }`}
                        >
                          {item.summary}
                        </p>
                      </div>

                      <div
                        className={`pt-3 border-t flex items-center justify-between gap-2 text-xs ${
                          isEditorialLayout ? 'border-neutral-800' : 'border-neutral-100'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isLiked}
                          onClick={(e) => handleLikeToggle(item, e)}
                          style={isLiked ? { backgroundColor: accentHex } : undefined}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                            isLiked
                              ? 'text-white'
                              : isEditorialLayout
                                ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-100'
                                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                          <span>{likesCount}</span>
                        </button>

                        <span
                          style={{ color: isEditorialLayout ? '#FF6B73' : accentHex }}
                          className="inline-flex items-center gap-1 font-bold group-hover:underline"
                        >
                          <span>Full story</span>
                          <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Full Story Modal Window */}
      <AnimatePresence>
        {activeStory && (() => {
          const isLikedModal = Boolean(likedMap[activeStory.id]);
          const modalLikesCount = getEffectiveLikes(activeStory);

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="story-modal-title"
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 16 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white text-neutral-950 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-neutral-200 shadow-2xl relative my-auto"
              >
                <div className="relative bg-neutral-900 aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden">
                  {activeStory.imageUrl ? (
                    <img
                      src={activeStory.imageUrl}
                      alt={activeStory.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-neutral-900 to-neutral-800 flex items-center justify-center p-8 text-neutral-400">
                      <BookOpen className="w-16 h-16 opacity-30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

                  <button
                    type="button"
                    aria-label="Close story"
                    onClick={() => setActiveStory(null)}
                    className="absolute top-4 right-4 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white transition-colors cursor-pointer shadow-md"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between text-white text-xs font-medium">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-[#D91E2A] text-white font-bold rounded-md text-[11px] tracking-wide">
                        {activeStory.category}
                      </span>
                      <span className="text-neutral-200">{activeStory.sourceLabel}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleShare(activeStory)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 hover:bg-white/30 text-white rounded-md text-xs font-semibold backdrop-blur-xs transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{copiedLink ? 'Link Copied!' : 'Share'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  <div className="space-y-3">
                    <h3
                      id="story-modal-title"
                      className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950 leading-tight"
                    >
                      {activeStory.title}
                    </h3>

                    <div className="flex items-center justify-between gap-3 text-xs text-neutral-500 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#D91E2A]" />
                        <span>{activeStory.timeAgoText || 'Recent'}</span>
                      </span>

                      <button
                        type="button"
                        aria-pressed={isLikedModal}
                        onClick={(e) => handleLikeToggle(activeStory, e)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                          isLikedModal
                            ? 'bg-[#D91E2A] text-white shadow-sm'
                            : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
                        }`}
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${isLikedModal ? 'fill-current' : ''}`} />
                        <span>{modalLikesCount}</span>
                      </button>
                    </div>

                    <p className="text-base sm:text-lg font-medium text-neutral-800 leading-relaxed bg-neutral-50 border border-neutral-200 p-4 rounded-xl">
                      {activeStory.summary}
                    </p>
                  </div>

                  <div className="text-sm sm:text-base text-neutral-700 leading-relaxed space-y-4 whitespace-pre-line font-normal">
                    {activeStory.content}
                  </div>

                  {activeStory.externalLinks && activeStory.externalLinks.length > 0 && (
                    <div className="pt-6 border-t border-neutral-200 space-y-3">
                      <div className="flex items-center gap-2">
                        <Globe2 className="w-4 h-4 text-[#D91E2A]" />
                        <h4 className="font-display text-sm font-bold text-neutral-950 tracking-wide">
                          Learn More & Related Links
                        </h4>
                      </div>
                      <p className="text-xs text-neutral-500">
                        Open external portals and reference articles for this story:
                      </p>

                      <div className="flex flex-wrap gap-2.5 pt-1">
                        {activeStory.externalLinks.map((link, idx) => (
                          <a
                            key={`${link.url}-${idx}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg border border-neutral-800 transition-colors shadow-xs group cursor-pointer"
                          >
                            <span>Learn More: {link.label}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition-colors shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-neutral-200 flex items-center justify-between">
                    <span className="text-xs text-neutral-500">
                      Source: {activeStory.sourceLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveStory(null)}
                      className="px-5 py-2.5 min-h-[40px] bg-neutral-100 hover:bg-neutral-200 text-neutral-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      Back to News
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Admin Modal: Publish / Edit News Story */}
      {isAdmin && editingNews && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveNewsForm}
            className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {news.some((n) => n.id === editingNews.id)
                  ? `Edit "${editingNews.title}"`
                  : 'Publish New Eduve News Article'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingNews(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Story Headline / Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={editingNews.title}
                  onChange={(e) => setEditingNews({ ...editingNews, title: e.target.value })}
                  placeholder="e.g. Kisii County Launches Sh1.2B Feeder Roads Upgrade"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Category
                </label>
                <select
                  value={editingNews.category}
                  onChange={(e) =>
                    setEditingNews({
                      ...editingNews,
                      category: e.target.value as NewsCategory,
                    })
                  }
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  <option value="Development">Development</option>
                  <option value="Education & Bursary">Education & Bursary</option>
                  <option value="Community">Community</option>
                  <option value="Agriculture & Trade">Agriculture & Trade</option>
                  <option value="County Assembly">County Assembly</option>
                  <option value="Civic Outreach">Civic Outreach</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Source Attribution
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editingNews.sourceLabel}
                  onChange={(e) =>
                    setEditingNews({ ...editingNews, sourceLabel: e.target.value })
                  }
                  placeholder="e.g. Gusii News Wire · 2h ago"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Time Tag Preview
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={editingNews.timeAgoText || ''}
                  onChange={(e) =>
                    setEditingNews({ ...editingNews, timeAgoText: e.target.value })
                  }
                  placeholder="e.g. 2 hours ago"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Image URL or Upload Local Photo
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  maxLength={500}
                  value={editingNews.imageUrl || ''}
                  onChange={(e) => setEditingNews({ ...editingNews, imageUrl: e.target.value })}
                  placeholder="https://... or /src/assets/images/..."
                  className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg font-mono text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] border border-dashed border-neutral-400 rounded-lg text-xs font-semibold cursor-pointer hover:border-[#D91E2A] shrink-0">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setNewsUploading(true);
                      try {
                        const url = await compressAndUploadImage(file);
                        setEditingNews({ ...editingNews, imageUrl: url });
                      } catch (err) {
                        setNewsError(
                          err instanceof Error ? err.message : 'Photo upload failed.',
                        );
                      } finally {
                        setNewsUploading(false);
                      }
                    }}
                    className="sr-only"
                  />
                  <UploadCloud className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                  <span>{newsUploading ? 'Uploading...' : 'Upload Photo'}</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Short Summary (Preview on card)
              </label>
              <textarea
                required
                rows={2}
                maxLength={400}
                value={editingNews.summary}
                onChange={(e) => setEditingNews({ ...editingNews, summary: e.target.value })}
                placeholder="Brief 1-2 sentence lead paragraph shown on the news card..."
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Full Story Body (Opens in the full story reader window)
              </label>
              <textarea
                required
                rows={6}
                maxLength={5000}
                value={editingNews.content}
                onChange={(e) => setEditingNews({ ...editingNews, content: e.target.value })}
                placeholder="Write the full report, paragraphs, quotes, and background details..."
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm font-sans"
              />
            </div>

            <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 font-display text-sm font-bold text-neutral-900">
                    <Link2 className="w-4 h-4 text-[#D91E2A]" />
                    <span>Extensive External Links (Learn More Buttons)</span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    Links that lead to other sites. These will appear as clickable &quot;Learn More&quot;
                    buttons in the full story reader.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddExternalLink}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-neutral-300 hover:border-[#D91E2A] text-neutral-900 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Link</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {!editingNews.externalLinks || editingNews.externalLinks.length === 0 ? (
                  <p className="text-xs text-neutral-400 italic">
                    No external links added yet. Click &quot;Add Another Link&quot; to insert external references.
                  </p>
                ) : (
                  editingNews.externalLinks.map((link, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white p-2.5 rounded-lg border border-neutral-200"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Link Label (e.g. Kisii County Government Portal)"
                        value={link.label}
                        onChange={(e) => handleUpdateExternalLink(idx, 'label', e.target.value)}
                        className="flex-1 px-3 py-1.5 border border-neutral-300 rounded-md text-xs font-medium"
                      />
                      <input
                        type="url"
                        required
                        placeholder="https://..."
                        value={link.url}
                        onChange={(e) => handleUpdateExternalLink(idx, 'url', e.target.value)}
                        className="flex-1 px-3 py-1.5 border border-neutral-300 rounded-md text-xs font-mono"
                      />
                      <button
                        type="button"
                        aria-label={`Remove link ${idx + 1}`}
                        onClick={() => handleRemoveExternalLink(idx)}
                        className="p-1.5 text-neutral-400 hover:text-red-700 hover:bg-neutral-100 rounded-md cursor-pointer self-end sm:self-auto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {newsError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {newsError}
              </p>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={newsUploading || savingNews}
                className="px-5 py-2.5 min-h-[40px] bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
              >
                {savingNews
                  ? 'Saving...'
                  : news.some((n) => n.id === editingNews.id)
                    ? 'Save Changes'
                    : 'Publish Article'}
              </button>
              <button
                type="button"
                onClick={() => setEditingNews(null)}
                className="px-4 py-2.5 min-h-[40px] border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg hover:bg-neutral-100 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
