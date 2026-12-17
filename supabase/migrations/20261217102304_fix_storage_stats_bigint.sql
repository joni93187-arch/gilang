CREATE OR REPLACE FUNCTION public.admin_storage_stats()
 RETURNS TABLE(total_files bigint, total_bytes bigint, unused_files bigint, trash_files bigint)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
begin
  if not private.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
  select
    (select count(*) from storage.objects o where o.bucket_id = 'portfolio'),
    (select coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint from storage.objects o where o.bucket_id = 'portfolio'),
    (select count(*) from public.media_assets m
       where m.deleted_at is null
         and not exists (select 1 from public.profiles p where p.photo_media_id = m.id)
         and not exists (select 1 from public.site_settings s
                         where m.id in (s.logo_media_id, s.favicon_media_id, s.cv_pdf_media_id))
         and not exists (select 1 from public.clinical_cases c
                         where m.id in (c.cover_media_id, c.before_media_id, c.after_media_id))
         and not exists (select 1 from public.case_media cm where cm.media_id = m.id)),
    (select count(*) from public.media_assets m where m.deleted_at is not null);
end $function$
;

