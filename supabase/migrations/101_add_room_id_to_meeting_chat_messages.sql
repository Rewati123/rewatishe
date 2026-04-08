alter table public.meeting_chat_messages
add column if not exists room_id text null;

update public.meeting_chat_messages m
set room_id = meetings.room_id
from public.meetings
where m.meeting_id = meetings.id
  and meetings.room_id is not null
  and m.room_id is null;

create index if not exists idx_meeting_chat_messages_room_id
on public.meeting_chat_messages using btree (room_id);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'meeting_chat_messages_room_id_fkey'
  ) then
    alter table public.meeting_chat_messages
    add constraint meeting_chat_messages_room_id_fkey
    foreign key (room_id)
    references public.meetings (room_id)
    on delete set null;
  end if;
end
$$;

