-- Create chat-files bucket with RLS policies
-- This migration ensures that only conversation participants can access shared media files

-- Create the chat-files bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('chat-files', 'chat-files', false)
ON CONFLICT (id) DO NOTHING;

-- Add file_path column to messages table to store the storage path
ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_path TEXT;

-- Enable RLS on storage.objects (should already be enabled)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Chat participants can upload files" ON storage.objects;
DROP POLICY IF EXISTS "Chat participants can view files" ON storage.objects;
DROP POLICY IF EXISTS "Chat participants can update files" ON storage.objects;
DROP POLICY IF EXISTS "Chat participants can delete files" ON storage.objects;

-- Policy: Allow conversation participants to upload files
-- File path format: chat-media/{conversation_id}/{timestamp}.{extension}
CREATE POLICY "Chat participants can upload files" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'chat-files' AND 
  auth.uid() IS NOT NULL AND
  -- Extract conversation_id from the file path (chat-media/{conversation_id}/filename)
  (name ~ '^chat-media/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/.*$') AND
  -- Check if user is participant in the conversation
  (split_part(name, '/', 2))::uuid IN (
    SELECT cp.conversation_id 
    FROM conversation_participants cp
    WHERE cp.user_id = auth.uid()
  )
);

-- Policy: Allow conversation participants to view files
CREATE POLICY "Chat participants can view files" 
ON storage.objects FOR SELECT 
USING (
  bucket_id = 'chat-files' AND 
  auth.uid() IS NOT NULL AND
  -- Extract conversation_id from the file path
  (name ~ '^chat-media/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/.*$') AND
  -- Check if user is participant in the conversation
  (split_part(name, '/', 2))::uuid IN (
    SELECT cp.conversation_id 
    FROM conversation_participants cp
    WHERE cp.user_id = auth.uid()
  )
);

-- Policy: Allow conversation participants to update files (metadata only)
CREATE POLICY "Chat participants can update files" 
ON storage.objects FOR UPDATE 
USING (
  bucket_id = 'chat-files' AND 
  auth.uid() IS NOT NULL AND
  -- Extract conversation_id from the file path
  (name ~ '^chat-media/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/.*$') AND
  -- Check if user is participant in the conversation
  (split_part(name, '/', 2))::uuid IN (
    SELECT cp.conversation_id 
    FROM conversation_participants cp
    WHERE cp.user_id = auth.uid()
  )
);

-- Policy: Allow only the file uploader or conversation participants to delete files
CREATE POLICY "Chat participants can delete files" 
ON storage.objects FOR DELETE 
USING (
  bucket_id = 'chat-files' AND 
  auth.uid() IS NOT NULL AND
  -- Extract conversation_id from the file path
  (name ~ '^chat-media/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/.*$') AND
  (
    -- Either the user who uploaded the file (owner)
    owner = auth.uid() OR
    -- Or any participant in the conversation (for moderation purposes)
    (split_part(name, '/', 2))::uuid IN (
      SELECT cp.conversation_id 
      FROM conversation_participants cp
      WHERE cp.user_id = auth.uid()
    )
  )
);

-- Create a function to help with file path validation and conversation access
CREATE OR REPLACE FUNCTION is_conversation_participant(conversation_id uuid, user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM conversation_participants 
    WHERE conversation_id = $1 AND user_id = $2
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to extract conversation ID from file path
CREATE OR REPLACE FUNCTION extract_conversation_id_from_path(file_path text)
RETURNS uuid AS $$
BEGIN
  -- Extract conversation_id from path like 'chat-media/{conversation_id}/filename'
  IF file_path ~ '^chat-media/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/.*$' THEN
    RETURN (split_part(file_path, '/', 2))::uuid;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON POLICY "Chat participants can upload files" ON storage.objects IS 
'Allows conversation participants to upload media files to their conversations';

COMMENT ON POLICY "Chat participants can view files" ON storage.objects IS 
'Allows conversation participants to view media files shared in their conversations';

COMMENT ON POLICY "Chat participants can update files" ON storage.objects IS 
'Allows conversation participants to update metadata of files in their conversations';

COMMENT ON POLICY "Chat participants can delete files" ON storage.objects IS 
'Allows file owners or conversation participants to delete files from conversations';

COMMENT ON FUNCTION is_conversation_participant(uuid, uuid) IS 
'Helper function to check if a user is a participant in a conversation';

COMMENT ON FUNCTION extract_conversation_id_from_path(text) IS 
'Helper function to extract conversation ID from file path';

-- Add RLS policies for enhanced chat features tables (from migration 053)

-- Enable RLS on enhanced tables
ALTER TABLE message_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE typing_indicators ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view message status in their conversations" ON message_status;
DROP POLICY IF EXISTS "Users can update message status in their conversations" ON message_status;
DROP POLICY IF EXISTS "Users can view typing indicators in their conversations" ON typing_indicators;
DROP POLICY IF EXISTS "Users can manage their own typing indicators" ON typing_indicators;

-- Message status policies: Users can see status for messages in their conversations
CREATE POLICY "Users can view message status in their conversations" ON message_status
  FOR SELECT USING (
    message_id IN (
      SELECT m.id 
      FROM messages m
      JOIN conversation_participants cp ON m.conversation_id = cp.conversation_id
      WHERE cp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update message status in their conversations" ON message_status
  FOR ALL USING (
    user_id = auth.uid() AND
    message_id IN (
      SELECT m.id 
      FROM messages m
      JOIN conversation_participants cp ON m.conversation_id = cp.conversation_id
      WHERE cp.user_id = auth.uid()
    )
  );

-- Typing indicators policies: Users can see and manage typing in their conversations
CREATE POLICY "Users can view typing indicators in their conversations" ON typing_indicators
  FOR SELECT USING (
    conversation_id IN (
      SELECT cp.conversation_id 
      FROM conversation_participants cp
      WHERE cp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage their own typing indicators" ON typing_indicators
  FOR ALL USING (
    user_id = auth.uid() AND
    conversation_id IN (
      SELECT cp.conversation_id 
      FROM conversation_participants cp
      WHERE cp.user_id = auth.uid()
    )
  );