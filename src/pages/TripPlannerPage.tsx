import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  LogOut,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { PlaceSearchInput } from '../components/PlaceSearchInput';
import { signOutUser } from '../lib/firebase';
import {
  addDaysIso,
  autoAdjustSelectionsToBudget,
  calculateTripCost,
  deleteTripById,
  diffDaysInclusive,
  formatInr,
  formatReadableDate,
  generateTripId,
  getTodayIso,
  getUserProfile,
  getUserTrips,
  saveTripPlan,
} from '../lib/trips';
import type {
  AppRoute,
  FoodOption,
  PlannerOptionsResponse,
  StayOption,
  TransportOption,
  TripFormInput,
  TripPlan,
  VisitingPlaceOption,
} from '../types/travel';

interface TripPlannerPageProps {
  user: User | null;
  onNavigate: (route: AppRoute) => void;
  onOpenTrip: (trip: TripPlan) => void;
}

const TRANSPORT_MODES = [
  'Train (ConfirmTkt / IRCTC)',
  'Intercity Bus (RedBus)',
  'Cab & Local Rides (Uber / Ola / Rapido)',
  'Mixed Multi-Modal (Train + Bus + Auto)',
  'Self-Drive / Two-Wheeler',
];

const FOOD_PREFERENCES = [
  'Pure Vegetarian',
  'Veg & Local Non-Veg',
  'Jain Friendly',
  'Coastal & Seafood',
  'Street Food Explorer',
];

