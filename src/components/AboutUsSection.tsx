import { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Home,
  MapPin,
  Newspaper,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  COMMUNITY_AID_IMAGE,
  HERO_RALLY_IMAGE,
} from '../data/seedData';
import { AppSection, MainSiteContentConfig } from '../types';

const ABOUT_HERO_IMAGE = '/src/assets/images/hero_about_bokimonge_1797332666493.jpg';
const ABOUT_EXPERIENCE_IMAGE = '/src/assets/images/about_community_experience_1797332667465.jpg';
const DUVET_THERMAL_IMAGE = '/src/assets/images/duvet_highland_thermal_1796992324093.jpg';
const DUVET_CRIMSON_IMAGE = '/src/assets/images/duvet_crimson_royal_1796992322016.jpg';
const DUVET_COTTON_IMAGE = '/src/assets/images/duvet_savanna_cotton_1796992324655.jpg';

interface AboutUsSectionProps {
  mainContent: MainSiteContentConfig;
  villagesCount: number;
  freeDuvetsCount: number;
  subscribersCount: number;
  upcomingEventsCount: number;
  onNavigate: (section: AppSection) => void;
}

interface PillarCardItem {
  id: string;
  indexLabel: string;
  kicker: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  actionLabel: string;
  targetSection: AppSection;
}

