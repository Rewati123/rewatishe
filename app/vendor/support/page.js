"use client";

import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Book, Video, Phone, Search } from 'lucide-react';
import EnhancedAIChat from '@/components/support/EnhancedAIChat';
import { supabase } from '@/lib/supabase';

export default function VendorSupportPage() {
  const [showChat, setShowChat] = useState(false);
  const [kb, setKb] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const loadKb = async () => {
      const { data } = await supabase
        .from('support_knowledge_base')
        .select('id,title,category')
        .eq('user_type', 'vendor')
        .eq('is_active', true)
        .limit(100);
      setKb(data || []);
    };
    loadKb();
  }, []);

  const helpCategories = useMemo(() => {
    const grouped = new Map();
    kb.forEach(item => {
      const key = item.category || 'general';
      grouped.set(key, (grouped.get(key) || 0) + 1);
    });
    return Array.from(grouped.entries()).map(([key, count]) => ({ id: key, title: key.replace(/_/g,' '), icon: '📘', articles: count }));
  }, [kb]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Vendor Support Center</h1>
          <p className="text-gray-600">Get help with your SHEconomy business</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <button 
            onClick={() => setShowChat(true)}
            className="bg-gradient-to-r from-pink-500 to-purple-600 text-white p-6 rounded-lg hover:shadow-lg transition-all"
          >
            <MessageCircle className="w-8 h-8 mb-2" />
            <h3 className="font-semibold">AI Assistant</h3>
            <p className="text-sm opacity-90">Get instant help</p>
          </button>

          <button className="bg-white p-6 rounded-lg border hover:shadow-lg transition-all">
            <Book className="w-8 h-8 mb-2 text-blue-500" />
            <h3 className="font-semibold">Help Center</h3>
            <p className="text-sm text-gray-600">Browse articles</p>
          </button>

          <button className="bg-white p-6 rounded-lg border hover:shadow-lg transition-all">
            <Video className="w-8 h-8 mb-2 text-green-500" />
            <h3 className="font-semibold">Video Tutorials</h3>
            <p className="text-sm text-gray-600">Watch guides</p>
          </button>

          <button className="bg-white p-6 rounded-lg border hover:shadow-lg transition-all">
            <Phone className="w-8 h-8 mb-2 text-orange-500" />
            <h3 className="font-semibold">Contact Support</h3>
            <p className="text-sm text-gray-600">Talk to an expert</p>
          </button>
        </div>

        {/* Help Categories */}
        <div className="bg-white rounded-lg shadow border p-6">
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={search}
                onChange={(e)=>setSearch(e.target.value)}
                placeholder="Search help articles..."
                className="w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {helpCategories
              .filter(c=>!search || c.title.toLowerCase().includes(search.toLowerCase()))
              .map(category => (
              <div key={category.id} className="border rounded-lg p-6 hover:shadow-lg transition-all cursor-pointer">
                <div className="text-3xl mb-3">{category.icon}</div>
                <h3 className="font-semibold mb-2">{category.title}</h3>
                <p className="text-sm text-gray-600 mb-3">{category.articles} articles</p>
                <button className="text-pink-600 text-sm font-medium hover:text-pink-700">
                  Browse articles →
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* AI Chat */}
        <EnhancedAIChat
          userType="vendor"
          isOpen={showChat}
          onClose={() => setShowChat(false)}
        />
      </div>
    </div>
  );
}
