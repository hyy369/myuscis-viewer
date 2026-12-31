# Changelog

## 0.5.0 (unreleased)

- Default to English and highlight possible silent updates at least 10 minutes after the last event.

- Show inferred approval only for SA plus a closed record. Add LDA labels and offline decision scenarios.

- Automatically load recognized cases sequentially and reuse the results for details.
- Compare selected cases across 14 fields with a differences-only filter.
- Switch between English and Chinese without reloading case data.

## 0.4.0

- Added sequential refresh for recognized cases, optional automatic loading and a stop on rate limits.
- Added filing age, field inspection, time zones, separate occurrence and recording times, and an inferred update indicator.
- Added a view of loaded Case Status and Case History records.
- Added strict receipt matching, actionable errors and retry controls.
- Moved the installable script to `src/myuscis.user.js`. Its name and namespace remain unchanged.

## 0.3.0

- Initial repository snapshot with inline case controls, event references, JSON search and an offline demo.
