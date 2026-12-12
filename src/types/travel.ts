export type AppRoute =
  | 'home'
  | 'planner'
  | 'services'
  | 'about'
  | 'profile'
  | 'login'
  | 'trip-view';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  homeCity?: string;
  phone?: string;
  defaultFoodPreference?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export interface TransportOption {
  id: string;
  provider: string;
  serviceName: string;
  slotTime: string;
  cabinOrVehicle: string;
  farePerMemberInr: number;
  durationLabel: string;
  notes: string;
  dateAvailability?: string;
}

export interface StayOption {
  id: string;
  name: string;
  hostName: string;
  locality: string;
  stayType: string;
  pricePerNightInr: number;
  middlemanSavedInr: number;
  highlights: string;
}

export interface VisitingPlaceOption {
  id: string;
  name: string;
  city: string;
  category: string;
  entryFeeInr: number;
  bestTime: string;
  localTip: string;
}

export interface FoodOption {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  avgMealPerPersonInr: number;
  signatureDish: string;
  dietaryTag: string;
}

export interface RouteCoordinate {
  name: string;
  role: string;
  lat: number;
  lng: number;
}

export interface EmergencyContacts {
  nationalEmergency: string;
  touristHelpline: string;
  ambulance: string;
  localSupportNote: string;
}

export interface DayItineraryItem {
  dayNumber: number;
  dateLabel?: string;
  title: string;
  city: string;
  morning: string;
  afternoon: string;
  evening: string;
  mealsNote: string;
  localTransitNote: string;
  estimatedDaySpendInr: number;
}

export interface PlannerOptionsResponse {
  transportOptions: TransportOption[];
  stayOptions: StayOption[];
  visitingPlaces: VisitingPlaceOption[];
  foodOptions: FoodOption[];
  routeCoordinates: RouteCoordinate[];
  emergencyContacts: EmergencyContacts;
}

export interface TripFormInput {
  tripName: string;
  startDate: string;
  endDate: string;
  startPlace: string;
  stopPlace: string;
  stepPlaces: string[];
  transportMode: string;
  days: number;
  foodPreference: string;
  members: number;
  budgetInr: number;
}

export interface TripPlan {
  id: string;
  ownerId: string;
  ownerName: string;
  tripName: string;
  startDate?: string;
  endDate?: string;
  startPlace: string;
  stopPlace: string;
  stepPlaces: string[];
  transportMode: string;
  days: number;
  foodPreference: string;
  members: number;
  budgetInr: number;
  estimatedTotalInr: number;
  budgetAdjusted: boolean;
  budgetNote: string;
  selectedTransport: TransportOption;
  selectedStay: StayOption;
  selectedPlaces: VisitingPlaceOption[];
  selectedFood: FoodOption[];
  dailyItinerary: DayItineraryItem[];
  routeCoordinates: RouteCoordinate[];
  emergencyContacts: EmergencyContacts;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
