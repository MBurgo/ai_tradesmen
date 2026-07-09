/**
 * The tenant model is the whole "template" idea in one file.
 *
 * A tradie's entire website + AI front desk is data, not code: brand, services,
 * service area, hours, trust signals, and the knowledge the AI receptionist
 * reasons over. Add a new tradie = add a new TenantConfig. Add a new trade
 * (electrician, landscaper) = ship a new config with different services and
 * qualifying questions. The React app and the AI route never change.
 */

export type Trade =
  | "plumber"
  | "electrician"
  | "landscaper"
  | "carpenter"
  | "painter"
  | "hvac";

export interface Theme {
  /** Primary brand colour (buttons, headings accents). */
  brand: string;
  /** Darker shade for gradients / hovers. */
  brandDark: string;
  /** High-contrast colour for the main "call to action" (quote / call). */
  accent: string;
  /** Optional emoji/mark used as a lightweight logo when no image is supplied. */
  mark: string;
}

export interface Service {
  name: string;
  description: string;
  /** Emoji icon — keeps the demo dependency-free; swap for SVGs in production. */
  icon: string;
  /** Indicative "from" price in AUD, shown as a trust/transparency signal. */
  fromPrice?: number;
}

export interface Review {
  author: string;
  suburb: string;
  rating: number; // 1–5
  text: string;
}

export interface BusinessHours {
  /** Human-readable standard hours, e.g. "Mon–Fri 7am–5pm". */
  standard: string;
  /** Does this tradie take after-hours emergency work? Drives AI triage. */
  emergency24_7: boolean;
}

export interface AIConfig {
  /** Persona/voice for the receptionist, e.g. "friendly, no-nonsense, local". */
  persona: string;
  /**
   * Trade-specific things the receptionist should find out to qualify a job.
   * The AI weaves these into natural conversation — it does not interrogate.
   */
  qualifyingQuestions: string[];
  /** Words that signal a same-day emergency and should be fast-tracked. */
  emergencyKeywords: string[];
  /** Jobs this tradie does NOT do — so the AI can politely decline/refer. */
  outOfScope: string[];
}

export interface TenantConfig {
  id: string;
  trade: Trade;

  business: {
    name: string;
    tagline: string;
    /** Owner/operator first name — the AI introduces itself on their behalf. */
    ownerName: string;
    phone: string;
    email: string;
    /** Australian Business Number — required on tax invoices. */
    abn: string;
    /** State licence number — trust + legal requirement for some trades. */
    licenceNo: string;
    yearsExperience: number;
    baseSuburb: string;
    state: string; // e.g. "VIC"
  };

  theme: Theme;
  hours: BusinessHours;

  serviceArea: {
    /** Suburbs the tradie covers — the AI checks leads against this. */
    suburbs: string[];
    radiusKm: number;
  };

  services: Service[];
  reviews: Review[];

  trust: {
    licensed: boolean;
    insured: boolean;
    /** e.g. "Lifetime workmanship guarantee". */
    guarantee: string;
    /** Industry memberships / accreditations. */
    memberships: string[];
  };

  ai: AIConfig;
}
