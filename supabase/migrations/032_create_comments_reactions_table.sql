-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    parent_comment_id uuid REFERENCES comments(id) ON DELETE CASCADE,
    content text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create post_reactions table
CREATE TABLE IF NOT EXISTS post_reactions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    reaction_type text DEFAULT 'like' CHECK (reaction_type IN ('like', 'love', 'celebrate', 'support', 'insightful', 'funny')),
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL,
    UNIQUE(post_id, user_id) -- One reaction per user per post
);

-- Create comment_likes table
CREATE TABLE IF NOT EXISTS comment_likes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    comment_id uuid REFERENCES comments(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    UNIQUE(comment_id, user_id) -- One like per user per comment
);

-- Create post_views table for analytics
CREATE TABLE IF NOT EXISTS post_views (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    viewed_at timestamptz DEFAULT now() NOT NULL,
    ip_address inet,
    user_agent text
);

-- Create reposts table
CREATE TABLE IF NOT EXISTS reposts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    original_post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    comment text, -- Optional comment when reposting
    created_at timestamptz DEFAULT now() NOT NULL,
    UNIQUE(original_post_id, user_id) -- One repost per user per post
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS comments_post_id_idx ON comments(post_id);
CREATE INDEX IF NOT EXISTS comments_user_id_idx ON comments(user_id);
CREATE INDEX IF NOT EXISTS comments_parent_comment_id_idx ON comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS comments_created_at_idx ON comments(created_at DESC);

CREATE INDEX IF NOT EXISTS post_reactions_post_id_idx ON post_reactions(post_id);
CREATE INDEX IF NOT EXISTS post_reactions_user_id_idx ON post_reactions(user_id);
CREATE INDEX IF NOT EXISTS post_reactions_reaction_type_idx ON post_reactions(reaction_type);

CREATE INDEX IF NOT EXISTS comment_likes_comment_id_idx ON comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS comment_likes_user_id_idx ON comment_likes(user_id);

CREATE INDEX IF NOT EXISTS post_views_post_id_idx ON post_views(post_id);
CREATE INDEX IF NOT EXISTS post_views_user_id_idx ON post_views(user_id);
CREATE INDEX IF NOT EXISTS post_views_viewed_at_idx ON post_views(viewed_at DESC);

CREATE INDEX IF NOT EXISTS reposts_original_post_id_idx ON reposts(original_post_id);
CREATE INDEX IF NOT EXISTS reposts_user_id_idx ON reposts(user_id);
CREATE INDEX IF NOT EXISTS reposts_created_at_idx ON reposts(created_at DESC);

-- Enable Row Level Security
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comment_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE reposts ENABLE ROW LEVEL SECURITY;

-- Comments policies
CREATE POLICY "Users can create comments" ON comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments" ON comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments" ON comments
    FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Comments are viewable if their post is viewable" ON comments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id = comments.post_id AND (
                p.visibility = 'public' OR 
                auth.uid() = p.user_id OR
                (p.visibility = 'connections' AND EXISTS (
                    SELECT 1 FROM connections 
                    WHERE (sender_id = auth.uid() AND receiver_id = p.user_id AND status = 'accepted') OR
                          (receiver_id = auth.uid() AND sender_id = p.user_id AND status = 'accepted')
                ))
            )
        )
    );

-- Post reactions policies
CREATE POLICY "Users can manage their own reactions" ON post_reactions
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Reactions are viewable if their post is viewable" ON post_reactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id = post_reactions.post_id AND (
                p.visibility = 'public' OR 
                auth.uid() = p.user_id OR
                (p.visibility = 'connections' AND EXISTS (
                    SELECT 1 FROM connections 
                    WHERE (sender_id = auth.uid() AND receiver_id = p.user_id AND status = 'accepted') OR
                          (receiver_id = auth.uid() AND sender_id = p.user_id AND status = 'accepted')
                ))
            )
        )
    );

-- Comment likes policies
CREATE POLICY "Users can manage their own comment likes" ON comment_likes
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Comment likes are viewable if their comment is viewable" ON comment_likes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM comments c, posts p 
            WHERE c.id = comment_likes.comment_id AND p.id = c.post_id AND (
                p.visibility = 'public' OR 
                auth.uid() = p.user_id OR
                (p.visibility = 'connections' AND EXISTS (
                    SELECT 1 FROM connections 
                    WHERE (sender_id = auth.uid() AND receiver_id = p.user_id AND status = 'accepted') OR
                          (receiver_id = auth.uid() AND sender_id = p.user_id AND status = 'accepted')
                ))
            )
        )
    );

-- Post views policies (more permissive for analytics)
CREATE POLICY "Anyone can create post views" ON post_views
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Post views are viewable by post owners and admins" ON post_views
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id = post_views.post_id AND auth.uid() = p.user_id
        )
    );

-- Reposts policies
CREATE POLICY "Users can manage their own reposts" ON reposts
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Reposts are viewable if their original post is viewable" ON reposts
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id = reposts.original_post_id AND (
                p.visibility = 'public' OR 
                auth.uid() = p.user_id OR
                (p.visibility = 'connections' AND EXISTS (
                    SELECT 1 FROM connections 
                    WHERE (sender_id = auth.uid() AND receiver_id = p.user_id AND status = 'accepted') OR
                          (receiver_id = auth.uid() AND sender_id = p.user_id AND status = 'accepted')
                ))
            )
        )
    );

-- Add triggers for updated_at
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_post_reactions_updated_at BEFORE UPDATE ON post_reactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
