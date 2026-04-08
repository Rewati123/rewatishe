"use client";

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Paperclip, Mic, MicOff, Phone, Video, Star, ThumbsUp, ThumbsDown, Copy, Download, Search, Filter, Tag, Clock, AlertCircle, CheckCircle, X, Minimize2, Maximize2 } from 'lucide-react';
import useAuthStore from '@/stores/authStore';
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';

const CHAT_TYPES = {
  CUSTOMER: 'customer',
  VENDOR: 'vendor', 
  ADMIN: 'admin'
};

const QUICK_ACTIONS = {
  customer: [
    { id: 'order_status', label: 'Order Status', icon: '📦' },
    { id: 'return_refund', label: 'Returns & Refunds', icon: '↩️' },
    { id: 'payment_help', label: 'Payment Help', icon: '💳' },
    { id: 'product_info', label: 'Product Info', icon: '🛍️' },
    { id: 'shipping_info', label: 'Shipping Info', icon: '🚚' },
    { id: 'account_help', label: 'Account Help', icon: '👤' }
  ],
  vendor: [
    { id: 'listing_help', label: 'Listing Help', icon: '📝' },
    { id: 'sales_analytics', label: 'Sales Analytics', icon: '📊' },
    { id: 'payment_issues', label: 'Payment Issues', icon: '💰' },
    { id: 'policy_help', label: 'Policy Help', icon: '📋' },
    { id: 'marketing_tips', label: 'Marketing Tips', icon: '📈' },
    { id: 'inventory_help', label: 'Inventory Help', icon: '📦' }
  ],
  admin: [
    { id: 'user_management', label: 'User Management', icon: '👥' },
    { id: 'system_status', label: 'System Status', icon: '⚙️' },
    { id: 'analytics', label: 'Analytics', icon: '📊' },
    { id: 'content_moderation', label: 'Content Moderation', icon: '🛡️' },
    { id: 'financial_reports', label: 'Financial Reports', icon: '💹' },
    { id: 'platform_settings', label: 'Platform Settings', icon: '🔧' }
  ]
};

