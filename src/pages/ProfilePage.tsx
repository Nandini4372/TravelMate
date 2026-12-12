import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Compass,
  LogOut,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User as UserIcon,
  Utensils,
} from 'lucide-react';
import { signOutUser } from '../lib/firebase';
import {
  formatInr,
  formatReadableDate,
  getUserProfile,
  getUserTrips,
  updateUserProfile,
} from '../lib/trips';
import type { AppRoute, TripPlan } from '../types/travel';

interface ProfilePageProps {
  user: User | null;
  onNavigate: (route: AppRoute) => void;
  onOpenTrip: (trip: TripPlan) => void;
}

const FOOD_PREFERENCES = [
  'Pure Vegetarian',
  'Veg & Local Non-Veg',
  'Jain Friendly',
  'Coastal & Seafood',
  'Street Food Explorer',
];

export function ProfilePage({ user, onNavigate, onOpenTrip }: ProfilePageProps) {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [homeCity, setHomeCity] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultFoodPreference, setDefaultFoodPreference] = useState(
    FOOD_PREFERENCES[1]
  );
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  const [trips, setTrips] = useState<TripPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    Promise.all([getUserProfile(user.uid), getUserTrips(user.uid)])
      .then(([profile, userTrips]) => {
        if (cancelled) return;
        if (profile) {
          setDisplayName(profile.displayName || user.displayName || '');
          setHomeCity(profile.homeCity || '');
          setPhone(profile.phone || '');
          setDefaultFoodPreference(
            profile.defaultFoodPreference || FOOD_PREFERENCES[1]
          );
          setEmergencyContactName(profile.emergencyContactName || '');
          setEmergencyContactPhone(profile.emergencyContactPhone || '');
        }
        setTrips(userTrips);
      })
      .catch((err) => {
        console.error('Error loading profile:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSavedSuccess(false);
    setErrorMsg(null);
    try {
      await updateUserProfile(user.uid, {
        displayName,
        homeCity,
        phone,
        defaultFoodPreference,
        emergencyContactName,
        emergencyContactPhone,
      });
      setSavedSuccess(true);
      window.setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not update profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-md mx-auto bg-white border border-zinc-200 rounded-xl p-8 text-center">
          <UserIcon className="w-8 h-8 text-teal-700 mx-auto mb-3" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-zinc-900 mb-2">
            Traveler Profile
          </h1>
          <p className="text-sm text-zinc-600 mb-6 leading-relaxed">
            Sign in with Google to view your traveler profile, manage default food &amp; home-city preferences, and store your emergency contact.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 bg-gradient-to-r from-teal-700 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:from-teal-800 hover:to-emerald-700 cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const totalDays = trips.reduce((sum, t) => sum + (t.days || 0), 0);
  const totalBudgetPlanned = trips.reduce(
    (sum, t) => sum + (t.estimatedTotalInr || 0),
    0
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Vibrant Header Banner */}
      <section className="rounded-xl bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-700 text-white p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Traveler avatar'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border-2 border-white/40 bg-white/10"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-amber-400 text-zinc-900 font-display font-bold text-2xl flex items-center justify-center">
              {(user.displayName || 'T').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-xs text-teal-100 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Verified Google Traveler Account</span>
            </p>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight mt-0.5">
              {displayName || user.displayName || 'Traveler'}
            </h1>
            <p className="text-xs text-teal-100 mt-0.5">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Plan New Trip
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/15 hover:bg-white/25 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Summary Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">Saved Trips</p>
          <p className="font-display text-2xl font-bold tabular-nums text-teal-800 mt-1">
            {loading ? '—' : trips.length}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">Total Days Planned</p>
          <p className="font-display text-2xl font-bold tabular-nums text-amber-700 mt-1">
            {loading ? '—' : `${totalDays} Days`}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">Total INR Planned</p>
          <p className="font-display text-2xl font-bold tabular-nums text-emerald-700 mt-1">
            {loading ? '—' : formatInr(totalBudgetPlanned)}
          </p>
        </div>
      </section>

      {/* Profile Form + Recent Trips */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 md:p-8">
          <h2 className="font-display text-xl font-bold text-zinc-900 mb-1">
            Travel Preferences &amp; Safety Info
          </h2>
          <p className="text-xs text-zinc-500 mb-6">
            These defaults pre-fill your Trip Planner and emergency support card.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {savedSuccess && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Profile preferences saved to your account.</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profName"
                  className="block text-xs font-semibold text-zinc-800 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="profName"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="profHomeCity"
                  className="block text-xs font-semibold text-zinc-800 mb-1.5"
                >
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    Home Departure City
                  </span>
                </label>
                <input
                  id="profHomeCity"
                  type="text"
                  placeholder="e.g., Hyderabad, Telangana"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="profPhone"
                  className="block text-xs font-semibold text-zinc-800 mb-1.5"
                >
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    Mobile Number
                  </span>
                </label>
                <input
                  id="profPhone"
                  type="tel"
                  placeholder="+91 98XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-lg text-sm font-mono text-zinc-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="profFood"
                  className="block text-xs font-semibold text-zinc-800 mb-1.5"
                >
                  <span className="inline-flex items-center gap-1">
                    <Utensils className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                    Default Food Preference
                  </span>
                </label>
                <select
                  id="profFood"
                  value={defaultFoodPreference}
                  onChange={(e) => setDefaultFoodPreference(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-lg text-sm text-zinc-900 bg-white focus:outline-none focus:border-teal-700"
                >
                  {FOOD_PREFERENCES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profEmgName"
                  className="block text-xs font-semibold text-zinc-800 mb-1.5"
                >
                  Emergency Contact Name
                </label>
                <input
                  id="profEmgName"
                  type="text"
                  placeholder="Family member or trusted contact"
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="profEmgPhone"
                  className="block text-xs font-semibold text-zinc-800 mb-1.5"
                >
                  Emergency Contact Phone
                </label>
                <input
                  id="profEmgPhone"
                  type="tel"
                  placeholder="+91 98XXXXXXXX"
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-zinc-300 rounded-lg text-sm font-mono text-zinc-900 focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-700 text-white text-sm font-semibold rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-zinc-900">
              Recent Trips
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer"
            >
              Manage All
            </button>
          </div>

          {trips.length === 0 ? (
            <div className="py-10 text-center text-sm text-zinc-500">
              <Compass className="w-6 h-6 text-teal-600 mx-auto mb-2" aria-hidden="true" />
              No trips saved yet.
            </div>
          ) : (
            <div className="space-y-3">
              {trips.slice(0, 4).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTrip(t)}
                  className="w-full text-left p-4 rounded-xl border border-zinc-200 hover:border-teal-500 hover:bg-teal-50/30 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-900 truncate">
                      {t.tripName}
                    </span>
                    <span className="text-xs font-mono font-semibold tabular-nums text-teal-800 shrink-0">
                      {formatInr(t.estimatedTotalInr)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    {t.startPlace} to {t.stopPlace} · {t.days} Days
                  </p>
                  {t.startDate && (
                    <p className="text-xs text-amber-800 mt-1">
                      {formatReadableDate(t.startDate)}
                      {t.endDate ? ` – ${formatReadableDate(t.endDate)}` : ''}
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
