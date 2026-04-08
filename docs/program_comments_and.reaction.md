# Emoji Reactions System - Implementation Guide

## Overview

This guide walks you through implementing the enhanced emoji reactions system for programs and comments in your Supabase database.

---

## 📋 What's Included

- **program_comments** table with nested reply support
- **program_reactions** table supporting unlimited emoji reactions
- **Helper functions** for querying reaction data
- **Database views** for easy data retrieval
- **Row-Level Security (RLS)** policies for data protection
- **Triggers** for automatic reaction count updates

---

## 🚀 Implementation Steps

### Step 1: Run the Complete Schema

1. Open your **Supabase Dashboard**
2. Go to **SQL Editor** → Create a **New Query**
3. Copy the entire schema from the complete updated version
4. Click **Run** or press `Cmd+Enter`

The system will create:

- 2 tables (program_comments, program_reactions)
- 2 functions (get_reaction_counts, get_user_reaction)
- 1 trigger (program_reaction_counts_trigger)
- 2 views (program_comments_with_stats, program_reactions_summary)

### Step 2: Verify Installation

Run these queries to confirm everything was created:

```sql
-- Check tables exist
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name IN ('program_comments', 'program_reactions');

-- Check functions exist
SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public' AND routine_name LIKE 'get_%';

-- Check views exist
SELECT table_name FROM information_schema.views
WHERE table_schema = 'public' AND table_name LIKE 'program_%';
```

---

## 💡 Usage Examples

### Create a Comment

```sql
INSERT INTO public.program_comments (program_id, user_id, comment_text)
VALUES (
  '123e4567-e89b-12d3-a456-426614174000'::uuid,
  '223e4567-e89b-12d3-a456-426614174001'::uuid,
  'This is a great program!'
);
```

### Reply to a Comment

```sql
INSERT INTO public.program_comments (program_id, user_id, parent_id, comment_text)
VALUES (
  '123e4567-e89b-12d3-a456-426614174000'::uuid,
  '223e4567-e89b-12d3-a456-426614174001'::uuid,
  '333e4567-e89b-12d3-a456-426614174002'::uuid,  -- parent comment id
  'Thanks for your feedback!'
);
```

### Add an Emoji Reaction to a Comment

```sql
INSERT INTO public.program_reactions (user_id, context_type, context_id, reaction_type)
VALUES (
  '223e4567-e89b-12d3-a456-426614174001'::uuid,
  'comment',
  '333e4567-e89b-12d3-a456-426614174002'::uuid,
  '❤️'  -- Can be any emoji: 💔, 😂, 😢, 😍, 🔥, 👏, etc.
);
```

### Change a User's Reaction

```sql
UPDATE public.program_reactions
SET reaction_type = '😍'
WHERE user_id = '223e4567-e89b-12d3-a456-426614174001'::uuid
  AND context_type = 'comment'
  AND context_id = '333e4567-e89b-12d3-a456-426614174002'::uuid;
```

### Add Emoji Reaction to a Program

```sql
INSERT INTO public.program_reactions (user_id, context_type, context_id, reaction_type)
VALUES (
  '223e4567-e89b-12d3-a456-426614174001'::uuid,
  'program',
  '123e4567-e89b-12d3-a456-426614174000'::uuid,
  '👏'
);
```

### Get All Reaction Counts for a Comment

```sql
SELECT * FROM get_reaction_counts('comment', '333e4567-e89b-12d3-a456-426614174002'::uuid);
```

**Output:**

```
reaction_type | count
❤️            | 5
😂            | 3
👏            | 2
```

### Get User's Current Reaction

```sql
SELECT get_user_reaction(
  '223e4567-e89b-12d3-a456-426614174001'::uuid,
  'comment',
  '333e4567-e89b-12d3-a456-426614174002'::uuid
);
```

**Output:** `❤️` (or NULL if no reaction)

### Get Comment with All Stats

```sql
SELECT id, comment_text, user_id, created_at, total_reactions, reaction_summary, reply_count
FROM public.program_comments_with_stats
WHERE program_id = '123e4567-e89b-12d3-a456-426614174000'::uuid
AND parent_id IS NULL  -- Top-level comments only
ORDER BY created_at DESC;
```

**Output:**

```json
{
  "id": "333e4567-e89b-12d3-a456-426614174002",
  "comment_text": "Great program!",
  "user_id": "223e4567-e89b-12d3-a456-426614174001",
  "created_at": "2025-01-10T10:30:00+00:00",
  "total_reactions": 10,
  "reaction_summary": {
    "❤️": 5,
    "😂": 3,
    "👏": 2
  },
  "reply_count": 3
}
```

### Get Program with Reactions

```sql
SELECT program_id, total_reactions, reaction_summary
FROM public.program_reactions_summary
WHERE program_id = '123e4567-e89b-12d3-a456-426614174000'::uuid;
```

**Output:**

```json
{
  "program_id": "123e4567-e89b-12d3-a456-426614174000",
  "total_reactions": 25,
  "reaction_summary": {
    "👏": 12,
    "❤️": 8,
    "🔥": 5
  }
}
```

### Delete a Reaction

```sql
DELETE FROM public.program_reactions
WHERE user_id = '223e4567-e89b-12d3-a456-426614174001'::uuid
  AND context_type = 'comment'
  AND context_id = '333e4567-e89b-12d3-a456-426614174002'::uuid;
```

---

