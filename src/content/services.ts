/**
 * What Biluxr coordinates, and — just as important — how available each
 * capability is today. Biluxr is preparing its founding membership in Miami;
 * nothing here may be described as available until it genuinely is.
 *
 * Availability:
 *   launch       Coordinated by the concierge team from the founding launch,
 *                through providers chosen per request.
 *   partners     Arranged only through licensed or specialist partners, as each
 *                agreement is confirmed. Biluxr does not operate these services.
 *   preparation  Being built into the platform now; not yet offered.
 *   planned      On the roadmap; not yet offered.
 *
 * A unit test enforces that regulated services are never marked `launch`.
 */

export type Availability = "launch" | "partners" | "preparation" | "planned";

export const AVAILABILITY: Record<
  Availability,
  { label: string; tone: "positive" | "active" | "neutral" | "muted" }
> = {
  launch: { label: "From the founding launch", tone: "positive" },
  partners: { label: "Through licensed partners", tone: "active" },
  preparation: { label: "In preparation", tone: "neutral" },
  planned: { label: "Planned", tone: "muted" },
};

export interface Capability {
  name: string;
  detail: string;
  availability: Availability;
  /** Requires licensing, certification or specialist diligence to provide. */
  regulated?: boolean;
}

export interface Pillar {
  slug: string;
  name: string;
  line: string;
  essay: string;
  image?: { src: string; alt: string; position?: string };
  capabilities: Capability[];
  note?: string;
}

