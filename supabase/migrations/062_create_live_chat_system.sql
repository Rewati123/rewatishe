-- Migration: 062_create_live_chat_system.sql
-- Description: Create live chat system for real-time customer support
-- Dependencies: 061_create_support_tables.sql

-- Create chat messages table for storing live chat conversations
CREATE TABLE public.chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.support_tickets(id) ON DELETE CASCADE NOT NULL,
  sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('customer', 'agent', 'system')),
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'system_notification')),
  metadata JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create agent availability table to track support agent status
CREATE TABLE public.agent_availability (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  status VARCHAR(20) DEFAULT 'offline' CHECK (status IN ('available', 'busy', 'away', 'offline')) NOT NULL,
  max_concurrent_chats INTEGER DEFAULT 5 CHECK (max_concurrent_chats > 0),
  current_chat_count INTEGER DEFAULT 0 CHECK (current_chat_count >= 0),
  specializations TEXT[] DEFAULT '{}',
  last_activity TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create chat sessions table to track active live chat sessions
CREATE TABLE public.chat_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.support_tickets(id) ON DELETE CASCADE NOT NULL UNIQUE,
  customer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  agent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_status VARCHAR(20) DEFAULT 'waiting' CHECK (session_status IN ('waiting', 'active', 'ended', 'transferred')) NOT NULL,
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ,
  wait_time_seconds INTEGER DEFAULT 0,
  duration_seconds INTEGER DEFAULT 0,
  customer_rating INTEGER CHECK (customer_rating >= 1 AND customer_rating <= 5),
  customer_feedback TEXT,
  session_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create chat routing rules table for intelligent ticket assignment
CREATE TABLE public.chat_routing_rules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_name VARCHAR(100) NOT NULL,
  priority INTEGER DEFAULT 100,
  conditions JSONB NOT NULL, -- e.g., {"category": "billing", "priority": "high"}
  agent_criteria JSONB DEFAULT '{}', -- e.g., {"specializations": ["billing"], "status": "available"}
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_chat_messages_ticket_id ON public.chat_messages(ticket_id);
CREATE INDEX idx_chat_messages_sender ON public.chat_messages(sender_type, sender_id);
CREATE INDEX idx_chat_messages_created_at ON public.chat_messages(created_at);

CREATE INDEX idx_agent_availability_status ON public.agent_availability(status);
CREATE INDEX idx_agent_availability_agent_id ON public.agent_availability(agent_id);
CREATE INDEX idx_agent_availability_last_activity ON public.agent_availability(last_activity);

CREATE INDEX idx_chat_sessions_status ON public.chat_sessions(session_status);
CREATE INDEX idx_chat_sessions_customer_id ON public.chat_sessions(customer_id);
CREATE INDEX idx_chat_sessions_agent_id ON public.chat_sessions(agent_id);
CREATE INDEX idx_chat_sessions_started_at ON public.chat_sessions(started_at);

CREATE INDEX idx_chat_routing_rules_priority ON public.chat_routing_rules(priority);
CREATE INDEX idx_chat_routing_rules_active ON public.chat_routing_rules(is_active);

-- Enable Row Level Security (RLS)
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_routing_rules ENABLE ROW LEVEL SECURITY;

-- RLS policies for chat_messages
CREATE POLICY "Users can view messages from their tickets" ON public.chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st 
      WHERE st.id = chat_messages.ticket_id 
      AND (st.user_id = auth.uid() OR st.assigned_to = auth.uid())
    )
  );

CREATE POLICY "Users can insert messages to their tickets" ON public.chat_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.support_tickets st 
      WHERE st.id = chat_messages.ticket_id 
      AND (st.user_id = auth.uid() OR st.assigned_to = auth.uid())
    )
  );

CREATE POLICY "Admins can view all chat messages" ON public.chat_messages
  FOR SELECT USING (public.get_profile_role(auth.uid()) = 'A');

