import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HERO_RALLY_IMAGE } from '../data/seedData';
import {
  CampaignEvent,
  DEFAULT_MAIN_SITE_CONTENT,
  MainSiteContentConfig,
  SiteNotification,
  formatFancyEventDate,
  parseEventTargetMs,
} from '../types';

interface HeroSectionProps {
  nextEvent: CampaignEvent;
  events?: CampaignEvent[];
  freeDuvetsCount: number;
  subscribersCount: number;
  upcomingMeetingsCount: number;
  notifications: SiteNotification[];
  mainContent?: MainSiteContentConfig;
  adminMode?: boolean;
  onOpenAdminAccount?: () => void;
  onOpenAdminSiteContent?: (tab?: 'hero' | 'store' | 'story') => void;
  onSubscribeClick: () => void;
  onShopClick: () => void;
  onApplyAidClick: () => void;
}

function getCountdown(targetIso: string, timeLabel?: string) {
  const targetMs = parseEventTargetMs(targetIso, timeLabel);
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return { days, hours, mins, secs };
}

type ContributeLabelPhase = 'contribute' | 'ampersand' | 'buy';

export function HeroSection({
  nextEvent,
  events = [],
  freeDuvetsCount,
  subscribersCount,
  upcomingMeetingsCount,
  notifications,
  mainContent = DEFAULT_MAIN_SITE_CONTENT,
  adminMode = false,
  onOpenAdminAccount,
  onOpenAdminSiteContent,
  onSubscribeClick,
  onShopClick,
  onApplyAidClick,
}: HeroSectionProps) {
  const heroSlides = useMemo(() => {
    const activeOthers = events.filter(
      (ev) => ev.id !== nextEvent.id && ev.status !== 'completed',
    );
    const list = [nextEvent, ...activeOthers];
    return list.length > 0 ? list : [nextEvent];
  }, [events, nextEvent]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setSlideIndex(0);
  }, [nextEvent.id, heroSlides.length]);

  const activeEvent = heroSlides[slideIndex % heroSlides.length] || nextEvent;
  const canSlide = heroSlides.length > 1;

  const handleSlide = (dir: 1 | -1) => {
    if (!canSlide) return;
    setSlideDir(dir);
    setSlideIndex((prev) => (prev + dir + heroSlides.length) % heroSlides.length);
  };

  const [countdown, setCountdown] = useState(() =>
    getCountdown(activeEvent.eventDateIso, activeEvent.timeLabel),
  );
  const [contributePhase, setContributePhase] = useState<ContributeLabelPhase>('contribute');
  const [isDesktopHover, setIsDesktopHover] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches;
  });
  const isHoveredRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
    const updateMatch = () => setIsDesktopHover(mq.matches);
    updateMatch();
    mq.addEventListener('change', updateMatch);
    return () => mq.removeEventListener('change', updateMatch);
  }, []);

  useEffect(() => {
    setCountdown(getCountdown(activeEvent.eventDateIso, activeEvent.timeLabel));
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(activeEvent.eventDateIso, activeEvent.timeLabel));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeEvent.eventDateIso, activeEvent.timeLabel]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Lazy-screen 5-second transition between Gift Neighbour and Buy for yourself
  useEffect(() => {
    let bridgeTimer: number | undefined;
    const cycleTimer = window.setInterval(() => {
      if (isHoveredRef.current) return;
      setContributePhase((prev) => {
        const nextTarget: ContributeLabelPhase = prev === 'buy' ? 'contribute' : 'buy';
        bridgeTimer = window.setTimeout(() => {
          setContributePhase(nextTarget);
        }, 320);
        return 'ampersand';
      });
    }, 5000);

    return () => {
      window.clearInterval(cycleTimer);
      if (bridgeTimer !== undefined) window.clearTimeout(bridgeTimer);
    };
  }, []);

  const clearHoverTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleContributeMouseEnter = () => {
    if (!isDesktopHover) return;
    isHoveredRef.current = true;
    clearHoverTimers();
    const t1 = window.setTimeout(() => {
      setContributePhase('ampersand');
    }, 80);
    const t2 = window.setTimeout(() => {
      setContributePhase('buy');
    }, 520);
    timersRef.current = [t1, t2];
  };

  const handleContributeMouseLeave = () => {
    if (!isDesktopHover) return;
    isHoveredRef.current = false;
    clearHoverTimers();
    setContributePhase('contribute');
  };

  const contributeLabel =
    contributePhase === 'contribute'
      ? 'Gift Neighbour'
      : contributePhase === 'ampersand'
        ? '&'
        : 'Buy for yourself';

  const activeEventDate = formatFancyEventDate(activeEvent.eventDateIso);
  const rightContainerImage =
    activeEvent.showImage && activeEvent.imageUrl ? activeEvent.imageUrl : HERO_RALLY_IMAGE;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || !canSlide) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) >= 40) {
      handleSlide(delta < 0 ? 1 : -1);
    }
  };

  const fallbackFeed = [
    `New event scheduled: ${nextEvent.title} in ${nextEvent.ward}`,
    'Crimson Royal Soft Duvet is available in the store',
    'Community members can contribute duvets or apply for a free family duvet',
  ];

  const feedMessages =
    notifications.length > 0 ? notifications.map((n) => n.message) : fallbackFeed;

  const summaryMetrics = [
    { label: 'Free Duvets Given Out', value: freeDuvetsCount.toLocaleString() },
    { label: 'Subscribers', value: subscribersCount.toLocaleString() },
    { label: 'Upcoming Meetings', value: upcomingMeetingsCount.toLocaleString() },
  ];

  return (
    <section id="top" className="bg-neutral-950 text-white">
      <div className="relative overflow-hidden border-b border-neutral-800">
        <div className="w-full pl-4 sm:pl-6 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] pr-4 sm:pr-6 lg:pr-0 py-12 lg:py-16">
          {adminMode && onOpenAdminAccount && (
            <div className="mb-8 mr-0 lg:mr-[max(2rem,calc((100vw-80rem)/2+2rem))] bg-neutral-900 border border-neutral-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-300">
                <span className="w-2 h-2 rounded-full bg-[#D91E2A]" aria-hidden="true" />
                <span>Admin Live Site Editor Active</span>
              </div>
              <button
                type="button"
                onClick={onOpenAdminAccount}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Admin Account Desk</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 min-w-0 flex flex-col justify-between gap-8"
            >
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-300">
                  <span>{mainContent.heroLeader}</span>
                  <span aria-hidden="true">·</span>
                  <span>{mainContent.heroRegion}</span>
                  {adminMode && onOpenAdminSiteContent && (
                    <button
                      type="button"
                      onClick={() => onOpenAdminSiteContent('hero')}
                      className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 bg-neutral-900 hover:bg-[#D91E2A] text-neutral-200 hover:text-white border border-neutral-700 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.06] text-white [text-wrap:balance]">
                  {mainContent.heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-neutral-300 leading-relaxed max-w-xl">
                  {mainContent.heroSubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onSubscribeClick}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <PhoneCall className="w-4 h-4" aria-hidden="true" />
                    <span>{mainContent.heroSubscribeLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  {!adminMode && (
                    <button
                      type="button"
                      onClick={onShopClick}
                      onMouseEnter={isDesktopHover ? handleContributeMouseEnter : undefined}
                      onMouseLeave={isDesktopHover ? handleContributeMouseLeave : undefined}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] sm:min-w-[172px] bg-white hover:bg-neutral-100 text-neutral-950 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span aria-hidden="true" className="text-base leading-none shrink-0">
                        🤲
                      </span>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={contributePhase}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.14 }}
                          className="inline-block"
                        >
                          {contributeLabel}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  )}

                  <div className="relative inline-flex shrink-0">
                    <motion.span
                      aria-hidden="true"
                      animate={{ opacity: [0.65, 0], scale: [1, 1.15] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-lg border-2 border-[#D91E2A]"
                    />
                    <motion.button
                      type="button"
                      onClick={onApplyAidClick}
                      animate={{ scale: [1, 1.045, 1, 1.075, 1] }}
                      transition={{ duration: 1.0, repeat: Infinity, repeatDelay: 1.15, ease: 'easeInOut' }}
                      className="relative inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-neutral-900/90 border border-[#D91E2A]/70 hover:border-[#D91E2A] shadow-[0_0_22px_-6px_rgba(217,30,42,0.75)] text-neutral-100 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#FF3B47] shrink-0" aria-hidden="true" />
                      <span>{mainContent.heroAidLabel}</span>
                      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF3B47] opacity-80" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#D91E2A]" />
                      </span>
                    </motion.button>
                  </div>
                </div>
              </div>

              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="bg-neutral-900 border border-neutral-800 rounded-xl p-5"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-xs font-medium text-neutral-400">
                    {activeEvent.ward}
                  </span>

                  {canSlide && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSlide(-1)}
                        aria-label="Previous event"
                        className="p-1.5 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSlide(1)}
                        aria-label="Next event"
                        className="p-1.5 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeEvent.id}
                    initial={{ opacity: 0, x: slideDir * 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: slideDir * -18 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-base sm:text-lg text-white">
                        {activeEvent.title}
                      </p>
                      <p className="text-xs text-neutral-300 mt-0.5">
                        {activeEvent.venue} · {activeEventDate.shortLabel} · {activeEvent.timeLabel}
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center w-full sm:w-auto shrink-0">
                      {[
                        ['Days', countdown.days],
                        ['Hrs', countdown.hours],
                        ['Min', countdown.mins],
                        ['Sec', countdown.secs],
                      ].map(([unit, val]) => (
                        <div
                          key={unit}
                          className="bg-neutral-950 border border-neutral-800 rounded-lg px-2 sm:px-2.5 py-1.5 min-w-0 sm:min-w-[52px]"
                        >
                          <div className="font-mono text-lg font-bold text-white tabular-nums leading-tight">
                            {String(val).padStart(2, '0')}
                          </div>
                          <div className="text-[11px] text-neutral-400">{unit}</div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="lg:col-span-6 min-w-0 relative rounded-2xl lg:rounded-r-none overflow-hidden border border-neutral-800 lg:border-r-0 bg-neutral-900 min-h-[320px] lg:min-h-[480px]"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={`${activeEvent.id}-img`}
                  src={rightContainerImage}
                  alt={activeEvent.title}
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0.65, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.65 }}
                  transition={{ duration: 0.28 }}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

              {canSlide && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSlide(-1)}
                    aria-label="Previous scheduled event"
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 text-white/80 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-6 h-6 drop-shadow" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSlide(1)}
                    aria-label="Next scheduled event"
                    className="absolute right-3 lg:right-6 top-1/2 -translate-y-1/2 p-2 text-white/80 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-6 h-6 drop-shadow" />
                  </button>
                </>
              )}

              <div className="absolute bottom-0 inset-x-0 p-6 lg:pr-10 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-neutral-300 mb-1">
                    {activeEvent.ward} · {activeEventDate.fullLabel}
                  </p>
                  <p className="font-display text-lg font-bold text-white">
                    {activeEvent.title}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">
                    {activeEvent.duvetAllocation}
                  </div>
                  <div className="text-xs text-neutral-300">Duvets Ready</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="bg-neutral-900 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {summaryMetrics.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-neutral-100">{metric.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#D91E2A] text-white overflow-hidden py-2.5 border-b border-red-800">
        <div className="animate-eduve-marquee items-center gap-8 text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap">
          {[...feedMessages, ...feedMessages].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-6 px-3">
              <span>{item}</span>
              <span aria-hidden="true" className="text-red-200">
                ·
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