export default function EnhancedAIChat({ userType = 'customer', isOpen, onClose, initialQuery = '' }) {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [chatSession, setChatSession] = useState(null);
  const [satisfaction, setSatisfaction] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [activeFeatures, setActiveFeatures] = useState({
    voiceInput: false,
    fileUpload: false,
    screenShare: false,
    videoCall: false
  });

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const [awaitingOrderNumber, setAwaitingOrderNumber] = useState(false);
  const [awaitingReturnOrderNumber, setAwaitingReturnOrderNumber] = useState(false);

  useEffect(() => {
    if (isOpen && !chatSession) {
      initializeChat();
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initializeChat = async () => {
    const sessionId = `chat_${Date.now()}_${user?.id}`;
    setChatSession(sessionId);
    
    const welcomeMessage = getWelcomeMessage(userType);
    setMessages([{
      id: 1,
      type: 'bot',
      content: welcomeMessage,
      timestamp: new Date(),
      suggestions: QUICK_ACTIONS[userType]?.slice(0, 3)
    }]);
  };

  const getWelcomeMessage = (type) => {
    const messages = {
      customer: "Hi! I'm your SHEconomy AI assistant. I can help you with orders, returns, product questions, and more. How can I assist you today?",
      vendor: "Hello! I'm here to help you grow your business on SHEconomy. I can assist with listings, analytics, payments, and marketing strategies. What would you like to know?",
      admin: "Welcome to the Admin AI Assistant. I can help you manage users, monitor system health, generate reports, and handle platform operations. How can I help?"
    };
    return messages[type] || messages.customer;
  };

  const toArray = (v) => (Array.isArray(v) ? v : []);

  const normalizeSuggestions = (sugg) => {
    try {
      if (!sugg) return null;
      if (Array.isArray(sugg)) return sugg;
      const items = [];
      if (Array.isArray(sugg.knowledgeBase)) {
        items.push(
          ...sugg.knowledgeBase.slice(0, 3).map((kb, idx) => ({
            id: `kb_${kb.id || kb.title || idx}`,
            label: kb.title || 'Knowledge Base',
            icon: '📚'
          }))
        );
      }
      if (Array.isArray(sugg.relatedProducts)) {
        items.push(
          ...sugg.relatedProducts.slice(0, 2).map((p, idx) => ({
            id: `prod_${p.id || p.title || idx}`,
            label: p.title || 'Related Product',
            icon: '🛍️'
          }))
        );
      }
      if (Array.isArray(sugg.communityPosts) && sugg.communityPosts.length) {
        items.push({ id: 'community_posts', label: 'See community suggestions', icon: '👥' });
      }
      if (Array.isArray(sugg.businessAdvice) && sugg.businessAdvice.length) {
        items.push({ id: 'business_tip', label: 'Read business tip', icon: '💡' });
      }
      return items.length ? items : null;
    } catch {
      return null;
    }
  };

  const parseJsonSafe = async (res) => {
    try {
      const contentType = res.headers.get('content-type') || '';
      const text = await res.text();
      try {
        const json = JSON.parse(text);
        return { json, text, isJson: true, contentType };
      } catch {
        return { json: null, text, isJson: contentType.includes('application/json'), contentType };
      }
    } catch (e) {
      return { json: null, text: '', isJson: false, contentType: '' };
    }
  };

  const sendMessage = async (content = input, isQuickAction = false) => {
    if (!content.trim() && !isQuickAction) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: content,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Intercept when waiting for return/refund order number
      if (awaitingReturnOrderNumber) {
        setAwaitingReturnOrderNumber(false);
        const orderNum = String(content || '').trim();
        if (!orderNum || orderNum.length < 3) {
          setMessages(prev => [...prev, { id: Date.now()+12, type: 'bot', content: 'That does not look like a valid order number. Please try again.', timestamp: new Date(), isError: true }]);
          return;
        }
        try {
          const res = await fetch(`/api/orders/${encodeURIComponent(orderNum)}`);
          const parsed = await parseJsonSafe(res);
          const data = parsed.json;
          if (!res.ok || !data?.success) {
            const errMsg = (data && data.error) || (parsed.text ? String(parsed.text).slice(0,200) : 'Unable to parse server response');
            setMessages(prev => [...prev, { id: Date.now()+13, type: 'bot', content: errMsg || 'Order not found. Please check your order number.', timestamp: new Date(), isError: true }]);
            return;
          }
          const o = data.order;
          const now = Date.now();
          const deliveredAt = o.delivered_at ? new Date(o.delivered_at).getTime() : null;
          const within30Days = deliveredAt ? (now - deliveredAt) <= 30*24*60*60*1000 : false;
          const eligibility = deliveredAt ? (within30Days ? 'Eligible for return window (30 days).' : 'Return window may be closed (beyond 30 days).') : 'Delivery date not available.';
          const lines = [
            `Order ${o.order_number} — Status: ${o.order_status || 'unknown'}`,
            `Placed: ${o.created_at ? new Date(o.created_at).toLocaleString() : 'N/A'}`,
            o.delivered_at ? `Delivered: ${new Date(o.delivered_at).toLocaleString()}` : null,
            eligibility,
            'Reply with your reason for return/refund and we will guide you next.'
          ].filter(Boolean);
          setMessages(prev => [...prev, {
            id: Date.now()+14,
            type: 'bot',
            content: lines.join('\n'),
            timestamp: new Date(),
            suggestions: [
              { id: 'payment_help', label: 'Payment Help', icon: '💳' }
            ]
          }]);
        } catch (e) {
          setMessages(prev => [...prev, { id: Date.now()+15, type: 'bot', content: 'Unable to fetch order right now. Please try again later.', timestamp: new Date(), isError: true }]);
        }
        return;
      }

      // Intercept when waiting for order number and resolve locally
      if (awaitingOrderNumber) {
        setAwaitingOrderNumber(false);
        const orderNum = String(content || '').trim();
        if (!orderNum || orderNum.length < 3) {
          setMessages(prev => [...prev, { id: Date.now()+2, type: 'bot', content: 'That does not look like a valid order number. Please try again.', timestamp: new Date(), isError: true }]);
          return;
        }
        try {
          const res = await fetch(`/api/orders/${encodeURIComponent(orderNum)}`);
          const parsed = await parseJsonSafe(res);
          const data = parsed.json;
          if (!res.ok || !data?.success) {
            const errMsg = (data && data.error) || (parsed.text ? String(parsed.text).slice(0,200) : 'Unable to parse server response');
            setMessages(prev => [...prev, { id: Date.now()+3, type: 'bot', content: errMsg || 'Order not found. Please check your order number.', timestamp: new Date(), isError: true }]);
            return;
          }
          const o = data.order;
          const lines = [
            `Order ${o.order_number} — Status: ${o.order_status || 'unknown'}`,
            `Total: ${o.total_amount != null ? `${o.total_amount} ${o.currency || ''}` : 'N/A'}`,
            `Placed: ${o.created_at ? new Date(o.created_at).toLocaleString() : 'N/A'}`,
            o.confirmed_at ? `Confirmed: ${new Date(o.confirmed_at).toLocaleString()}` : null,
            o.shipped_at ? `Shipped: ${new Date(o.shipped_at).toLocaleString()}` : null,
            o.delivered_at ? `Delivered: ${new Date(o.delivered_at).toLocaleString()}` : null,
          ].filter(Boolean);
          const orderMsg = {
            id: Date.now()+4,
            type: 'bot',
            content: lines.join('\n'),
            timestamp: new Date(),
            suggestions: [
              { id: 'return_refund', label: 'Start a Return', icon: '↩️' },
              { id: 'payment_help', label: 'Payment Help', icon: '💳' }
            ]
          };
          setMessages(prev => [...prev, orderMsg]);
        } catch (e) {
          setMessages(prev => [...prev, { id: Date.now()+5, type: 'bot', content: 'Unable to fetch order right now. Please try again later.', timestamp: new Date(), isError: true }]);
        }
        return;
      }
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          userType,
          userId: user?.id,
          sessionId: chatSession,
          context: messages.slice(-5)
        })
      });

      const data = await response.json();

      const normalized = normalizeSuggestions(data.suggestions) || QUICK_ACTIONS[userType]?.slice(0, 3) || [];

      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: data.response,
        timestamp: new Date(),
        suggestions: normalized,
        actions: Array.isArray(data.actions) ? data.actions : [],
        attachments: Array.isArray(data.attachments) ? data.attachments : [],
        confidence: typeof data.confidence === 'number' ? data.confidence : undefined
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: "I'm sorry, I'm having trouble connecting right now. Please try again or contact our support team.",
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (actionId) => {
    // Handle community suggestions
    if (actionId === 'community_posts') {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && Array.isArray(lastMessage.suggestions)) {
        const communityPost = lastMessage.suggestions.find(s => s.id === 'community_posts');
        if (communityPost) {
          sendMessage('Show me community suggestions', true);
          return;
        }
      }
      sendMessage('Show me community suggestions', true);
      return;
    }

    // Handle product suggestions
    if (actionId.startsWith('prod_')) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && Array.isArray(lastMessage.suggestions)) {
        const productSugg = lastMessage.suggestions.find(s => s.id === actionId);
        if (productSugg) {
          sendMessage(`Tell me more about ${productSugg.label}`, true);
          return;
        }
      }
      return;
    }

    // Handle knowledge base items
    if (actionId.startsWith('kb_')) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && Array.isArray(lastMessage.suggestions)) {
        const kbItem = lastMessage.suggestions.find(s => s.id === actionId);
        if (kbItem) {
          sendMessage(`More information about ${kbItem.label}`, true);
          return;
        }
      }
      return;
    }

    // Handle business tips
    if (actionId === 'business_tip') {
      sendMessage('Show me business tips', true);
      return;
    }

    // Handle standard quick actions
    const action = QUICK_ACTIONS[userType]?.find(a => a.id === actionId);
    if (!action) return;

    if (action.id === 'order_status') {
      const promptMsg = {
        id: Date.now() + 1,
        type: 'bot',
        content: 'Please enter your order number (e.g., ORD123456).',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, promptMsg]);
      setAwaitingOrderNumber(true);
      return;
    }

    if (action.id === 'return_refund') {
      const promptMsg = {
        id: Date.now() + 2,
        type: 'bot',
        content: 'To start a return/refund, please enter your order number (e.g., ORD123456).',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, promptMsg]);
      setAwaitingReturnOrderNumber(true);
      return;
    }

    sendMessage(`Help me with ${action.label}`, true);
  };

  const handleVoiceInput = async () => {
    if (!isRecording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        
        const chunks = [];
        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'audio/wav' });
          await processVoiceInput(blob);
          stream.getTracks().forEach(track => track.stop());
        };
        
        mediaRecorder.start();
        setIsRecording(true);
      } catch (error) {
        console.error('Voice input error:', error);
      }
    } else {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    }
  };

  const processVoiceInput = async (audioBlob) => {
    // Voice-to-text processing would go here
    // For now, we'll simulate it
    setInput("Voice message processed...");
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    files.forEach(file => {
      const fileMessage = {
        id: Date.now() + Math.random(),
        type: 'user',
        content: `Uploaded file: ${file.name}`,
        timestamp: new Date(),
        attachment: {
          name: file.name,
          size: file.size,
          type: file.type,
          url: URL.createObjectURL(file)
        }
      };
      setMessages(prev => [...prev, fileMessage]);
    });
  };

  const rateSatisfaction = (rating) => {
    setSatisfaction(rating);
    const feedbackMessage = {
      id: Date.now(),
      type: 'bot',
      content: rating === 'positive' ? 
        "Thank you for the positive feedback! Is there anything else I can help you with?" :
        "I'm sorry the response wasn't helpful. Let me try to assist you better. Can you tell me more about what you need?",
      timestamp: new Date()
    };
    setMessages(prev => [...prev, feedbackMessage]);
  };

  const exportChat = () => {
    const chatData = {
      sessionId: chatSession,
      userType,
      messages,
      timestamp: new Date(),
      satisfaction
    };
    
    const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-export-${chatSession}.json`;
    a.click();
  };

  const copyMessage = (content) => {
    navigator.clipboard.writeText(content);
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 md:inset-auto md:bottom-4 md:right-4 bg-white md:rounded-lg shadow-2xl md:border z-50 transition-all duration-300 ${
      isMinimized ? 'w-80 h-16' : 'w-screen h-screen md:w-96 md:h-[600px]'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-pink-500 to-purple-600 text-white md:rounded-t-lg">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5" />
          <div>
            <h3 className="font-semibold">AI Support</h3>
            <p className="text-xs opacity-90 capitalize">{userType} Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {activeFeatures.videoCall && (
            <button className="p-1 hover:bg-white/20 rounded">
              <Video className="w-4 h-4" />
            </button>
          )}
          {activeFeatures.screenShare && (
            <button className="p-1 hover:bg-white/20 rounded">
              <Phone className="w-4 h-4" />
            </button>
          )}
          <button 
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 hover:bg-white/20 rounded"
          >
            {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
          </button>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Quick Actions */}
          <div className="p-3 border-b bg-gray-50">
            <div className="flex flex-wrap gap-2">
              {QUICK_ACTIONS[userType]?.slice(0, 3).map(action => (
                <button
                  key={action.id}
                  onClick={() => handleQuickAction(action.id)}
                  className="flex items-center gap-1 px-3 py-1 bg-white border rounded-full text-sm hover:bg-gray-100 transition-colors"
                >
                  <span>{action.icon}</span>
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 h-80">
            {messages.map(message => (
              <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-lg p-3 ${
                  message.type === 'user' 
                    ? 'bg-pink-500 text-white' 
                    : message.isError 
                      ? 'bg-red-50 border border-red-200' 
                      : 'bg-gray-100'
                }`}>
                  <div className="flex items-start gap-2">
                    {message.type === 'bot' && <Bot className="w-4 h-4 mt-1 flex-shrink-0" />}
                    <div className="flex-1">
                      <p className="text-sm">{message.content}</p>
                      
                      {message.attachment && (
                        <div className="mt-2 p-2 bg-white/20 rounded border">
                          <p className="text-xs">{message.attachment.name}</p>
                        </div>
                      )}

                      {toArray(message.suggestions).length > 0 && (
                        <div className="mt-3 space-y-1">
                          {toArray(message.suggestions).map((suggestion) => (
                            <button
                              key={suggestion.id}
                              onClick={() => handleQuickAction(suggestion.id)}
                              className="block w-full text-left px-2 py-1 text-xs bg-white/20 hover:bg-white/30 rounded border"
                            >
                              {suggestion.icon} {suggestion.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {message.actions && (
                        <div className="mt-2 flex gap-2">
                          {message.actions.map(action => (
                            <button
                              key={action.id}
                              className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
                            >
                              {action.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    {message.type === 'bot' && (
                      <div className="flex flex-col gap-1">
                        <button 
                          onClick={() => copyMessage(message.content)}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button 
                          onClick={() => rateSatisfaction('positive')}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          <ThumbsUp className="w-3 h-3" />
                        </button>
                        <button 
                          onClick={() => rateSatisfaction('negative')}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          <ThumbsDown className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs opacity-70">
                      {message.timestamp.toLocaleTimeString()}
                    </span>
                    {message.confidence && (
                      <span className="text-xs opacity-70">
                        {Math.round(message.confidence * 100)}% confident
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4" />
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t">
            <div className="flex items-center gap-2 mb-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                multiple
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <button
                onClick={handleVoiceInput}
                className={`p-2 rounded ${isRecording ? 'bg-red-100 text-red-600' : 'hover:bg-gray-100'}`}
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                onClick={exportChat}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Type your message..."
                className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || isLoading}
                className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