-- RLS policies for agent_availability
CREATE POLICY "Agents can manage their own availability" ON public.agent_availability
  FOR ALL USING (agent_id = auth.uid());

CREATE POLICY "Admins can view all agent availability" ON public.agent_availability
  FOR SELECT USING (public.get_profile_role(auth.uid()) = 'A');

-- RLS policies for chat_sessions
CREATE POLICY "Users can view their own chat sessions" ON public.chat_sessions
  FOR SELECT USING (customer_id = auth.uid() OR agent_id = auth.uid());

CREATE POLICY "Users can create chat sessions" ON public.chat_sessions
  FOR INSERT WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Agents can update sessions they're assigned to" ON public.chat_sessions
  FOR UPDATE USING (agent_id = auth.uid());

CREATE POLICY "Admins can view all chat sessions" ON public.chat_sessions
  FOR ALL USING (public.get_profile_role(auth.uid()) = 'A');

-- RLS policies for chat_routing_rules (admin only)
CREATE POLICY "Admins can manage routing rules" ON public.chat_routing_rules
  FOR ALL USING (public.get_profile_role(auth.uid()) = 'A');

-- Grant permissions
GRANT ALL ON public.chat_messages TO authenticated;
GRANT ALL ON public.agent_availability TO authenticated;
GRANT ALL ON public.chat_sessions TO authenticated;
GRANT ALL ON public.chat_routing_rules TO authenticated;

-- Create triggers for updated_at
CREATE TRIGGER trigger_chat_messages_updated_at
  BEFORE UPDATE ON public.chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_agent_availability_updated_at
  BEFORE UPDATE ON public.agent_availability
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_chat_sessions_updated_at
  BEFORE UPDATE ON public.chat_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_chat_routing_rules_updated_at
  BEFORE UPDATE ON public.chat_routing_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Function to automatically assign agents to new chat sessions
CREATE OR REPLACE FUNCTION public.auto_assign_chat_agent(
  ticket_id UUID,
  category TEXT DEFAULT NULL,
  priority TEXT DEFAULT 'medium'
)
RETURNS UUID AS $$
DECLARE
  selected_agent_id UUID;
  chat_session_id UUID;
BEGIN
  -- Find the best available agent based on routing rules and availability
  SELECT aa.agent_id INTO selected_agent_id
  FROM public.agent_availability aa
  JOIN public.profiles p ON p.id = aa.agent_id
  WHERE aa.status = 'available'
    AND aa.current_chat_count < aa.max_concurrent_chats
    AND p.role = 'A' -- Admin role (support agents)
    AND (
      category IS NULL 
      OR category = ANY(aa.specializations)
      OR array_length(aa.specializations, 1) IS NULL
    )
  ORDER BY 
    aa.current_chat_count ASC, -- Prefer agents with fewer active chats
    aa.last_activity DESC -- Prefer recently active agents
  LIMIT 1;

  IF selected_agent_id IS NOT NULL THEN
    -- Update the support ticket with assigned agent
    UPDATE public.support_tickets 
    SET assigned_to = selected_agent_id,
        status = 'in_progress',
        updated_at = now()
    WHERE id = ticket_id;

    -- Create or update chat session
    INSERT INTO public.chat_sessions (ticket_id, customer_id, agent_id, session_status)
    SELECT ticket_id, st.user_id, selected_agent_id, 'active'
    FROM public.support_tickets st
    WHERE st.id = ticket_id
    ON CONFLICT (ticket_id) 
    DO UPDATE SET 
      agent_id = selected_agent_id,
      session_status = 'active',
      started_at = COALESCE(chat_sessions.started_at, now()),
      updated_at = now()
    RETURNING id INTO chat_session_id;

    -- Update agent's current chat count
    UPDATE public.agent_availability 
    SET current_chat_count = current_chat_count + 1,
        last_activity = now(),
        updated_at = now()
    WHERE agent_id = selected_agent_id;

    RETURN selected_agent_id;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to end a chat session and update metrics