export const PILLARS: Pillar[] = [
  {
    slug: "aviation",
    name: "Aviation",
    line: "Departures that begin when you arrive.",
    essay:
      "Charter or first class, one leg or eleven. We hold the aircraft preferences, the seat you like, the airports you avoid, and the car waiting at the other end.",
    image: {
      src: "/images/window.jpg",
      alt: "An aircraft wing above cloud, seen from a window seat at dawn.",
      position: "50% 50%",
    },
    capabilities: [
      {
        name: "Private charter sourcing",
        detail:
          "Quotes from licensed operators and brokers, compared on safety record, aircraft and value.",
        availability: "partners",
        regulated: true,
      },
      {
        name: "Premium commercial travel",
        detail: "First and business class, seat selection, lounges and fast track where offered.",
        availability: "launch",
      },
      {
        name: "Complex multi-leg itineraries",
        detail: "Connections, time zones and changes held together in one journey.",
        availability: "launch",
      },
      {
        name: "Ground coordination",
        detail: "Cars, meet-and-greet and transfers matched to every arrival and departure.",
        availability: "launch",
      },
      {
        name: "Aircraft preference management",
        detail: "Cabin size, catering, pets and crew notes remembered for every charter request.",
        availability: "preparation",
      },
      {
        name: "Arrival and departure logistics",
        detail: "Luggage, customs timing, FBO coordination and the details between.",
        availability: "partners",
        regulated: true,
      },
    ],
    note: "Biluxr does not operate aircraft. Charter flights are operated by licensed carriers; we source, compare and coordinate on your behalf.",
  },
  {
    slug: "residences",
    name: "Residences",
    line: "The house is ready before you think to ask.",
    essay:
      "Exceptional hotels, private villas and seasonal homes — chosen for how you live in them, prepared for your arrival, and looked after while you are away.",
    image: {
      src: "/images/suite.jpg",
      alt: "A quiet hotel suite at first light, linen curtains moving over a city view.",
      position: "62% 50%",
    },
    capabilities: [
      {
        name: "Exceptional hotels",
        detail: "The right room in the right house, with your preferences sent ahead.",
        availability: "launch",
      },
      {
        name: "Private villas",
        detail: "Vetted villas through management companies we know by name.",
        availability: "partners",
      },
      {
        name: "Extended and seasonal stays",
        detail: "Weeks or a season, with the household arrangements that make it home.",
        availability: "partners",
      },
      {
        name: "Arrival preparation",
        detail: "Groceries, flowers, climate, cots and the things you always ask for.",
        availability: "launch",
      },
      {
        name: "Household coordination",
        detail: "Staff, services and maintenance coordinated across residences.",
        availability: "planned",
      },
    ],
  },
  {
    slug: "yachts",
    name: "Yachts",
    line: "A day on the water, or a fortnight.",
    essay:
      "From an afternoon off the coast to a multi-day itinerary between islands, chartered through brokers and crews whose standards we have checked.",
    capabilities: [
      {
        name: "Private yacht sourcing",
        detail:
          "Charter yachts sourced through licensed brokers, compared on crew, vessel and terms.",
        availability: "partners",
        regulated: true,
      },
      {
        name: "Day experiences",
        detail: "Half and full days, with tenders, toys and lunch arranged.",
        availability: "partners",
        regulated: true,
      },
      {
        name: "Multi-day itineraries",
        detail: "Routes, berths and shore arrangements planned around weather and wishes.",
        availability: "planned",
        regulated: true,
      },
      {
        name: "Provisioning and transfers",
        detail: "Preference sheets, provisioning and transport to and from the berth.",
        availability: "partners",
      },
    ],
    note: "Biluxr does not own or operate vessels. Charters are contracted with licensed owners, brokers and crews.",
  },
  {
    slug: "experiences",
    name: "Experiences",
    line: "The evening itself, not just the reservation.",
    essay:
      "Tables, previews, performances, matches and celebrations — sourced individually, never from a list, and arranged so the details disappear.",
    image: {
      src: "/images/table.jpg",
      alt: "A hand placing a handwritten name card beside a candle on a linen tablecloth.",
      position: "50% 40%",
    },
    capabilities: [
      {
        name: "Private dining",
        detail: "Tables, private rooms and chefs at home.",
        availability: "launch",
      },
      {
        name: "Cultural events",
        detail: "Openings, previews, performances and the seats worth having.",
        availability: "launch",
      },
      {
        name: "Sporting events",
        detail: "Tickets and hospitality at the events that matter to you.",
        availability: "launch",
      },
      {
        name: "Fashion",
        detail: "Appointments, previews and personal shopping.",
        availability: "launch",
      },
      {
        name: "Celebrations",
        detail: "Birthdays, anniversaries and gatherings, planned end to end.",
        availability: "launch",
      },
      {
        name: "Individually sourced experiences",
        detail: "The thing you have always wanted to do, found and arranged.",
        availability: "launch",
      },
    ],
  },
  {
    slug: "mobility",
    name: "Mobility",
    line: "The car is there. It always is.",
    essay:
      "Chauffeurs and vehicles in every city on your itinerary, timed to flights and dinners, with the driver's details in your hand before you need them.",
    capabilities: [
      {
        name: "Chauffeurs",
        detail: "Licensed chauffeur companies, booked by the hour, the day or the journey.",
        availability: "launch",
        regulated: false,
      },
      {
        name: "Airport transfers",
        detail: "Matched to live flight times.",
        availability: "launch",
      },
      {
        name: "Multi-city transportation",
        detail: "One standard across every city on a journey.",
        availability: "launch",
      },
      {
        name: "Vehicle sourcing",
        detail: "Rentals and short-term vehicles of a specific make or specification.",
        availability: "partners",
      },
      {
        name: "Specialised and secure transport",
        detail: "Armoured, protective or specialist transport through vetted, licensed providers.",
        availability: "planned",
        regulated: true,
      },
    ],
  },
  {
    slug: "personal",
    name: "Personal management",
    line: "The details that quietly consume a week.",
    essay:
      "Gifts that are never generic, the reservation on the right date, the thing that needs finding. Your preferences and important occasions, remembered, and acted on when it matters.",
    capabilities: [
      {
        name: "Gifting",
        detail: "Thoughtful, on time, and never generic.",
        availability: "launch",
      },
      {
        name: "Personal sourcing",
        detail: "Hard-to-find objects, found and delivered.",
        availability: "launch",
      },
      {
        name: "Reservations",
        detail: "Restaurants, appointments, services.",
        availability: "launch",
      },
      {
        name: "Important occasions",
        detail: "Birthdays and anniversaries remembered, with a suggestion in good time.",
        availability: "preparation",
      },
      {
        name: "Preference management",
        detail: "What you like, said once, visible and editable by you.",
        availability: "launch",
      },
      {
        name: "Personal administration",
        detail: "Renewals, appointments and the paperwork around a complicated life.",
        availability: "planned",
      },
    ],
  },
];

export function pillarsBySlug(...slugs: string[]): Pillar[] {
  return slugs.map((s) => PILLARS.find((p) => p.slug === s)).filter((p): p is Pillar => !!p);
}

export const PRIVATE_CAPABILITIES: Capability[] = [
  {
    name: "A dedicated relationship team",
    detail: "A lead, a deputy and specialists who know the household, not only the member.",
    availability: "planned",
  },
  {
    name: "Household members",
    detail: "Partners and family with their own access, preferences and requests.",
    availability: "preparation",
  },
  {
    name: "Authorized delegates and assistants",
    detail:
      "Executive assistants and house managers who can request and approve within limits you set.",
    availability: "preparation",
  },
  {
    name: "Multi-residence coordination",
    detail: "Openings, closings, staff and arrivals across homes in several countries.",
    availability: "planned",
  },
  {
    name: "Complex family travel",
    detail: "Several travellers, several itineraries, one plan.",
    availability: "launch",
  },
  {
    name: "Important dates and recurring requirements",
    detail: "The annual rhythm of a household, anticipated rather than requested.",
    availability: "preparation",
  },
  {
    name: "Confidential documentation",
    detail: "Documents held only where an arrangement requires them, under strict controls.",
    availability: "planned",
  },
  {
    name: "Private office reporting",
    detail: "A clear record of what was arranged, by whom, and at what cost.",
    availability: "planned",
  },
];
