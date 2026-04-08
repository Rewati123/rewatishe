-- Create posts table for community feed
CREATE TABLE IF NOT EXISTS posts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    content text NOT NULL,
    image_urls text[],
    video_urls text[],
    media_urls text[],
    link_preview_data jsonb,
    visibility text DEFAULT 'public' CHECK (visibility IN ('public', 'connections', 'private')),
    post_type text DEFAULT 'post' CHECK (post_type IN ('post', 'thought', 'achievement', 'insight', 'question', 'poll', 'repost')),
    allow_comments boolean DEFAULT true,
    allow_reactions boolean DEFAULT true,
    is_pinned boolean DEFAULT false,
    is_deleted boolean DEFAULT false,
    tags text[],
    mentions text[],
    metadata jsonb,
    repost_count integer DEFAULT 0,
    published_at timestamptz DEFAULT now(),
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS posts_user_id_idx ON posts(user_id);
CREATE INDEX IF NOT EXISTS posts_created_at_idx ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS posts_visibility_idx ON posts(visibility);
CREATE INDEX IF NOT EXISTS posts_post_type_idx ON posts(post_type);
CREATE INDEX IF NOT EXISTS posts_published_at_idx ON posts(published_at DESC);
CREATE INDEX IF NOT EXISTS posts_is_deleted_idx ON posts(is_deleted);
CREATE INDEX IF NOT EXISTS posts_is_pinned_idx ON posts(is_pinned);

-- Enable Row Level Security
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can create their own posts" ON posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own posts" ON posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts" ON posts
    FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Public posts are viewable by everyone" ON posts
    FOR SELECT USING (
        visibility = 'public' OR 
        auth.uid() = user_id OR
        (visibility = 'connections' AND EXISTS (
            SELECT 1 FROM connections 
            WHERE (sender_id = auth.uid() AND receiver_id = posts.user_id AND status = 'accepted') OR
                  (receiver_id = auth.uid() AND sender_id = posts.user_id AND status = 'accepted')
        ))
    );

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
