create or replace function private.media_is_referenced(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.profiles where photo_media_id=p_id)
or exists(select 1 from public.site_settings where p_id in (logo_media_id, favicon_media_id,cv_pdf_media_id))
or exists(select 1 from public.clinical_cases where p_id in (cover_media_id,before_media_id,after_media_id))
or exists(select 1 from public.case_media where media_id=p_id);
$$;
create or replace function private.can_delete_portfolio_object(p_path text) returns boolean language sql stable security definer set search_path='' as $$
select private.is_admin() and not exists(select 1 from public.media_assets where path=p_path and (deleted_at is null or private.media_is_referenced(id)));
$$;
revoke all on function private.media_is_referenced(uuid) from public;
revoke all on function private.can_delete_portfolio_object(text) from public;
grant execute on function private.can_delete_portfolio_object(text) to authenticated;
create policy portfolio_delete_restrict on storage.objects as restrictive for delete to authenticated using (bucket_id <> 'portfolio' or private.can_delete_portfolio_object(name));
create or replace function private.guard_media_delete() returns trigger language plpgsql security definer set search_path='' as $$
begin
if private.media_is_referenced(old.id) then raise exception 'Media is referenced'; end if;
if tg_op='DELETE' then
if old.deleted_at is null then raise exception 'Move media to trash first'; end if;
if exists (select 1 from storage.objects where bucket_id=old.bucket and name=old.path) then raise exception 'Delete storage object first'; end if;
return old;
end if;
return new;
end $$;
create trigger media_guard_delete before delete on public.media_assets for each row execute function private.guard_media_delete();
create trigger media_guard_trash before update of deleted_at on public.media_assets for each row when (new.deleted_at is not null) execute function private.guard_media_delete();
revoke all on function private.guard_media_delete() from public;
revoke execute on function public.admin_storage_stats() from public,anon;
grant execute on function public.admin_storage_stats() to authenticated;
update public.profiles set full_name='Gilang Juliansyah Saputra', professional_title='Dokter gigi', biography='' where singleton and full_name='Gilang' and biography='Your professional biography goes here.';
update public.site_settings set site_name='Gilang Juliansyah Saputra — Dental Portfolio', theme='dark',enabled_sections='{"home":true,"cases":true,"cv":true,"contact":false}' where singleton and site_name='Gilang, drg. - Dental Portfolio';

