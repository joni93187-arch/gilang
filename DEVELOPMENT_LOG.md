# Development log
2026-12-17
- Adapted initial local frontend to actual Gilang database and private storage.
- Content management forms: profile, categories, clinical cases, gallery, featured, CV, media, storage, trash, settings, account.
- Implemented upload compression and content decoding, PDF signature check, publication confirmation, safe file references and actual storage stats.
- RLS test with rollback fixtures: unauthenticated and nonadmin updates blocked; nonadmin draft/media reads returned zero. Security advisor reported zero findings after storage stats switched to invoker.
- Browser live preview: home, category filters, search empty result, CV empty state and admin login screen checked; actual API read verified via all eleven categories.
- npm test: syntax and three unit tests passed.
- Pending: confirmed admin account; actual end-to-end admin login, writes/upload/delete and before-after with real asset test; mobile viewport QA; fuller inline editing beyond name and biography, crop controls, per-file retry/cancel, detailed audit trail, description templates, translation editing convenience, full account recovery/OAuth setup, hosting headers and final SEO/canonical/sitemap depend on deployment domain. Baseline recreation not tested on fresh database.
- Do not deploy production without approval.
