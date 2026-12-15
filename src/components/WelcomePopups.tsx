import { ArrowRight, CheckCircle2, Gift, MapPin, Newspaper, ShieldCheck, Vote, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useMemo, useState } from 'react';
import { WARDS } from '../types';

interface WelcomePopupsProps {
  villages?: string[];
  hasNeighbourGiftReward: boolean;
  onGoToStore: () => void;
  onGoToFreeDuvet: () => void;
  onGoToNews: () => void;
  onSelectOriginVillage?: (village: string) => void;
  onSubmitPollVote: (choice: 'yes' | 'no') => Promise<void>;
  onFinish?: () => void;
}

function getTimeBasedNewsLabel(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Morning News';
  if (hour >= 12 && hour < 17) return 'Lunch News';
  return 'Evening Eduve News';
}

type PopupStage = 'gift' | 'village' | 'vote' | 'done';

const FIREWORK_SPARKS = [
  { angle: 0, dist: 54, color: '#FF3B47', size: 7 },
  { angle: 30, dist: 64, color: '#FACC15', size: 6 },
  { angle: 60, dist: 50, color: '#FFFFFF', size: 5 },
  { angle: 90, dist: 62, color: '#34D399', size: 7 },
  { angle: 120, dist: 52, color: '#FB923C', size: 6 },
  { angle: 150, dist: 66, color: '#FF3B47', size: 5 },
  { angle: 180, dist: 54, color: '#FACC15', size: 7 },
  { angle: 210, dist: 64, color: '#FFFFFF', size: 6 },
  { angle: 240, dist: 50, color: '#34D399', size: 5 },
  { angle: 270, dist: 62, color: '#FF3B47', size: 7 },
  { angle: 300, dist: 52, color: '#FACC15', size: 6 },
  { angle: 330, dist: 64, color: '#FB923C', size: 5 },
];

