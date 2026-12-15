import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { AppSection } from '../types';

interface NavbarProps {
  activeView: AppSection;
  onNavigate: (section: AppSection) => void;
  cartCount: number;
  onOpenCart: () => void;
  isSignedIn: boolean;
}

export function Navbar({
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
  isSignedIn,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (section: AppSection) => {
    setMobileOpen(false);
    onNavigate(section);
  };

  return (
    <header className="sticky top-0 z-40 bg-neutral-950/95 backdrop-blur-md border-b border-neutral-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Single-element Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="font-display text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D91E2A]"
        >
          <span>eduve</span>
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-300"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('news')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'news'
                ? 'border-[#D91E2A] text-white'
                : 'border-transparent hover:text-white hover:border-neutral-600'
            }`}
          >
            Eduve News
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('events')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'events'
                ? 'border-[#D91E2A] text-white'
                : 'border-transparent hover:text-white hover:border-neutral-600'
            }`}
          >
            Events
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('duvets')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'duvets'
                ? 'border-[#D91E2A] text-white'
                : 'border-transparent hover:text-white hover:border-neutral-600'
            }`}
          >
            Duvets
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('aid')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'aid'
                ? 'border-[#D91E2A] text-white'
                : 'border-transparent hover:text-white hover:border-neutral-600'
            }`}
          >
            Apply Now
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('about')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'about'
                ? 'border-[#D91E2A] text-white'
                : 'border-transparent hover:text-white hover:border-neutral-600'
            }`}
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'contact'
                ? 'border-[#D91E2A] text-white'
                : 'border-transparent hover:text-white hover:border-neutral-600'
            }`}
          >
            Contact Us
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('login')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'login'
                ? 'border-[#D91E2A] text-white'
                : 'border-transparent hover:text-white hover:border-neutral-600'
            }`}
          >
            {isSignedIn ? 'Account' : 'Login'}
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Bag</span>
            <span className="font-mono text-xs tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-neutral-800 text-neutral-200 hover:bg-neutral-900 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-neutral-800 bg-neutral-950 px-4 py-3 space-y-1">
          {(
            [
              ['news', 'Eduve News'],
              ['events', 'Events'],
              ['duvets', 'Duvets'],
              ['aid', 'Apply Now'],
              ['about', 'About Us'],
              ['contact', 'Contact Us'],
              ['login', isSignedIn ? 'Account' : 'Login'],
            ] as [AppSection, string][]
          ).map(([section, label]) => (
            <button
              key={section}
              type="button"
              onClick={() => handleLinkClick(section)}
              className={`w-full text-left px-3 py-3 min-h-[44px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeView === section
                  ? 'bg-[#D91E2A] text-white'
                  : 'text-neutral-200 hover:bg-neutral-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
