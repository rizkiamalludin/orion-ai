-- Explicit Data API grants for new Supabase projects, plus FK indexes.
revoke all on table public.profiles, public.conversations, public.messages,
  public.user_settings, public.model_configs, public.usage_logs,
  public.user_memories from anon, authenticated;

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.conversations to authenticated;
grant select, insert, update, delete on table public.messages to authenticated;
grant select, insert, update, delete on table public.user_settings to authenticated;
grant select, insert, update, delete on table public.model_configs to authenticated;
grant select, insert on table public.usage_logs to authenticated;
grant select, insert, update, delete on table public.user_memories to authenticated;

create index if not exists model_configs_user_id_idx on public.model_configs(user_id);
create index if not exists usage_logs_conversation_id_idx on public.usage_logs(conversation_id);
