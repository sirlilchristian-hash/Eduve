import { Shield } from 'lucide-react';
import { AppSection } from '../types';

interface FooterProps {
  onNavigate: (section: AppSection) => void;
  isSignedIn: boolean;
  isAdmin: boolean;
  isAdminSession?: boolean;
  adminMode?: boolean;
}

export function Footer({
  onNavigate,
  isSignedIn,
  isAdmin,
  isAdminSession = false,
}: FooterProps) {
  return (
    <footer className="bg-neutral-950 text-neutral-300 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start pb-10 border-b border-neutral-800">
          <div className="md:col-span-5 space-y-3">
            <div className="font-display text-2xl font-extrabold text-white tracking-tight">
              eduve
            </div>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              Community meetings, phone event reminders, quality duvets, and free duvet support
              for families in need from the Office of Hon. Anthony Ndege Machoka, Bokimonge Ward
              2027 MCA Aspirant.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <h3 className="font-display font-bold text-white text-xs uppercase tracking-wider">
              Quick Links
            </h3>
            <ul className="space-y-2 text-neutral-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('events')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Events & Phone Reminders
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('duvets')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shop or Gift Neighbour
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('aid')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Apply Now
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Eduve News
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Account & Login
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <h3 className="font-display font-bold text-white text-xs uppercase tracking-wider">
              Help Desk & Office
            </h3>
            <p className="text-neutral-400 text-xs leading-relaxed">
              Gusii Civic Plaza, Ground Floor, Kisii Town
            </p>
            <p className="font-mono text-xs text-neutral-300">
              Office Phone: +254 700 412 890
            </p>
            <p className="text-xs text-neutral-500">
              Open Mon – Sat · 08:00 AM – 05:00 PM
            </p>
          </div>
        </div>

        {/* Bottom Copyright + Admin Mode Toggle right below the website (hidden when a non-admin user is logged in) */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© 2026 eduve Community Support. All rights reserved.</p>

          {(!isSignedIn || isAdmin || isAdminSession) && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] bg-neutral-900 hover:bg-[#D91E2A] text-neutral-200 hover:text-white border border-neutral-800 hover:border-[#D91E2A] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#D91E2A]" aria-hidden="true" />
              <span>{isAdmin || isAdminSession ? 'Admin Dashboard' : 'Admin Access'}</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
