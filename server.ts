import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
  throw lastError;
}

function formatApiError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message);
    if (parsed?.error?.message) {
      return String(parsed.error.message);
    }
  } catch {
    // Plain error string
  }
  return err.message || fallback;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/planner/options', async (req, res) => {
    try {
      const {
        tripName,
        startDate,
        endDate,
        startPlace,
        stopPlace,
        stepPlaces = [],
        transportMode,
        days,
        foodPreference,
        members,
        budgetInr,
      } = req.body ?? {};

      if (!startPlace || !stopPlace || !transportMode || !days || !members || !budgetInr) {
        res.status(400).json({ error: 'Missing required trip planner fields.' });
        return;
      }

      const ai = getGeminiClient();
      const stepsText = Array.isArray(stepPlaces) && stepPlaces.length > 0
        ? `Intermediate step places: ${stepPlaces.join(', ')}.`
        : 'Direct route without extra intermediate stops.';

      const dateContext =
        startDate && endDate
          ? `Travel Dates: ${String(startDate)} to ${String(endDate)} (${Number(days)} days).`
          : `Duration: ${Number(days)} days.`;

      const prompt = `Plan direct-to-host, middleman-free Indian travel options for this trip:
Trip Name: ${String(tripName || 'My India Trip')}
${dateContext}
Start Place: ${String(startPlace)}
Stop (Destination) Place: ${String(stopPlace)}
${stepsText}
Preferred Transport Mode: ${String(transportMode)}
Food Preference: ${String(foodPreference || 'Veg & Local Non-Veg')}
Members: ${Number(members)}
Target Total Budget (INR): ₹${Number(budgetInr)}

IMPORTANT DATE-BASED TRANSPORT CHECK:
Evaluate transportation slots specifically for ${startDate || 'the start date'} through ${endDate || 'the return date'} (check weekday vs weekend train/bus frequency, overnight departures on ${startDate || 'departure date'}, and return windows on ${endDate || 'return date'}, plus realistic seasonal demand/fare in INR).

Generate realistic, practical Indian options in INR (₹) tailored to the cities, dates, and budget:
1. 3-4 transportOptions with realistic Indian carriers (ConfirmTkt / IRCTC Rail, RedBus AC Sleeper/Seater, Uber Intercity, Ola Outstation, or Rapido local legs depending on mode and distance), date-stamped departure/arrival slot windows, dateAvailability status (e.g. "Runs Fri/Sat · Good availability" or "Daily overnight · High weekend demand"), and per-member round-trip or leg fare in INR.
2. 3-4 stayOptions (direct local hosts, heritage homestays, boutique budget guesthouses near the destination/step cities, with host names, per-night INR room rate, and estimated middleman commission saved in INR).
3. 6-8 visitingPlaces across the step places and destination with realistic INR entry fees, best visiting times, and local insider tips.
4. 4-5 foodOptions matching "${String(foodPreference)}" (family-run local kitchens, regional thali spots, authentic eateries) with average meal cost per person in INR.
5. routeCoordinates for Start Place, each Step Place (if any), and Stop Place with accurate latitude and longitude in India.
6. emergencyContacts for the destination region (local police/hospital/tourist desk note).`;

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
        config: {
          systemInstruction:
            'You are TravelMate, a budget-conscious Indian direct-to-host travel planner. Return accurate Indian geography, date-aware transport frequencies, realistic INR pricing, and authentic local hosts without middlemen markups.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transportOptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    provider: { type: Type.STRING },
                    serviceName: { type: Type.STRING },
                    slotTime: { type: Type.STRING },
                    cabinOrVehicle: { type: Type.STRING },
                    farePerMemberInr: { type: Type.NUMBER },
                    durationLabel: { type: Type.STRING },
                    notes: { type: Type.STRING },
                    dateAvailability: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'provider',
                    'serviceName',
                    'slotTime',
                    'cabinOrVehicle',
                    'farePerMemberInr',
                    'durationLabel',
                    'notes',
                    'dateAvailability',
                  ],
                },
              },
              stayOptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    hostName: { type: Type.STRING },
                    locality: { type: Type.STRING },
                    stayType: { type: Type.STRING },
                    pricePerNightInr: { type: Type.NUMBER },
                    middlemanSavedInr: { type: Type.NUMBER },
                    highlights: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'name',
                    'hostName',
                    'locality',
                    'stayType',
                    'pricePerNightInr',
                    'middlemanSavedInr',
                    'highlights',
                  ],
                },
              },
              visitingPlaces: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    city: { type: Type.STRING },
                    category: { type: Type.STRING },
                    entryFeeInr: { type: Type.NUMBER },
                    bestTime: { type: Type.STRING },
                    localTip: { type: Type.STRING },
                  },
                  required: ['id', 'name', 'city', 'category', 'entryFeeInr', 'bestTime', 'localTip'],
                },
              },
              foodOptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    city: { type: Type.STRING },
                    cuisine: { type: Type.STRING },
                    avgMealPerPersonInr: { type: Type.NUMBER },
                    signatureDish: { type: Type.STRING },
                    dietaryTag: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'name',
                    'city',
                    'cuisine',
                    'avgMealPerPersonInr',
                    'signatureDish',
                    'dietaryTag',
                  ],
                },
              },
              routeCoordinates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    role: { type: Type.STRING },
                    lat: { type: Type.NUMBER },
                    lng: { type: Type.NUMBER },
                  },
                  required: ['name', 'role', 'lat', 'lng'],
                },
              },
              emergencyContacts: {
                type: Type.OBJECT,
                properties: {
                  nationalEmergency: { type: Type.STRING },
                  touristHelpline: { type: Type.STRING },
                  ambulance: { type: Type.STRING },
                  localSupportNote: { type: Type.STRING },
                },
                required: ['nationalEmergency', 'touristHelpline', 'ambulance', 'localSupportNote'],
              },
            },
            required: [
              'transportOptions',
              'stayOptions',
              'visitingPlaces',
              'foodOptions',
              'routeCoordinates',
              'emergencyContacts',
            ],
          },
        },
      }));

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('Error generating trip options:', error);
      res.status(500).json({
        error: formatApiError(
          error,
          'Unable to generate trip options right now. Please try again.'
        ),
      });
    }
  });

  app.post('/api/planner/itinerary', async (req, res) => {
    try {
      const {
        tripName,
        startDate,
        endDate,
        startPlace,
        stopPlace,
        stepPlaces = [],
        days,
        members,
        budgetInr,
        estimatedTotalInr,
        budgetAdjusted,
        selectedTransport,
        selectedStay,
        selectedPlaces = [],
        selectedFood = [],
      } = req.body ?? {};

      if (!startPlace || !stopPlace || !days || !selectedTransport || !selectedStay) {
        res.status(400).json({ error: 'Missing required selections to build the itinerary.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Build a crisp ${Number(days)}-day travel itinerary for "${String(tripName)}":
Travel Dates: ${startDate ? `${String(startDate)} to ${String(endDate || startDate)}` : `${Number(days)} days`}
Route: ${String(startPlace)} -> ${Array.isArray(stepPlaces) && stepPlaces.length ? stepPlaces.join(' -> ') + ' -> ' : ''}${String(stopPlace)}
Members: ${Number(members)}
Customer Target Budget: ₹${Number(budgetInr)}
Selected Plan Total: ₹${Number(estimatedTotalInr)} (Budget Adjusted: ${Boolean(budgetAdjusted)})
Transport: ${selectedTransport.provider} — ${selectedTransport.serviceName} (${selectedTransport.slotTime})
Direct Stay: ${selectedStay.name} hosted by ${selectedStay.hostName} in ${selectedStay.locality}
Selected Visiting Places: ${selectedPlaces.map((p: { name: string; city: string }) => `${p.name} (${p.city})`).join(', ') || 'Flexible local walk'}
Selected Food Spots: ${selectedFood.map((f: { name: string; signatureDish: string }) => `${f.name} (${f.signatureDish})`).join(', ') || 'Local eateries on route'}

Generate exactly ${Number(days)} daily entries with dateLabel (e.g. "Fri, 18 Dec"), morning, afternoon, evening plans, meal recommendation, local last-mile transit tip (Uber/Ola/Rapido/auto), and realistic estimated day spend in INR.`;

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
        config: {
          systemInstruction:
            'You are TravelMate itinerary architect. Create realistic, unhurried, budget-smart daily plans in India with clear local transit, date labels, and direct host guidance.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              budgetSummaryNote: { type: Type.STRING },
              dailyItinerary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayNumber: { type: Type.INTEGER },
                    dateLabel: { type: Type.STRING },
                    title: { type: Type.STRING },
                    city: { type: Type.STRING },
                    morning: { type: Type.STRING },
                    afternoon: { type: Type.STRING },
                    evening: { type: Type.STRING },
                    mealsNote: { type: Type.STRING },
                    localTransitNote: { type: Type.STRING },
                    estimatedDaySpendInr: { type: Type.NUMBER },
                  },
                  required: [
                    'dayNumber',
                    'dateLabel',
                    'title',
                    'city',
                    'morning',
                    'afternoon',
                    'evening',
                    'mealsNote',
                    'localTransitNote',
                    'estimatedDaySpendInr',
                  ],
                },
              },
            },
            required: ['budgetSummaryNote', 'dailyItinerary'],
          },
        },
      }));

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('Error building itinerary:', error);
      res.status(500).json({
        error: formatApiError(
          error,
          'Unable to finalize the daily itinerary right now.'
        ),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TravelMate server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TravelMate server:', err);
  process.exit(1);
});
