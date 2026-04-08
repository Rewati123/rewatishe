// app/dashboard/crm/page.jsx

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAdminProtection } from '@/hooks/useRouteProtection';
import {
  Users, Calendar, Download, RefreshCw,
  Facebook, Instagram, Twitter, Linkedin,
  Globe, Mail, Phone, User, Store,
  Target, MousePointer, Chrome, Youtube,
  Clock, AlertCircle, Filter, CheckCircle,
  XCircle, HelpCircle, ChevronLeft, ChevronRight,
  X, Building2, MapPin, Link2, ShieldCheck,
  Activity, BarChart2, Eye, ExternalLink,
  Briefcase, Hash, TrendingUp, Zap, Star
} from 'lucide-react';

const PAGE_SIZE = 15;
const AUTO_REFRESH_SECONDS = 30;

export default function SellerLeadsCRM() {
  const { isAuthorized, isChecking } = useAdminProtection();

  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30days');
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    otpOnly: 0,
    faceVerified: 0,
    sources: {}
  });
  const [sourceFilter, setSourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [countdown, setCountdown] = useState(AUTO_REFRESH_SECONDS);
  const [selectedLead, setSelectedLead] = useState(null);
  const [shopData, setShopData] = useState(null);
  const [shopLoading, setShopLoading] = useState(false);
  const countdownRef = useRef(null);
  const refreshRef = useRef(null);

  // ── Traffic source resolution (device_info fallback) ────────
  const parseDeviceInfo = (lead) => {
    if (!lead.device_info) return {};
    if (typeof lead.device_info === 'object') return lead.device_info;
    try { return JSON.parse(lead.device_info); } catch { return {}; }
  };

  const getEffectiveSource = (lead) => {
    if (lead.utm_source) return lead.utm_source.toLowerCase();
    const di = parseDeviceInfo(lead);
    try {
      const landingUrl = di.landing_url || '';
      if (landingUrl) {
        const params = new URLSearchParams(new URL(landingUrl).search);
        if (params.get('utm_source')) return params.get('utm_source').toLowerCase();
        if (params.get('gclid') || params.get('gad_source')) return 'google';
        if (params.get('fbclid')) return 'facebook';
      }
    } catch {}
    try {
      const referrer = di.referrer || '';
      if (referrer) {
        const host = new URL(referrer).hostname.replace(/^www\./, '');
        if (host.includes('google.')) return 'google';
        if (host.includes('facebook.') || host.includes('fb.com')) return 'facebook';
        if (host.includes('instagram.')) return 'instagram';
        if (host.includes('linkedin.')) return 'linkedin';
        if (host.includes('twitter.') || host.includes('x.com')) return 'twitter';
        if (host.includes('youtube.')) return 'youtube';
        return 'organic';
      }
    } catch {}
    return 'direct';
  };

  const getEffectiveMedium = (lead) => {
    if (lead.utm_medium) return lead.utm_medium;
    const di = parseDeviceInfo(lead);
    try {
      const landingUrl = di.landing_url || '';
      if (landingUrl) {
        const params = new URLSearchParams(new URL(landingUrl).search);
        if (params.get('utm_medium')) return params.get('utm_medium');
        if (params.get('gclid') || params.get('gad_source')) return 'cpc';
      }
    } catch {}
    return null;
  };

  const getEffectiveCampaign = (lead) => {
    if (lead.utm_campaign) return lead.utm_campaign;
    const di = parseDeviceInfo(lead);
    try {
      const landingUrl = di.landing_url || '';
      if (landingUrl) {
        const params = new URLSearchParams(new URL(landingUrl).search);
        if (params.get('utm_campaign')) return params.get('utm_campaign');
        if (params.get('gad_campaignid')) return `gad:${params.get('gad_campaignid')}`;
      }
    } catch {}
    return null;
  };

  // ── Data fetching ──────────────────────────────────────────
  const fetchSellerLeads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const dateFilter = getDateFilter(timeRange);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .or(
          'role.eq.V,' +
          'device_info->>verification_source.ilike.%sellerlanding%,' +
          'utm_source.not.is.null,' +
          'device_info->>landing_url.ilike.%gclid%,' +
          'device_info->>landing_url.ilike.%gad_source%'
        )
        .gte('created_at', dateFilter)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Query error:', error);
        if (!silent) {
          setLeads([]);
          setStats({ total: 0, completed: 0, otpOnly: 0, faceVerified: 0, sources: {} });
        }
        return;
      }

      const leadsWithStatus = (data || []).map(lead => {
        let journeyStatus = 'otp_only';
        if (lead.role === 'V') journeyStatus = 'seller';
        else if (lead.is_verified && lead.gender) journeyStatus = 'face_verified';
        else if (lead.is_verified) journeyStatus = 'verified';
        return { ...lead, journeyStatus };
      });

      const sourceCount = {};
      let completed = 0, otpOnly = 0, faceVerified = 0;

      leadsWithStatus.forEach(lead => {
        const source = getEffectiveSource(lead);
        sourceCount[source] = (sourceCount[source] || 0) + 1;
        if (lead.role === 'V') completed++;
        else if (lead.is_verified && lead.gender) faceVerified++;
        else otpOnly++;
      });

      setLeads(leadsWithStatus);
      setStats({ total: leadsWithStatus.length, completed, otpOnly, faceVerified, sources: sourceCount });
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  const fetchShopData = async (userId) => {
    setShopLoading(true);
    setShopData(null);
    try {
      const { data, error } = await supabase
        .from('shops')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (!error) setShopData(data);
    } catch (e) {
      console.error('Shop fetch error:', e);
    } finally {
      setShopLoading(false);
    }
  };

  // ── Auto-refresh ────────────────────────────────────────────
  const resetCountdown = useCallback(() => {
    setCountdown(AUTO_REFRESH_SECONDS);
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) return AUTO_REFRESH_SECONDS;
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    fetchSellerLeads();
    resetCountdown();
    refreshRef.current = setInterval(() => {
      fetchSellerLeads(true);
      resetCountdown();
    }, AUTO_REFRESH_SECONDS * 1000);
    return () => {
      clearInterval(refreshRef.current);
      clearInterval(countdownRef.current);
    };
  }, [fetchSellerLeads, resetCountdown]);

  useEffect(() => {
    setCurrentPage(1);
  }, [sourceFilter, statusFilter, timeRange]);

  // ── Filtered + paginated leads ──────────────────────────────
  const filteredLeads = leads.filter(lead => {
    const src = getEffectiveSource(lead);
    if (sourceFilter !== 'all' && src !== sourceFilter) return false;
    if (statusFilter !== 'all' && lead.journeyStatus !== statusFilter) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const pagedLeads = filteredLeads.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // ── Helpers ─────────────────────────────────────────────────
  const getDateFilter = (range) => {
    const date = new Date();
    switch (range) {
      case 'today': date.setHours(0, 0, 0, 0); break;
      case '7days': date.setDate(date.getDate() - 7); break;
      case '30days': date.setDate(date.getDate() - 30); break;
      case '90days': date.setDate(date.getDate() - 90); break;
      default: date.setDate(date.getDate() - 30);
    }
    return date.toISOString();
  };

  const formatDateTime = (ts) => {
    if (!ts) return { date: '—', time: '—' };
    const d = new Date(ts);
    return {
      date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    };
  };

  const exportCSV = () => {
    const headers = ['Name', 'Username', 'Email', 'Phone', 'Business', 'Source', 'Medium', 'Campaign', 'Journey', 'Created At'];
    const rows = filteredLeads.map(l => [
      l.full_name || '', l.username || '', l.email || '', l.phone || '',
      l.business_name || '', getEffectiveSource(l), getEffectiveMedium(l) || '', getEffectiveCampaign(l) || '',
      l.journeyStatus, new Date(l.created_at).toLocaleString('en-IN')
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'seller_leads.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const getSourceIcon = (source, size = 'w-4 h-4') => {
    switch (source?.toLowerCase()) {
      case 'facebook': return <Facebook className={`${size} text-blue-600`} />;
      case 'instagram': return <Instagram className={`${size} text-pink-500`} />;
      case 'twitter': return <Twitter className={`${size} text-sky-400`} />;
      case 'linkedin': return <Linkedin className={`${size} text-blue-700`} />;
      case 'google': return <Chrome className={`${size} text-blue-500`} />;
      case 'youtube': return <Youtube className={`${size} text-red-600`} />;
      default: return <Globe className={`${size} text-gray-400`} />;
    }
  };

  const STATUS_CONFIG = {
    seller:       { label: 'Seller',        color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: Store,       dot: 'bg-emerald-500' },
    face_verified:{ label: 'Face Verified', color: 'bg-blue-100 text-blue-700 border-blue-200',          icon: ShieldCheck, dot: 'bg-blue-500' },
    verified:     { label: 'Verified',      color: 'bg-purple-100 text-purple-700 border-purple-200',    icon: CheckCircle, dot: 'bg-purple-500' },
    otp_only:     { label: 'OTP Only',      color: 'bg-amber-100 text-amber-700 border-amber-200',       icon: Clock,       dot: 'bg-amber-500' },
  };

  const getStatusBadge = (status) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.otp_only;
    const Icon = cfg.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-xs font-medium rounded-full ${cfg.color}`}>
        <Icon className="w-3 h-3" /> {cfg.label}
      </span>
    );
  };

  // ── User Detail Modal ────────────────────────────────────────
  const openModal = (lead) => {
    setSelectedLead(lead);
    if (lead.role === 'V') fetchShopData(lead.id);
    else setShopData(null);
  };
  const closeModal = () => { setSelectedLead(null); setShopData(null); };

  // ── Auth guard ────────────────────────────────────────────────
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Checking permissions…</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) return null;

  // ── Loading skeleton ─────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="animate-pulse space-y-6">
          <div className="flex justify-between items-center">
            <div className="h-8 bg-slate-200 rounded-lg w-72" />
            <div className="flex gap-2">
              <div className="h-10 bg-slate-200 rounded-lg w-36" />
              <div className="h-10 bg-slate-200 rounded-lg w-10" />
              <div className="h-10 bg-slate-200 rounded-lg w-28" />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-2xl" />)}
          </div>
          <div className="h-14 bg-slate-200 rounded-xl" />
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => <div key={i} className="h-16 bg-slate-200 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-lg flex items-center justify-center shadow">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Seller Leads CRM</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 ml-10">
            Real-time funnel tracking &nbsp;·&nbsp; {filteredLeads.length} leads shown
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Countdown badge */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 shadow-sm">
            <Zap className="w-3.5 h-3.5 text-violet-500" />
            <span>Auto-refresh in <span className="font-semibold text-violet-600">{countdown}s</span></span>
          </div>

          <select
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-300"
            value={timeRange}
            onChange={e => setTimeRange(e.target.value)}
          >
            <option value="today">Today</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
          </select>

          <button
            onClick={() => { fetchSellerLeads(); resetCountdown(); }}
            className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 shadow-sm transition"
            title="Refresh now"
          >
            <RefreshCw className="w-4 h-4 text-slate-600" />
          </button>

          <button
            onClick={exportCSV}
            className="px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-sm flex items-center gap-2 shadow-sm transition"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Leads',   value: stats.total,        sub: 'From seller landing',    iconBg: 'bg-slate-100',   iconColor: 'text-slate-600', icon: Users },
          { label: 'OTP Only',      value: stats.otpOnly,      sub: "Didn't proceed further", iconBg: 'bg-amber-50',    iconColor: 'text-amber-500', icon: Clock },
          { label: 'Face Verified', value: stats.faceVerified, sub: 'Completed step 2',       iconBg: 'bg-blue-50',     iconColor: 'text-blue-500',  icon: ShieldCheck },
          { label: 'Converted',     value: stats.completed,    sub: 'Active sellers',         iconBg: 'bg-emerald-50',  iconColor: 'text-emerald-500', icon: Store },
        ].map(card => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-xl px-5 py-4 border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className={`w-11 h-11 rounded-xl ${card.iconBg} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-5 h-5 ${card.iconColor}`} />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-bold text-slate-800 tabular-nums leading-none">{card.value}</div>
                <div className="text-sm font-medium text-slate-700 mt-1 leading-none">{card.label}</div>
                <div className="text-xs text-slate-400 mt-0.5 truncate">{card.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Funnel Insights ── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 className="w-4 h-4 text-violet-500" />
          <h3 className="font-semibold text-slate-800 text-sm">Funnel Insights</h3>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {[
            {
              label: 'Step 1 → 2',
              rate: stats.total > 0 ? Math.round(((stats.faceVerified + stats.completed) / stats.total) * 100) : 0,
              desc: `${stats.faceVerified + stats.completed} of ${stats.total} proceeded`,
              color: 'bg-blue-500'
            },
            {
              label: 'Step 2 → 3',
              rate: (stats.faceVerified + stats.completed) > 0 ? Math.round((stats.completed / (stats.faceVerified + stats.completed)) * 100) : 0,
              desc: `${stats.completed} of ${stats.faceVerified + stats.completed} converted`,
              color: 'bg-emerald-500'
            },
            {
              label: 'Overall',
              rate: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0,
              desc: `${stats.completed} of ${stats.total} became sellers`,
              color: 'bg-violet-500'
            }
          ].map(f => (
            <div key={f.label}>
              <div className="flex justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-600">{f.label}</span>
                <span className="text-xs font-bold text-slate-800">{f.rate}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full ${f.color} rounded-full transition-all duration-700`} style={{ width: `${f.rate}%` }} />
              </div>
              <div className="text-xs text-slate-400 mt-1">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Filters: Traffic Source + Status ── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        {/* Source filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">
            <Filter className="w-3.5 h-3.5" /> Source
          </span>
          {[{ key: 'all', label: 'All' }, ...Object.keys(stats.sources).map(s => ({ key: s, label: s }))].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setSourceFilter(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                sourceFilter === key
                  ? 'bg-violet-600 text-white border-violet-600 shadow'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
              }`}
            >
              {key !== 'all' && getSourceIcon(key, 'w-3.5 h-3.5')}
              <span className="capitalize">{label}</span>
              {key !== 'all' && (
                <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-xs ${sourceFilter === key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {stats.sources[key] || 0}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Stage filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">
            <Activity className="w-3.5 h-3.5" /> Stage
          </span>
          {[
            { key: 'all',           label: 'All Stages' },
            { key: 'otp_only',      label: 'OTP Only' },
            { key: 'verified',      label: 'Verified' },
            { key: 'face_verified', label: 'Face Verified' },
            { key: 'seller',        label: 'Seller' },
          ].map(({ key, label }) => {
            const cfg = STATUS_CONFIG[key];
            return (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  statusFilter === key
                    ? 'bg-slate-800 text-white border-slate-800 shadow'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                }`}
              >
                {cfg && <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Leads Table ── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-800 text-sm">
            All Leads
            <span className="ml-2 text-xs font-normal text-slate-400">({filteredLeads.length} results)</span>
          </h2>
          {lastUpdated && (
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs text-slate-500 font-semibold uppercase tracking-wide">
                <th className="px-5 py-3 text-left">User</th>
                <th className="px-5 py-3 text-left">Contact</th>
                <th className="px-5 py-3 text-left">Source</th>
                <th className="px-5 py-3 text-left">Campaign</th>
                <th className="px-5 py-3 text-left">Stage</th>
                <th className="px-5 py-3 text-left">Joined</th>
                <th className="px-5 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {pagedLeads.map((lead) => {
                const dt = formatDateTime(lead.created_at);
                return (
                  <tr key={lead.id} className="hover:bg-slate-50/70 transition group">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative flex-shrink-0">
                          {lead.avatar_url ? (
                            <img src={lead.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-100 to-indigo-100 flex items-center justify-center ring-2 ring-white shadow">
                              <span className="text-sm font-bold text-violet-600">
                                {(lead.full_name || lead.username || 'A')[0].toUpperCase()}
                              </span>
                            </div>
                          )}
                          <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${lead.is_online ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800 text-sm leading-tight">
                            {lead.full_name || lead.username || 'Anonymous'}
                          </div>
                          <div className="text-xs text-slate-400">@{lead.username}</div>
                          {lead.business_name && (
                            <div className="text-xs text-violet-600 mt-0.5 flex items-center gap-1">
                              <Briefcase className="w-3 h-3" /> {lead.business_name}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="space-y-1">
                        {lead.email && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Mail className="w-3 h-3 flex-shrink-0 text-slate-400" />
                            <span className="truncate max-w-[160px]">{lead.email}</span>
                          </div>
                        )}
                        {lead.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Phone className="w-3 h-3 flex-shrink-0 text-slate-400" /> {lead.phone}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {(() => {
                        const src = getEffectiveSource(lead);
                        const med = getEffectiveMedium(lead);
                        const isAd = !lead.utm_source && src === 'google' && med === 'cpc';
                        return (
                          <>
                            <div className="flex items-center gap-1.5">
                              {getSourceIcon(src)}
                              <span className="text-xs font-medium capitalize text-slate-700">{src}</span>
                              {isAd && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-yellow-100 text-yellow-700 rounded-full font-semibold leading-none">Ad</span>
                              )}
                            </div>
                            {med && (
                              <div className="text-xs text-slate-400 mt-0.5">{med}</div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs text-slate-600">{lead.utm_campaign || '—'}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {getStatusBadge(lead.journeyStatus)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-xs font-medium text-slate-700">{dt.date}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{dt.time}</div>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => openModal(lead)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-violet-100 text-slate-600 hover:text-violet-700 border border-transparent hover:border-violet-200 transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredLeads.length === 0 && (
            <div className="text-center py-16">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Users className="w-7 h-7 text-slate-300" />
              </div>
              <p className="text-sm text-slate-500 font-medium">No leads found</p>
              <p className="text-xs text-slate-400 mt-1">Try adjusting the filters or time range</p>
            </div>
          )}
        </div>

        {/* ── Pagination ── */}
        {filteredLeads.length > PAGE_SIZE && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {Math.min((currentPage - 1) * PAGE_SIZE + 1, filteredLeads.length)}–{Math.min(currentPage * PAGE_SIZE, filteredLeads.length)} of {filteredLeads.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                let page;
                if (totalPages <= 7) page = i + 1;
                else if (currentPage <= 4) page = i + 1;
                else if (currentPage >= totalPages - 3) page = totalPages - 6 + i;
                else page = currentPage - 3 + i;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-lg text-xs font-medium transition ${
                      currentPage === page
                        ? 'bg-violet-600 text-white shadow'
                        : 'border border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 transition"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Footer row */}
        <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex flex-wrap justify-between text-xs text-slate-400 gap-1">
          <span>OTP: {stats.otpOnly} · Face Verified: {stats.faceVerified} · Converted: {stats.completed} · Total: {stats.total}</span>
          {lastUpdated && <span>Last sync: {lastUpdated.toLocaleString('en-IN')}</span>}
        </div>
      </div>

      {/* ── User Detail Modal ── */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={closeModal}>
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h2 className="font-bold text-slate-800 text-base">Lead Profile</h2>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-slate-100 transition">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Avatar + name */}
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  {selectedLead.avatar_url ? (
                    <img src={selectedLead.avatar_url} alt="" className="w-16 h-16 rounded-2xl object-cover ring-2 ring-slate-100 shadow" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center shadow">
                      <span className="text-2xl font-bold text-white">
                        {(selectedLead.full_name || selectedLead.username || 'A')[0].toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${selectedLead.is_online ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 text-lg truncate">{selectedLead.full_name || 'N/A'}</div>
                  <div className="text-sm text-slate-500">@{selectedLead.username}</div>
                  {selectedLead.business_name && (
                    <div className="text-xs text-violet-600 mt-1 flex items-center gap-1">
                      <Briefcase className="w-3 h-3" /> {selectedLead.business_name}
                    </div>
                  )}
                  <div className="mt-1.5">{getStatusBadge(selectedLead.journeyStatus)}</div>
                </div>
                <div className="text-right flex-shrink-0 space-y-1">
                  <div className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    selectedLead.account_status === 'active'    ? 'bg-emerald-100 text-emerald-700' :
                    selectedLead.account_status === 'pending'   ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>{selectedLead.account_status}</div>
                  {selectedLead.is_banned && (
                    <div className="text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded-full">Banned</div>
                  )}
                  <div className={`text-xs px-2.5 py-1 rounded-full font-medium ${selectedLead.is_active ? 'bg-slate-100 text-slate-600' : 'bg-red-50 text-red-500'}`}>
                    {selectedLead.is_active ? 'Active' : 'Inactive'}
                  </div>
                </div>
              </div>

              {/* Bio */}
              {selectedLead.bio && (
                <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 leading-relaxed">
                  {selectedLead.bio}
                </div>
              )}

              {/* Info grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Email',        value: selectedLead.email,         icon: Mail },
                  { label: 'Phone',        value: selectedLead.phone,         icon: Phone },
                  { label: 'Location',     value: selectedLead.location,      icon: MapPin },
                  { label: 'Occupation',   value: selectedLead.occupation,    icon: Briefcase },
                  { label: 'Industry',     value: selectedLead.industry,      icon: Building2 },
                  { label: 'Headline',     value: selectedLead.headline,      icon: Hash },
                  { label: 'Website',      value: selectedLead.website_url,   icon: Link2,  link: true },
                  { label: 'Referral Code',value: selectedLead.referral_code, icon: Star },
                  { label: 'Profile %',    value: selectedLead.profile_completion_percentage != null ? `${selectedLead.profile_completion_percentage}%` : null, icon: Activity },
                  { label: 'Login Count',  value: selectedLead.login_count,   icon: Eye },
                ].filter(f => f.value != null && f.value !== '').map(({ label, value, icon: Icon, link }) => (
                  <div key={label} className="flex items-start gap-2 bg-slate-50 rounded-xl p-3">
                    <div className="w-6 h-6 rounded-lg bg-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Icon className="w-3 h-3 text-slate-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-500">{label}</div>
                      {link ? (
                        <a href={value} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-600 truncate flex items-center gap-1 hover:underline">
                          {value} <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                        </a>
                      ) : (
                        <div className="text-xs text-slate-800 font-medium truncate">{String(value)}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Social links */}
              {(selectedLead.linkedin_url || selectedLead.instagram_url || selectedLead.twitter_url || selectedLead.facebook_url || selectedLead.youtube_url) && (
                <div className="flex flex-wrap gap-2">
                  {[
                    { url: selectedLead.linkedin_url,  icon: Linkedin,  color: 'text-blue-700',  label: 'LinkedIn' },
                    { url: selectedLead.instagram_url, icon: Instagram, color: 'text-pink-500',  label: 'Instagram' },
                    { url: selectedLead.twitter_url,   icon: Twitter,   color: 'text-sky-400',   label: 'Twitter' },
                    { url: selectedLead.facebook_url,  icon: Facebook,  color: 'text-blue-600',  label: 'Facebook' },
                    { url: selectedLead.youtube_url,   icon: Youtube,   color: 'text-red-600',   label: 'YouTube' },
                  ].filter(s => s.url).map(({ url, icon: Icon, color, label }) => (
                    <a key={label} href={url} target="_blank" rel="noopener noreferrer"
                      className={`flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-full text-xs ${color} hover:shadow-sm transition`}>
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </a>
                  ))}
                </div>
              )}

              {/* Traffic Attribution */}
              <div className="border border-dashed border-slate-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" /> Traffic Attribution
                </div>
                {(() => {
                  const effSrc  = getEffectiveSource(selectedLead);
                  const effMed  = getEffectiveMedium(selectedLead);
                  const effCamp = getEffectiveCampaign(selectedLead);
                  const di = parseDeviceInfo(selectedLead);
                  const landingUrl = di.landing_url || '';
                  const referrer  = di.referrer  || '';
                  const fromDeviceInfo = !selectedLead.utm_source;
                  return (
                    <>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Source',   value: effSrc,   showIcon: true },
                          { label: 'Medium',   value: effMed },
                          { label: 'Campaign', value: effCamp },
                        ].map(({ label, value, showIcon }) => (
                          <div key={label}>
                            <div className="text-xs text-slate-400">{label}</div>
                            <div className="flex items-center gap-1 mt-0.5">
                              {showIcon && getSourceIcon(value, 'w-3 h-3')}
                              <span className="text-xs font-semibold text-slate-700 capitalize">{value || '—'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      {fromDeviceInfo && (landingUrl || referrer) && (
                        <div className="mt-3 pt-3 border-t border-dashed border-slate-100 space-y-1.5">
                          {landingUrl && (
                            <div>
                              <div className="text-xs text-slate-400 mb-0.5">Landing URL</div>
                              <a href={landingUrl} target="_blank" rel="noopener noreferrer"
                                className="text-xs text-violet-600 hover:underline break-all flex items-start gap-1">
                                <ExternalLink className="w-3 h-3 flex-shrink-0 mt-0.5" />
                                <span>{landingUrl}</span>
                              </a>
                            </div>
                          )}
                          {referrer && (
                            <div>
                              <div className="text-xs text-slate-400 mb-0.5">Referrer</div>
                              <span className="text-xs text-slate-600 break-all">{referrer}</span>
                            </div>
                          )}
                          <div className="text-[10px] text-slate-400 italic">Source resolved from device info</div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Activity stats */}
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Followers',   value: selectedLead.follower_count || 0 },
                  { label: 'Following',   value: selectedLead.following_count || 0 },
                  { label: 'Connections', value: selectedLead.connections_count || 0 },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-slate-50 rounded-xl py-3">
                    <div className="text-lg font-bold text-slate-800">{value}</div>
                    <div className="text-xs text-slate-400">{label}</div>
                  </div>
                ))}
              </div>

              {/* Timestamps */}
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
                <div className="bg-slate-50 rounded-xl p-3">
                  <div className="font-medium text-slate-600">Joined</div>
                  <div>{formatDateTime(selectedLead.created_at).date} · {formatDateTime(selectedLead.created_at).time}</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3">
                  <div className="font-medium text-slate-600">Last Seen</div>
                  <div>{selectedLead.last_seen ? `${formatDateTime(selectedLead.last_seen).date} · ${formatDateTime(selectedLead.last_seen).time}` : '—'}</div>
                </div>
              </div>

              {/* ── Shop Section ── */}
              {selectedLead.role === 'V' && (
                <div>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5 mb-3">
                    <Store className="w-3.5 h-3.5 text-emerald-500" /> Shop Information
                  </div>

                  {shopLoading ? (
                    <div className="animate-pulse space-y-2">
                      <div className="h-12 bg-slate-100 rounded-xl" />
                      <div className="h-8 bg-slate-100 rounded-xl" />
                      <div className="h-8 bg-slate-100 rounded-xl" />
                    </div>
                  ) : shopData ? (
                    <div className="border border-emerald-100 bg-gradient-to-br from-emerald-50/60 to-teal-50/40 rounded-xl p-4 space-y-3">
                      {/* Shop header row */}
                      <div className="flex items-center gap-3">
                        {shopData.logo_url ? (
                          <img src={shopData.logo_url} alt="" className="w-12 h-12 rounded-xl object-cover shadow ring-2 ring-white" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-emerald-200 flex items-center justify-center shadow">
                            <Store className="w-6 h-6 text-emerald-700" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-slate-800 truncate">{shopData.shop_name}</div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${shopData.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                              {shopData.is_active ? 'Active' : 'Inactive'}
                            </span>
                            {shopData.verified && (
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-100 text-blue-700 flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3" /> Verified
                              </span>
                            )}
                            <span className="text-xs text-slate-400">{shopData.shop_currency}</span>
                          </div>
                        </div>
                      </div>

                      {shopData.shop_description && (
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{shopData.shop_description}</p>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {shopData.shop_email && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Mail className="w-3 h-3 text-slate-400" /> {shopData.shop_email}
                          </div>
                        )}
                        {shopData.shop_phone_number && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Phone className="w-3 h-3 text-slate-400" /> {shopData.shop_phone_number}
                          </div>
                        )}
                        {shopData.website_url && (
                          <a href={shopData.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-violet-600 hover:underline col-span-2">
                            <ExternalLink className="w-3 h-3" /> {shopData.website_url}
                          </a>
                        )}
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Calendar className="w-3 h-3 text-slate-400" /> Created: {formatDateTime(shopData.created_at).date}
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="w-3 h-3 text-slate-400" /> Updated: {formatDateTime(shopData.updated_at).date}
                        </div>
                      </div>

                      {/* Categories */}
                      {Array.isArray(shopData.shop_categories) && shopData.shop_categories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {shopData.shop_categories.slice(0, 8).map((cat, i) => (
                            <span key={i} className="px-2 py-0.5 bg-white border border-emerald-200 text-emerald-700 text-xs rounded-full">
                              {cat}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* SEO info */}
                      {(shopData.seo_title || shopData.canonical_url) && (
                        <div className="bg-white rounded-lg p-3 border border-slate-100 text-xs text-slate-600 space-y-1.5">
                          <div className="font-semibold text-slate-700 uppercase tracking-wide text-xs">SEO</div>
                          {shopData.seo_title && <div><span className="text-slate-400">Title: </span>{shopData.seo_title}</div>}
                          {shopData.seo_description && (
                            <div className="line-clamp-2"><span className="text-slate-400">Desc: </span>{shopData.seo_description}</div>
                          )}
                          {shopData.canonical_url && (
                            <a href={shopData.canonical_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-violet-600 hover:underline break-all">
                              <ExternalLink className="w-3 h-3 flex-shrink-0" /> {shopData.canonical_url}
                            </a>
                          )}
                          <div className="flex gap-3 text-slate-500">
                            <span>Index: {shopData.robots_index ? '✓' : '✗'}</span>
                            <span>Follow: {shopData.robots_follow ? '✓' : '✗'}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-slate-50 rounded-xl text-xs text-slate-400">
                      No shop record found for this seller.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
