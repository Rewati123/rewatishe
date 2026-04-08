"use client";

import { useState, useEffect } from 'react';
import { Search, Filter, Download, BarChart3, Users, MessageSquare, Clock, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

export default function SupportDashboard({ userType = 'admin' }) {
  const [tickets, setTickets] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    category: 'all'
  });

  useEffect(() => {
    loadSupportData();
  }, [filters]);

  const loadSupportData = async () => {
    // Mock data - replace with actual API calls
    setTickets([
      {
        id: 'T001',
        title: 'Order not received',
        status: 'open',
        priority: 'high',
        category: 'shipping',
        user: 'customer@example.com',
        created: new Date(),
        lastUpdate: new Date(),
        aiSuggestion: 'Recommend tracking number verification'
      },
      {
        id: 'T002', 
        title: 'Payment issue',
        status: 'in_progress',
        priority: 'medium',
        category: 'payment',
        user: 'vendor@example.com',
        created: new Date(),
        lastUpdate: new Date(),
        aiSuggestion: 'Check payment gateway logs'
      }
    ]);

    setAnalytics({
      totalTickets: 156,
      openTickets: 23,
      resolvedToday: 12,
      avgResponseTime: '2.3 hours',
      satisfactionScore: 4.2,
      aiResolutionRate: 68
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      open: 'bg-red-100 text-red-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || colors.open;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'text-green-600',
      medium: 'text-yellow-600', 
      high: 'text-red-600',
      urgent: 'text-purple-600'
    };
    return colors[priority] || colors.medium;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Tickets</p>
              <p className="text-2xl font-bold">{analytics.totalTickets}</p>
            </div>
            <MessageSquare className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Open Tickets</p>
              <p className="text-2xl font-bold text-red-600">{analytics.openTickets}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Resolved Today</p>
              <p className="text-2xl font-bold text-green-600">{analytics.resolvedToday}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">AI Resolution Rate</p>
              <p className="text-2xl font-bold text-purple-600">{analytics.aiResolutionRate}%</p>
            </div>
            <TrendingUp className="w-8 h-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-6 rounded-lg shadow border">
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search tickets..."
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>
          </div>

          <select 
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
            className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select 
            value={filters.priority}
            onChange={(e) => setFilters({...filters, priority: e.target.value})}
            className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="all">All Priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>

          <button className="flex items-center gap-2 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>

        {/* Tickets Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4">Ticket ID</th>
                <th className="text-left py-3 px-4">Title</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Priority</th>
                <th className="text-left py-3 px-4">User</th>
                <th className="text-left py-3 px-4">Created</th>
                <th className="text-left py-3 px-4">AI Suggestion</th>
                <th className="text-left py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map(ticket => (
                <tr key={ticket.id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4 font-mono text-sm">{ticket.id}</td>
                  <td className="py-3 px-4">{ticket.title}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(ticket.status)}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`font-medium ${getPriorityColor(ticket.priority)}`}>
                      {ticket.priority}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm">{ticket.user}</td>
                  <td className="py-3 px-4 text-sm">{ticket.created.toLocaleDateString()}</td>
                  <td className="py-3 px-4 text-sm text-blue-600">{ticket.aiSuggestion}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <button className="text-blue-600 hover:text-blue-800 text-sm">View</button>
                      <button className="text-green-600 hover:text-green-800 text-sm">Resolve</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Insights */}
      <div className="bg-white p-6 rounded-lg shadow border">
        <h3 className="text-lg font-semibold mb-4">AI Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium mb-2">Common Issues</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Shipping delays</span>
                <span className="text-sm font-medium">34%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Payment issues</span>
                <span className="text-sm font-medium">28%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Product questions</span>
                <span className="text-sm font-medium">22%</span>
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-medium mb-2">AI Recommendations</h4>
            <div className="space-y-2 text-sm">
              <p>• Create FAQ for shipping policies</p>
              <p>• Improve payment gateway messaging</p>
              <p>• Add more product details to listings</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}