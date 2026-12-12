import { Phone, Shield, Users } from 'lucide-react';
import type { AppRoute } from '../types/travel';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-sm font-semibold text-teal-800 mb-3">
            About TravelMate
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-zinc-900 tracking-tight mb-5">
            Removing middlemen so travelers pay fair prices and local hosts earn directly.
          </h1>
          <p className="text-base text-zinc-600 leading-relaxed mb-4">
            Across India, independent travelers frequently face inflated guide commissions, opaque hotel markups, and fragmented transport between cities. At the same time, authentic family-run homestays and neighborhood kitchens struggle to reach travelers without paying steep aggregator fees.
          </p>
          <p className="text-base text-zinc-600 leading-relaxed mb-6">
            TravelMate solves both sides by organizing your trip directly around local stays, verified eateries, date-checked public and app-based transit slots, and clear INR cost controls—putting transparent planning back in your hands.
          </p>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="px-5 py-2.5 bg-gradient-to-r from-teal-700 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:from-teal-800 hover:to-emerald-700 transition-colors cursor-pointer"
            >
              Plan Your Next Journey
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-amber-200 bg-zinc-100">
            <img
              src="/src/assets/images/about_local_hosts_1797101042553.jpg"
              alt="Local Indian guesthouse host welcoming travelers with tea and route maps"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-zinc-200">
        <div className="bg-teal-50/60 border border-teal-200 rounded-xl p-6">
          <Users className="w-5 h-5 text-teal-700 mb-3" aria-hidden="true" />
          <h2 className="text-base font-semibold text-zinc-900 mb-2">
            Direct Host Connection
          </h2>
          <p className="text-sm text-zinc-700 leading-relaxed">
            Every stay suggestion highlights the local host and estimated commission saved compared to traditional middlemen bookings.
          </p>
        </div>

        <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-6">
          <Shield className="w-5 h-5 text-amber-700 mb-3" aria-hidden="true" />
          <h2 className="text-base font-semibold text-zinc-900 mb-2">
            Budget Transparency in INR
          </h2>
          <p className="text-sm text-zinc-700 leading-relaxed">
            We compute transport, stay nights, entry tickets, and food per member up front—and flag any overage before you commit.
          </p>
        </div>

        <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-6">
          <Phone className="w-5 h-5 text-emerald-700 mb-3" aria-hidden="true" />
          <h2 className="text-base font-semibold text-zinc-900 mb-2">
            24/7 Traveler Safety Net
          </h2>
          <p className="text-sm text-zinc-700 leading-relaxed">
            National Emergency (112), Ambulance (108), Women Helpline (1091), and Incredible India Tourist Helpline (1363) are embedded in every shared itinerary.
          </p>
        </div>
      </section>
    </div>
  );
}
