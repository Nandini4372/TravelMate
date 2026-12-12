import { ArrowRight, Compass, ShieldCheck, Share2, Wallet } from 'lucide-react';
import type { AppRoute } from '../types/travel';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
  isSignedIn: boolean;
}

export function HomePage({ onNavigate, isSignedIn }: HomePageProps) {
  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 md:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm font-semibold text-teal-800 mb-4">
                Direct Local Travel · Zero Middlemen · INR Budget First
              </p>
              <h1
                className="font-display font-bold text-zinc-900 tracking-tight leading-[1.08] mb-6"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Travel India directly with{' '}
                <span className="text-teal-700">local hosts</span>, built around your budget.
              </h1>
              <p className="text-base md:text-lg text-zinc-600 leading-relaxed max-w-xl mb-8">
                TravelMate removes broker markups and costly tour middlemen. Plan your entire journey from doorstep pickup to return home—connecting calendar-checked train and bus slots, local rides, verified homestays, authentic food spots, and 24/7 trip support in one clear INR plan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate(isSignedIn ? 'planner' : 'login')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-700 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:from-teal-800 hover:to-emerald-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{isSignedIn ? 'Open Trip Planner' : 'Start Planning Free'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="px-5 py-3 text-sm font-semibold text-teal-900 hover:text-teal-950 border border-teal-200 bg-teal-50/60 rounded-lg hover:bg-teal-100/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Explore Services
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-amber-200/80 bg-zinc-100 relative">
              <img
                src="/src/assets/images/hero_travelmate_india_1797101040667.jpg"
                alt="Travelers welcomed directly by a local heritage homestay host overlooking a serene Indian lake at golden hour"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 text-white">
                <p className="text-sm font-medium text-amber-200">
                  Udaipur Courtyard Homestay · Direct Host Booking · Zero Broker Commission
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Value Strip below Hero Split */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-zinc-200">
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-5">
            <Wallet className="w-5 h-5 text-emerald-700 mb-3" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-zinc-900 mb-1">
              INR Budget Guardrails
            </h2>
            <p className="text-xs text-zinc-700 leading-relaxed">
              Every stay, transit leg, and meal is tallied in ₹ INR and auto-tuned if your selections exceed target spend.
            </p>
          </div>
          <div className="bg-teal-50/60 border border-teal-200 rounded-xl p-5">
            <Compass className="w-5 h-5 text-teal-700 mb-3" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-zinc-900 mb-1">
              Date-Checked Transit Legs
            </h2>
            <p className="text-xs text-zinc-700 leading-relaxed">
              Check calendar dates across ConfirmTkt &amp; RedBus plus local last-mile rides via Uber, Ola, and Rapido.
            </p>
          </div>
          <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-5">
            <Share2 className="w-5 h-5 text-amber-700 mb-3" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-zinc-900 mb-1">
              Shareable Trip Links
            </h2>
            <p className="text-xs text-zinc-700 leading-relaxed">
              Generate a unique animated itinerary link to share instantly with family and co-travelers.
            </p>
          </div>
          <div className="bg-orange-50/60 border border-orange-200 rounded-xl p-5">
            <ShieldCheck className="w-5 h-5 text-orange-700 mb-3" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-zinc-900 mb-1">
              24/7 Return-Home Support
            </h2>
            <p className="text-xs text-zinc-700 leading-relaxed">
              Emergency helplines, local host contacts, and route maps stay attached to every itinerary day.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
              From Idea to Shareable Trip in Four Steps
            </h2>
            <p className="text-sm text-zinc-600 mt-2 max-w-2xl">
              No hidden guide fees or rigid package tours. You choose the dates, stops, transport slots, direct hosts, and local kitchens.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: '01. Pick Dates & Route',
              accent: 'text-teal-700',
              border: 'border-teal-200',
              desc: 'Enter your Trip Name, mandatory calendar travel dates, Start, Step Places, Stop destination, travel mode, members, food preference, and INR budget.',
            },
            {
              num: '02. Check Live Slots',
              accent: 'text-emerald-700',
              border: 'border-emerald-200',
              desc: 'Choose from date-checked ConfirmTkt/RedBus/cab slots, verified local stays, sightseeing spots, and nearby food kitchens.',
            },
            {
              num: '03. Lock Your INR Budget',
              accent: 'text-amber-700',
              border: 'border-amber-200',
              desc: 'TravelMate alerts you immediately if choices cross your budget and offers one-click adjustments to fit your target.',
            },
            {
              num: '04. Present & Share',
              accent: 'text-orange-700',
              border: 'border-orange-200',
              desc: 'Save your trip to generate a unique shareable link with an animated day-by-day view and live Google Maps route.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className={`bg-white border ${step.border} rounded-xl p-6`}
            >
              <h3 className={`text-base font-semibold mb-2 ${step.accent}`}>
                {step.num}
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Direct Host Experiences */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight mb-8">
          Built for Authentic Local Discovery
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-white border border-amber-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
              <img
                src="/src/assets/images/service_direct_homestay_1797101041317.jpg"
                alt="Direct heritage courtyard homestay interior with handloom textiles"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-amber-800 mb-2">
                  Stays · Direct Host Tariff · 0% Broker Fee
                </p>
                <h3 className="text-lg font-semibold text-zinc-900 mb-2">
                  Verified Local Homestays &amp; Guesthouses
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Stay close to the neighborhoods you want to explore with transparent per-night INR rates directly from property hosts.
                </p>
              </div>
            </div>
          </article>

          <article className="bg-white border border-orange-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
              <img
                src="/src/assets/images/service_local_cuisine_1797101040627.jpg"
                alt="Regional Indian thali served at a family-run local kitchen"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-orange-800 mb-2">
                  Food · Veg, Non-Veg &amp; Jain Options
                </p>
                <h3 className="text-lg font-semibold text-zinc-900 mb-2">
                  Family Kitchens &amp; Street Classics
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Filter dining spots by your dietary preference and pick authentic neighborhood eateries instead of tourist traps.
                </p>
              </div>
            </div>
          </article>

          <article className="bg-white border border-teal-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
              <img
                src="/src/assets/images/service_transit_route_1797101040578.jpg"
                alt="Scenic overland train route across misty Indian hills"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-teal-800 mb-2">
                  Transit · Rail, Bus &amp; Last-Mile Rides
                </p>
                <h3 className="text-lg font-semibold text-zinc-900 mb-2">
                  Door-to-Door Overland Planning
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Coordinate trains, intercity coaches, local autos, and cabs across every step-over city on one live route map.
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
