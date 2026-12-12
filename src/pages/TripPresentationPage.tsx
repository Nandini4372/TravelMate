import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Home,
  Lock,
  PhoneCall,
  Share2,
  Train,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { TripRouteMap } from '../components/TripRouteMap';
import {
  calculateTripCost,
  formatInr,
  formatReadableDate,
  toggleTripPublicStatus,
} from '../lib/trips';
import type { AppRoute, TripPlan } from '../types/travel';

interface TripPresentationPageProps {
  trip: TripPlan;
  user: User | null;
  onNavigate: (route: AppRoute) => void;
  onTripUpdated: (updated: TripPlan) => void;
}

export function TripPresentationPage({
  trip,
  user,
  onNavigate,
  onTripUpdated,
}: TripPresentationPageProps) {
  const [activeDay, setActiveDay] = useState<number>(1);
  const [copied, setCopied] = useState(false);
  const [togglingShare, setTogglingShare] = useState(false);

  const isOwner = Boolean(user && user.uid === trip.ownerId);
  const shareUrl = `${window.location.origin}/?trip=${trip.id}`;

  const cost = calculateTripCost({
    days: trip.days,
    members: trip.members,
    transport: trip.selectedTransport,
    stay: trip.selectedStay,
    places: trip.selectedPlaces,
    food: trip.selectedFood,
  });

  const totalCost = trip.estimatedTotalInr || cost.total;
  const perMemberCost = Math.round(totalCost / Math.max(1, trip.members));

  const stopsSequence = [
    { label: trip.startPlace, role: 'Start' },
    ...trip.stepPlaces.map((s, idx) => ({ label: s, role: `Step ${idx + 1}` })),
    { label: trip.stopPlace, role: 'Destination' },
  ];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard fallback
    }
  };

  const handleToggleShare = async () => {
    if (!isOwner) return;
    setTogglingShare(true);
    try {
      const next = !trip.isPublic;
      await toggleTripPublicStatus(trip.id, next);
      onTripUpdated({ ...trip, isPublic: next });
    } catch (err) {
      console.error('Failed to update sharing visibility:', err);
    } finally {
      setTogglingShare(false);
    }
  };

  const currentDayData =
    trip.dailyItinerary.find((d) => d.dayNumber === activeDay) ||
    trip.dailyItinerary[0];

  const pct = (part: number) =>
    cost.total > 0 ? Math.max(6, Math.round((part / cost.total) * 100)) : 25;

  const formattedRange = trip.startDate
    ? `${formatReadableDate(trip.startDate)}${trip.endDate ? ` – ${formatReadableDate(trip.endDate)}` : ''}`
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate(user ? 'planner' : 'home')}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{user ? 'Back to Trip Planner' : 'Back to TravelMate'}</span>
        </button>

        <div className="flex items-center gap-2.5">
          {isOwner && (
            <button
              type="button"
              disabled={togglingShare}
              onClick={handleToggleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-zinc-300 rounded-lg text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              {trip.isPublic ? (
                <>
                  <Globe className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Public Share Link On</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                  <span>Private Trip</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-gradient-to-r from-teal-700 to-emerald-600 text-white rounded-lg hover:from-teal-800 hover:to-emerald-700 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Share Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Animated Trip Hero & Route Ribbon */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-zinc-200 rounded-xl overflow-hidden"
      >
        <div className="bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-700 text-white p-6 md:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs text-teal-100 mb-2">
              Curated by {trip.ownerName} · {trip.transportMode} · {trip.foodPreference}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
              {trip.tripName}
            </h1>
            {formattedRange && (
              <p className="text-sm text-amber-200 font-medium mt-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>{formattedRange}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <p className="text-xs text-teal-100 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                Duration
              </p>
              <p className="font-mono font-semibold tabular-nums text-white mt-0.5">
                {trip.days} Days
              </p>
            </div>
            <div>
              <p className="text-xs text-teal-100 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Group
              </p>
              <p className="font-mono font-semibold tabular-nums text-white mt-0.5">
                {trip.members} {trip.members === 1 ? 'Member' : 'Members'}
              </p>
            </div>
            <div>
              <p className="text-xs text-teal-100 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                Total Plan / Per Person
              </p>
              <p className="font-mono font-semibold tabular-nums text-amber-300 mt-0.5">
                {formatInr(totalCost)} ({formatInr(perMemberCost)}/ea)
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8 space-y-6">
          {/* Animated Route Sequence */}
          <div>
            <p className="text-xs font-medium text-zinc-500 mb-4">
              Journey Route Progression
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {stopsSequence.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === stopsSequence.length - 1;
                const cardStyle = isFirst
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : isLast
                    ? 'border-teal-200 bg-teal-50/70'
                    : 'border-amber-200 bg-amber-50/70';
                const labelStyle = isFirst
                  ? 'text-emerald-800'
                  : isLast
                    ? 'text-teal-800'
                    : 'text-amber-800';
                return (
                  <motion.div
                    key={`${stop.label}-${idx}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: Math.min(idx * 0.08, 0.4),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`p-3.5 rounded-lg border ${cardStyle}`}
                  >
                    <p className={`text-xs font-mono font-semibold mb-1 ${labelStyle}`}>
                      0{idx + 1}. {stop.role}
                    </p>
                    <p className="text-sm font-semibold text-zinc-900 truncate">
                      {stop.label}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Shareable Link Box */}
          <div className="p-4 rounded-lg bg-[#FAF9F6] border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-900">
                Shareable Trip Link
              </p>
              <p className="text-xs font-mono text-zinc-600 truncate mt-0.5">
                {shareUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Budget Breakdown & Optimization Summary */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-900">
              INR Budget Breakdown
            </h2>
            <p className="text-xs text-zinc-600 mt-0.5">{trip.budgetNote}</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-zinc-700">
            Customer Target: {formatInr(trip.budgetInr)}
          </span>
        </div>

        <div className="h-3 w-full rounded-full overflow-hidden flex bg-zinc-100">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: `${pct(cost.transportTotal)}%`, transformOrigin: 'left' }}
            className="bg-teal-700"
            title={`Transport: ${formatInr(cost.transportTotal)}`}
          />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: `${pct(cost.stayTotal)}%`, transformOrigin: 'left' }}
            className="bg-emerald-600"
            title={`Direct Stay: ${formatInr(cost.stayTotal)}`}
          />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.45, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: `${pct(cost.placesTotal)}%`, transformOrigin: 'left' }}
            className="bg-amber-500"
            title={`Visiting Places: ${formatInr(cost.placesTotal)}`}
          />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.45, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: `${pct(cost.foodTotal)}%`, transformOrigin: 'left' }}
            className="bg-orange-500"
            title={`Food: ${formatInr(cost.foodTotal)}`}
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-teal-50/70 border border-teal-200">
            <p className="text-teal-800 font-medium">Transport ({trip.selectedTransport.provider})</p>
            <p className="font-mono font-semibold tabular-nums text-zinc-900 mt-1">
              {formatInr(cost.transportTotal)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
            <p className="text-emerald-800 font-medium">
              Stay ({cost.nights}N · {cost.rooms}R)
            </p>
            <p className="font-mono font-semibold tabular-nums text-zinc-900 mt-1">
              {formatInr(cost.stayTotal)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200">
            <p className="text-amber-800 font-medium">
              Visiting Places ({trip.selectedPlaces.length})
            </p>
            <p className="font-mono font-semibold tabular-nums text-zinc-900 mt-1">
              {formatInr(cost.placesTotal)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-orange-50/70 border border-orange-200">
            <p className="text-orange-800 font-medium">Food Allowance ({trip.days} Days)</p>
            <p className="font-mono font-semibold tabular-nums text-zinc-900 mt-1">
              {formatInr(cost.foodTotal)}
            </p>
          </div>
        </div>
      </motion.section>

      {/* Live Google Map Route */}
      <TripRouteMap
        startPlace={trip.startPlace}
        stopPlace={trip.stopPlace}
        stepPlaces={trip.stepPlaces}
        transportMode={trip.transportMode}
        routeCoordinates={trip.routeCoordinates || []}
      />

      {/* Animated Day-by-Day Itinerary */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-zinc-900">
              Day-by-Day Animated Itinerary
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              Select any day to inspect morning-to-evening schedule, meals, and local rides
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Trip Days"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-zinc-100 rounded-lg"
          >
            {trip.dailyItinerary.map((day) => {
              const selected = day.dayNumber === activeDay;
              return (
                <button
                  key={day.dayNumber}
                  role="tab"
                  aria-selected={selected}
                  type="button"
                  onClick={() => setActiveDay(day.dayNumber)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Day {day.dayNumber}
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {currentDayData && (
            <motion.div
              key={currentDayData.dayNumber}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-zinc-200">
                <div>
                  <p className="text-xs font-mono font-semibold text-teal-800">
                    Day {currentDayData.dayNumber}
                    {currentDayData.dateLabel ? ` · ${currentDayData.dateLabel}` : ''} · {currentDayData.city}
                  </p>
                  <h3 className="font-display text-xl font-bold text-zinc-900 mt-0.5">
                    {currentDayData.title}
                  </h3>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums text-emerald-800">
                  Est. Day Spend: {formatInr(currentDayData.estimatedDaySpendInr)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-4 rounded-lg bg-amber-50/70 border border-amber-200">
                  <p className="text-xs font-semibold text-amber-900 mb-1.5">
                    Morning
                  </p>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {currentDayData.morning}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-teal-50/70 border border-teal-200">
                  <p className="text-xs font-semibold text-teal-900 mb-1.5">
                    Afternoon
                  </p>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {currentDayData.afternoon}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-sky-50/70 border border-sky-200">
                  <p className="text-xs font-semibold text-sky-900 mb-1.5">
                    Evening
                  </p>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {currentDayData.evening}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                <div className="flex items-start gap-3 p-4 rounded-lg bg-orange-50/40 border border-orange-200/80">
                  <Utensils className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">
                      Meals &amp; Local Kitchens
                    </p>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      {currentDayData.mealsNote}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 rounded-lg bg-emerald-50/40 border border-emerald-200/80">
                  <Train className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">
                      Local Transit (Uber / Ola / Rapido)
                    </p>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      {currentDayData.localTransitNote}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Bookings, Direct Host & 24/7 Emergency Support */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-teal-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Train className="w-4 h-4 text-teal-700" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-zinc-900">
              Selected Transit &amp; Partner Links
            </h3>
          </div>
          <p className="text-sm font-medium text-zinc-900">
            {trip.selectedTransport.provider} — {trip.selectedTransport.serviceName}
          </p>
          <p className="text-xs text-zinc-600">
            {trip.selectedTransport.slotTime} · {trip.selectedTransport.cabinOrVehicle}
          </p>
          {trip.selectedTransport.dateAvailability && (
            <p className="text-xs font-medium text-emerald-700">
              {trip.selectedTransport.dateAvailability}
            </p>
          )}
          <div className="pt-3 border-t border-zinc-100 flex flex-wrap gap-3 text-xs">
            <a
              href="https://www.confirmtkt.com/rbooking-d/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-800 hover:underline"
            >
              <span>ConfirmTkt</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href="https://www.redbus.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-800 hover:underline"
            >
              <span>RedBus</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href="https://m.uber.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-800 hover:underline"
            >
              <span>Uber</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href="https://www.olacabs.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-800 hover:underline"
            >
              <span>Ola</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href="https://www.rapido.bike/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-800 hover:underline"
            >
              <span>Rapido</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="bg-white border border-amber-200 rounded-xl p-6 space-y-2.5">
          <div className="flex items-center gap-2">
            <Home className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-zinc-900">
              Direct Stay Host Details
            </h3>
          </div>
          <p className="text-sm font-medium text-zinc-900">
            {trip.selectedStay.name}
          </p>
          <p className="text-xs text-emerald-800 font-medium">
            Host: {trip.selectedStay.hostName} · {trip.selectedStay.locality}
          </p>
          <p className="text-xs text-zinc-600 leading-relaxed">
            {trip.selectedStay.highlights}
          </p>
        </div>

        <div className="bg-gradient-to-br from-teal-950 to-emerald-950 text-white rounded-xl p-6 space-y-2.5">
          <div className="flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <h3 className="text-sm font-semibold">24/7 Emergency Trip Support</h3>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums pt-1">
            <div>
              <span className="text-teal-200">Police/SOS:</span>{' '}
              <span className="text-amber-300 font-semibold">
                {trip.emergencyContacts?.nationalEmergency || '112'}
              </span>
            </div>
            <div>
              <span className="text-teal-200">Ambulance:</span>{' '}
              <span className="text-amber-300 font-semibold">
                {trip.emergencyContacts?.ambulance || '108'}
              </span>
            </div>
            <div>
              <span className="text-teal-200">Tourist Desk:</span>{' '}
              <span className="text-amber-300 font-semibold">
                {trip.emergencyContacts?.touristHelpline || '1363'}
              </span>
            </div>
            <div>
              <span className="text-teal-200">Women Safety:</span>{' '}
              <span className="text-amber-300 font-semibold">1091</span>
            </div>
          </div>
          <p className="text-xs text-teal-100 leading-relaxed pt-1">
            {trip.emergencyContacts?.localSupportNote ||
              'Keep host contact and route map accessible offline during transit.'}
          </p>
        </div>
      </section>
    </div>
  );
}
