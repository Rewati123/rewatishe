create table public.meetings (
  id uuid not null default extensions.uuid_generate_v4 (),
  title text not null,
  description text null,
  host_id uuid not null,
  meeting_code text not null default ''::text,
  scheduled_at timestamp with time zone null,
  started_at timestamp with time zone null,
  ended_at timestamp with time zone null,
  status text not null default 'scheduled'::text,
  is_recurring boolean null default false,
  max_participants integer null default 100,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  room_id text null,
  time_zone text null,
  security_settings jsonb null default '{}'::jsonb,
  meeting_options jsonb null default '{}'::jsonb,
  repeat text null,
  invitees jsonb null default '[]'::jsonb,
  constraint meetings_pkey primary key (id),
  constraint meetings_meeting_code_key unique (meeting_code),
  constraint meetings_room_id_key unique (room_id),
  constraint meetings_host_id_fkey foreign KEY (host_id) references profiles (id) on delete CASCADE,
  constraint meetings_status_check check (
    (
      status = any (
        array['scheduled'::text, 'active'::text, 'ended'::text, 'instant'::text]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_meetings_host_id on public.meetings using btree (host_id) TABLESPACE pg_default;

create index IF not exists idx_meetings_status on public.meetings using btree (status) TABLESPACE pg_default;

create index IF not exists idx_meetings_scheduled_at on public.meetings using btree (scheduled_at) TABLESPACE pg_default;

create trigger meeting_code_trigger BEFORE INSERT on meetings for EACH row
execute FUNCTION set_meeting_code ();

create trigger trigger_notify_upcoming_meeting
after INSERT on meetings for EACH row when (
  new.scheduled_at is not null
  and new.status = 'scheduled'::text
)
execute FUNCTION notify_upcoming_meeting ();

create table public.meeting_rooms (
  id uuid not null default gen_random_uuid (),
  meeting_id uuid not null,
  room_code text not null,
  host_id uuid not null,
  is_active boolean null default false,
  created_at timestamp with time zone null default now(),
  max_participants integer null default 20,
  activated_at timestamp with time zone null,
  ended_at timestamp with time zone null,
  constraint meeting_rooms_pkey primary key (id),
  constraint meeting_rooms_room_code_key unique (room_code),
  constraint meeting_rooms_host_id_fkey foreign KEY (host_id) references auth.users (id),
  constraint meeting_rooms_meeting_id_fkey foreign KEY (meeting_id) references meetings (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_meeting_rooms_meeting_id on public.meeting_rooms using btree (meeting_id) TABLESPACE pg_default;

create index IF not exists idx_meeting_rooms_room_code on public.meeting_rooms using btree (room_code) TABLESPACE pg_default;

create index IF not exists idx_meeting_rooms_is_active on public.meeting_rooms using btree (is_active) TABLESPACE pg_default;


create table public.meeting_participants (
  id uuid not null default extensions.uuid_generate_v4 (),
  meeting_id uuid not null,
  user_id uuid not null,
  joined_at timestamp with time zone null default now(),
  left_at timestamp with time zone null,
  is_muted boolean null default false,
  is_video_off boolean null default false,
  is_host boolean null default false,
  created_at timestamp with time zone null default now(),
  host_id uuid null,
  constraint meeting_participants_pkey primary key (id),
  constraint meeting_participants_meeting_id_user_id_key unique (meeting_id, user_id),
  constraint meeting_participants_meeting_id_fkey foreign KEY (meeting_id) references meetings (id) on delete CASCADE,
  constraint meeting_participants_user_id_fkey foreign KEY (user_id) references profiles (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_meeting_participants_meeting_id on public.meeting_participants using btree (meeting_id) TABLESPACE pg_default;

create index IF not exists idx_meeting_participants_user_id on public.meeting_participants using btree (user_id) TABLESPACE pg_default;


create table public.meeting_chat_messages (
  id uuid not null default gen_random_uuid (),
  meeting_id uuid not null,
  sender_id uuid not null,
  message_text text not null,
  message_type text not null default 'text'::text,
  is_edited boolean null default false,
  is_deleted boolean null default false,
  metadata jsonb null default '{}'::jsonb,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint meeting_chat_messages_pkey primary key (id),
  constraint meeting_chat_messages_sender_id_fkey foreign KEY (sender_id) references auth.users (id) on delete CASCADE,
  constraint meeting_chat_messages_message_text_check check ((length(message_text) >= 1)),
  constraint meeting_chat_messages_message_type_check check (
    (
      message_type = any (
        array[
          'text'::text,
          'system'::text,
          'hand_raise'::text,
          'screen_share'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_meeting_chat_messages_meeting_id on public.meeting_chat_messages using btree (meeting_id) TABLESPACE pg_default;

create index IF not exists idx_meeting_chat_messages_created_at on public.meeting_chat_messages using btree (created_at desc) TABLESPACE pg_default;

create table public.meeting_recordings (
  id uuid not null default gen_random_uuid (),
  meeting_id uuid not null,
  recording_sid text null,
  recording_url text not null,
  duration_seconds integer null,
  file_size_bytes bigint null,
  status text not null default 'processing'::text,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint meeting_recordings_pkey primary key (id),
  constraint meeting_recordings_status_check check (
    (
      status = any (
        array[
          'processing'::text,
          'available'::text,
          'failed'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_meeting_recordings_meeting_id on public.meeting_recordings using btree (meeting_id) TABLESPACE pg_default;

