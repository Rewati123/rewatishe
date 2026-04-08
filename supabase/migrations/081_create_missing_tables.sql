-- Create missing tables to fix 400 errors

-- Profile views table
CREATE TABLE IF NOT EXISTS public.profile_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  viewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Skills table
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  skill_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Education table
CREATE TABLE IF NOT EXISTS public.education (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  institution VARCHAR(200) NOT NULL,
  degree VARCHAR(100),
  field_of_study VARCHAR(100),
  start_year INTEGER,
  end_year INTEGER,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Experiences table
CREATE TABLE IF NOT EXISTS public.experiences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  company_name VARCHAR(200) NOT NULL,
  job_title VARCHAR(100) NOT NULL,
  start_date DATE,
  end_date DATE,
  is_current BOOLEAN DEFAULT false,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS on all tables
ALTER TABLE public.profile_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view all profile views" ON public.profile_views FOR SELECT USING (true);
CREATE POLICY "Users can insert profile views" ON public.profile_views FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view all skills" ON public.skills FOR SELECT USING (true);
CREATE POLICY "Users can manage own skills" ON public.skills FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view all education" ON public.education FOR SELECT USING (true);
CREATE POLICY "Users can manage own education" ON public.education FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view all experiences" ON public.experiences FOR SELECT USING (true);
CREATE POLICY "Users can manage own experiences" ON public.experiences FOR ALL USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL ON public.profile_views TO authenticated;
GRANT ALL ON public.skills TO authenticated;
GRANT ALL ON public.education TO authenticated;
GRANT ALL ON public.experiences TO authenticated;

GRANT SELECT ON public.profile_views TO anon;
GRANT SELECT ON public.skills TO anon;
GRANT SELECT ON public.education TO anon;
GRANT SELECT ON public.experiences TO anon;