function ResilientPhoto({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-neutral-900 via-neutral-800 to-[#3a0a0e] text-white p-6 text-center ${className}`}
      >
        <ShieldCheck className="w-8 h-8 text-[#D91E2A] mb-2" aria-hidden="true" />
        <span className="font-display text-sm font-bold tracking-tight">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function AboutUsSection({
  mainContent,
  villagesCount,
  freeDuvetsCount,
  subscribersCount,
  upcomingEventsCount,
  onNavigate,
}: AboutUsSectionProps) {
  const scrollToAnchor = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const pillarCards: PillarCardItem[] = [
    {
      id: 'leadership-agenda',
      indexLabel: '01',
      kicker: 'Bokimonge Ward 2027 · MCA Agenda',
      title: 'Leadership Built Around Village Priorities',
      description:
        'Hon. Anthony Ndege Machoka leads open ward barazas focused on rural roads, bursary fairness, clean water access, and accountable public service.',
      imageUrl: COMMUNITY_AID_IMAGE,
      imageAlt: 'Community leaders and residents meeting outdoors in Kisii County',
      actionLabel: 'See Upcoming Events',
      targetSection: 'events',
    },
    {
      id: 'highland-thermal',
      indexLabel: '02',
      kicker: 'Highland Warmth · Quality Standard',
      title: 'Heavy-Fill Quilted Duvets for Cold Nights',
      description:
        'Engineered for chilly evenings across Bokimonge, Masimba, and Kisii ridges—giving elders, mothers, and school children durable household warmth.',
      imageUrl: DUVET_THERMAL_IMAGE,
      imageAlt: 'Heavy quilted highland thermal duvet',
      actionLabel: 'Browse Duvet Store',
      targetSection: 'duvets',
    },
    {
      id: 'gift-neighbour',
      indexLabel: '03',
      kicker: 'Shared Solidarity · 1/4 Price Subsidy',
      title: 'Gift-a-Neighbour Community Multiplication',
      description:
        'Whenever a family sponsors or buys a duvet for a neighbour in need, every duvet in their order is automatically reduced by 1/4 of the full price.',
      imageUrl: DUVET_CRIMSON_IMAGE,
      imageAlt: 'Crimson royal duvet ready for family delivery',
      actionLabel: 'Gift a Neighbour',
      targetSection: 'duvets',
    },
    {
      id: 'elder-verified',
      indexLabel: '04',
      kicker: 'Transparent Aid · Zero Favouritism',
      title: 'Elder-Verified Free Duvet Allocation',
      description:
        'Every free duvet application is reviewed using village elder confirmation, household records, and photo verification before dispatch.',
      imageUrl: DUVET_COTTON_IMAGE,
      imageAlt: 'Savanna quilted cotton duvet prepared for ward distribution',
      actionLabel: 'Apply for Free Duvet',
      targetSection: 'aid',
    },
  ];

  const experienceTouches = [
    {
      id: 'exp-news',
      title: 'Morning, Lunch & Evening Eduve News',
      detail:
        'Time-aware ward briefings covering public baraza outcomes, bursary schedules, and free duvet deliveries across Gusii.',
      actionLabel: 'Open Eduve News',
      section: 'news' as AppSection,
      Icon: Newspaper,
    },
    {
      id: 'exp-reminders',
      title: 'Direct SMS & WhatsApp Event Alerts',
      detail:
        'Residents choose their own village and preferred contact method so important ward announcements reach every household on time.',
      actionLabel: 'Subscribe to Alerts',
      section: 'events' as AppSection,
      Icon: CalendarDays,
    },
    {
      id: 'exp-desk',
      title: 'Responsive Ward Help Desk',
      detail:
        'Report missing deliveries, follow up on duvet applications, or raise village concerns directly with Hon. Anthony Ndege Machoka’s coordination team.',
      actionLabel: 'Contact Help Desk',
      section: 'contact' as AppSection,
      Icon: PhoneCall,
    },
  ];

  return (
    <div className="bg-white text-neutral-950">
      {/* 1. Editorial Hero Banner (Collins Business Aviation Header Frame) */}
      <section className="relative bg-neutral-950 text-white overflow-hidden border-b border-neutral-800">
        <div className="absolute inset-0">
          <ResilientPhoto
            src={ABOUT_HERO_IMAGE}
            alt="Bokimonge Ward highlands and open civic plaza at golden hour"
            fallbackTitle="Bokimonge Ward Civic Plaza"
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-neutral-950 via-neutral-950/85 to-neutral-950/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-transparent to-neutral-950/35" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
          {/* Quiet unboxed breadcrumb trail */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-medium text-neutral-300 mb-6"
          >
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#D91E2A]" aria-hidden="true" />
              <span>Home</span>
            </button>
            <span aria-hidden="true" className="text-neutral-500">
              /
            </span>
            <span className="text-white">About Us</span>
          </nav>

          <div className="max-w-3xl space-y-5">
            <p className="text-xs sm:text-sm font-semibold text-[#FF5A65] tracking-wide">
              Hon. Anthony Ndege Machoka · Bokimonge Ward 2027 MCA Aspirant
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.06] text-white [text-wrap:balance]">
              About Us
            </h1>
            <p className="text-base sm:text-lg text-neutral-200 leading-relaxed max-w-2xl">
              As Bokimonge Ward and Kisii households face colder nights and rising living costs,{' '}
              <strong className="font-semibold text-white">eduve</strong> brings together
              grassroots leadership, transparent free duvet relief, and affordable family bedding in
              one accountable ward-wide system.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('aid')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Apply for Free Duvet</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Join Upcoming Baraza</span>
              </button>
            </div>
          </div>

          {/* Section anchor bar aligned with Collins quick-jump navigation */}
          <div className="mt-10 pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs sm:text-sm font-medium text-neutral-300">
            <button
              type="button"
              onClick={() => scrollToAnchor('pillar-households')}
              className="inline-flex items-center gap-2 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="font-mono text-[#FF5A65] tabular-nums">01.</span>
              <span>Stronger Households</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToAnchor('pillar-operations')}
              className="inline-flex items-center gap-2 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="font-mono text-[#FF5A65] tabular-nums">02.</span>
              <span>Ward-Wide Operations</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToAnchor('pillar-experiences')}
              className="inline-flex items-center gap-2 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="font-mono text-[#FF5A65] tabular-nums">03.</span>
              <span>Community Experience</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Pillar 1: Stronger, Warmer Households (Collins "More efficient aircraft" analog) */}
      <section
        id="pillar-households"
        className="bg-white text-neutral-950 py-16 lg:py-24 border-b border-neutral-200 scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-12 lg:mb-16">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-bold text-[#D91E2A] tracking-wide">
                01. {mainContent.storyEyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950 [text-wrap:balance]">
                Stronger, Warmer Households Across Every Ridge
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <p className="text-base text-neutral-700 leading-relaxed">
                {mainContent.storyBody}
              </p>
              <div className="pt-3 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#D91E2A]">{mainContent.integrityTitle}</p>
                  <p className="text-sm text-neutral-600 leading-relaxed max-w-xl">
                    {mainContent.integrityBody}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('duvets')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D91E2A] hover:text-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore Duvet Catalogue</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* 4 Pillar Sub-cards (2x2 clean grid, zero static pills) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {pillarCards.map((card) => (
              <article
                key={card.id}
                className="group bg-neutral-50 border border-neutral-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-neutral-300"
              >
                <div>
                  <div className="aspect-[16/10] w-full overflow-hidden bg-neutral-100 border-b border-neutral-200">
                    <ResilientPhoto
                      src={card.imageUrl}
                      alt={card.imageAlt}
                      fallbackTitle={card.title}
                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-6 sm:p-7 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
                      <span className="font-mono font-bold text-[#D91E2A] tabular-nums">
                        {card.indexLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{card.kicker}</span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 [text-wrap:balance]">
                      {card.title}
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{card.description}</p>
                  </div>
                </div>
                <div className="px-6 sm:px-7 pb-6 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(card.targetSection)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-950 hover:text-[#D91E2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{card.actionLabel}</span>
                    <ArrowRight className="w-4 h-4 text-[#D91E2A] shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Pillar 2: Responsive Ward-Wide Operations (Collins "More efficient operations" + Capacity KPI Strip) */}
      <section
        id="pillar-operations"
        className="bg-neutral-950 text-white py-16 lg:py-24 border-b border-neutral-800 scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch mb-14">
            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-bold text-[#FF5A65] tracking-wide">
                  02. Scalable Grassroots Logistics
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                  More Accountable Ward Operations from Intake to Doorstep
                </h2>
                <p className="text-base text-neutral-300 leading-relaxed">
                  Hon. Anthony Ndege Machoka’s outreach network connects local village elders,
                  distribution depots, and mobile phone reminders so relief and public meetings run
                  predictably—without lost paperwork or guesswork.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-neutral-800">
                <div className="flex items-start gap-3">
                  <Compass className="w-5 h-5 text-[#FF5A65] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-white">
                      {mainContent.step1Title}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed mt-0.5">
                      {mainContent.step1Body}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#FF5A65] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-white">
                      {mainContent.step2Title}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed mt-0.5">
                      {mainContent.step2Body}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <HeartHandshake
                    className="w-5 h-5 text-[#FF5A65] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-display text-sm font-bold text-white">
                      {mainContent.step3Title}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed mt-0.5">
                      {mainContent.step3Body}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 min-h-[320px]">
              <ResilientPhoto
                src={HERO_RALLY_IMAGE}
                alt="Hon. Anthony Ndege Machoka addressing a packed Bokimonge community baraza"
                fallbackTitle="Bokimonge Community Baraza"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>

          {/* 4-Column Ward Capacity KPI Strip (Collins Global Capacity & Service Network analog) */}
          <div className="pt-10 border-t border-neutral-800">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Ward Capacity & Verified Reach
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                  Live operational coverage across Bokimonge Ward and partner Kisii communities.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('aid')}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Submit Free Duvet Request</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-2">
                <div className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                  {freeDuvetsCount.toLocaleString()}+
                </div>
                <div className="font-display text-sm font-semibold text-neutral-100">
                  Warm Duvets Delivered
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Verified household distributions across highland and rainy-season zones.
                </p>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-2">
                <div className="font-mono text-3xl sm:text-4xl font-extrabold text-[#FF5A65] tabular-nums">
                  {subscribersCount.toLocaleString()}+
                </div>
                <div className="font-display text-sm font-semibold text-neutral-100">
                  Phone Alert Subscribers
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Residents receiving direct SMS and WhatsApp invitations to ward barazas.
                </p>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-2">
                <div className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                  {villagesCount}
                </div>
                <div className="font-display text-sm font-semibold text-neutral-100">
                  Villages & Sub-Wards Active
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Coordinated local elder checkpoints covering Bokimonge and surrounding wards.
                </p>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-2">
                <div className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                  {upcomingEventsCount} Drives
                </div>
                <div className="font-display text-sm font-semibold text-neutral-100">
                  Scheduled Public Meetings
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Open forums hosted weekly with live help desks at Gusii Civic Plaza.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Pillar 3: Better Civic & Family Experiences (Collins "More sophisticated experiences" analog) */}
      <section
        id="pillar-experiences"
        className="bg-neutral-50 text-neutral-950 py-16 lg:py-24 border-b border-neutral-200 scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 min-h-[340px]">
              <ResilientPhoto
                src={ABOUT_EXPERIENCE_IMAGE}
                alt="Sunlit Kisii highland family home with folded quilted crimson duvet"
                fallbackTitle="Warm Highland Home"
                className="w-full h-full object-cover object-center"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-bold text-[#D91E2A] tracking-wide">
                  03. Dignified Family & Civic Experience
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950 [text-wrap:balance]">
                  Built for Comfort at Home and Clarity in Public Life
                </h2>
                <p className="text-base text-neutral-700 leading-relaxed">
                  Warm bedding and clear communication transform everyday life for grandparents,
                  parents, and students. Every eduve touchpoint removes friction—from ordering a
                  subsidized family duvet to getting real-time news on Bokimonge Ward progress.
                </p>
              </div>

              <div className="space-y-4">
                {experienceTouches.map(({ id, title, detail, actionLabel, section, Icon }) => (
                  <div
                    key={id}
                    className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#D91E2A]" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-display text-base font-bold text-neutral-950">
                          {title}
                        </h3>
                        <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                          {detail}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(section)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-neutral-300 bg-white hover:border-[#D91E2A] hover:text-[#D91E2A] text-xs font-semibold text-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Closing Ward Commitment & Action Band */}
      <section className="bg-white text-neutral-950 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-neutral-950 text-white rounded-2xl p-8 sm:p-12 border border-neutral-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FF5A65]">
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Gusii Civic Plaza · Bokimonge Ward 2027 Movement</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                Standing With Every Household Across Bokimonge Ward
              </h2>
              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-2xl">
                Whether you are requesting a free duvet for an elderly grandparent, gifting a
                neighbour to unlock 1/4 savings, or attending an open ward baraza with Hon. Anthony
                Ndege Machoka, our doors stay open six days a week.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-neutral-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5A65]" aria-hidden="true" />
                  <span>Open Mon – Sat · 08:00 AM – 05:00 PM</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF5A65]" aria-hidden="true" />
                  <span>Verified Community Distribution</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => onNavigate('aid')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Apply for Free Duvet</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('duvets')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Shop or Gift Duvets</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-transparent hover:bg-white/10 border border-white/25 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Contact Us</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
