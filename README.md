# Gilang Dental Portfolio

Independent static HTML/CSS/JavaScript portfolio, with Supabase Postgres/Auth/Storage. No AI runtime, paid dependencies, or Zidhan project dependencies.

## Preview
Run `npm test`, then `npm run preview`. Open http://127.0.0.1:4173/ locally. The preview uses the Gilang database. Do not publish until approved. Deploy only the `dist/` directory to a hosting account owned by the client; use a restrictive CSP and HTTPS, and configure permitted auth redirects.

## Admin onboarding
No administrator exists yet. In the client's Supabase Dashboard, create/invite the **confirmed owner email** under Authentication > Users and disable public signups in Auth settings if not needed. Then, using SQL Editor under the client account:
```sql
insert into public.admin_users(user_id,email)
select id,email from auth.users where email = 'CONFIRMED_ADMIN_EMAIL'
on conflict (user_id) do nothing;
```
Never send passwords via chat. Open `admin.html`, sign in. Login does not grant administrator status automatically. Admin can upload photos/PDF, choose media in profile/case/CV forms, create and publish cases after acknowledging anonymization/consent, manage categories, CV, featured order, trash and settings. Keep patient identifying details out of files and text. Uploads are private until explicitly associated with public content. Existing signed URLs may remain usable until their 5-minute expiry after unpublish.

## Database
Target `invaebkjqstflkmiwscu`. Baseline snapshot reconstructs previous migrations for a fresh Supabase project; it must not be replayed in the existing project. Subsequent guard and invoker migrations have already been applied to Gilang. Only a publishable key appears in the client. Supabase RLS is the authorization boundary.

## Maintenance
Use a dedicated client hosting account, configure HTTPS and backups of database/storage before changes, check provider limits and commercial terms in dashboard before selecting plan. Do not add paid services without approval. For local testing without production, use the private loopback preview above.
