-- Function to verify meeting passcode securely on the server
-- This prevents the need to expose the actual passcode to the client in the security_settings

create or replace function verify_meeting_passcode(meeting_id_input uuid, passcode_input text)
returns boolean
language plpgsql
security definer -- Runs with privileges of the creator (postgres) to read meetings table even if RLS restricts it (though meetings are usually public/readable)
as $$
declare
  stored_settings jsonb;
  stored_passcode text;
begin
  -- Get the security settings for the meeting
  select security_settings into stored_settings
  from meetings
  where id = meeting_id_input;

  -- If meeting not found, return false (or true? false is safer)
  if not found then
    return false;
  end if;

  -- Extract passcode
  stored_passcode := stored_settings->>'passcode';

  -- If no passcode is set on the meeting, access is granted
  if stored_passcode is null or trim(stored_passcode) = '' then
    return true;
  end if;

  -- If passcode is set, input must match (case-insensitive comparison)
  -- We assume passcodes are stored as strings. 
  -- Web implementation standardizes on uppercase, so we compare uppercase.
  return upper(trim(stored_passcode)) = upper(trim(passcode_input));
end;
$$;
