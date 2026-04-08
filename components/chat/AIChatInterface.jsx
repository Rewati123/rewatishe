"use client";

import { useState, useEffect, useRef } from 'react';
import { Send, Plus, Trash2, Edit3, Bot, User, Zap, DollarSign, MessageSquare } from 'lucide-react';
import useAIChatStore from '@/stores/ai-chat-store';
import useAuthStore from '@/stores/authStore';

export default function AIChatInterface() {
  const { user } = useAuthStore();
  const {
    sessions,
    currentSession,
    messages,
    isLoading,
    isTyping,
    error,
    setCurrentSession,
    fetchSessions,
    fetchMessages,
    sendMessage,
    createSession,
    updateSessionTitle,
    deleteSession,
    clearCurrentSession,
    clearError,
    getSessionStats
  } = useAIChatStore();

  const [messageText, setMessageText] = useState('');
  const [editingTitle, setEditingTitle] = useState(null);
  const [newTitle, setNewTitle] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (user) {
      fetchSessions(user.id);
    }
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Treat messageText consistently as a string to avoid runtime errors
  const safeMessageText = typeof messageText === 'string' ? messageText : String(messageText || '')

  const handleSendMessage = async () => {
    if (!safeMessageText.trim()) return;

    const message = safeMessageText.trim();
    setMessageText('');

    await sendMessage(message, currentSession?.id);
  };

  const handleNewChat = async () => {
    const session = await createSession();
    if (session) {
      setCurrentSession(session);
      fetchMessages(session.id);
    }
  };

  const handleSessionClick = (session) => {
    setCurrentSession(session);
    fetchMessages(session.id);
  };

  const handleTitleEdit = (session) => {
    setEditingTitle(session.id);
    setNewTitle(session.title);
  };

  const handleTitleSave = async (sessionId) => {
    if (newTitle.trim()) {
      await updateSessionTitle(sessionId, newTitle.trim());
    }
    setEditingTitle(null);
    setNewTitle('');
  };

  const handleDeleteSession = async (sessionId) => {
    if (confirm('Are you sure you want to delete this conversation?')) {
      await deleteSession(sessionId);
    }
  };

  const formatMessageTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const stats = getSessionStats();

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 text-white">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Bot className="w-6 h-6" />
              <h2 className="font-bold text-lg">AI Assistant</h2>
            </div>
            <button 
              onClick={handleNewChat}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
              title="New conversation"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="text-center">
              <div className="font-medium">{stats.totalSessions}</div>
              <div className="opacity-80">Chats</div>
            </div>
            <div className="text-center">
              <div className="font-medium">{stats.totalTokens}</div>
              <div className="opacity-80">Tokens</div>
            </div>
            <div className="text-center">
              <div className="font-medium">${stats.totalCost}</div>
              <div className="opacity-80">Cost</div>
            </div>
          </div>
        </div>

        {/* Sessions */}
        <div className="flex-1 overflow-y-auto">
          {isLoading && sessions.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600 mx-auto mb-2"></div>
              Loading conversations...
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <Bot className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>No conversations yet</p>
              <p className="text-sm">Start a new chat to begin!</p>
            </div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => handleSessionClick(session)}
                className={`group flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 ${
                  currentSession?.id === session.id ? 'bg-purple-50 border-l-4 border-l-purple-600' : ''
                }`}
              >
                <div className="flex-1 min-w-0">
                  {editingTitle === session.id ? (
                    <input
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      onBlur={() => handleTitleSave(session.id)}
                      onKeyPress={(e) => e.key === 'Enter' && handleTitleSave(session.id)}
                      className="w-full px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
                      autoFocus
                    />
                  ) : (
                    <div>
                      <h3 className="font-medium text-gray-900 truncate">
                        {session.title}
                      </h3>
                      <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                        <span className="flex items-center">
                          <MessageSquare className="w-3 h-3 mr-1" />
                          {session.message_count || 0}
                        </span>
                        <span className="flex items-center">
                          <Zap className="w-3 h-3 mr-1" />
                          {session.total_tokens || 0}
                        </span>
                        {session.total_cost > 0 && (
                          <span className="flex items-center">
                            <DollarSign className="w-3 h-3 mr-1" />
                            ${parseFloat(session.total_cost).toFixed(3)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="opacity-0 group-hover:opacity-100 flex space-x-1 ml-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTitleEdit(session);
                    }}
                    className="p-1 hover:bg-gray-200 rounded"
                    title="Edit title"
                  >
                    <Edit3 className="w-3 h-3 text-gray-500" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSession(session.id);
                    }}
                    className="p-1 hover:bg-red-100 rounded"
                    title="Delete conversation"
                  >
                    <Trash2 className="w-3 h-3 text-red-500" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {currentSession ? (
          <>
            {/* Chat Header */}
            <div className="bg-white p-4 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">
                    {currentSession.title}
                  </h3>
                  <p className="text-sm text-gray-500">
                    AI Assistant • {currentSession.model}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
              {error && (
                <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-lg text-red-700">
                  <div className="flex justify-between items-center">
                    <span>{error}</span>
                    <button
                      onClick={clearError}
                      className="text-red-500 hover:text-red-700"
                    >
                      ×
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`flex items-start space-x-3 max-w-xs lg:max-w-md`}>
                      {message.role === 'assistant' && (
                        <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <Bot className="w-4 h-4 text-white" />
                        </div>
                      )}
                      
                      <div
                        className={`px-4 py-2 rounded-lg ${
                          message.role === 'user'
                            ? 'bg-purple-600 text-white'
                            : 'bg-white text-gray-900 border border-gray-200'
                        }`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        
                        <div className={`flex items-center justify-between mt-2 text-xs ${
                          message.role === 'user' ? 'text-purple-100' : 'text-gray-400'
                        }`}>
                          <span>{formatMessageTime(message.created_at)}</span>
                          {message.tokens > 0 && (
                            <span className="ml-2">{message.tokens} tokens</span>
                          )}
                        </div>
                      </div>
                      
                      {message.role === 'user' && (
                        <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-gray-600" />
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex justify-start">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className="bg-white border border-gray-200 rounded-lg px-4 py-3">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Message Input */}
            <div className="bg-white p-4 border-t border-gray-200">
              <div className="flex items-end space-x-3">
                <div className="flex-1">
                  <textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Ask me anything..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    rows="1"
                    style={{ maxHeight: '120px' }}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    disabled={isTyping}
                  />
                </div>
                <button
                  onClick={handleSendMessage}
                  disabled={!safeMessageText.trim() || isTyping}
                  className="p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bot className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">
                AI Assistant
              </h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">
                Get instant help with business questions, brainstorming, and advice. 
                Start a new conversation or select an existing one.
              </p>
              <button
                onClick={handleNewChat}
                className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
              >
                Start New Chat
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
