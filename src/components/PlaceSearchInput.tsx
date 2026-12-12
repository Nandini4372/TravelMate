import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin } from 'lucide-react';
import { useMapsAvailable } from '../lib/mapsContext';

interface PlaceSearchInputProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  required?: boolean;
}

function PlacesAutocompleteInner({
  id,
  label,
  value,
  placeholder,
  onChange,
  required = false,
}: PlaceSearchInputProps) {
  const placesLib = useMapsLibrary('places');
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedRef = useRef<string | null>(null);
  const blurTimeoutRef = useRef<number | null>(null);

  const trimmed = value.trim();

  useEffect(() => {
    if (!placesLib || !focused || trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const requestKey = trimmed;
    if (lastFetchedRef.current === requestKey) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        includedRegionCodes: ['in'],
        sessionToken: sessionTokenRef.current,
      })
        .then((res) => {
          if (cancelled) return;
          setErrorMsg(null);
          setSuggestions(res.suggestions.slice(0, 5));
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setSuggestions([]);
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setErrorMsg('You can continue typing any Indian city or landmark.');
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, trimmed, focused]);

  const handleSelect = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      const pred = suggestion.placePrediction;
      if (!pred) return;
      const textValue = pred.text.text;
      onChange(textValue);
      setSuggestions([]);
      setFocused(false);

      try {
        const place = pred.toPlace();
        await place.fetchFields({ fields: ['displayName', 'formattedAddress'] });
      } catch {
        // Text selection already applied
      } finally {
        sessionTokenRef.current = null;
        lastFetchedRef.current = textValue;
      }
    },
    [onChange]
  );

  return (
    <div className="relative">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-zinc-800 mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <MapPin
          className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          value={value}
          required={required}
          placeholder={placeholder}
          onFocus={() => {
            if (blurTimeoutRef.current) {
              window.clearTimeout(blurTimeoutRef.current);
            }
            setFocused(true);
          }}
          onBlur={() => {
            blurTimeoutRef.current = window.setTimeout(() => {
              setFocused(false);
            }, 180);
          }}
          onChange={(e) => {
            setErrorMsg(null);
            onChange(e.target.value);
          }}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
        />
      </div>

      {focused && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1.5 w-full bg-white border border-zinc-200 rounded-lg shadow-lg overflow-hidden divide-y divide-zinc-100"
        >
          {suggestions.map((s) => {
            const pred = s.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void handleSelect(s);
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-sm text-zinc-800 hover:bg-teal-50/70 transition-colors cursor-pointer"
                >
                  {pred.text.text}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {errorMsg && focused && (
        <p className="mt-1 text-xs text-zinc-500">{errorMsg}</p>
      )}
    </div>
  );
}

export function PlaceSearchInput(props: PlaceSearchInputProps) {
  const mapsAvailable = useMapsAvailable();
  if (mapsAvailable) {
    return <PlacesAutocompleteInner {...props} />;
  }
  return (
    <div className="relative">
      {props.label && (
        <label
          htmlFor={props.id}
          className="block text-sm font-medium text-zinc-800 mb-1.5"
        >
          {props.label}
        </label>
      )}
      <div className="relative">
        <MapPin
          className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={props.id}
          type="text"
          value={props.value}
          required={props.required}
          placeholder={props.placeholder}
          onChange={(e) => props.onChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
        />
      </div>
    </div>
  );
}
