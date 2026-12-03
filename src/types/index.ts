export type EventCategory =
  | "Kitty Party"
  | "Picnic"
  | "Festive Celebration"
  | "Brunch & Games"
  | "Family Gathering";

export type DietaryPreference =
  | "Pure Veg"
  | "Jain"
  | "Veg & Non-Veg"
  | "No Preference";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  phone: string;
  whatsappNumber?: string;
  city: string;
  bioOrGroup?: string;
  dietaryPreference?: DietaryPreference;
  emergencyContact?: string;
  profileCompleted: boolean;
  isAdmin?: boolean;
  role?: "member" | "admin";
  createdAt: string;
  updatedAt: string;
}

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  category: EventCategory;
  description: string;
  highlights: string[];
  date: string; // YYYY-MM-DD
  time: string;
  isDaytimeOutdoor: boolean;
  venueName: string;
  venueAddress: string;
  city: string;
  coverImageUrl: string;
  images: string[];
  price: number; // INR, 0 for free
  upiId?: string;
  upiName?: string;
  paymentQrImageUrl?: string;
  capacity: number;
  bookedSeats: number;
  requiresApproval: boolean;
  dressCode?: string;
  status: "upcoming" | "ongoing" | "completed" | "cancelled";
  createdBy?: string;
  createdAt: string;
}

export type RegistrationStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "cancelled";

export type AttendanceStatus = "pending" | "checked_in";

export interface Registration {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventVenue: string;
  eventCoverUrl: string;
  eventCategory: string;
  // Normalized user/candidate reference fields (shared with Flutter Admin App)
  userId: string;
  candidateReferenceKey: string;
  candidateRefPath: string;
  // Snapshot for quick display
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  seats: number;
  guestNames?: string[];
  specialRequests?: string;
  amountPaid: number;
  paymentMethod: "free" | "upi_qr";
  transactionId?: string;
  paymentScreenshotUrl?: string;
  status: RegistrationStatus;
  approvedAt?: string | null;
  approvedBy?: string | null;
  rejectionReason?: string | null;
  attendanceStatus: AttendanceStatus;
  checkedInAt?: string | null;
  checkedInBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaItem {
  id: string;
  title: string;
  caption?: string;
  type: "photo" | "video";
  occasionTag: EventCategory;
  eventId?: string;
  eventName?: string;
  driveFileId?: string;
  url: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  showInHero?: boolean;
  capturedDate?: string;
  uploadedBy?: string;
  createdAt: string;
}