export function TripPlannerPage({
  user,
  onNavigate,
  onOpenTrip,
}: TripPlannerPageProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const defaultStart = useMemo(() => addDaysIso(todayIso, 3), [todayIso]);
  const defaultEnd = useMemo(() => addDaysIso(defaultStart, 3), [defaultStart]);

  const [savedTrips, setSavedTrips] = useState<TripPlan[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [step, setStep] = useState<'form' | 'customize'>('form');
  const [form, setForm] = useState<TripFormInput>({
    tripName: '',
    startDate: defaultStart,
    endDate: defaultEnd,
    startPlace: '',
    stopPlace: '',
    stepPlaces: [],
    transportMode: TRANSPORT_MODES[0],
    days: 4,
    foodPreference: FOOD_PREFERENCES[1],
    members: 2,
    budgetInr: 18000,
  });
  const [newStepInput, setNewStepInput] = useState('');

  const [options, setOptions] = useState<PlannerOptionsResponse | null>(null);
  const [selectedTransport, setSelectedTransport] =
    useState<TransportOption | null>(null);
  const [selectedStay, setSelectedStay] = useState<StayOption | null>(null);
  const [selectedPlaces, setSelectedPlaces] = useState<VisitingPlaceOption[]>(
    []
  );
  const [selectedFood, setSelectedFood] = useState<FoodOption[]>([]);
  const [budgetAdjusted, setBudgetAdjusted] = useState(false);
  const [budgetNote, setBudgetNote] = useState('');

  const [isFetchingOptions, setIsFetchingOptions] = useState(false);
  const [isBuildingPlan, setIsBuildingPlan] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTrips = useCallback(async () => {
    if (!user) {
      setSavedTrips([]);
      return;
    }
    setLoadingTrips(true);
    try {
      const list = await getUserTrips(user.uid);
      setSavedTrips(list);
    } catch (err) {
      console.error('Failed to load saved trips:', err);
    } finally {
      setLoadingTrips(false);
    }
  }, [user]);

  useEffect(() => {
    void loadTrips();
  }, [loadTrips]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getUserProfile(user.uid)
      .then((profile) => {
        if (cancelled || !profile) return;
        setForm((prev) => ({
          ...prev,
          startPlace: prev.startPlace || profile.homeCity || '',
          foodPreference:
            profile.defaultFoodPreference &&
            FOOD_PREFERENCES.includes(profile.defaultFoodPreference)
              ? profile.defaultFoodPreference
              : prev.foodPreference,
        }));
      })
      .catch(() => {
        // Non-blocking prefill
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const costSummary = useMemo(() => {
    if (!selectedTransport || !selectedStay) return null;
    return calculateTripCost({
      days: form.days,
      members: form.members,
      transport: selectedTransport,
      stay: selectedStay,
      places: selectedPlaces,
      food: selectedFood,
    });
  }, [
    form.days,
    form.members,
    selectedTransport,
    selectedStay,
    selectedPlaces,
    selectedFood,
  ]);

  const overBudgetAmount =
    costSummary && costSummary.total > form.budgetInr
      ? costSummary.total - form.budgetInr
      : 0;

  const handleStartDateChange = (nextStart: string) => {
    if (!nextStart) return;
    setForm((prev) => {
      const preservedEnd = addDaysIso(nextStart, Math.max(0, prev.days - 1));
      return {
        ...prev,
        startDate: nextStart,
        endDate: preservedEnd,
        days: diffDaysInclusive(nextStart, preservedEnd),
      };
    });
  };

  const handleEndDateChange = (nextEnd: string) => {
    if (!nextEnd) return;
    setForm((prev) => {
      const safeEnd = nextEnd < prev.startDate ? prev.startDate : nextEnd;
      return {
        ...prev,
        endDate: safeEnd,
        days: diffDaysInclusive(prev.startDate, safeEnd),
      };
    });
  };

  const handleDaysChange = (nextDays: number) => {
    const clamped = Math.min(30, Math.max(1, nextDays || 1));
    setForm((prev) => ({
      ...prev,
      days: clamped,
      endDate: addDaysIso(prev.startDate || todayIso, clamped - 1),
    }));
  };

  const handleAddStepPlace = () => {
    const trimmed = newStepInput.trim();
    if (!trimmed) return;
    if (form.stepPlaces.length >= 6) return;
    setForm((prev) => ({
      ...prev,
      stepPlaces: [...prev.stepPlaces, trimmed],
    }));
    setNewStepInput('');
  };

  const handleRemoveStepPlace = (index: number) => {
    setForm((prev) => ({
      ...prev,
      stepPlaces: prev.stepPlaces.filter((_, i) => i !== index),
    }));
  };

  const handleFetchOptions = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!form.tripName.trim() || !form.startPlace.trim() || !form.stopPlace.trim()) {
      setErrorMsg('Please enter a Trip Name, Start Place, and Stop Place.');
      return;
    }

    if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
      setErrorMsg('Please select valid travel Start and End dates on the calendar.');
      return;
    }

    setIsFetchingOptions(true);
    try {
      const res = await fetch('/api/planner/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate trip options.');
      }

      const typed = data as PlannerOptionsResponse;
      setOptions(typed);

      const defaultTransport = typed.transportOptions?.[0] ?? null;
      const defaultStay = typed.stayOptions?.[0] ?? null;
      const defaultPlaces = (typed.visitingPlaces ?? []).slice(0, 4);
      const defaultFood = (typed.foodOptions ?? []).slice(0, 2);

      setSelectedTransport(defaultTransport);
      setSelectedStay(defaultStay);
      setSelectedPlaces(defaultPlaces);
      setSelectedFood(defaultFood);
      setBudgetAdjusted(false);
      setBudgetNote('');
      setStep('customize');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not retrieve options. Please try again.'
      );
    } finally {
      setIsFetchingOptions(false);
    }
  };

  const handleAutoAdjustBudget = () => {
    if (!options) return;
    const adjusted = autoAdjustSelectionsToBudget(
      form,
      options,
      selectedPlaces,
      selectedFood
    );
    setSelectedTransport(adjusted.transport);
    setSelectedStay(adjusted.stay);
    setSelectedPlaces(adjusted.places);
    setSelectedFood(adjusted.food);
    setBudgetAdjusted(true);
    setBudgetNote(adjusted.note);
  };

  const handleBuildAndSaveTrip = async () => {
    if (!user) {
      onNavigate('login');
      return;
    }
    if (!options || !selectedTransport || !selectedStay || !costSummary) return;

    setIsBuildingPlan(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/planner/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          estimatedTotalInr: costSummary.total,
          budgetAdjusted,
          selectedTransport,
          selectedStay,
          selectedPlaces,
          selectedFood,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate daily itinerary.');
      }

      const tripId = generateTripId();
      const finalNote =
        budgetNote ||
        data.budgetSummaryNote ||
        (costSummary.total <= form.budgetInr
          ? `Planned within your ${formatInr(form.budgetInr)} budget.`
          : `Estimated at ${formatInr(costSummary.total)} against ${formatInr(form.budgetInr)} target.`);

      const saved = await saveTripPlan({
        id: tripId,
        ownerId: user.uid,
        ownerName: user.displayName || 'Traveler',
        tripName: form.tripName,
        startDate: form.startDate,
        endDate: form.endDate,
        startPlace: form.startPlace,
        stopPlace: form.stopPlace,
        stepPlaces: form.stepPlaces,
        transportMode: form.transportMode,
        days: form.days,
        foodPreference: form.foodPreference,
        members: form.members,
        budgetInr: form.budgetInr,
        estimatedTotalInr: costSummary.total,
        budgetAdjusted: budgetAdjusted || costSummary.total > form.budgetInr,
        budgetNote: finalNote,
        selectedTransport,
        selectedStay,
        selectedPlaces,
        selectedFood,
        dailyItinerary: data.dailyItinerary || [],
        routeCoordinates: options.routeCoordinates || [],
        emergencyContacts: options.emergencyContacts,
        isPublic: true,
      });

      await loadTrips();
      onOpenTrip(saved);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to save your trip right now. Please try again.'
      );
    } finally {
      setIsBuildingPlan(false);
    }
  };

  const handleCopyShareLink = async (tripId: string) => {
    const shareUrl = `${window.location.origin}/?trip=${tripId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(tripId);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Fallback
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    try {
      await deleteTripById(tripId);
      setSavedTrips((prev) => prev.filter((t) => t.id !== tripId));
    } catch (err) {
      console.error('Failed to delete trip:', err);
    }
  };

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-xl mx-auto bg-white border border-zinc-200 rounded-xl p-8 text-center">
          <Compass className="w-8 h-8 text-teal-700 mx-auto mb-4" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-zinc-900 mb-2">
            Sign in to Plan &amp; Save Trips
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed mb-6">
            Sign in with your Google account to unlock the 7-step INR Trip Planner, customize local stays and food, and generate shareable animated trip links.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 bg-teal-700 text-white text-sm font-semibold rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
          >
            Continue to Google Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Account & Dashboard Header */}
      <div className="rounded-xl bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-700 text-white p-6 md:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-teal-100 mb-1">
            Signed in as {user.displayName || user.email}
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            Trip Planner Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {step === 'customize' && (
            <button
              type="button"
              onClick={() => setStep('form')}
              className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 rounded-lg cursor-pointer transition-colors"
            >
              Edit Route &amp; Dates
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 text-xs font-medium text-white bg-white/15 hover:bg-white/25 rounded-lg cursor-pointer transition-colors"
          >
            Traveler Profile
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-white/15 hover:bg-white/25 rounded-lg cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-4"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-700 hover:text-red-900 cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Planner Flow */}
      <AnimatePresence mode="wait">
        {step === 'form' ? (
          <motion.section
            key="planner-form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="bg-white border border-zinc-200 rounded-xl p-6 md:p-8"
          >
            <div className="mb-6 pb-5 border-b border-zinc-100">
              <h2 className="font-display text-xl font-bold text-zinc-900">
                Create a New Trip Plan
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Enter your route, mandatory travel calendar dates, transport mode, food preference, and INR budget to check live availability and direct host options.
              </p>
            </div>

            <form onSubmit={handleFetchOptions} className="space-y-6">
              {/* 1. Trip Name */}
              <div>
                <label
                  htmlFor="tripName"
                  className="block text-sm font-semibold text-zinc-800 mb-1.5"
                >
                  <span className="text-teal-700">1.</span> Trip Name
                </label>
                <input
                  id="tripName"
                  type="text"
                  required
                  placeholder="e.g., Jaipur & Udaipur Heritage Escape"
                  value={form.tripName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, tripName: e.target.value }))
                  }
                  className="w-full px-4 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
              </div>

              {/* Mandatory Calendar Travel Dates */}
              <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-r from-amber-50/80 via-orange-50/50 to-teal-50/70 border border-amber-200/80 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    <span className="text-sm font-semibold text-zinc-900">
                      Travel Calendar Dates (Mandatory)
                    </span>
                  </div>
                  {form.startDate && form.endDate && (
                    <span className="text-xs font-medium text-teal-800">
                      {formatReadableDate(form.startDate)} – {formatReadableDate(form.endDate)} · {form.days}{' '}
                      {form.days === 1 ? 'Day' : 'Days'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="startDate"
                      className="block text-xs font-semibold text-zinc-800 mb-1.5"
                    >
                      Departure Date *
                    </label>
                    <input
                      id="startDate"
                      type="date"
                      required
                      min={todayIso}
                      value={form.startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-600/20 focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="endDate"
                      className="block text-xs font-semibold text-zinc-800 mb-1.5"
                    >
                      Return Date *
                    </label>
                    <input
                      id="endDate"
                      type="date"
                      required
                      min={form.startDate || todayIso}
                      value={form.endDate}
                      onChange={(e) => handleEndDateChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-600/20 focus:border-amber-600"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Start, Stop, and Step Places */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <PlaceSearchInput
                  id="startPlace"
                  label="2a. Start Place"
                  placeholder="e.g., Bengaluru, Karnataka"
                  value={form.startPlace}
                  onChange={(val) =>
                    setForm((prev) => ({ ...prev, startPlace: val }))
                  }
                  required
                />
                <PlaceSearchInput
                  id="stopPlace"
                  label="2b. Stop Place (Destination)"
                  placeholder="e.g., Mysuru or Coorg, Karnataka"
                  value={form.stopPlace}
                  onChange={(val) =>
                    setForm((prev) => ({ ...prev, stopPlace: val }))
                  }
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="stepPlaceInput"
                  className="block text-sm font-semibold text-zinc-800 mb-1.5"
                >
                  <span className="text-teal-700">2c.</span> Step Places (Optional intermediate stops)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex-1">
                    <PlaceSearchInput
                      id="stepPlaceInput"
                      label=""
                      placeholder="Add an intermediate stopover (e.g., Srirangapatna)"
                      value={newStepInput}
                      onChange={setNewStepInput}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddStepPlace}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-900 text-sm font-semibold rounded-lg border border-teal-200 transition-colors cursor-pointer shrink-0 h-[42px]"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add Step Place</span>
                  </button>
                </div>

                {form.stepPlaces.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {form.stepPlaces.map((sp, idx) => (
                      <div
                        key={`${sp}-${idx}`}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-950 font-medium"
                      >
                        <span>
                          Stop {idx + 1}: {sp}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${sp}`}
                          onClick={() => handleRemoveStepPlace(idx)}
                          className="text-amber-700 hover:text-amber-950 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3, 4, 5, 6, 7 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                <div>
                  <label
                    htmlFor="transportMode"
                    className="block text-sm font-semibold text-zinc-800 mb-1.5"
                  >
                    <span className="text-teal-700">3.</span> Mode of Transportation
                  </label>
                  <select
                    id="transportMode"
                    value={form.transportMode}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        transportMode: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  >
                    {TRANSPORT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="days"
                    className="block text-sm font-semibold text-zinc-800 mb-1.5"
                  >
                    <span className="text-teal-700">4.</span> No. of Days for Whole Trip
                  </label>
                  <input
                    id="days"
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={form.days}
                    onChange={(e) => handleDaysChange(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm font-mono tabular-nums text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="foodPreference"
                    className="block text-sm font-semibold text-zinc-800 mb-1.5"
                  >
                    <span className="text-teal-700">5.</span> Food Preferences
                  </label>
                  <select
                    id="foodPreference"
                    value={form.foodPreference}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        foodPreference: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  >
                    {FOOD_PREFERENCES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="members"
                    className="block text-sm font-semibold text-zinc-800 mb-1.5"
                  >
                    <span className="text-teal-700">6.</span> No. of Members
                  </label>
                  <input
                    id="members"
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={form.members}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        members: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm font-mono tabular-nums text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="budgetInr"
                    className="block text-sm font-semibold text-zinc-800 mb-1.5"
                  >
                    <span className="text-teal-700">7.</span> Customer Total Budget (INR ₹)
                  </label>
                  <input
                    id="budgetInr"
                    type="number"
                    min={500}
                    step={500}
                    required
                    value={form.budgetInr}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        budgetInr: Math.max(500, Number(e.target.value) || 500),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm font-mono tabular-nums text-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isFetchingOptions}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-700 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:from-teal-800 hover:to-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isFetchingOptions ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Checking Date Availability &amp; Options...</span>
                    </>
                  ) : (
                    <>
                      <span>Check Dates &amp; Find Local Options</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.section>
        ) : (
          <motion.section
            key="planner-customize"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            {/* Budget Status Bar */}
            {costSummary && (
              <div
                className={`rounded-xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  overBudgetAmount > 0
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {overBudgetAmount > 0 ? (
                      <AlertTriangle
                        className="w-5 h-5 text-amber-700 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-700 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <h2 className="text-base font-semibold">
                      {overBudgetAmount > 0
                        ? `Current selections exceed your budget by ${formatInr(overBudgetAmount)}`
                        : `Your selected plan fits within your ${formatInr(form.budgetInr)} budget`}
                    </h2>
                  </div>
                  <p className="text-xs opacity-85 font-mono tabular-nums">
                    {formatReadableDate(form.startDate)} – {formatReadableDate(form.endDate)} · Estimated Total: {formatInr(costSummary.total)} · Target:{' '}
                    {formatInr(form.budgetInr)} · Transport:{' '}
                    {formatInr(costSummary.transportTotal)} · Stay (
                    {costSummary.nights}N/{costSummary.rooms}R):{' '}
                    {formatInr(costSummary.stayTotal)} · Places:{' '}
                    {formatInr(costSummary.placesTotal)} · Food:{' '}
                    {formatInr(costSummary.foodTotal)}
                  </p>
                  {budgetNote && (
                    <p className="text-xs font-medium text-teal-900 pt-1">
                      {budgetNote}
                    </p>
                  )}
                </div>

                {overBudgetAmount > 0 && (
                  <button
                    type="button"
                    onClick={handleAutoAdjustBudget}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-700 text-white text-xs font-semibold rounded-lg hover:bg-amber-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Auto-Adjust to Fit {formatInr(form.budgetInr)}</span>
                  </button>
                )}
              </div>
            )}

            {/* 1. Transport Slots (Checked Against Selected Travel Dates) */}
            {options && (
              <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-zinc-900">
                    Select Date-Checked Transportation Slot
                  </h3>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Checked for {formatReadableDate(form.startDate)} – {formatReadableDate(form.endDate)} across ConfirmTkt, RedBus, Uber, Ola, and Rapido for {form.members}{' '}
                    {form.members === 1 ? 'member' : 'members'}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {options.transportOptions.map((t) => {
                    const active = selectedTransport?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedTransport(t);
                          setBudgetAdjusted(false);
                        }}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'border-teal-600 bg-teal-50/70'
                            : 'border-zinc-200 hover:border-teal-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-1.5">
                          <span className="text-xs font-semibold text-teal-800">
                            {t.provider} · {t.cabinOrVehicle}
                          </span>
                          <span className="text-sm font-mono font-semibold tabular-nums text-zinc-900">
                            {formatInr(t.farePerMemberInr)}/person
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {t.serviceName}
                        </p>
                        <p className="text-xs text-zinc-600 mt-1">
                          {t.slotTime} · {t.durationLabel}
                        </p>
                        {t.dateAvailability && (
                          <p className="text-xs font-medium text-emerald-700 mt-1.5">
                            {t.dateAvailability}
                          </p>
                        )}
                        <p className="text-xs text-zinc-500 mt-1">{t.notes}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Local Stays */}
            {options && (
              <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-zinc-900">
                    Select Direct-to-Host Stay
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Verified stays near {form.stopPlace} with zero middleman commission
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {options.stayOptions.map((s) => {
                    const active = selectedStay?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedStay(s);
                          setBudgetAdjusted(false);
                        }}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'border-amber-600 bg-amber-50/60'
                            : 'border-zinc-200 hover:border-amber-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <span className="text-xs font-medium text-amber-800">
                            {s.stayType} · {s.locality}
                          </span>
                          <span className="text-sm font-mono font-semibold tabular-nums text-zinc-900">
                            {formatInr(s.pricePerNightInr)}/night
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-zinc-900">{s.name}</p>
                        <p className="text-xs text-emerald-800 mt-1">
                          Hosted by {s.hostName} · Saves ~{formatInr(s.middlemanSavedInr)} broker fee
                        </p>
                        <p className="text-xs text-zinc-600 mt-1.5">{s.highlights}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Visiting Places */}
            {options && (
              <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-zinc-900">
                    Choose Visiting Places
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Select the landmarks and local experiences you want included in your daily plan
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {options.visitingPlaces.map((place) => {
                    const checked = selectedPlaces.some((p) => p.id === place.id);
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => {
                          setSelectedPlaces((prev) =>
                            checked
                              ? prev.filter((p) => p.id !== place.id)
                              : [...prev, place]
                          );
                        }}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between ${
                          checked
                            ? 'border-teal-600 bg-teal-50/50'
                            : 'border-zinc-200 hover:border-teal-300 bg-white'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs text-teal-800 font-medium">
                              {place.city} · {place.category}
                            </span>
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center ${
                                checked
                                  ? 'bg-teal-700 border-teal-700 text-white'
                                  : 'border-zinc-300 bg-white'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-zinc-900">
                            {place.name}
                          </p>
                          <p className="text-xs text-zinc-600 mt-1">{place.localTip}</p>
                        </div>
                        <p className="text-xs font-mono tabular-nums text-zinc-700 mt-3 pt-2 border-t border-zinc-100">
                          Entry: {place.entryFeeInr > 0 ? formatInr(place.entryFeeInr) : 'Free'} · Best: {place.bestTime}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. Food Preferences (Optional) */}
            {options && (
              <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-zinc-900">
                    Optional Nearby Food &amp; Kitchens ({form.foodPreference})
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Choose eateries to highlight in your itinerary, or leave unchecked for spontaneous local picks
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {options.foodOptions.map((food) => {
                    const checked = selectedFood.some((f) => f.id === food.id);
                    return (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => {
                          setSelectedFood((prev) =>
                            checked
                              ? prev.filter((f) => f.id !== food.id)
                              : [...prev, food]
                          );
                        }}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          checked
                            ? 'border-orange-500 bg-orange-50/50'
                            : 'border-zinc-200 hover:border-orange-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs text-orange-800 font-medium">
                            {food.city} · {food.dietaryTag}
                          </span>
                          <span className="text-xs font-mono tabular-nums font-semibold text-zinc-900">
                            ~{formatInr(food.avgMealPerPersonInr)}/meal
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {food.name}
                        </p>
                        <p className="text-xs text-zinc-600 mt-1">
                          {food.cuisine} · Try: {food.signatureDish}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Finalize CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 cursor-pointer"
              >
                Back to Trip Details
              </button>

              <button
                type="button"
                disabled={isBuildingPlan}
                onClick={handleBuildAndSaveTrip}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-gradient-to-r from-teal-700 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:from-teal-800 hover:to-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isBuildingPlan ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Building Animated Trip &amp; Share Link...</span>
                  </>
                ) : (
                  <>
                    <span>Generate Animated Trip &amp; Share Link</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Saved Trips List */}
      <section className="pt-8 border-t border-zinc-200 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-900">
              Your Saved Trips
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Open any itinerary for its animated route view or copy its shareable link
            </p>
          </div>
        </div>

        {loadingTrips ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-32 bg-white border border-zinc-200 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : savedTrips.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center">
            <p className="text-sm text-zinc-600">
              No saved trips yet. Fill out the planner above to create your first INR-budgeted itinerary.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedTrips.map((trip) => (
              <div
                key={trip.id}
                className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <h3 className="text-base font-semibold text-zinc-900">
                      {trip.tripName}
                    </h3>
                    <span className="text-sm font-mono font-semibold tabular-nums text-teal-800 shrink-0">
                      {formatInr(trip.estimatedTotalInr)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">
                    {trip.startPlace} to {trip.stopPlace} · {trip.days} Days ·{' '}
                    {trip.members} {trip.members === 1 ? 'Member' : 'Members'}
                  </p>
                  {trip.startDate && (
                    <p className="text-xs text-amber-800 mt-1">
                      {formatReadableDate(trip.startDate)}
                      {trip.endDate ? ` – ${formatReadableDate(trip.endDate)}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTrip(trip)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 text-white text-xs font-medium rounded-lg hover:bg-teal-800 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Trip</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(trip.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-medium rounded-lg cursor-pointer"
                    >
                      {copiedId === trip.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Share Link</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`Delete ${trip.tripName}`}
                    onClick={() => void handleDeleteTrip(trip.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
