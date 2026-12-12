import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  FoodOption,
  PlannerOptionsResponse,
  StayOption,
  TransportOption,
  TripFormInput,
  TripPlan,
  UserProfileData,
  VisitingPlaceOption,
} from '../types/travel';

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + daysToAdd);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function diffDaysInclusive(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 1;
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const start = new Date(sy, (sm || 1) - 1, sd || 1).getTime();
  const end = new Date(ey, (em || 1) - 1, ed || 1).getTime();
  const diff = Math.round((end - start) / 86400000) + 1;
  return Math.min(30, Math.max(1, diff));
}

export function formatReadableDate(isoDate?: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function calculateTripCost(params: {
  days: number;
  members: number;
  transport: TransportOption;
  stay: StayOption;
  places: VisitingPlaceOption[];
  food: FoodOption[];
}) {
  const { days, members, transport, stay, places, food } = params;
  const nights = Math.max(1, days - 1);
  const rooms = Math.max(1, Math.ceil(members / 2));

  const transportTotal = Math.round((transport?.farePerMemberInr || 0) * members);
  const stayTotal = Math.round((stay?.pricePerNightInr || 0) * nights * rooms);
  const placesTotal = Math.round(
    places.reduce((sum, p) => sum + (p.entryFeeInr || 0) * members, 0)
  );
  const avgMeal =
    food.length > 0
      ? food.reduce((sum, f) => sum + (f.avgMealPerPersonInr || 0), 0) / food.length
      : 220;
  const foodTotal = Math.round(avgMeal * 2 * days * members);

  const total = transportTotal + stayTotal + placesTotal + foodTotal;
  return {
    transportTotal,
    stayTotal,
    placesTotal,
    foodTotal,
    total,
    nights,
    rooms,
  };
}

export function autoAdjustSelectionsToBudget(
  form: TripFormInput,
  options: PlannerOptionsResponse,
  currentPlaces: VisitingPlaceOption[],
  currentFood: FoodOption[]
): {
  transport: TransportOption;
  stay: StayOption;
  places: VisitingPlaceOption[];
  food: FoodOption[];
  adjusted: boolean;
  note: string;
} {
  const sortedTransport = [...options.transportOptions].sort(
    (a, b) => a.farePerMemberInr - b.farePerMemberInr
  );
  const sortedStays = [...options.stayOptions].sort(
    (a, b) => a.pricePerNightInr - b.pricePerNightInr
  );
  const sortedFood = [...options.foodOptions].sort(
    (a, b) => a.avgMealPerPersonInr - b.avgMealPerPersonInr
  );

  const bestTransport = sortedTransport[0];
  const bestStay = sortedStays[0];
  let chosenPlaces = [...currentPlaces];
  let chosenFood = currentFood.length > 0 ? [...currentFood] : sortedFood.slice(0, 2);

  let cost = calculateTripCost({
    days: form.days,
    members: form.members,
    transport: bestTransport,
    stay: bestStay,
    places: chosenPlaces,
    food: chosenFood,
  });

  if (cost.total > form.budgetInr && chosenFood.length > 0 && sortedFood.length > 0) {
    chosenFood = [sortedFood[0]];
    cost = calculateTripCost({
      days: form.days,
      members: form.members,
      transport: bestTransport,
      stay: bestStay,
      places: chosenPlaces,
      food: chosenFood,
    });
  }

  if (cost.total > form.budgetInr && chosenPlaces.length > 2) {
    const freeOrCheap = [...chosenPlaces]
      .sort((a, b) => a.entryFeeInr - b.entryFeeInr)
      .slice(0, Math.max(2, Math.ceil(chosenPlaces.length / 2)));
    chosenPlaces = freeOrCheap;
    cost = calculateTripCost({
      days: form.days,
      members: form.members,
      transport: bestTransport,
      stay: bestStay,
      places: chosenPlaces,
      food: chosenFood,
    });
  }

  const fitsNow = cost.total <= form.budgetInr;
  const note = fitsNow
    ? `TravelMate optimized your transit and direct-host stay to fit comfortably within your ${formatInr(form.budgetInr)} budget.`
    : `Switched to our lowest-cost direct host & transit options (${formatInr(cost.total)}). Your target was ${formatInr(form.budgetInr)} — consider trimming a night or adding ${formatInr(cost.total - form.budgetInr)} for comfort.`;

  return {
    transport: bestTransport,
    stay: bestStay,
    places: chosenPlaces,
    food: chosenFood,
    adjusted: true,
    note,
  };
}

export async function syncUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const payload = {
      uid: user.uid,
      displayName: (user.displayName || 'Traveler').slice(0, 120),
      email: (user.email || 'traveler@example.com').slice(0, 160),
      photoURL: (user.photoURL || '').slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserProfile(uid: string): Promise<UserProfileData | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfileData;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    displayName: string;
    homeCity: string;
    phone: string;
    defaultFoodPreference: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim().slice(0, 120) || 'Traveler',
      homeCity: updates.homeCity.trim().slice(0, 120),
      phone: updates.phone.trim().slice(0, 24),
      defaultFoodPreference: updates.defaultFoodPreference.trim().slice(0, 80),
      emergencyContactName: updates.emergencyContactName.trim().slice(0, 120),
      emergencyContactPhone: updates.emergencyContactPhone.trim().slice(0, 24),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function generateTripId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `tm_${Date.now().toString(36)}_${suffix}`;
}

export async function saveTripPlan(
  trip: Omit<TripPlan, 'createdAt' | 'updatedAt'>
): Promise<TripPlan> {
  const sanitizedId = trip.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `trips/${sanitizedId}`;

  const cleanDoc = {
    id: sanitizedId,
    ownerId: trip.ownerId.slice(0, 128),
    ownerName: (trip.ownerName || 'Traveler').slice(0, 120),
    tripName: trip.tripName.trim().slice(0, 140),
    startDate: (trip.startDate || '').slice(0, 20),
    endDate: (trip.endDate || '').slice(0, 20),
    startPlace: trip.startPlace.trim().slice(0, 200),
    stopPlace: trip.stopPlace.trim().slice(0, 200),
    stepPlaces: trip.stepPlaces.slice(0, 8).map((s) => s.trim().slice(0, 200)),
    transportMode: trip.transportMode.slice(0, 80),
    days: Math.min(30, Math.max(1, Math.round(trip.days))),
    foodPreference: trip.foodPreference.slice(0, 80),
    members: Math.min(30, Math.max(1, Math.round(trip.members))),
    budgetInr: Math.min(10000000, Math.max(500, Math.round(trip.budgetInr))),
    estimatedTotalInr: Math.min(20000000, Math.max(0, Math.round(trip.estimatedTotalInr))),
    budgetAdjusted: Boolean(trip.budgetAdjusted),
    budgetNote: (trip.budgetNote || '').slice(0, 500),
    selectedTransport: trip.selectedTransport,
    selectedStay: trip.selectedStay,
    selectedPlaces: trip.selectedPlaces.slice(0, 30),
    selectedFood: trip.selectedFood.slice(0, 30),
    dailyItinerary: trip.dailyItinerary.slice(0, 31),
    routeCoordinates: trip.routeCoordinates.slice(0, 12),
    emergencyContacts: trip.emergencyContacts,
    isPublic: Boolean(trip.isPublic),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'trips', sanitizedId), cleanDoc);
    return { ...cleanDoc };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getUserTrips(uid: string): Promise<TripPlan[]> {
  const path = 'trips';
  try {
    const q = query(
      collection(db, 'trips'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TripPlan);
  } catch (error) {
    try {
      const fallbackQ = query(
        collection(db, 'trips'),
        where('ownerId', '==', uid),
        limit(25)
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs.map((d) => d.data() as TripPlan);
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getTripById(tripId: string): Promise<TripPlan | null> {
  const sanitizedId = tripId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!sanitizedId) return null;
  const path = `trips/${sanitizedId}`;
  try {
    const snap = await getDoc(doc(db, 'trips', sanitizedId));
    if (!snap.exists()) return null;
    return snap.data() as TripPlan;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function toggleTripPublicStatus(
  tripId: string,
  isPublic: boolean
): Promise<void> {
  const sanitizedId = tripId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `trips/${sanitizedId}`;
  try {
    await updateDoc(doc(db, 'trips', sanitizedId), {
      isPublic,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTripById(tripId: string): Promise<void> {
  const sanitizedId = tripId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `trips/${sanitizedId}`;
  try {
    await deleteDoc(doc(db, 'trips', sanitizedId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
