import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { useMapsAvailable } from '../lib/mapsContext';
import type { RouteCoordinate } from '../types/travel';

interface TripRouteMapProps {
  startPlace: string;
  stopPlace: string;
  stepPlaces: string[];
  transportMode: string;
  routeCoordinates: RouteCoordinate[];
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

function RouteOverlay({
  startPlace,
  stopPlace,
  stepPlaces,
  transportMode,
  routeCoordinates,
  onSummary,
}: TripRouteMapProps & {
  onSummary: (summary: { distanceKm: string; durationLabel: string } | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);
  const onSummaryRef = useRef(onSummary);

  useEffect(() => {
    onSummaryRef.current = onSummary;
  });

  const coordsKey = routeCoordinates
    .map((c) => `${c.lat.toFixed(4)},${c.lng.toFixed(4)}`)
    .join('|');
  const stepsKey = stepPlaces.join('|');
  const modeString: google.maps.TravelModeString =
    transportMode.toLowerCase().includes('bus') ||
    transportMode.toLowerCase().includes('train')
      ? 'DRIVING'
      : 'DRIVING';

  useEffect(() => {
    if (!map || !routesLib || !startPlace.trim() || !stopPlace.trim()) return;

    const requestKey = `${startPlace}->${stepsKey}->${stopPlace}:${modeString}:${coordsKey}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const origin =
        routeCoordinates[0] && routeCoordinates[0].lat && routeCoordinates[0].lng
          ? { lat: routeCoordinates[0].lat, lng: routeCoordinates[0].lng }
          : startPlace;
      const lastCoord = routeCoordinates[routeCoordinates.length - 1];
      const destination =
        routeCoordinates.length > 1 && lastCoord?.lat && lastCoord?.lng
          ? { lat: lastCoord.lat, lng: lastCoord.lng }
          : stopPlace;

      const intermediates =
        routeCoordinates.length > 2
          ? routeCoordinates.slice(1, -1).map((c) => ({
              location: { lat: c.lat, lng: c.lng },
            }))
          : stepPlaces
              .filter(Boolean)
              .map((s) => ({ location: s }));

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin,
        destination,
        ...(intermediates.length > 0 ? { intermediates } : {}),
        travelMode: modeString,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          onSummaryRef.current(null);
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((poly: google.maps.Polyline) => {
          poly.setOptions({
            strokeColor: '#0F766E',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          poly.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        const km = ((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(0);
        const totalMins = Math.round((primaryRoute.durationMillis ?? 0) / 60000);
        const hrs = Math.floor(totalMins / 60);
        const mins = totalMins % 60;
        onSummaryRef.current({
          distanceKm: `${km} km`,
          durationLabel: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, startPlace, stopPlace, stepsKey, modeString, coordsKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function StopPinMarker({
  coord,
  index,
  total,
}: {
  coord: RouteCoordinate;
  index: number;
  total: number;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  const isStart = index === 0;
  const isEnd = index === total - 1;
  const bg = isStart ? '#0F766E' : isEnd ? '#B45309' : '#18181B';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: coord.lat, lng: coord.lng }}
        onClick={() => setOpen((v) => !v)}
        title={coord.name}
      >
        <Pin
          background={bg}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          glyphText={isStart ? 'S' : isEnd ? 'E' : String(index)}
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
          <div className="text-xs text-zinc-800 pr-2">
            <p className="font-semibold text-zinc-900">{coord.name}</p>
            <p className="text-zinc-500 mt-0.5">{coord.role}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function TripRouteMap(props: TripRouteMapProps) {
  const mapsAvailable = useMapsAvailable();
  const [summary, setSummary] = useState<{
    distanceKm: string;
    durationLabel: string;
  } | null>(null);

  const validCoords = props.routeCoordinates.filter(
    (c) => Number.isFinite(c.lat) && Number.isFinite(c.lng) && (c.lat !== 0 || c.lng !== 0)
  );

  const defaultCenter =
    validCoords[0] != null
      ? { lat: validCoords[0].lat, lng: validCoords[0].lng }
      : { lat: 22.9734, lng: 78.6569 };

  return (
    <div className="border border-zinc-200 rounded-xl overflow-hidden bg-white">
      <div className="px-4 py-3 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            Interactive Route Map
          </h3>
          <p className="text-xs text-zinc-500">
            {props.startPlace} to {props.stopPlace}
            {props.stepPlaces.length > 0
              ? ` via ${props.stepPlaces.join(', ')}`
              : ''}
          </p>
        </div>
        {summary && (
          <div className="text-xs font-mono tabular-nums text-zinc-700">
            <span>{summary.distanceKm}</span>
            <span className="mx-2 text-zinc-300">·</span>
            <span>{summary.durationLabel} drive ref</span>
          </div>
        )}
      </div>

      {mapsAvailable ? (
        <div className="w-full h-[360px] md:h-[420px]">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={defaultCenter}
            defaultZoom={6}
            gestureHandling="greedy"
            disableDefaultUI={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <RouteOverlay {...props} onSummary={setSummary} />
            {validCoords.map((coord, idx) => (
              <StopPinMarker
                key={`${coord.name}-${idx}`}
                coord={coord}
                index={idx}
                total={validCoords.length}
              />
            ))}
          </GoogleMap>
        </div>
      ) : (
        <div className="p-6 bg-[#FAF9F6] text-xs text-zinc-600">
          Interactive map preview requires a configured Google Maps API key. Route stops:{' '}
          {props.startPlace} →{' '}
          {props.stepPlaces.length > 0 ? `${props.stepPlaces.join(' → ')} → ` : ''}
          {props.stopPlace}.
        </div>
      )}
    </div>
  );
}
