import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppRoute } from '../types/travel';
import { TravelMateLogo } from './TravelMateLogo';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: User | null;
}

export function Navbar({ currentRoute, onNavigate, user }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; route: AppRoute }[] = [
    { label: 'Home', route: 'home' },
    { label: 'Plan Trip', route: 'planner' },
    { label: 'Services', route: 'services' },
    { label: 'About Us', route: 'about' },
    { label: 'Profile', route: 'profile' },
  ];

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand logo + wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <TravelMateLogo className="w-8 h-8 shrink-0" />
          <span>TravelMate</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
        >
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'text-teal-800 border-amber-500 font-semibold'
                    : 'border-transparent hover:text-zinc-900 hover:border-teal-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(user ? 'planner' : 'login')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-teal-700 to-emerald-600 rounded-lg hover:from-teal-800 hover:to-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? 'My Trips' : 'Sign In'}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-zinc-700 hover:text-zinc-900 rounded-lg border border-zinc-200 bg-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNav(user ? 'planner' : 'login')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 cursor-pointer"
          >
            {user ? `My Trips (${user.displayName?.split(' ')[0] || 'Account'})` : 'Sign In with Google'}
          </button>
        </div>
      )}
    </header>
  );
}
