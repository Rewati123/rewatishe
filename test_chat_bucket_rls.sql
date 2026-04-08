-- Test script to validate chat file bucket RLS policies
-- Run this after applying migration 054

-- Test 1: Verify bucket creation
SELECT 
  id, 
  name, 
  public,
  created_at
FROM storage.buckets 
WHERE id = 'chat-files';

-- Test 2: Verify RLS is enabled on storage.objects
SELECT 
  tablename,
  rowsecurity
FROM pg_tables 
WHERE schemaname = 'storage' 
AND tablename = 'objects';

-- Test 3: Check if policies are created
SELECT 
  policyname,
  tablename,
  permissive,
  cmd,
  qual
FROM pg_policies 
WHERE schemaname = 'storage' 
AND tablename = 'objects'
AND policyname LIKE '%Chat participants%';

-- Test 4: Verify helper functions are created
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN ('is_conversation_participant', 'extract_conversation_id_from_path');

-- Test 5: Check if file_path column was added to messages
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'messages'
AND column_name = 'file_path';

-- Test 6: Verify enhanced chat features RLS
SELECT 
  policyname,
  tablename,
  cmd
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('message_status', 'typing_indicators');

-- Test 7: Test conversation participant function
-- (This would need actual data to test properly)
SELECT is_conversation_participant(
  '00000000-0000-0000-0000-000000000000'::uuid, 
  '00000000-0000-0000-0000-000000000000'::uuid
) AS test_result;

-- Test 8: Test file path extraction function
SELECT extract_conversation_id_from_path('chat-media/550e8400-e29b-41d4-a716-446655440000/1234567890.jpg') AS extracted_id;
SELECT extract_conversation_id_from_path('invalid/path/file.jpg') AS invalid_path_result;