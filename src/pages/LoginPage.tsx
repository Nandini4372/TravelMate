import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { TravelMateLogo } from '../components/TravelMateLogo';
import { signInWithGoogle } from '../lib/firebase';
import type { AppRoute } from '../types/travel';

interface LoginPageProps {
  onSuccess: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function LoginPage({ onSuccess, onNavigate }: LoginPageProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      onSuccess();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing. Please try again.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex items-center justify-center">
      <div className="max-w-md w-full bg-white border border-teal-200 rounded-xl p-8">
        <div className="flex items-center gap-3 mb-4">
          <TravelMateLogo className="w-10 h-10 shrink-0" />
          <h1 className="font-display text-2xl font-bold text-zinc-900 tracking-tight">
            Sign in to TravelMate
          </h1>
        </div>
        <p className="text-sm text-zinc-600 leading-relaxed mb-6">
          Use your Google account to create personalized INR trip plans, save your stays and transit choices, and generate shareable trip links.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-3 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 5.04c1.94 0 3.51.68 4.75 1.81l3.48-3.48C18.08 1.38 15.27.3 12 .3 7.31.3 3.25 2.98 1.25 6.9l4.06 3.15C6.28 7.12 8.91 5.04 12 5.04z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.17-2 3.71-4.95 3.71-8.7z"
            />
            <path
              fill="#FBBC05"
              d="M5.31 14.95c-.23-.71-.36-1.46-.36-2.25s.13-1.54.36-2.25L1.25 7.3C.45 8.88 0 10.64 0 12.7s.45 3.82 1.25 5.4l4.06-3.15z"
            />
            <path
              fill="#34A853"
              d="M12 24.3c3.24 0 5.95-1.08 7.93-2.91l-3.71-2.88c-1.08.72-2.45 1.16-4.22 1.16-3.09 0-5.72-2.08-6.69-4.92l-4.06 3.15C3.25 21.62 7.31 24.3 12 24.3z"
            />
          </svg>
          <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        <div className="mt-6 pt-5 border-t border-zinc-200 flex items-start gap-2.5 text-xs text-zinc-500">
          <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Your trips remain private to your account unless you turn on link sharing for a specific itinerary.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="mt-4 w-full text-center text-xs font-medium text-zinc-500 hover:text-zinc-800 cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