CREATE OR REPLACE FUNCTION public.end_chat_session(
  session_id UUID,
  rating INTEGER DEFAULT NULL,
  feedback TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  session_record RECORD;
  duration_calc INTEGER;
BEGIN
  -- Get session details
  SELECT * INTO session_record
  FROM public.chat_sessions
  WHERE id = session_id AND session_status = 'active';

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Calculate duration
  duration_calc := EXTRACT(EPOCH FROM (now() - session_record.started_at))::INTEGER;

  -- Update chat session
  UPDATE public.chat_sessions
  SET session_status = 'ended',
      ended_at = now(),
      duration_seconds = duration_calc,
      customer_rating = rating,
      customer_feedback = feedback,
      updated_at = now()
  WHERE id = session_id;

  -- Update agent availability (decrease chat count)
  UPDATE public.agent_availability
  SET current_chat_count = GREATEST(0, current_chat_count - 1),
      last_activity = now(),
      updated_at = now()
  WHERE agent_id = session_record.agent_id;

  -- Update support ticket status
  UPDATE public.support_tickets
  SET status = 'resolved',
      resolved_at = now(),
      updated_at = now()
  WHERE id = session_record.ticket_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get available agents for routing
CREATE OR REPLACE FUNCTION public.get_available_agents(
  category TEXT DEFAULT NULL,
  max_results INTEGER DEFAULT 10
)
RETURNS TABLE(
  agent_id UUID,
  agent_name TEXT,
  status TEXT,
  current_chats INTEGER,
  max_chats INTEGER,
  specializations TEXT[],
  last_activity TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    aa.agent_id,
    p.full_name as agent_name,
    aa.status,
    aa.current_chat_count as current_chats,
    aa.max_concurrent_chats as max_chats,
    aa.specializations,
    aa.last_activity
  FROM public.agent_availability aa
  JOIN public.profiles p ON p.id = aa.agent_id
  WHERE aa.status IN ('available', 'busy')
    AND aa.current_chat_count < aa.max_concurrent_chats
    AND p.role = 'A'
    AND (
      category IS NULL 
      OR category = ANY(aa.specializations)
      OR array_length(aa.specializations, 1) IS NULL
    )
  ORDER BY 
    CASE WHEN aa.status = 'available' THEN 0 ELSE 1 END,
    aa.current_chat_count ASC,
    aa.last_activity DESC
  LIMIT max_results;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert default routing rules
INSERT INTO public.chat_routing_rules (rule_name, priority, conditions, agent_criteria, is_active) VALUES
('High Priority Billing Issues', 10, '{"category": "billing", "priority": "high"}', '{"specializations": ["billing"], "status": "available"}', true),
('Technical Support', 20, '{"category": "technical_issue"}', '{"specializations": ["technical"], "status": "available"}', true),
('Order Issues', 30, '{"category": "order_issue"}', '{"specializations": ["orders"], "status": "available"}', true),
('General Support', 100, '{}', '{"status": "available"}', true);

-- Add comments for documentation
COMMENT ON TABLE public.chat_messages IS 'Real-time chat messages between customers and support agents';
COMMENT ON TABLE public.agent_availability IS 'Support agent availability and specialization tracking';
COMMENT ON TABLE public.chat_sessions IS 'Live chat session management and metrics';
COMMENT ON TABLE public.chat_routing_rules IS 'Rules for intelligent routing of chats to appropriate agents';

COMMENT ON FUNCTION public.auto_assign_chat_agent(UUID, TEXT, TEXT) IS 'Automatically assign the best available agent to a chat session';
COMMENT ON FUNCTION public.end_chat_session(UUID, INTEGER, TEXT) IS 'End a chat session and update related metrics';
COMMENT ON FUNCTION public.get_available_agents(TEXT, INTEGER) IS 'Get list of available agents for chat routing';
