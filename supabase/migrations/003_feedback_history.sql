-- L'historique d'un retour devient lisible par tout administrateur ; le reste du journal reste au propriétaire.
create policy feedback_history on public.audit_log for select to authenticated
  using(public.app_role() is not null and entity='feedback');
-- Ancien et nouveau statut, et modification du brouillon (sans son contenu).
create function public.audit_feedback() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.audit_log(actor_id,action,entity,entity_id,changes)
  values(auth.uid(),lower(tg_op),'feedback',old.id::text,
    case when tg_op='UPDATE' then jsonb_strip_nulls(jsonb_build_object(
      'from',case when old.status<>new.status then old.status end,
      'status',case when old.status<>new.status then new.status end,
      'draft',case when old.reply_draft is distinct from new.reply_draft then true end)) end);
  return null;
end $$;
drop trigger a on public.feedback;
create trigger a after update or delete on public.feedback for each row execute function public.audit_feedback();