## 🎨 Supported Emoji Reactions

You can use any emoji! Here are popular ones:

**Positive:**

- ❤️ Love
- 😍 Amazing
- 👏 Clapping
- 🔥 Fire/Hot
- 💯 Perfect

**Emotional:**

- 😂 Funny/Laughing
- 😢 Sad
- 😮 Surprised
- 🤔 Thinking
- 😡 Angry

**Generic:**

- 👍 Thumbs Up
- 👎 Thumbs Down
- like (text)
- dislike (text)

---

## 🔒 Security Features

### Row-Level Security (RLS)

- ✅ Anyone can view published comments
- ✅ Authenticated users can create comments
- ✅ Users can only edit/delete their own comments
- ✅ Anyone can view reactions
- ✅ Authenticated users can create/edit/delete their own reactions

### Data Protection

- Comments are soft-deleted (not permanently removed)
- Users can only modify their own data
- Foreign keys prevent orphaned records

---

## 📊 Performance Optimizations

### Indexes Created

- `idx_program_comments_program_id` — Fast comment lookup by program
- `idx_program_comments_user_id` — Fast comment lookup by user
- `idx_program_comments_parent_id` — Fast reply lookup by parent
- `idx_program_comments_created_at` — Fast sorting by date
- `idx_program_reactions_context` — Fast reaction lookup
- `idx_program_reactions_user_id` — Fast user reaction lookup
- `idx_program_reactions_reaction_type` — Fast emoji filtering

---

## 🔧 Frontend Integration Examples

### React/JavaScript Example

```javascript
// Add emoji reaction
async function addReaction(userId, contextType, contextId, emoji) {
  const { data, error } = await supabase.from("program_reactions").upsert({
    user_id: userId,
    context_type: contextType,
    context_id: contextId,
    reaction_type: emoji,
  });
  if (error) console.error(error);
  return data;
}

// Get reactions for a comment
async function getReactions(contextType, contextId) {
  const { data, error } = await supabase.rpc("get_reaction_counts", {
    p_context_type: contextType,
    p_context_id: contextId,
  });
  if (error) console.error(error);
  return data;
}

// Get user's reaction
async function getUserReaction(userId, contextType, contextId) {
  const { data, error } = await supabase.rpc("get_user_reaction", {
    p_user_id: userId,
    p_context_type: contextType,
    p_context_id: contextId,
  });
  if (error) console.error(error);
  return data;
}
```

### Get Comments with Stats (Real-time subscription)

```javascript
const { data, error } = await supabase
  .from("program_comments_with_stats")
  .select("*")
  .eq("program_id", programId)
  .is("parent_id", null)
  .order("created_at", { ascending: false })
  .on("*", (payload) => {
    console.log("Comments updated:", payload);
  })
  .subscribe();
```

---

## ⚙️ Database Functions Reference

### `get_reaction_counts(context_type, context_id)`

**Purpose:** Get all reactions with their counts for a specific context

**Parameters:**

- `context_type` (TEXT): 'program' or 'comment'
- `context_id` (UUID): The program or comment ID

**Returns:** Table with columns `reaction_type` (TEXT) and `count` (BIGINT)

---

### `get_user_reaction(user_id, context_type, context_id)`

**Purpose:** Get the current reaction of a specific user

**Parameters:**

- `user_id` (UUID): The user's ID
- `context_type` (TEXT): 'program' or 'comment'
- `context_id` (UUID): The program or comment ID

**Returns:** TEXT (emoji or text, or NULL if no reaction)

---

## 📝 Views Reference

### `program_comments_with_stats`

Provides comments with reaction and reply statistics.

**Columns:**

- All comment columns
- `total_reactions` (BIGINT): Total number of reactions
- `reaction_summary` (JSONB): Object with reaction counts by type
- `reply_count` (BIGINT): Number of replies

---

### `program_reactions_summary`

Provides programs with reaction statistics.

**Columns:**

- `program_id` (UUID)
- `total_reactions` (BIGINT): Total reaction count
- `reaction_summary` (JSONB): Object with reaction counts by type
- `like_count` (BIGINT): Legacy like count

---

## 🐛 Troubleshooting

### Issue: "relation 'program_comments' does not exist"

**Solution:** Run the schema creation script again. Check that all SQL executed without errors.

### Issue: Reactions not updating like_count

**Solution:** The trigger automatically updates `like_count` on the programs table. Make sure the programs table exists and has a `like_count` column.

### Issue: Can't see my reactions

**Solution:** Check RLS policies are enabled and you're logged in as the authenticated user who created the reaction.

### Issue: Emoji reactions showing as unknown characters

**Solution:** Ensure your database connection uses UTF-8 encoding. This is default in Supabase.

---

## 📚 Additional Resources

- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL JSON Documentation](https://www.postgresql.org/docs/current/functions-json.html)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)

---

## ✅ Checklist for Complete Implementation

- [ ] Run the complete schema SQL in Supabase
- [ ] Verify all tables, functions, and views were created
- [ ] Test creating a comment
- [ ] Test adding an emoji reaction
- [ ] Test retrieving reactions with stats
- [ ] Test RLS policies with authenticated user
- [ ] Implement frontend UI with emoji picker
- [ ] Test realtime subscriptions (optional)
- [ ] Deploy to production

---

**Version:** 1.0  
**Last Updated:** January 10, 2025  
**Status:** Production Ready ✅
