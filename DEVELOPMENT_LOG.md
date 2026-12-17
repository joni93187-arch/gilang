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

## QA follow-up — 2026-12-17
- Verified GitHub main and admin allowlist. Database transactional QA (rolled back): category CRUD, case create/edit/publish/trash/restore/delete, CV CRUD, metadata trash/restore/delete and referenced-media protection. No QA records remain.
- Fixed actual storage RPC result type (numeric to bigint); verified 0 files/bytes/unused/trash against the real project.
- Serialized concurrent session refresh, required returned rows for writes, validated required/text/JSON/number fields, allowed empty biography, fixed bulk file selection, refreshed signed assets when case opens, avoided duplicate before/after photos and malformed category hash crashes.
- 8 automated tests passed (including mock HTTP session and mutation failure tests). Browser password login, real file upload, interactive mobile and crop still require authenticated UI checks. No production deployment.
