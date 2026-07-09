import type { TenantConfig } from "./types";

/**
 * Demo tenant: a fictional Melbourne plumber.
 *
 * Everything a real onboarding wizard would collect (or scrape from a Google
 * Business Profile) in the first 10 minutes. Nothing here is code — it's the
 * shape of the product's core asset.
 */
export const platypusPlumbing: TenantConfig = {
  id: "platypus-plumbing",
  trade: "plumber",

  business: {
    name: "Platypus Plumbing",
    tagline: "Fast, tidy, licensed plumbers across Melbourne's inner east.",
    ownerName: "Dave",
    phone: "0400 123 456",
    email: "hello@platypusplumbing.com.au",
    abn: "12 345 678 901",
    licenceNo: "VIC Lic. 45678",
    yearsExperience: 14,
    baseSuburb: "Hawthorn",
    state: "VIC",
  },

  theme: {
    brand: "#0b5cad",
    brandDark: "#083f78",
    accent: "#ff7a1a",
    mark: "🦫",
  },

  hours: {
    standard: "Mon–Fri 7am–5pm, Sat 8am–1pm",
    emergency24_7: true,
  },

  serviceArea: {
    suburbs: [
      "Hawthorn",
      "Kew",
      "Camberwell",
      "Richmond",
      "Balwyn",
      "Box Hill",
      "Glen Iris",
      "Surrey Hills",
      "Canterbury",
      "Doncaster",
    ],
    radiusKm: 15,
  },

  services: [
    {
      name: "Burst & leaking pipes",
      description: "Fast leak detection and repair before it wrecks your floors.",
      icon: "💧",
      fromPrice: 149,
    },
    {
      name: "Blocked drains",
      description: "CCTV camera inspection and high-pressure jet clearing.",
      icon: "🚿",
      fromPrice: 189,
    },
    {
      name: "Hot water systems",
      description: "Repairs and same-day replacements — gas, electric & heat pump.",
      icon: "🔥",
      fromPrice: 129,
    },
    {
      name: "Taps, toilets & leaks",
      description: "The everyday drips and running toilets, sorted properly.",
      icon: "🚽",
      fromPrice: 99,
    },
    {
      name: "Gas fitting",
      description: "Licensed gas installs, cooktops, heaters and compliance checks.",
      icon: "🔧",
      fromPrice: 159,
    },
    {
      name: "Bathroom & kitchen reno rough-ins",
      description: "Reliable plumbing for your renovation, on schedule.",
      icon: "🛁",
    },
  ],

  reviews: [
    {
      author: "Sarah M.",
      suburb: "Camberwell",
      rating: 5,
      text: "Dave came out within the hour for a burst pipe. Tidy, friendly and fixed it fast. Wouldn't call anyone else.",
    },
    {
      author: "James T.",
      suburb: "Kew",
      rating: 5,
      text: "Replaced our hot water system same day. Upfront pricing, no surprises. Highly recommend.",
    },
    {
      author: "Priya K.",
      suburb: "Richmond",
      rating: 5,
      text: "Booked online at 9pm, had a confirmed time by the morning. So easy compared to chasing plumbers by phone.",
    },
  ],

  trust: {
    licensed: true,
    insured: true,
    guarantee: "Lifetime workmanship guarantee on all installs",
    memberships: ["Master Plumbers Association", "Victorian Building Authority"],
  },

  ai: {
    persona:
      "warm, down-to-earth and efficient — like a trusted local tradie's offsider who genuinely wants to help and never wastes your time",
    qualifyingQuestions: [
      "What's the plumbing problem, in their own words",
      "Whether it's an emergency (water actively leaking, no hot water, sewage, gas smell)",
      "Their suburb (to confirm it's inside the service area)",
      "Whether they own or rent the property",
      "Rough age/type of the fixture if relevant (e.g. hot water system age)",
      "Their name and best contact number",
      "A preferred day/time window for the visit",
    ],
    emergencyKeywords: [
      "burst",
      "flooding",
      "gas smell",
      "gas leak",
      "no water",
      "sewage",
      "overflowing",
      "can't turn off",
      "leaking everywhere",
    ],
    outOfScope: [
      "electrical work (refer to a licensed electrician)",
      "roofing",
      "appliance repairs (dishwashers/washing machines themselves)",
    ],
  },
};
