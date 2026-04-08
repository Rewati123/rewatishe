-- Migration: 061_create_support_tables.sql
-- Description: Create support system tables for AI support interactions
-- Dependencies: 002_create_profiles_table.sql

-- Create support interactions table
CREATE TABLE public.support_interactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_type VARCHAR(20) DEFAULT 'customer' CHECK (user_type IN ('customer', 'vendor', 'admin')) NOT NULL,
  query TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  category VARCHAR(50),
  priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  needs_human BOOLEAN DEFAULT false,
  status VARCHAR(20) DEFAULT 'resolved' CHECK (status IN ('pending', 'resolved', 'escalated')) NOT NULL,
  satisfaction_rating INTEGER CHECK (satisfaction_rating >= 1 AND satisfaction_rating <= 5),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create support tickets table for escalated issues
CREATE TABLE public.support_tickets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  interaction_id UUID REFERENCES public.support_interactions(id) ON DELETE SET NULL,
  subject VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(50),
  priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')) NOT NULL,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolution TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  resolved_at TIMESTAMPTZ
);

-- Create support knowledge base table
CREATE TABLE public.support_knowledge_base (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(50) NOT NULL,
  user_type VARCHAR(20) DEFAULT 'customer' CHECK (user_type IN ('customer', 'vendor', 'admin')) NOT NULL,
  tags TEXT[],
  is_active BOOLEAN DEFAULT true,
  view_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_support_interactions_user_id ON public.support_interactions(user_id);
CREATE INDEX idx_support_interactions_user_type ON public.support_interactions(user_type);
CREATE INDEX idx_support_interactions_category ON public.support_interactions(category);
CREATE INDEX idx_support_interactions_created_at ON public.support_interactions(created_at);
CREATE INDEX idx_support_interactions_status ON public.support_interactions(status);

CREATE INDEX idx_support_tickets_user_id ON public.support_tickets(user_id);
CREATE INDEX idx_support_tickets_status ON public.support_tickets(status);
CREATE INDEX idx_support_tickets_priority ON public.support_tickets(priority);
CREATE INDEX idx_support_tickets_created_at ON public.support_tickets(created_at);
CREATE INDEX idx_support_tickets_assigned_to ON public.support_tickets(assigned_to);

CREATE INDEX idx_support_kb_category ON public.support_knowledge_base(category);
CREATE INDEX idx_support_kb_user_type ON public.support_knowledge_base(user_type);
CREATE INDEX idx_support_kb_is_active ON public.support_knowledge_base(is_active);

-- Enable Row Level Security (RLS)
ALTER TABLE public.support_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_knowledge_base ENABLE ROW LEVEL SECURITY;

-- RLS policies for support_interactions
CREATE POLICY "Users can view own support interactions" ON public.support_interactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own support interactions" ON public.support_interactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all support interactions" ON public.support_interactions
  FOR SELECT USING (public.get_profile_role(auth.uid()) = 'A');

-- RLS policies for support_tickets
CREATE POLICY "Users can view own support tickets" ON public.support_tickets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create support tickets" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all support tickets" ON public.support_tickets
  FOR ALL USING (public.get_profile_role(auth.uid()) = 'A');

CREATE POLICY "Assigned agents can view tickets" ON public.support_tickets
  FOR SELECT USING (auth.uid() = assigned_to);

-- RLS policies for knowledge base
CREATE POLICY "Everyone can view active knowledge base" ON public.support_knowledge_base
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage knowledge base" ON public.support_knowledge_base
  FOR ALL USING (public.get_profile_role(auth.uid()) = 'A');

-- Grant permissions
GRANT ALL ON public.support_interactions TO authenticated;
GRANT ALL ON public.support_tickets TO authenticated;
GRANT SELECT ON public.support_knowledge_base TO authenticated;
GRANT ALL ON public.support_knowledge_base TO service_role;

-- Create triggers for updated_at
CREATE TRIGGER trigger_support_interactions_updated_at
  BEFORE UPDATE ON public.support_interactions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_support_kb_updated_at
  BEFORE UPDATE ON public.support_knowledge_base
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create function to get support statistics
CREATE OR REPLACE FUNCTION public.get_support_stats(
  user_type_filter TEXT DEFAULT NULL,
  date_from TIMESTAMPTZ DEFAULT (now() - interval '30 days'),
  date_to TIMESTAMPTZ DEFAULT now()
)
RETURNS TABLE(
  total_interactions INTEGER,
  resolved_interactions INTEGER,
  avg_satisfaction NUMERIC,
  common_categories TEXT[]
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_interactions,
    COUNT(CASE WHEN status = 'resolved' THEN 1 END)::INTEGER as resolved_interactions,
    AVG(satisfaction_rating) as avg_satisfaction,
    ARRAY_AGG(DISTINCT category) as common_categories
  FROM public.support_interactions
  WHERE created_at BETWEEN date_from AND date_to
    AND (user_type_filter IS NULL OR user_type = user_type_filter);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments for documentation
COMMENT ON TABLE public.support_interactions IS 'AI support chat interactions and responses';
COMMENT ON TABLE public.support_tickets IS 'Escalated support tickets requiring human intervention';
COMMENT ON TABLE public.support_knowledge_base IS 'Knowledge base articles for self-service support';

COMMENT ON FUNCTION public.get_support_stats(TEXT, TIMESTAMPTZ, TIMESTAMPTZ) IS 'Get support statistics for analytics dashboard';