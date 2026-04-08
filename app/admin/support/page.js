"use client";

import SupportDashboard from '@/components/support/SupportDashboard';

export default function AdminSupportPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="py-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Support Dashboard</h1>
          <SupportDashboard userType="admin" />
        </div>
      </div>
    </div>
  );
}