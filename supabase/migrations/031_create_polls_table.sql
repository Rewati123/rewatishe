-- Create polls table
CREATE TABLE IF NOT EXISTS polls (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
    question text NOT NULL,
    duration text DEFAULT '1day' CHECK (duration IN ('1day', '3days', '1week', '2weeks')),
    is_active boolean DEFAULT true,
    expires_at timestamptz NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create poll_options table
CREATE TABLE IF NOT EXISTS poll_options (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    poll_id uuid REFERENCES polls(id) ON DELETE CASCADE NOT NULL,
    option_text text NOT NULL,
    position integer NOT NULL,
    vote_count integer DEFAULT 0 NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL
);

-- Create poll_votes table
CREATE TABLE IF NOT EXISTS poll_votes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    poll_id uuid REFERENCES polls(id) ON DELETE CASCADE NOT NULL,
    option_id uuid REFERENCES poll_options(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    UNIQUE(poll_id, user_id) -- One vote per user per poll
);

-- Add indexes
CREATE INDEX IF NOT EXISTS polls_post_id_idx ON polls(post_id);
CREATE INDEX IF NOT EXISTS polls_expires_at_idx ON polls(expires_at);
CREATE INDEX IF NOT EXISTS poll_options_poll_id_idx ON poll_options(poll_id);
CREATE INDEX IF NOT EXISTS poll_options_position_idx ON poll_options(position);
CREATE INDEX IF NOT EXISTS poll_votes_poll_id_idx ON poll_votes(poll_id);
CREATE INDEX IF NOT EXISTS poll_votes_user_id_idx ON poll_votes(user_id);
CREATE INDEX IF NOT EXISTS poll_votes_option_id_idx ON poll_votes(option_id);

-- Enable Row Level Security
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;

-- Polls policies (follow the post visibility)
CREATE POLICY "Polls are viewable if their post is viewable" ON polls
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id = polls.post_id AND (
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

-- Poll options policies
CREATE POLICY "Poll options are viewable if their poll is viewable" ON poll_options
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM polls po, posts p 
            WHERE po.id = poll_options.poll_id AND p.id = po.post_id AND (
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

-- Poll votes policies
CREATE POLICY "Users can view poll votes" ON poll_votes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM polls po, posts p 
            WHERE po.id = poll_votes.poll_id AND p.id = po.post_id AND (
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

CREATE POLICY "Users can vote in polls" ON poll_votes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own votes" ON poll_votes
    FOR DELETE USING (auth.uid() = user_id);

-- Function to increment poll option votes
CREATE OR REPLACE FUNCTION increment_poll_option_votes(option_id uuid)
RETURNS void AS $$
BEGIN
    UPDATE poll_options 
    SET vote_count = vote_count + 1 
    WHERE id = option_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create post with poll
CREATE OR REPLACE FUNCTION create_post_with_poll(
    user_id uuid,
    content text,
    question text,
    options text[],
    duration text DEFAULT '1day'
)
RETURNS posts AS $$
DECLARE
    new_post posts;
    new_poll polls;
    expires_at timestamptz;
    option_text text;
    option_position integer := 1;
BEGIN
    -- Calculate expiration time
    CASE duration
        WHEN '1day' THEN expires_at := now() + interval '1 day';
        WHEN '3days' THEN expires_at := now() + interval '3 days';
        WHEN '1week' THEN expires_at := now() + interval '1 week';
        WHEN '2weeks' THEN expires_at := now() + interval '2 weeks';
        ELSE expires_at := now() + interval '1 day';
    END CASE;

    -- Create post
    INSERT INTO posts (user_id, content, post_type)
    VALUES (user_id, content, 'poll')
    RETURNING * INTO new_post;

    -- Create poll
    INSERT INTO polls (post_id, question, duration, expires_at)
    VALUES (new_post.id, question, duration, expires_at)
    RETURNING * INTO new_poll;

    -- Create poll options
    FOREACH option_text IN ARRAY options
    LOOP
        INSERT INTO poll_options (poll_id, option_text, position)
        VALUES (new_poll.id, option_text, option_position);
        option_position := option_position + 1;
    END LOOP;

    RETURN new_post;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add triggers for updated_at
CREATE TRIGGER update_polls_updated_at BEFORE UPDATE ON polls
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