function FireworkBurst({
  burstKey,
  emoji,
  welcomeMessage,
  dark = true,
}: {
  burstKey: string;
  emoji: string;
  welcomeMessage: string;
  dark?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="relative w-20 h-20 flex items-center justify-center">
        {FIREWORK_SPARKS.map((spark, idx) => {
          const rad = (spark.angle * Math.PI) / 180;
          const tx = Math.cos(rad) * spark.dist;
          const ty = Math.sin(rad) * spark.dist;
          return (
            <motion.span
              key={`${burstKey}-${idx}`}
              aria-hidden="true"
              initial={{ x: 0, y: 0, scale: 0.2, opacity: 1 }}
              animate={{
                x: [0, tx, tx * 1.15],
                y: [0, ty, ty * 1.15],
                scale: [0.3, 1.2, 0],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 1.15,
                delay: 0.06 + (idx % 3) * 0.05,
                repeat: Infinity,
                repeatDelay: 1.35,
                ease: 'easeOut',
              }}
              style={{
                backgroundColor: spark.color,
                width: spark.size,
                height: spark.size,
              }}
              className="pointer-events-none absolute rounded-full shadow-sm"
            />
          );
        })}

        <motion.span
          key={`ring-${burstKey}`}
          aria-hidden="true"
          initial={{ scale: 0.5, opacity: 0.85 }}
          animate={{ scale: [0.6, 1.45], opacity: [0.85, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 1.4, ease: 'easeOut' }}
          className="pointer-events-none absolute w-14 h-14 rounded-full border-2 border-[#FF3B47]"
        />

        <motion.div
          key={`badge-${burstKey}`}
          initial={{ scale: 0.4, rotate: -18, opacity: 0 }}
          animate={{ scale: [0.4, 1.18, 1], rotate: [-18, 6, 0], opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-14 h-14 rounded-2xl bg-gradient-to-br from-[#D91E2A] to-red-700 flex items-center justify-center shadow-lg shadow-red-900/40"
        >
          <span className="text-2xl leading-none" aria-hidden="true">
            {emoji}
          </span>
        </motion.div>
      </div>

      <motion.p
        key={`welcome-${burstKey}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className={`font-display text-sm font-bold ${
          dark ? 'text-amber-300' : 'text-[#D91E2A]'
        }`}
      >
        {welcomeMessage}
      </motion.p>
    </div>
  );
}

export function WelcomePopups({
  villages,
  hasNeighbourGiftReward,
  onGoToStore,
  onGoToFreeDuvet,
  onGoToNews,
  onSelectOriginVillage,
  onSubmitPollVote,
  onFinish,
}: WelcomePopupsProps) {
  const villageOptions = villages && villages.length > 0 ? villages : [...WARDS];
  const [stage, setStage] = useState<PopupStage>('gift');
  const [selectedVillage, setSelectedVillage] = useState<string>('');
  const [villageError, setVillageError] = useState<string | null>(null);
  const newsButtonLabel = useMemo(() => getTimeBasedNewsLabel(), []);

  const [choice, setChoice] = useState<'' | 'yes' | 'no'>('');
  const [submitting, setSubmitting] = useState(false);
  const [voteRecorded, setVoteRecorded] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);

  // Clear legacy suppression flag so visitors & new users always see the initial welcome flow
  useEffect(() => {
    try {
      localStorage.removeItem('eduve_welcome_popups_seen_v1');
    } catch {
      // ignore storage errors
    }
  }, []);

  if (stage === 'done') return null;

  const finishPopups = () => {
    setStage('done');
    onFinish?.();
  };

  const advanceToVillage = () => {
    setStage('village');
  };

  const advanceToVote = () => {
    setStage('vote');
  };

  const handleExploreDuvets = () => {
    onGoToStore();
    setStage('village');
  };

  const handleFreeDuvetClick = () => {
    onGoToFreeDuvet();
    setStage('village');
  };

  const handleNewsClick = () => {
    onGoToNews();
    setStage('village');
  };

  const handleVillageContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVillage) {
      setVillageError('Please choose your village or select "None of the above".');
      return;
    }
    setVillageError(null);
    if (onSelectOriginVillage) {
      onSelectOriginVillage(selectedVillage);
    }
    setStage('vote');
  };

  const handleSubmitVote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (choice !== 'yes' && choice !== 'no') {
      setVoteError('Please choose Yes or No from the dropdown.');
      return;
    }
    setVoteError(null);
    setSubmitting(true);
    try {
      await onSubmitPollVote(choice);
      setVoteRecorded(true);
      window.setTimeout(() => {
        finishPopups();
      }, 1300);
    } catch (err) {
      setVoteError(err instanceof Error ? err.message : 'Unable to save your response.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        stage === 'gift'
          ? 'Gift Neighbour 1/4 Duvet Discount'
          : stage === 'village'
            ? 'Where are you from?'
            : 'Anthony 2027 Eduve Community Poll'
      }
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <AnimatePresence mode="wait">
        {/* WINDOW 1: Welcome + Gift Neighbour 1/4 Off (No Special Community Offer badge, No hands emojis) */}
        {stage === 'gift' && (
          <motion.div
            key="popup-gift-neighbour"
            initial={{ opacity: 0, scale: 0.84, y: 28 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative w-full max-w-md rounded-2xl bg-neutral-950 text-white border border-neutral-800 shadow-[0_24px_70px_-15px_rgba(217,30,42,0.5)] overflow-hidden"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#D91E2A] via-amber-400 to-[#D91E2A]" />

            <button
              type="button"
              onClick={finishPopups}
              aria-label="Close welcome popup"
              className="absolute top-4 right-4 p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-7 space-y-5 text-center">
              <FireworkBurst
                burstKey="gift"
                emoji="🎆"
                welcomeMessage="🎉 Welcome to eduve!"
                dark
              />

              <div className="space-y-2">
                {hasNeighbourGiftReward && (
                  <p className="font-display text-xs font-semibold text-emerald-400">
                    1/4 Off Already Unlocked on Your Account
                  </p>
                )}

                <h3 className="font-display text-2xl font-extrabold tracking-tight text-white">
                  Gift a Neighbour &amp; Save 1/4
                </h3>

                <p className="text-xs font-semibold text-amber-300">
                  Hon. Anthony Ndege Machoka · Bokimonge Ward 2027 MCA Aspirant
                </p>

                <p className="text-sm text-neutral-300 leading-relaxed">
                  Gift a Neighbour on any duvet to automatically reduce every duvet you put in your
                  bag by <strong className="text-white">1/4 of the full price</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleExploreDuvets}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Gift Neighbour</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleFreeDuvetClick}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-white hover:bg-neutral-200 text-neutral-950 font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#D91E2A] shrink-0" aria-hidden="true" />
                  <span>Free Duvet</span>
                </button>

                <button
                  type="button"
                  onClick={handleNewsClick}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-amber-300 font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  <Newspaper className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{newsButtonLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={advanceToVillage}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* WINDOW 2: Where are you from? (Dropdown with Village names + None of the above) */}
        {stage === 'village' && (
          <motion.div
            key="popup-where-from"
            initial={{ opacity: 0, scale: 0.86, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -18 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative w-full max-w-md rounded-2xl bg-white text-neutral-950 border border-neutral-200 shadow-2xl overflow-hidden"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#D91E2A] via-amber-400 to-neutral-950" />

            <button
              type="button"
              onClick={advanceToVote}
              aria-label="Skip village question"
              className="absolute top-4 right-4 p-2 rounded-lg text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-7 space-y-5">
              <div className="text-center">
                <FireworkBurst
                  burstKey="village"
                  emoji="🎉"
                  welcomeMessage={
                    selectedVillage && selectedVillage !== 'none_of_the_above'
                      ? `✨ Welcome from ${selectedVillage}!`
                      : selectedVillage === 'none_of_the_above'
                        ? '✨ Welcome to our community!'
                        : '🎆 Karibu! Glad to have you here'
                  }
                  dark={false}
                />
              </div>

              <div className="flex items-center justify-center gap-2.5 text-center">
                <MapPin className="w-5 h-5 text-[#D91E2A] shrink-0" aria-hidden="true" />
                <h3 className="font-display text-2xl font-extrabold text-neutral-950">
                  Where are you from?
                </h3>
              </div>

              <form onSubmit={handleVillageContinue} className="space-y-4">
                <div>
                  <label
                    htmlFor="visitor-origin-village"
                    className="block text-xs font-semibold text-neutral-700 mb-1.5"
                  >
                    Select your village / area
                  </label>
                  <select
                    id="visitor-origin-village"
                    value={selectedVillage}
                    onChange={(e) => {
                      setSelectedVillage(e.target.value);
                      setVillageError(null);
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-xl text-sm font-semibold text-neutral-950 focus:outline-none focus:border-[#D91E2A] cursor-pointer"
                  >
                    <option value="">-- Choose your village --</option>
                    {villageOptions.map((village) => (
                      <option key={village} value={village}>
                        {village}
                      </option>
                    ))}
                    <option value="none_of_the_above">None of the above</option>
                  </select>
                </div>

                {villageError && (
                  <p
                    role="alert"
                    className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                  >
                    {villageError}
                  </p>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={advanceToVote}
                    className="px-4 py-3 min-h-[44px] border border-neutral-300 hover:bg-neutral-50 text-neutral-700 font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Skip
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}

        {/* WINDOW 3: Will you vote for Anthony 2027 Eduve? */}
        {stage === 'vote' && (
          <motion.div
            key="popup-anthony-2027"
            initial={{ opacity: 0, scale: 0.88, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative w-full max-w-md rounded-2xl bg-white text-neutral-950 border border-neutral-200 shadow-2xl overflow-hidden"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-neutral-950 via-[#D91E2A] to-neutral-950" />

            <button
              type="button"
              onClick={finishPopups}
              aria-label="Close poll popup"
              className="absolute top-4 right-4 p-2 rounded-lg text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-7 space-y-5">
              <div className="text-center">
                <FireworkBurst
                  burstKey={voteRecorded ? 'vote-done' : 'vote'}
                  emoji={voteRecorded ? '🥳' : '✨'}
                  welcomeMessage={
                    voteRecorded
                      ? '🎆 Thank you & Welcome!'
                      : '🎉 Welcome! One quick community question'
                  }
                  dark={false}
                />
              </div>

              <div className="space-y-1 text-center">
                <div className="flex items-center justify-center gap-2.5">
                  <Vote className="w-5 h-5 text-[#D91E2A] shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-xl font-extrabold text-neutral-950 leading-snug">
                    Will you vote for Anthony 2027 Eduve?
                  </h3>
                </div>
                <p className="text-xs font-semibold text-neutral-600">
                  Hon. Anthony Ndege Machoka · Bokimonge Ward 2027 MCA Aspirant
                </p>
              </div>

              {voteRecorded ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 text-emerald-900"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  <p className="text-sm font-semibold">
                    Thank you! Your response ({choice.toUpperCase()}) has been recorded.
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmitVote} className="space-y-4">
                  <div>
                    <label
                      htmlFor="anthony-2027-vote-select"
                      className="block text-xs font-semibold text-neutral-700 mb-1.5"
                    >
                      Choose your answer
                    </label>
                    <select
                      id="anthony-2027-vote-select"
                      value={choice}
                      onChange={(e) => {
                        setChoice(e.target.value as '' | 'yes' | 'no');
                        setVoteError(null);
                      }}
                      className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-xl text-sm font-semibold text-neutral-950 focus:outline-none focus:border-[#D91E2A] cursor-pointer"
                    >
                      <option value="">-- Select Yes or No --</option>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </div>

                  {voteError && (
                    <p
                      role="alert"
                      className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                    >
                      {voteError}
                    </p>
                  )}

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 px-4 py-3 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                    >
                      {submitting ? 'Submitting...' : 'Submit Vote'}
                    </button>
                    <button
                      type="button"
                      onClick={finishPopups}
                      className="px-4 py-3 min-h-[44px] border border-neutral-300 hover:bg-neutral-50 text-neutral-700 font-display text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                    >
                      Skip
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
