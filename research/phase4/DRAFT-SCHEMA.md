# Outreach draft record (JSON)

Each draft file is a JSON array of objects with exactly these keys:

{
  "queue": "distribution" | "provider" | "referral",
  "rank": 1,
  "source_file": "south-florida-providers.json",   // the existing research file the organization comes from, or "phase4" if new
  "source_id": "four-seasons-surf-club",             // the record's "id" in that file (or a new kebab-case id when source_file is "phase4")
  "organization": "…",
  "category": "…",                                   // e.g. "Luxury hotel", "Part 135 operator", "Real estate brokerage"
  "why_selected": "…",                               // evidence-based, 1–3 sentences
  "decision_maker_role": "…",                        // a role title (e.g. "Director of Sales"); a person's name ONLY if published by the organization as a business contact
  "contact": {
    "email": "…" | null,                             // ONLY a published business address
    "channel": "…",                                  // official contact page / partnership application URL / published phone
    "source_url": "…",                               // where the contact was verified
    "verified_on": "2026-12-09"
  },
  "approach": "…",                                   // how to approach (direct property sales, partner programme application, warm introduction…)
  "subject": "…",
  "body": "…",                                       // individually written, 120–260 words, honest per FACTS.md, ends with signature tokens and opt-out line
  "commercial_objective": "…",
  "proposed_structure": "…",                         // e.g. "8–10% commission on stays booked through our host agency; referral fee for events"
  "proposed_member_benefits": ["…"],
  "negotiation_objectives": ["…"],
  "qualification_questions": ["…"],
  "follow_up_days": [7, 14],
  "relationship_owner": "Founder",
  "evidence": [{ "claim": "…", "source_url": "…" }],
  "risks": "…"                                       // regulatory or commercial caveats; "" if none
}
