import {
  Bus,
  Car,
  CheckCircle2,
  ExternalLink,
  Home,
  Map as MapIcon,
  PhoneCall,
  Train,
  Utensils,
} from 'lucide-react';
import type { AppRoute } from '../types/travel';

interface ServicesPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function ServicesPage({ onNavigate }: ServicesPageProps) {
  const coreServices = [
    {
      num: '01. End-to-End Ticket & Transit Alignment',
      icon: Train,
      cardClass: 'bg-teal-50/50 border-teal-200',
      iconClass: 'text-teal-700',
      desc: 'Compare date-checked train and bus departure windows, select sleeper or chair-car options, and bridge station arrivals with last-mile cabs or two-wheelers.',
    },
    {
      num: '02. Direct-to-Host Stays Without Middlemen',
      icon: Home,
      cardClass: 'bg-amber-50/50 border-amber-200',
      iconClass: 'text-amber-700',
      desc: 'Discover verified guesthouses, homestays, and budget hotels located near your planned stops with clear INR per-night pricing.',
    },
    {
      num: '03. Dietary-Matched Local Food Discovery',
      icon: Utensils,
      cardClass: 'bg-orange-50/50 border-orange-200',
      iconClass: 'text-orange-700',
      desc: 'Whether you prefer Pure Veg, Jain-friendly meals, coastal seafood, or regional street snacks, select local kitchens along your route.',
    },
    {
      num: '04. Interactive Route & Step-Over Mapping',
      icon: MapIcon,
      cardClass: 'bg-sky-50/50 border-sky-200',
      iconClass: 'text-sky-700',
      desc: 'Visualize your Start, intermediate Step Places, and Stop destination on Google Maps with driving route references and distance estimates.',
    },
    {
      num: '05. 24/7 Emergency Support & Safety Card',
      icon: PhoneCall,
      cardClass: 'bg-emerald-50/50 border-emerald-200',
      iconClass: 'text-emerald-700',
      desc: 'Every saved and shared itinerary carries verified Indian emergency contacts (112, 108, 1363 Tourist Helpline) and local support guidance.',
    },
  ];

  const partnerConnectors = [
    {
      name: 'Google Maps Platform',
      role: 'Places Autocomplete, Routes API & Interactive Map',
      status: 'Live in App',
      detail: 'Powers real-time Indian city suggestions, route polylines, and stop markers.',
      url: 'https://maps.google.com',
      icon: MapIcon,
      accent: 'text-sky-700',
      border: 'border-sky-200',
    },
    {
      name: 'ConfirmTkt',
      role: 'Rail Slot & Seat Availability Handoff',
      status: 'Direct Handoff',
      detail: 'Generates date-checked train slot plans by class (SL, 3A, 2A, CC) and links directly to ConfirmTkt search.',
      url: 'https://www.confirmtkt.com/rbooking-d/',
      icon: Train,
      accent: 'text-teal-700',
      border: 'border-teal-200',
    },
    {
      name: 'RedBus',
      role: 'Intercity AC Sleeper & Seater Coach Planning',
      status: 'Direct Handoff',
      detail: 'Estimates date-aware overnight & day-bus INR fares and connects directly to RedBus route booking.',
      url: 'https://www.redbus.in/',
      icon: Bus,
      accent: 'text-orange-700',
      border: 'border-orange-200',
    },
    {
      name: 'Uber · Ola · Rapido',
      role: 'First-Mile & Last-Mile Local Transfers',
      status: 'Direct Handoff',
      detail: 'Calculates station-to-stay and intra-city auto/bike/cab budgets with quick ride launch.',
      url: 'https://m.uber.com/',
      icon: Car,
      accent: 'text-emerald-700',
      border: 'border-emerald-200',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      <section className="max-w-3xl">
        <p className="text-sm font-semibold text-teal-800 mb-3">
          TravelMate Services
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-zinc-900 tracking-tight mb-4">
          Everything you need from doorstep departure to safe return home.
        </h1>
        <p className="text-base text-zinc-600 leading-relaxed">
          Instead of paying inflated broker packages or unverified street guides, TravelMate structures every leg of your trip transparently in Indian Rupees.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coreServices.map((svc) => {
          const Icon = svc.icon;
          return (
            <div
              key={svc.num}
              className={`border rounded-xl p-6 flex flex-col justify-between ${svc.cardClass}`}
            >
              <div>
                <Icon className={`w-5 h-5 mb-4 ${svc.iconClass}`} aria-hidden="true" />
                <h2 className="text-base font-semibold text-zinc-900 mb-2">
                  {svc.num}
                </h2>
                <p className="text-sm text-zinc-700 leading-relaxed">{svc.desc}</p>
              </div>
            </div>
          );
        })}
        <div className="bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 text-white rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold mb-2">
              Ready to build your INR itinerary?
            </h2>
            <p className="text-sm text-teal-100 leading-relaxed mb-6">
              Enter your calendar dates, route, members, food preferences, and budget to see tailored options in seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="w-full py-2.5 px-4 bg-amber-400 text-zinc-950 text-sm font-semibold rounded-lg hover:bg-amber-300 transition-colors cursor-pointer"
          >
            Launch Trip Planner
          </button>
        </div>
      </section>

      <section className="pt-8 border-t border-zinc-200">
        <div className="mb-8">
          <h2 className="font-display text-2xl font-bold text-zinc-900 tracking-tight">
            Connected Mobility &amp; Mapping Ecosystem
          </h2>
          <p className="text-sm text-zinc-600 mt-2 max-w-2xl">
            TravelMate pairs live Google Maps Platform routing with direct booking handoffs across India’s primary rail, bus, and last-mile ride networks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {partnerConnectors.map((partner) => {
            const Icon = partner.icon;
            return (
              <div
                key={partner.name}
                className={`bg-white border ${partner.border} rounded-xl p-6 flex flex-col justify-between gap-4`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3">
                      <Icon className={`w-5 h-5 ${partner.accent}`} aria-hidden="true" />
                      <h3 className="text-base font-semibold text-zinc-900">
                        {partner.name}
                      </h3>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${partner.accent}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {partner.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mb-2">{partner.role}</p>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {partner.detail}
                  </p>
                </div>

                <div>
                  <a
                    href={partner.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-80 underline underline-offset-4 ${partner.accent}`}
                  >
                    <span>Open {partner.name}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
