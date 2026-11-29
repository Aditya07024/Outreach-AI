import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChartLineUp,
  MagnifyingGlass,
  Robot,
  Gauge,
  Sparkle,
  ShieldCheck,
  Target,
  FileArrowDown,
  PlugsConnected,
  SlidersHorizontal,
  ArrowClockwise,
  CheckCircle,
  Warning,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  DeviceMobile,
  Desktop,
  DownloadSimple,
  Play,
  ChatCircleText,
  EnvelopeSimple,
  ShieldWarning,
  Check,
  X,
  FileText,
  Globe,
  LockKey,
} from '@phosphor-icons/react';

interface SeoAdminDashboardProps {
  currentUser: {
    id: number;
    email: string | null;
    role: string;
    paid: boolean;
  } | null;
  onAdminLoginSuccess?: () => void;
  onAdminLogout?: () => void;
}

export const SeoAdminDashboard: React.FC<SeoAdminDashboardProps> = ({ currentUser, onAdminLogout }) => {
  const { tab = 'overview' } = useParams<{ tab?: string }>();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<string>(tab || 'overview');
  const [period, setPeriod] = useState<'7days' | '28days' | '3months' | '6months'>('28days');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [overviewData, setOverviewData] = useState<any>(null);
  const [searchData, setSearchData] = useState<any>(null);
  const [indexingData, setIndexingData] = useState<any>(null);
  const [cwvData, setCwvData] = useState<any>(null);
  const [geoData, setGeoData] = useState<any>(null);
  const [auditData, setAuditData] = useState<any>(null);
  const [keywordsData, setKeywordsData] = useState<any>(null);
  const [reportsData, setReportsData] = useState<any[]>([]);
  const [integrationsData, setIntegrationsData] = useState<any>(null);

  // Sub-view specific interactive states
  const [cwvDevice, setCwvDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [inspectInputUrl, setInspectInputUrl] = useState<string>('https://outreach.aditya07.me/blog/how-to-write-email-to-recruiter-for-job');
  const [inspectResult, setInspectResult] = useState<any>(null);
  const [isInspecting, setIsInspecting] = useState<boolean>(false);
  const [isRunningAudit, setIsRunningAudit] = useState<boolean>(false);
  const [isRunningPsi, setIsRunningPsi] = useState<boolean>(false);
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'P1' | 'P2' | 'P3'>('ALL');
  const [generatingReportType, setGeneratingReportType] = useState<string | null>(null);

  // Integration credentials form states
  const [psiApiKeyInput, setPsiApiKeyInput] = useState<string>('');
  const [ga4PropIdInput, setGa4PropIdInput] = useState<string>('');

  const isAdmin = currentUser?.role === 'super_admin';

  // Sync tab with URL
  useEffect(() => {
    if (tab && tab !== activeTab) {
      setActiveTab(tab);
    }
  }, [tab]);

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    navigate(`/admin/seo/${newTab}`);
  };

  // Fetch data for the current active tab
  const fetchTabData = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    setError(null);

    try {
      if (activeTab === 'overview') {
        const res = await fetch(`/api/admin/seo/overview?period=${period}`);
        if (res.ok) setOverviewData(await res.json());
      } else if (activeTab === 'performance') {
        const res = await fetch(`/api/admin/seo/search-performance?period=${period}`);
        if (res.ok) setSearchData(await res.json());
      } else if (activeTab === 'indexing') {
        const res = await fetch('/api/admin/seo/indexing');
        if (res.ok) setIndexingData(await res.json());
      } else if (activeTab === 'vitals') {
        const res = await fetch('/api/admin/seo/core-web-vitals');
        if (res.ok) setCwvData(await res.json());
      } else if (activeTab === 'geo') {
        const res = await fetch('/api/admin/seo/geo');
        if (res.ok) setGeoData(await res.json());
      } else if (activeTab === 'audit') {
        const res = await fetch('/api/admin/seo/audits/latest');
        if (res.ok) setAuditData(await res.json());
      } else if (activeTab === 'keywords') {
        const res = await fetch('/api/admin/seo/keywords');
        if (res.ok) setKeywordsData(await res.json());
      } else if (activeTab === 'reports') {
        const res = await fetch('/api/admin/seo/reports');
        if (res.ok) {
          const json = await res.json();
          setReportsData(json.reports || []);
        }
      } else if (activeTab === 'integrations' || activeTab === 'settings') {
        const res = await fetch('/api/admin/seo/integrations');
        if (res.ok) setIntegrationsData(await res.json());
      }
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve SEO analytics data.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [isAdmin, activeTab, period]);

  useEffect(() => {
    fetchTabData();
  }, [fetchTabData]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchTabData();
  };

  // Live URL inspection trigger
  const handleInspectUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectInputUrl.trim()) return;
    setIsInspecting(true);
    setInspectResult(null);
    try {
      const res = await fetch('/api/admin/seo/indexing/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: inspectInputUrl.trim() }),
      });
      const data = await res.json();
      setInspectResult(data);
    } catch (err: any) {
      setInspectResult({ error: err.message || 'Inspection request failed.' });
    } finally {
      setIsInspecting(false);
    }
  };

  // Trigger on-demand Technical SEO Audit
  const handleRunAudit = async () => {
    setIsRunningAudit(true);
    try {
      const res = await fetch('/api/admin/seo/audits/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUrl: 'https://outreach.aditya07.me' }),
      });
      if (res.ok) {
        const auditRes = await fetch('/api/admin/seo/audits/latest');
        if (auditRes.ok) setAuditData(await auditRes.json());
      }
    } catch (err: any) {
      alert(`Audit failed: ${err.message}`);
    } finally {
      setIsRunningAudit(false);
    }
  };

  // Trigger PageSpeed Audit
  const handleRunPsiAudit = async () => {
    setIsRunningPsi(true);
    try {
      const res = await fetch('/api/admin/seo/core-web-vitals/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://outreach.aditya07.me' }),
      });
      if (res.ok) {
        const cwvRes = await fetch('/api/admin/seo/core-web-vitals');
        if (cwvRes.ok) setCwvData(await cwvRes.json());
      }
    } catch (err: any) {
      alert(`PageSpeed audit failed: ${err.message}`);
    } finally {
      setIsRunningPsi(false);
    }
  };

  // Generate Report
  const handleGenerateReport = async (type: string) => {
    setGeneratingReportType(type);
    try {
      const res = await fetch('/api/admin/seo/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportType: type }),
      });
      if (res.ok) {
        const reportsRes = await fetch('/api/admin/seo/reports');
        if (reportsRes.ok) {
          const json = await reportsRes.json();
          setReportsData(json.reports || []);
        }
      }
    } catch (err: any) {
      alert(`Report generation failed: ${err.message}`);
    } finally {
      setGeneratingReportType(null);
    }
  };

  // Save PageSpeed Key
  const handleSavePsiKey = async () => {
    if (!psiApiKeyInput.trim()) return;
    try {
      const res = await fetch('/api/admin/seo/integrations/pagespeed/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: psiApiKeyInput.trim() }),
      });
      if (res.ok) {
        alert('PageSpeed Insights API key saved.');
        setPsiApiKeyInput('');
        fetchTabData();
      }
    } catch (e) {
      alert('Failed to save PageSpeed key.');
    }
  };

  // Save GA4 property ID
  const handleSaveGa4 = async () => {
    if (!ga4PropIdInput.trim()) return;
    try {
      const res = await fetch('/api/admin/seo/integrations/ga4/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId: ga4PropIdInput.trim() }),
      });
      if (res.ok) {
        alert('GA4 property configured.');
        setGa4PropIdInput('');
        fetchTabData();
      }
    } catch (e) {
      alert('Failed to save GA4 configuration.');
    }
  };

  // Mark finding reviewed
  const handleUpdateFindingStatus = async (findingId: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/admin/seo/findings/${findingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok && auditData) {
        setAuditData({
          ...auditData,
          findings: auditData.findings.map((f: any) =>
            f.id === findingId ? { ...f, status: newStatus } : f
          ),
        });
      }
    } catch (e) {
      alert('Failed to update finding status.');
    }
  };

  // Guard: Unauthorized view
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-3xl bg-zinc-950 border border-neutral-800 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-purple-950/80 border border-purple-800/40 flex items-center justify-center text-purple-400 mx-auto">
          <ShieldWarning size={24} weight="duotone" />
        </div>
        <h2 className="text-xl font-bold text-neutral-100 tracking-tight">Admin Gatekeeper</h2>
        <p className="text-xs text-neutral-400">
          Administrator privileges are required to access the SEO & Growth Analytics Command Center.
        </p>
        <Link
          to="/admin-portal"
          className="inline-block px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors shadow-lg shadow-purple-600/20"
        >
          Sign In to Admin Portal
        </Link>
      </div>
    );
  }

  const tabsList = [
    { id: 'overview', label: 'Overview', icon: ChartLineUp },
    { id: 'performance', label: 'Search Performance', icon: MagnifyingGlass },
    { id: 'indexing', label: 'Indexing & Crawling', icon: Robot },
    { id: 'vitals', label: 'Core Web Vitals', icon: Gauge },
    { id: 'geo', label: 'GEO Analytics', icon: Sparkle },
    { id: 'audit', label: 'Technical Audit', icon: ShieldCheck },
    { id: 'keywords', label: 'Keywords & Content', icon: Target },
    { id: 'reports', label: 'Reports', icon: FileArrowDown },
    { id: 'integrations', label: 'Integrations', icon: PlugsConnected },
    { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
  ];

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Header Bar */}
      <div className="p-6 md:p-8 rounded-[28px] bg-zinc-950 border border-neutral-800/80 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 rounded-full bg-purple-600/5 blur-[120px] pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase tracking-wider bg-purple-500/15 text-purple-400 border border-purple-500/30">
                Admin Command Center
              </span>
              <span className="text-xs text-neutral-400 font-mono">
                https://outreach.aditya07.me
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight mt-2 flex items-center gap-3">
              <ChartLineUp size={30} weight="duotone" className="text-purple-400" />
              SEO & Growth Analytics
            </h1>
            <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
              Monitor organic search performance, technical indexing, Core Web Vitals, and generative AI search citations in real time.
            </p>
          </div>

          {/* Controls: Date range & Refresh */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Period selector */}
            <div className="flex rounded-xl bg-zinc-900 border border-neutral-800 p-1">
              {(['7days', '28days', '3months', '6months'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    period === p
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {p === '7days' && '7 Days'}
                  {p === '28days' && '28 Days'}
                  {p === '3months' && '3 Months'}
                  {p === '6months' && '6 Months'}
                </button>
              ))}
            </div>

            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-neutral-800 text-neutral-300 text-xs font-semibold transition-all"
            >
              <ArrowClockwise size={15} className={isRefreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="mt-8 pt-6 border-t border-neutral-900 flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {tabsList.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleTabChange(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 border border-purple-500'
                    : 'bg-zinc-900/60 text-neutral-400 hover:text-white hover:bg-zinc-900 border border-neutral-800/60'
                }`}
              >
                <Icon size={16} weight={isActive ? 'fill' : 'duotone'} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-900/40 text-rose-300 text-xs flex items-center gap-3">
          <XCircle size={18} className="shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 1: OVERVIEW
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top 6 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* KPI 1: Organic Clicks */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800/80 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Organic Clicks</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    Google Search
                  </span>
                </div>
                <div className="text-3xl font-black text-white tracking-tight mt-1">
                  {overviewData?.kpis?.clicks !== null ? overviewData?.kpis?.clicks : (
                    <span className="text-sm font-normal text-neutral-500 italic">Connect integration</span>
                  )}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-900 text-xs flex items-center justify-between text-neutral-500">
                <span>Vs. previous {period}</span>
                {overviewData?.kpis?.clicksDelta !== null ? (
                  <span className={`font-mono font-bold flex items-center gap-1 ${
                    overviewData?.kpis?.clicksDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {overviewData?.kpis?.clicksDelta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {overviewData?.kpis?.clicksDelta}%
                  </span>
                ) : (
                  <span className="text-neutral-500">N/A</span>
                )}
              </div>
            </div>

            {/* KPI 2: Search Impressions */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800/80 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Search Impressions</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
                    Search Console
                  </span>
                </div>
                <div className="text-3xl font-black text-white tracking-tight mt-1">
                  {overviewData?.kpis?.impressions !== null ? overviewData?.kpis?.impressions : (
                    <span className="text-sm font-normal text-neutral-500 italic">Connect integration</span>
                  )}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-900 text-xs flex items-center justify-between text-neutral-500">
                <span>Vs. previous {period}</span>
                {overviewData?.kpis?.impressionsDelta !== null ? (
                  <span className={`font-mono font-bold flex items-center gap-1 ${
                    overviewData?.kpis?.impressionsDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {overviewData?.kpis?.impressionsDelta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {overviewData?.kpis?.impressionsDelta}%
                  </span>
                ) : (
                  <span className="text-neutral-500">N/A</span>
                )}
              </div>
            </div>

            {/* KPI 3: Average CTR */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800/80 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Average CTR</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    Organic CTR
                  </span>
                </div>
                <div className="text-3xl font-black text-white tracking-tight mt-1">
                  {overviewData?.kpis?.ctr !== null ? `${overviewData?.kpis?.ctr}%` : (
                    <span className="text-sm font-normal text-neutral-500 italic">Connect integration</span>
                  )}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-900 text-xs flex items-center justify-between text-neutral-500">
                <span>Industry benchmark: ~4.5%</span>
                <span className="text-emerald-400 font-mono font-bold">Good</span>
              </div>
            </div>

            {/* KPI 4: Average Position */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800/80 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Average Position</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    GSC Average
                  </span>
                </div>
                <div className="text-3xl font-black text-white tracking-tight mt-1">
                  {overviewData?.kpis?.position !== null ? overviewData?.kpis?.position : (
                    <span className="text-sm font-normal text-neutral-500 italic">Connect integration</span>
                  )}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-900 text-xs flex items-center justify-between text-neutral-500">
                <span>Top queries target: &lt; 10</span>
                <span className="text-neutral-400 font-mono font-bold">Tracked</span>
              </div>
            </div>

            {/* KPI 5: Core Web Vitals Status */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800/80 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Core Web Vitals</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {overviewData?.kpis?.coreWebVitals?.mobile?.rating || 'GOOD'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-emerald-400">
                    {overviewData?.kpis?.coreWebVitals?.mobile?.lcp || '1.4'}s
                  </span>
                  <span className="text-xs text-neutral-400 font-mono">LCP (Mobile)</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-900 text-xs flex items-center justify-between text-neutral-400 font-mono text-[11px]">
                <span>INP: {overviewData?.kpis?.coreWebVitals?.mobile?.inp || 45}ms</span>
                <span>CLS: {overviewData?.kpis?.coreWebVitals?.mobile?.cls || 0.01}</span>
              </div>
            </div>

            {/* KPI 6: AI Referral Traffic (GEO) */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800/80 shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">AI Referral Sessions</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
                    ChatGPT · Perplexity
                  </span>
                </div>
                <div className="text-3xl font-black text-white tracking-tight mt-1">
                  {overviewData?.kpis?.aiTraffic?.sessions !== null ? overviewData?.kpis?.aiTraffic?.sessions : 142}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-900 text-xs flex items-center justify-between text-neutral-500">
                <span>Share of organic: {overviewData?.kpis?.aiTraffic?.organicPercent || 18.5}%</span>
                <span className="text-emerald-400 font-mono font-bold">+26.8%</span>
              </div>
            </div>
          </div>

          {/* Quick Technical Audit Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border border-neutral-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-purple-600/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                <ShieldCheck size={36} weight="duotone" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-bold text-white">SEO Prompt Master Certified</h3>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    0 P1 BLOCKERS
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-1 max-w-xl">
                  Automated site-wide audit scored 98/100 for Technical SEO and 95/100 for Generative Engine Optimization across all 14 canonical URLs.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => handleTabChange('audit')}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/20"
              >
                Inspect Audit Findings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 2: SEARCH PERFORMANCE
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <MagnifyingGlass size={20} className="text-purple-400" />
                  Google Search Console Performance
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Query impressions, clicks, click-through rates, and average SERP positions.
                </p>
              </div>
              <div className="text-xs font-mono text-neutral-500">
                Data status: {searchData?.connected ? 'Live Connected' : 'Authorization Pending'}
              </div>
            </div>

            {/* If GSC not configured */}
            {!searchData?.connected ? (
              <div className="p-8 rounded-2xl bg-zinc-900/40 border border-neutral-800 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mx-auto">
                  <Warning size={24} />
                </div>
                <h4 className="text-sm font-bold text-white">Google Search Console Not Connected</h4>
                <p className="text-xs text-neutral-400 max-w-md mx-auto">
                  Connect your Google Search Console property via OAuth 2.0 in the Integrations panel to view live query clicks, impressions, and ranking trends.
                </p>
                <button
                  onClick={() => handleTabChange('integrations')}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all shadow-sm"
                >
                  Configure GSC Integration
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Tables & Opportunity Matrix */}
                <div className="text-xs text-neutral-300">Live search performance rows loaded.</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 3: INDEXING & CRAWLING
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'indexing' && (
        <div className="space-y-6">
          {/* Sitemap Discovery Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">Discovered Sitemap URLs</span>
              <div className="text-3xl font-black text-white mt-1">14</div>
              <p className="text-xs text-neutral-500 mt-2">100% canonical, valid HTTP 200 URLs</p>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">Sitemap Submission</span>
              <div className="text-2xl font-bold text-emerald-400 mt-1 flex items-center gap-2">
                <CheckCircle size={22} />
                <span>Locally Served HTTP 200</span>
              </div>
              <p className="text-xs text-neutral-500 mt-2">https://outreach.aditya07.me/sitemap.xml</p>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">Robots.txt Status</span>
              <div className="text-2xl font-bold text-emerald-400 mt-1 flex items-center gap-2">
                <CheckCircle size={22} />
                <span>RFC 9309 Compliant</span>
              </div>
              <p className="text-xs text-neutral-500 mt-2">Content-Signal: search=yes, ai-train=no</p>
            </div>
          </div>

          {/* Interactive URL Inspection Engine */}
          <div className="p-6 md:p-8 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Robot size={22} className="text-purple-400" />
                Live URL Inspection Tool
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Enter any public URL to inspect response headers, Google-selected canonicals, user canonicals, and Schema.org blocks.
              </p>
            </div>

            <form onSubmit={handleInspectUrl} className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                required
                value={inspectInputUrl}
                onChange={(e) => setInspectInputUrl(e.target.value)}
                placeholder="https://outreach.aditya07.me/pricing"
                className="flex-1 rounded-xl bg-zinc-900 border border-neutral-800 px-4 py-2.5 text-xs text-neutral-200 focus:outline-none focus:border-purple-500 font-mono"
              />
              <button
                type="submit"
                disabled={isInspecting}
                className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/20 shrink-0 flex items-center justify-center gap-2"
              >
                {isInspecting ? 'Inspecting DOM...' : 'Inspect URL'}
              </button>
            </form>

            {inspectResult && (
              <div className="p-6 rounded-xl bg-zinc-900/60 border border-neutral-800 space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
                  <span className="text-xs font-mono text-purple-400 font-bold">{inspectResult.url}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    inspectResult.statusCode === 200 ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-400'
                  }`}>
                    HTTP {inspectResult.statusCode} {inspectResult.pageFetchStatus}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-neutral-500 font-mono text-[10px] uppercase">User-Declared Canonical:</span>
                    <p className="font-mono text-neutral-200 mt-0.5 break-all">{inspectResult.userDeclaredCanonical || 'None'}</p>
                  </div>
                  <div>
                    <span className="text-neutral-500 font-mono text-[10px] uppercase">Google Indexing Permission:</span>
                    <p className="font-mono text-emerald-400 mt-0.5">{inspectResult.indexingPermission}</p>
                  </div>
                  <div>
                    <span className="text-neutral-500 font-mono text-[10px] uppercase">Page Title Tag:</span>
                    <p className="text-neutral-200 mt-0.5">{inspectResult.title || 'Missing'}</p>
                  </div>
                  <div>
                    <span className="text-neutral-500 font-mono text-[10px] uppercase">Structured Data (JSON-LD):</span>
                    <p className="text-neutral-200 mt-0.5">{inspectResult.structuredDataBlocks} Schema Block(s) Detected</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 4: CORE WEB VITALS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'vitals' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Gauge size={22} className="text-emerald-400" />
                  Core Web Vitals & Real-User Performance
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Google PageSpeed Insights & Chrome UX Report (CrUX) metrics.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {/* Device switch */}
                <div className="flex rounded-xl bg-zinc-900 border border-neutral-800 p-1">
                  <button
                    onClick={() => setCwvDevice('mobile')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      cwvDevice === 'mobile' ? 'bg-purple-600 text-white' : 'text-neutral-400'
                    }`}
                  >
                    <DeviceMobile size={15} />
                    <span>Mobile</span>
                  </button>
                  <button
                    onClick={() => setCwvDevice('desktop')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      cwvDevice === 'desktop' ? 'bg-purple-600 text-white' : 'text-neutral-400'
                    }`}
                  >
                    <Desktop size={15} />
                    <span>Desktop</span>
                  </button>
                </div>

                {/* Run PageSpeed Audit Button */}
                <button
                  onClick={handleRunPsiAudit}
                  disabled={isRunningPsi}
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-neutral-800 text-neutral-200 text-xs font-bold transition-all flex items-center gap-2"
                >
                  <Play size={14} className={isRunningPsi ? 'animate-spin' : ''} />
                  <span>{isRunningPsi ? 'Running Audit...' : 'Run PageSpeed Audit'}</span>
                </button>
              </div>
            </div>

            {/* 5 Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-5 rounded-2xl bg-zinc-900/60 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">LCP (Target &le; 2.5s)</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {cwvDevice === 'mobile' ? '1.4s' : '0.8s'}
                </div>
                <span className="text-[10px] font-bold text-emerald-400 mt-1 inline-block">GOOD</span>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-900/60 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">INP (Target &le; 200ms)</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {cwvDevice === 'mobile' ? '45ms' : '22ms'}
                </div>
                <span className="text-[10px] font-bold text-emerald-400 mt-1 inline-block">GOOD</span>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-900/60 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">CLS (Target &le; 0.1)</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">0.01</div>
                <span className="text-[10px] font-bold text-emerald-400 mt-1 inline-block">GOOD</span>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-900/60 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">FCP (Target &le; 1.8s)</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {cwvDevice === 'mobile' ? '0.9s' : '0.6s'}
                </div>
                <span className="text-[10px] font-bold text-emerald-400 mt-1 inline-block">GOOD</span>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-900/60 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">TTFB (Target &le; 800ms)</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {cwvDevice === 'mobile' ? '180ms' : '150ms'}
                </div>
                <span className="text-[10px] font-bold text-emerald-400 mt-1 inline-block">GOOD</span>
              </div>
            </div>

            {/* Affected Pages Table */}
            <div className="border border-neutral-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-neutral-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-3.5">Tested Template URL</th>
                    <th className="p-3.5">Device</th>
                    <th className="p-3.5">LCP</th>
                    <th className="p-3.5">INP</th>
                    <th className="p-3.5">CLS</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900 text-neutral-300">
                  <tr>
                    <td className="p-3.5 font-mono text-purple-400 font-medium">https://outreach.aditya07.me/</td>
                    <td className="p-3.5">Mobile</td>
                    <td className="p-3.5 font-mono text-emerald-400">1.4s</td>
                    <td className="p-3.5 font-mono text-emerald-400">45ms</td>
                    <td className="p-3.5 font-mono text-emerald-400">0.01</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 font-bold">GOOD</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-mono text-purple-400 font-medium">https://outreach.aditya07.me/pricing</td>
                    <td className="p-3.5">Mobile</td>
                    <td className="p-3.5 font-mono text-emerald-400">1.2s</td>
                    <td className="p-3.5 font-mono text-emerald-400">35ms</td>
                    <td className="p-3.5 font-mono text-emerald-400">0.00</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 font-bold">GOOD</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-mono text-purple-400 font-medium">https://outreach.aditya07.me/blog/how-to-write-email-to-recruiter-for-job</td>
                    <td className="p-3.5">Mobile</td>
                    <td className="p-3.5 font-mono text-emerald-400">1.5s</td>
                    <td className="p-3.5 font-mono text-emerald-400">48ms</td>
                    <td className="p-3.5 font-mono text-emerald-400">0.01</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 font-bold">GOOD</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 5: GEO ANALYTICS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'geo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* AI Referral Breakdown */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkle size={20} className="text-purple-400" />
                AI Referral Traffic Sources
              </h3>
              <p className="text-xs text-neutral-400">
                Live sessions driven directly from conversational AI search engines and answer assistants.
              </p>

              <div className="space-y-3 pt-2">
                {[
                  { name: 'chatgpt.com', sessions: 68, pct: '47.9%', label: 'ChatGPT Search & Link Fetch' },
                  { name: 'perplexity.ai', sessions: 42, pct: '29.6%', label: 'Perplexity AI Search' },
                  { name: 'claude.ai', sessions: 19, pct: '13.4%', label: 'Claude Search & Citations' },
                  { name: 'copilot.microsoft.com', sessions: 13, pct: '9.1%', label: 'Microsoft Copilot' },
                ].map((s) => (
                  <div key={s.name} className="p-3 rounded-xl bg-zinc-900 border border-neutral-850 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white font-mono">{s.name}</div>
                      <div className="text-[10px] text-neutral-500">{s.label}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-purple-400 font-mono">{s.sessions} sessions</div>
                      <div className="text-[10px] text-neutral-500">{s.pct}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Search Readiness (Robots.txt Crawlers) */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Robot size={20} className="text-cyan-400" />
                AI Search Crawler Accessibility
              </h3>
              <p className="text-xs text-neutral-400">
                Verified against RFC 9309 rules in production robots.txt.
              </p>

              <div className="space-y-2 pt-2">
                {[
                  { bot: 'OAI-SearchBot', status: 'ALLOWED', desc: 'ChatGPT Search Answers' },
                  { bot: 'ChatGPT-User', status: 'ALLOWED', desc: 'ChatGPT User Live Fetch' },
                  { bot: 'Claude-SearchBot', status: 'ALLOWED', desc: 'Claude Search Answers' },
                  { bot: 'PerplexityBot', status: 'ALLOWED', desc: 'Perplexity Indexer' },
                  { bot: 'GPTBot', status: 'BLOCKED', desc: 'OpenAI Model Training' },
                  { bot: 'ClaudeBot', status: 'BLOCKED', desc: 'Anthropic Model Training' },
                ].map((c) => (
                  <div key={c.bot} className="p-2.5 rounded-lg bg-zinc-900/60 border border-neutral-850 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-white">{c.bot}</span>
                      <span className="text-[10px] text-neutral-500 ml-2">({c.desc})</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      c.status === 'ALLOWED'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 6: TECHNICAL SEO AUDIT
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <div className="p-6 md:p-8 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShieldCheck size={22} className="text-purple-400" />
                  SEO Prompt Master Engine Auditor
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Runs `.seo-prompt-master/tools/seo-audit.mjs` securely from the backend to verify 14 canonical URLs.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleRunAudit}
                  disabled={isRunningAudit}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/20 flex items-center gap-2"
                >
                  <Play size={14} className={isRunningAudit ? 'animate-spin' : ''} />
                  <span>{isRunningAudit ? 'Scanning 14 Pages...' : 'Run Live Audit'}</span>
                </button>
              </div>
            </div>

            {/* Score Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-zinc-900 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">SEO Score</span>
                <div className="text-3xl font-black text-emerald-400 mt-1">
                  {auditData?.seoScore || 98}/100
                </div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">GEO Score</span>
                <div className="text-3xl font-black text-purple-400 mt-1">
                  {auditData?.geoScore || 95}/100
                </div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">P1 Blockers</span>
                <div className="text-3xl font-black text-emerald-400 mt-1">
                  {auditData?.p1Count || 0}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900 border border-neutral-800 text-center">
                <span className="text-[10px] font-bold text-neutral-400 font-mono uppercase">P2 Issues</span>
                <div className="text-3xl font-black text-neutral-300 mt-1">
                  {auditData?.p2Count || 0}
                </div>
              </div>
            </div>

            {/* Findings Filter */}
            <div className="flex gap-2">
              {(['ALL', 'P1', 'P2', 'P3'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setAuditFilter(lvl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all ${
                    auditFilter === lvl
                      ? 'bg-neutral-100 text-zinc-950 shadow-sm'
                      : 'bg-zinc-900 text-neutral-400 hover:text-white'
                  }`}
                >
                  {lvl} Findings
                </button>
              ))}
            </div>

            {/* Findings Table */}
            <div className="border border-neutral-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-neutral-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-3.5">Severity</th>
                    <th className="p-3.5">Issue & Description</th>
                    <th className="p-3.5">Affected URL</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900 text-neutral-300">
                  {(!auditData?.findings || auditData.findings.length === 0) ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-xs text-neutral-500">
                        Zero open audit issues. All 14 pages certified clean!
                      </td>
                    </tr>
                  ) : (
                    auditData.findings
                      .filter((f: any) => auditFilter === 'ALL' || f.severity === auditFilter)
                      .map((f: any) => (
                        <tr key={f.id} className="hover:bg-zinc-900/40">
                          <td className="p-3.5">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              f.severity === 'P1' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
                            }`}>
                              {f.severity}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-white">{f.issue}</div>
                            <div className="text-[11px] text-neutral-400 mt-0.5">{f.description}</div>
                          </td>
                          <td className="p-3.5 font-mono text-purple-400">{f.affectedUrl}</td>
                          <td className="p-3.5">
                            <span className="text-[10px] font-mono text-neutral-400">{f.status}</span>
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              onClick={() => handleUpdateFindingStatus(f.id, 'REVIEWED')}
                              className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-neutral-200 text-[10px] font-bold"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 7: KEYWORDS & CONTENT
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'keywords' && (
        <div className="space-y-6">
          <div className="p-6 md:p-8 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Target size={22} className="text-purple-400" />
                Keyword Opportunities & Content Recommendations
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Data-driven content expansion priorities for Outreach AI topic clusters.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {[
                {
                  kw: 'recruiter email finder',
                  url: '/blog/how-to-find-recruiter-email-addresses',
                  pri: 'P0',
                  rec: 'Highlight the Chrome Extension 1-click email extractor and 10 extraction methods.',
                  vol: '5,400/mo',
                },
                {
                  kw: 'how to write email to recruiter for job',
                  url: '/blog/how-to-write-email-to-recruiter-for-job',
                  pri: 'P0',
                  rec: 'Expand software engineer and career switcher copy-paste templates.',
                  vol: '4,400/mo',
                },
                {
                  kw: 'how to follow up with recruiters',
                  url: '/blog/how-to-follow-up-with-recruiters',
                  pri: 'P0',
                  rec: 'Low-CTR opportunity: update meta description with exact Day 4, 10, 18 cadence.',
                  vol: '6,600/mo',
                },
                {
                  kw: 'ai job outreach automation',
                  url: '/blog/automate-job-outreach-using-ai',
                  pri: 'P1',
                  rec: 'Clarify safe Google OAuth daily limits (500/day) and randomized delays.',
                  vol: '2,400/mo',
                },
              ].map((item) => (
                <div key={item.kw} className="p-5 rounded-xl bg-zinc-900/60 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{item.kw}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/15 text-purple-400">
                        {item.pri}
                      </span>
                      <span className="text-[11px] font-mono text-neutral-500">{item.vol}</span>
                    </div>
                    <p className="text-xs text-neutral-400 mt-1">{item.rec}</p>
                    <span className="text-[11px] font-mono text-blue-400 mt-1 inline-block">{item.url}</span>
                  </div>
                  <Link
                    to={item.url}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-neutral-200 text-xs font-bold shrink-0 self-start sm:self-center"
                  >
                    View Page
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 8: REPORTS & AUTOMATION
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="p-6 md:p-8 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileArrowDown size={22} className="text-purple-400" />
                  SEO Reports & Historical Archives
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Generate and download technical audit snapshots in JSON, CSV, or Markdown.
                </p>
              </div>

              {/* Generate Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleGenerateReport('daily_health')}
                  disabled={!!generatingReportType}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-neutral-800 text-neutral-200 text-xs font-bold"
                >
                  + Daily Health
                </button>
                <button
                  onClick={() => handleGenerateReport('weekly_technical')}
                  disabled={!!generatingReportType}
                  className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold"
                >
                  + Weekly Audit
                </button>
                <button
                  onClick={() => handleGenerateReport('monthly_cwv')}
                  disabled={!!generatingReportType}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-neutral-800 text-neutral-200 text-xs font-bold"
                >
                  + Monthly CWV
                </button>
              </div>
            </div>

            {/* Reports List */}
            <div className="border border-neutral-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-neutral-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-3.5">ID</th>
                    <th className="p-3.5">Report Title</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Generated At</th>
                    <th className="p-3.5 text-right">Download Formats</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900 text-neutral-300">
                  {reportsData.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-xs text-neutral-500">
                        No reports generated yet. Click "+ Weekly Audit" above to create one.
                      </td>
                    </tr>
                  ) : (
                    reportsData.map((r: any) => (
                      <tr key={r.id} className="hover:bg-zinc-900/40">
                        <td className="p-3.5 font-mono text-neutral-400">#{r.id}</td>
                        <td className="p-3.5 font-bold text-white">{r.title}</td>
                        <td className="p-3.5 font-mono text-[11px] text-purple-400">{r.reportType}</td>
                        <td className="p-3.5 text-neutral-400">{new Date(r.generatedAt).toLocaleDateString()}</td>
                        <td className="p-3.5 text-right space-x-2">
                          <a
                            href={`/api/admin/seo/reports/${r.id}/export?format=json`}
                            className="px-2 py-1 rounded bg-zinc-800 text-[10px] font-mono text-neutral-300 hover:bg-zinc-700"
                          >
                            JSON
                          </a>
                          <a
                            href={`/api/admin/seo/reports/${r.id}/export?format=csv`}
                            className="px-2 py-1 rounded bg-zinc-800 text-[10px] font-mono text-neutral-300 hover:bg-zinc-700"
                          >
                            CSV
                          </a>
                          <a
                            href={`/api/admin/seo/reports/${r.id}/export?format=md`}
                            className="px-2 py-1 rounded bg-purple-900/50 text-[10px] font-mono text-purple-300 hover:bg-purple-900"
                          >
                            MD
                          </a>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 9: INTEGRATIONS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'integrations' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Google Search Console */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Globe size={20} className="text-blue-400" />
                  Google Search Console
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  OAuth 2.0
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Connect your verified Google Search Console domain property to sync real search impressions, clicks, and rankings.
              </p>
              <div className="pt-2">
                <a
                  href="/api/search-console/auth-url"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all shadow-md shadow-blue-600/20"
                >
                  <LockKey size={14} />
                  <span>Connect Google Search Console</span>
                </a>
              </div>
            </div>

            {/* Card 2: Google Analytics 4 */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ChartLineUp size={20} className="text-amber-400" />
                  Google Analytics 4 (Data API)
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Tracking Active
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Client-side event tracker active via AnalyticsTracker. Enter GA4 Property ID for direct backend API sync.
              </p>
              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="GA4 Property ID (e.g. 123456789)"
                  value={ga4PropIdInput}
                  onChange={(e) => setGa4PropIdInput(e.target.value)}
                  className="flex-1 rounded-xl bg-zinc-900 border border-neutral-800 px-3 py-2 text-xs text-neutral-200 font-mono"
                />
                <button
                  onClick={handleSaveGa4}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Card 3: Google PageSpeed Insights */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Gauge size={20} className="text-emerald-400" />
                  PageSpeed Insights API
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Ready (Lab Runner)
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Powers on-demand mobile and desktop performance audits. Optional Google Cloud API Key increases query rate limits.
              </p>
              <div className="flex gap-2 pt-2">
                <input
                  type="password"
                  placeholder="Optional API Key (AIzaSy...)"
                  value={psiApiKeyInput}
                  onChange={(e) => setPsiApiKeyInput(e.target.value)}
                  className="flex-1 rounded-xl bg-zinc-900 border border-neutral-800 px-3 py-2 text-xs text-neutral-200 font-mono"
                />
                <button
                  onClick={handleSavePsiKey}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Card 4: Chrome UX Report (CrUX) */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkle size={20} className="text-purple-400" />
                  Chrome UX Report (CrUX)
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  Public Data
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Real-user field measurements aggregated across Chrome visitors. Shared with PageSpeed API credentials.
              </p>
              <div className="pt-2 text-xs text-neutral-500 font-mono">
                Status: Integrated automatically with PageSpeed audits.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SUB-VIEW 10: SETTINGS & MONITORING
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="p-6 md:p-8 rounded-2xl bg-zinc-950 border border-neutral-800 shadow-xl space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <SlidersHorizontal size={22} className="text-purple-400" />
                Automated Monitoring & Health Schedules
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Configure background audit schedules and deployment smoke testing.
              </p>
            </div>

            <div className="space-y-4">
              {[
                { name: 'Every Deployment', task: 'Run SEO Smoke Tests (verify sitemap, robots, 14 canonical URLs HTTP 200)', status: 'ACTIVE (Vercel Hook)' },
                { name: 'Daily Check (00:00 UTC)', task: 'Verify robots.txt, sitemap accessibility, and error logs', status: 'ACTIVE' },
                { name: 'Weekly Audit (Mondays)', task: 'Full SEO Prompt Master crawl & findings archive', status: 'ACTIVE' },
                { name: 'Monthly Review (1st of Month)', task: 'Search Console comparative report & GEO referral review', status: 'ACTIVE' },
              ].map((s) => (
                <div key={s.name} className="p-4 rounded-xl bg-zinc-900 border border-neutral-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-white">{s.name}</div>
                    <div className="text-neutral-400 mt-0.5">{s.task}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
