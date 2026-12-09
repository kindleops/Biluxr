# Brand identity — symbol exploration

Status: **exploration, decision pending.** Production continues to use the
provisional circle-B mark (`BiluxrMark`) until a decision is recorded below.

Review it in the studio (staff only, never in production): `/studio/identity`,
`/studio/instrument`, `/studio/card`. Every concept is implemented as a real SVG
in `src/components/brand/concepts.tsx`, on one 48-unit grid, in one colour.

## Why change the mark

The circle-B is a letter in a ring — the most common construction in luxury
and fintech identities. It does not stand alone, does not survive the
16-pixel test with distinction, and says nothing about what Biluxr does.

## The twelve concepts

| #   | Concept    | Territory                            | Idea                                                                       | Studio score |
| --- | ---------- | ------------------------------------ | -------------------------------------------------------------------------- | ------------ |
| 01  | Opening    | Abstract representation of access    | The architect's notation for a door: walls, a leaf, the arc it sweeps.     | 4.4          |
| 02  | Keystone   | Architectural geometry               | The stone at the crown of an arch that holds every other in place.         | 4.5          |
| 03  | Enfilade   | Architectural geometry               | Doorways in a line, each opening onto the next.                            | 3.2          |
| 04  | Ajar       | Negative-space composition           | A dark monolith with a sliver of light: a door left ajar.                  | 3.5          |
| 05  | Implied B  | Proprietary monogram, negative space | Two bowls of a B with no stem; the spine is the space between.             | 4.4          |
| 06  | Chamfer    | Precision-machined geometry          | A B cut from one block, curves replaced by 45° chamfers.                   | 4.0          |
| 07  | Link       | Interlocking forms                   | Two squares passing through one another.                                   | 2.9          |
| 08  | Tangent    | Convergence                          | A small world inside a larger one, touching at one point.                  | 3.2          |
| 09  | Confluence | Convergence                          | Two paths that bend together and continue as one.                          | 2.6          |
| 10  | Offset     | Original symbolic language           | A whole split at the horizon, the upper half moved a measured step.        | 3.5          |
| 11  | Fold       | Original symbolic language           | A sheet with one corner turned in — correspondence, attention.             | 3.1          |
| 12  | Tessera    | Interlocking forms, modular          | Four tiles, one shaped differently: standard, except what is made for you. | 3.5          |

Scores are the average of eleven criteria (originality, recognizability,
visual authority, silhouette, small-size legibility, one-colour reproduction,
engraving, embossing, app icon, compatibility with the wordmark, long-term
flexibility). They are a design assessment to structure the discussion, not
research.

## Finalists

Shown on obsidian, warm ivory, a titanium card, app icons, website
navigation, stationery, luggage hardware, architectural signage and favicons.

- **Opening (finalist; the studio's earlier lead, not approved).** The only concept that says what Biluxr does —
  the door opens — and it gives The Instrument a native motion: the leaf sweeps
  its arc as a request moves. Unclaimed in the category as far as preliminary
  searching shows. Needs a heavier small-size cut below 20 px.
- **Keystone (finalist).** The most monumental silhouette and the best at
  favicon size and in blind emboss. Arches are common in hospitality; the
  keystone detail must stay crisp.
- **Implied B (finalist).** The strongest monogram route — a B that is not a
  letter in a circle. Narrow; needs generous clear space and exact proportions.
  Four variations (as drawn, equal bowls, wider spine, open counters) are in
  the studio for comparison.

## Brand lock (Phase IV)

No redesign. The three finalists stay open and none is approved
automatically, Opening included. External candidates, for example ones drawn
with Claude Fable, go into `design/candidates/` (see its README) and appear
in the studio beside the finalists. The provisional mark stays in production
until the decision below is recorded.

## Preliminary similarity notes

Searched 2026-12-08 with a general web search. **This is not trademark
clearance** and must not be treated as such; a qualified trademark search in
each filing jurisdiction is required before adoption.

- No luxury identity using the architectural door-swing notation was found.
  Generic "door arch" marks exist on stock-logo marketplaces
  ([BrandCrowd example](https://www.brandcrowd.com/maker/logo/hotel-door-arch-1330108/details)).
- Arch forms appear across hospitality: The Luxury Collection sets its wordmark
  in an arch ([description](https://whatthelogo.com/logo/the-luxury-collection/160541));
  no keystone-specific luxury mark was found
  ([survey of hotel marks](https://inkbotdesign.com/hotel-logos/)).
- Stacked half-discs (Implied B) appear in unrelated identities; proportions
  would need review against registers.
- The name "Biluxr" returned no existing brand; closest results were
  "BiliLux" (a Dräger medical device) and "LUXr" (a defunct startup).

## Decision procedure

1. Review the finalists in the studio at true size, on the physical-surface
   plates and in motion (`/studio/instrument`).
2. Commission a trademark search for the chosen concept (classes 35, 39, 41,
   43, 45 at minimum; US, EU, UK, UAE, Switzerland, Monaco/France).
3. Record the decision here with date and reviewers.
4. Only then replace `BiluxrMark`, `src/app/icon.svg`, the OG image and the
   card face. The Instrument already derives from Opening; if another concept
   is chosen, its geometry would need revisiting.

## Decision

_Pending._
