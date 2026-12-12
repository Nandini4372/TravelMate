import { useCallback, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { TravelMateLogo } from './components/TravelMateLogo';
import { auth } from './lib/firebase';
import { getTripById, syncUserProfile } from './lib/trips';
import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { ServicesPage } from './pages/ServicesPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { TripPresentationPage } from './pages/TripPresentationPage';
import type { AppRoute, TripPlan } from './types/travel';

const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

function TravelMateApp() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTrip, setActiveTrip] = useState<TripPlan | null>(null);
  const [loadingSharedTrip, setLoadingSharedTrip] = useState(false);
  const [sharedTripError, setSharedTripError] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void syncUserProfile(nextUser).catch((err) => {
          console.error('Profile sync warning:', err);
        });
      }
    });
    return unsub;
  }, []);

  const loadTripFromUrl = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const tripId = params.get('trip');
    if (!tripId) return;

    setLoadingSharedTrip(true);
    setSharedTripError(null);
    setRoute('trip-view');
    try {
      const fetched = await getTripById(tripId);
      if (!fetched) {
        setSharedTripError(
          'This trip could not be found or is no longer shared.'
        );
      } else {
        setActiveTrip(fetched);
      }
    } catch {
      setSharedTripError(
        'This trip is private. Sign in with the trip owner’s Google account to view it.'
      );
    } finally {
      setLoadingSharedTrip(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void loadTripFromUrl();
  }, [authReady, loadTripFromUrl]);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const tripId = params.get('trip');
      if (tripId) {
        void loadTripFromUrl();
      } else {
        setActiveTrip(null);
        setRoute('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [loadTripFromUrl]);

  const handleNavigate = (nextRoute: AppRoute) => {
    if (nextRoute !== 'trip-view') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('trip')) {
        url.searchParams.delete('trip');
        window.history.pushState({}, '', url.pathname);
      }
      setSharedTripError(null);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTrip = (trip: TripPlan) => {
    setActiveTrip(trip);
    setSharedTripError(null);
    const url = new URL(window.location.href);
    url.searchParams.set('trip', trip.id);
    window.history.pushState({}, '', `${url.pathname}?${url.searchParams.toString()}`);
    setRoute('trip-view');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar currentRoute={route} onNavigate={handleNavigate} user={user} />

      <main className="flex-1">
        {!authReady ? (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-zinc-500">
            Loading TravelMate...
          </div>
        ) : route === 'home' ? (
          <HomePage onNavigate={handleNavigate} isSignedIn={Boolean(user)} />
        ) : route === 'services' ? (
          <ServicesPage onNavigate={handleNavigate} />
        ) : route === 'about' ? (
          <AboutPage onNavigate={handleNavigate} />
        ) : route === 'login' ? (
          <LoginPage
            onSuccess={() => handleNavigate('planner')}
            onNavigate={handleNavigate}
          />
        ) : route === 'planner' ? (
          <TripPlannerPage
            user={user}
            onNavigate={handleNavigate}
            onOpenTrip={handleOpenTrip}
          />
        ) : route === 'profile' ? (
          <ProfilePage
            user={user}
            onNavigate={handleNavigate}
            onOpenTrip={handleOpenTrip}
          />
        ) : route === 'trip-view' ? (
          loadingSharedTrip ? (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-zinc-600">
              Loading shared trip presentation...
            </div>
          ) : sharedTripError || !activeTrip ? (
            <div className="max-w-md mx-auto px-4 py-20 text-center">
              <div className="bg-white border border-zinc-200 rounded-xl p-8">
                <h2 className="font-display text-xl font-bold text-zinc-900 mb-2">
                  Trip Unavailable
                </h2>
                <p className="text-sm text-zinc-600 mb-6">
                  {sharedTripError || 'No trip selected.'}
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavigate('home')}
                    className="px-4 py-2 bg-teal-700 text-white text-xs font-semibold rounded-lg hover:bg-teal-800 cursor-pointer"
                  >
                    Go Home
                  </button>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => handleNavigate('login')}
                      className="px-4 py-2 bg-white border border-zinc-300 text-zinc-800 text-xs font-medium rounded-lg hover:bg-zinc-50 cursor-pointer"
                    >
                      Sign In
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <TripPresentationPage
              trip={activeTrip}
              user={user}
              onNavigate={handleNavigate}
              onTripUpdated={(updated) => setActiveTrip(updated)}
            />
          )
        ) : null}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-8 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2.5">
            <TravelMateLogo className="w-6 h-6 shrink-0" />
            <span className="font-display text-sm font-bold text-zinc-900">
              TravelMate
            </span>
            <span>Direct Local Travel &amp; INR Trip Planning</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('planner')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Plan Trip
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('services')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('about')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Profile
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { MapsAvailableContext } from './lib/mapsContext';

export default function App() {
  return (
    <ErrorBoundary>
      <MapsAvailableContext.Provider value={Boolean(GOOGLE_MAPS_API_KEY)}>
        {GOOGLE_MAPS_API_KEY ? (
          <APIProvider
            apiKey={GOOGLE_MAPS_API_KEY}
            language="en"
            region="IN"
            libraries={['places', 'routes', 'marker']}
          >
            <TravelMateApp />
          </APIProvider>
        ) : (
          <TravelMateApp />
        )}
      </MapsAvailableContext.Provider>
    </ErrorBoundary>
  );
}
