# External symbol candidates

Put an SVG here, add an entry to `manifest.json`, and it appears in the
studio (`/studio/identity#candidates`) beside the three finalists. Use this
for candidates drawn with Claude Fable or by an outside designer.

```json
{
  "candidates": [
    {
      "file": "implied-b-fable-01.svg",
      "name": "Implied B, tighter spine",
      "source": "Claude Fable session, 2026-12-10",
      "submittedBy": "Founder",
      "submittedOn": "2026-12-10",
      "basedOn": "implied-b",
      "rationale": "Why this candidate is worth comparing."
    }
  ]
}
```

Rules:

- One colour, `currentColor` or black, drawn on a square viewBox (48 × 48
  matches the studio grid).
- Lower-case file names ending in `.svg`, at most 200 KB.
- The studio shows the file as an image, so scripts inside it never run.
- Showing a candidate here approves nothing. Record a decision in
  `docs/BRAND-IDENTITY.md`. Similarity checks are not trademark clearance.
