import React, { useState, useEffect, useMemo } from 'react';
import { LightRays } from './LightRays';
import { HomeView } from './HomeView';
import { NewsPhoto } from './newsImage';

const API_BASE_URL = 'http://localhost:5001/api';

const ALL_CATEGORIES = [
  'Technology',
  'Politics',
  'National',
  'International',
  'Business',
  'Science',
  'Cybersecurity',
  'Sports',
  'Entertainment'
];

export default function App() {
  // Navigation: 'home' (Overview/Mission Control), 'live-news' (Live Ingestion Stream), 'url-analysis', 'emerging', 'verify', 'benchmark'
  const [activeTab, setActiveTab] = useState<'home' | 'live-news' | 'url-analysis' | 'emerging' | 'verify' | 'benchmark'>('home');

  // --- Real-time News Dashboard State ---
  const [newsArticles, setNewsArticles] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<string>('All');
  const [selectedSentimentFilter, setSelectedSentimentFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pipelineStats, setPipelineStats] = useState<any>(null);
  const [liveAlerts, setLiveAlerts] = useState<any[]>([]);
  const [insights, setInsights] = useState<any>(null);
  const [isIngesting, setIsIngesting] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [sourceStatus, setSourceStatus] = useState<Record<string, any>>({});

  // --- Preferences & Customization State ---
  const [userPrefs, setUserPrefs] = useState<any>(() => {
    const saved = localStorage.getItem('newsIntel_prefs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return {
          active_categories: ALL_CATEGORIES,
          alert_sensitivity: 'Medium',
          min_risk_alert: 60,
          enable_breaking_alerts: true
        };
      }
    }
    return {
      active_categories: ALL_CATEGORIES,
      alert_sensitivity: 'Medium',
      min_risk_alert: 60,
      enable_breaking_alerts: true
    };
  });
  const [showPrefsModal, setShowPrefsModal] = useState<boolean>(false);
  const [showCommandPalette, setShowCommandPalette] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [showAIAssistant, setShowAIAssistant] = useState<boolean>(false);

  // --- URL Analysis Studio State ---
  const [urlInput, setUrlInput] = useState<string>('');
  const [urlLoading, setUrlLoading] = useState<boolean>(false);
  const [urlResult, setUrlResult] = useState<any>(null);

  // --- Emerging & Anomaly Detection State ---
  const [emergingClusters, setEmergingClusters] = useState<any[]>([]);

  // --- dEFEND Co-Attention Tab State ---
  const [articleContent, setArticleContent] = useState<string>('');
  const [userComments, setUserComments] = useState<string>('');
  const [verifyLoading, setVerifyLoading] = useState<boolean>(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [demoSamples, setDemoSamples] = useState<any[]>([]);
  const [selectedDemoId, setSelectedDemoId] = useState<string>('');
  const [experiments, setExperiments] = useState<any>(null);

  // -------------------------------------------------------------------------
  // INITIAL DATA FETCHING
  // -------------------------------------------------------------------------
  useEffect(() => {
    fetchDashboardData();
    fetchEmergingAndAlerts();
    fetchSourceStatus();

    // Fetch baseline demo samples and experiments
    fetch(`${API_BASE_URL}/demo-samples`)
      .then(res => res.json())
      .then(data => {
        if (data.samples && data.samples.length > 0) {
          setDemoSamples(data.samples);
          loadDemoSample(data.samples[0]);
        }
      })
      .catch(err => console.log('Demo samples offline:', err));

    fetch(`${API_BASE_URL}/experiments`)
      .then(res => res.json())
      .then(data => setExperiments(data))
      .catch(err => console.log('Experiments offline:', err));

    // Fetch user preferences
    fetch(`${API_BASE_URL}/user/preferences`)
      .then(res => res.json())
      .then(data => {
        if (data) setUserPrefs(data);
      })
      .catch(err => console.log('Preferences offline:', err));

    // Fast auto-refresh interval for real-time news (every 5 seconds)
    const interval = setInterval(() => {
      fetchDashboardData(true);
      fetchEmergingAndAlerts();
      fetchSourceStatus();
    }, 5000);

    // Global keyboard shortcut for Command Palette (Ctrl+K or Cmd+K)
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette(prev => !prev);
      }
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const fetchDashboardData = async (silent = false) => {
    try {
      const [newsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/news?limit=60`),
        fetch(`${API_BASE_URL}/news/stats`)
      ]);

      if (newsRes.ok) {
        const newsData = await newsRes.json();
        setNewsArticles(newsData.articles || []);
      }
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setPipelineStats(statsData);
      }
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      if (!silent) console.log('Backend news fetch error:', err);
    }
  };

  const fetchEmergingAndAlerts = async () => {
    try {
      const [emergingRes, alertsRes, insightsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/news/emerging`),
        fetch(`${API_BASE_URL}/news/alerts`),
        fetch(`${API_BASE_URL}/news/insights`)
      ]);

      if (emergingRes.ok) {
        const emData = await emergingRes.json();
        setEmergingClusters(emData.emerging_clusters || []);
      }
      if (alertsRes.ok) {
        const alData = await alertsRes.json();
        setLiveAlerts(alData.alerts || []);
      }
      if (insightsRes.ok) {
        const inData = await insightsRes.json();
        setInsights(inData);
      }
    } catch (err) {
      console.log('Emerging news fetch error:', err);
    }
  };

  const fetchSourceStatus = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/news/sources`);
      if (res.ok) {
        const data = await res.json();
        setSourceStatus(data.sources || {});
      }
    } catch (err) {
      // silent — backend may not be available yet
    }
  };

  const handleTriggerIngest = async () => {
    setIsIngesting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/news/ingest`, { method: 'POST' });
      const data = await res.json();
      await fetchDashboardData();
      await fetchEmergingAndAlerts();
    } catch (err: any) {
      console.error('Ingestion error:', err.message);
    } finally {
      setIsIngesting(false);
    }
  };

  // -------------------------------------------------------------------------
  // URL ANALYSIS ACTION
  // -------------------------------------------------------------------------
  const handleAnalyzeUrl = async (presetUrl?: string) => {
    const targetUrl = presetUrl || urlInput;
    if (!targetUrl || targetUrl.trim().length < 5) {
      alert('Please enter a valid URL to analyze.');
      return;
    }

    setUrlLoading(true);
    setUrlResult(null);
    if (presetUrl) setUrlInput(presetUrl);

    try {
      const resp = await fetch(`${API_BASE_URL}/analyze-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl.trim() })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to analyze URL');
      }
      setUrlResult(data);
    } catch (err: any) {
      alert('URL Analysis Error: ' + err.message);
    } finally {
      setUrlLoading(false);
    }
  };

  // -------------------------------------------------------------------------
  // dEFEND BASELINE ANALYSIS ACTION
  // -------------------------------------------------------------------------
  const loadDemoSample = (sample: any) => {
    setSelectedDemoId(sample.id);
    setArticleContent(sample.content);
    setUserComments(sample.comments ? sample.comments.join('\n') : '');
    setVerifyResult(null);
  };

  const handleVerifyAnalyze = async () => {
    if (!articleContent || articleContent.trim().length < 15) {
      alert('Please enter at least 15 characters of news content.');
      return;
    }

    setVerifyLoading(true);
    setVerifyResult(null);

    const commentsList = userComments
      .split('\n')
      .map(c => c.trim())
      .filter(c => c.length > 0);

    try {
      const response = await fetch(`${API_BASE_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: articleContent,
          comments: commentsList
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      setVerifyResult(data);
    } catch (err: any) {
      alert('Error analyzing news: ' + err.message);
    } finally {
      setVerifyLoading(false);
    }
  };

  // Save Preferences
  const handleSavePreferences = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/user/preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userPrefs)
      });
      if (res.ok) {
        localStorage.setItem('newsIntel_prefs', JSON.stringify(userPrefs));
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
        setShowPrefsModal(false);
      }
    } catch (err) {
      console.log('Error saving preferences:', err);
    }
  };

  // Filtered Articles for the Dashboard
  const filteredArticles = useMemo(() => {
    return newsArticles.filter(art => {
      // User active categories filter
      if (userPrefs.active_categories && !userPrefs.active_categories.includes(art.category)) {
        return false;
      }
      // Selected Category Pill
      if (selectedCategory !== 'All' && art.category !== selectedCategory) {
        return false;
      }
      // Risk Filter
      if (selectedRiskFilter !== 'All' && art.risk_level !== selectedRiskFilter) {
        return false;
      }
      // Sentiment Filter
      if (selectedSentimentFilter !== 'All' && art.sentiment?.label !== selectedSentimentFilter) {
        return false;
      }
      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = art.title?.toLowerCase().includes(q);
        const inContent = art.content?.toLowerCase().includes(q);
        const inTopics = art.topics?.some((t: string) => t.toLowerCase().includes(q));
        if (!inTitle && !inContent && !inTopics) return false;
      }
      return true;
    });
  }, [newsArticles, selectedCategory, selectedRiskFilter, selectedSentimentFilter, searchQuery, userPrefs]);

  // Helper category colors
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Cybersecurity': return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
      case 'Technology': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
      case 'Science': return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'Politics': return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'Business': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'International': return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'National': return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'Sports': return 'bg-teal-500/10 text-teal-400 border-teal-500/30';
      case 'Entertainment': return 'bg-pink-500/10 text-pink-400 border-pink-500/30';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  const getRiskBadge = (level: string, score: number) => {
    if (level === 'CRITICAL RISK') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-950/80 text-rose-400 border border-rose-500/50">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"></span>
          Critical Risk ({score})
        </span>
      );
    } else if (level === 'ELEVATED RISK') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-950/80 text-orange-400 border border-orange-500/50">
          Elevated Risk ({score})
        </span>
      );
    } else if (level === 'MODERATE RISK') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-400 border border-amber-500/50">
          Moderate Risk ({score})
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/50">
          <i className="ri-shield-check-fill text-xs"></i>
          Low Risk ({score})
        </span>
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#070707] text-[#f5f5f5] flex flex-col font-sans relative selection:bg-[#F5B544] selection:text-black">
      <LightRays />

      <header className="sticky top-0 z-40 bg-[#070707]/50 backdrop-blur-md border-b border-white/[0.05]">
        <div className="relative mx-auto flex h-[56px] max-w-[1180px] items-center px-5 sm:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#F5B544] text-black">
              <i className="ri-newspaper-line text-[16px]"></i>
            </span>
            <span className="text-[16px] font-semibold tracking-[-0.02em]">NewsIntel</span>
          </button>

          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 text-[14px] md:flex">
            {(
              [
                ['home', 'Home'],
                ['live-news', 'Issues'],
                ['url-analysis', 'Verify'],
                ['emerging', 'Spikes'],
                ['verify', 'Heatmap'],
                ['benchmark', 'Benchmarks'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 transition ${
                  activeTab === id ? 'text-white' : 'text-[#a3a3a3] hover:text-white'
                }`}
              >
                {label}
                {id === 'emerging' && liveAlerts.length > 0 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F5B544]"></span>
                )}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCommandPalette(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#cfcfcf] transition hover:bg-white/5 hover:text-white"
              title="Jump (Ctrl+K)"
            >
              <i className="ri-search-line text-lg"></i>
            </button>
            <button
              type="button"
              onClick={() => setShowPrefsModal(true)}
              className="hidden h-10 w-10 items-center justify-center rounded-full text-[#cfcfcf] transition hover:bg-white/5 hover:text-white sm:flex"
              title="Preferences"
            >
              <i className="ri-settings-3-line text-lg"></i>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('url-analysis')}
              className="h-10 rounded-full bg-white px-5 text-[14px] font-medium text-black transition hover:bg-[#f3f3f3]"
            >
              Analyze
            </button>
          </div>
        </div>
        <nav className="flex gap-5 overflow-x-auto px-5 pb-3 text-[14px] md:hidden">
          {(
            [
              ['home', 'Home'],
              ['live-news', 'Issues'],
              ['url-analysis', 'Verify'],
              ['emerging', 'Spikes'],
              ['verify', 'Heatmap'],
              ['benchmark', 'Benchmarks'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`shrink-0 ${activeTab === id ? 'text-white' : 'text-[#a3a3a3]'}`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* ALERT TICKER BANNER (IF ACTIVE ALERTS) */}
      {liveAlerts.length > 0 && userPrefs.enable_breaking_alerts && (
        <div className="bg-rose-950/70 border-b border-rose-500/30 px-6 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="bg-rose-500 text-white text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wide animate-pulse">
                Breaking Alert
              </span>
              <span className="text-rose-200 font-semibold">{liveAlerts[0].title}:</span>
              <span className="text-rose-300/80">{liveAlerts[0].message}</span>
            </div>
            <button
              onClick={() => setActiveTab('emerging')}
              className="text-[11px] text-rose-300 hover:text-white underline cursor-pointer shrink-0 ml-4"
            >
              View all {liveAlerts.length} alerts →
            </button>
          </div>
        </div>
      )}

      {/* MAIN VIEWPORT */}
      <main className={`relative z-10 flex-1 w-full ${activeTab === 'home' ? '' : 'mx-auto max-w-7xl space-y-6 p-6'}`}>
        {/* ----------------------------------------------------------------- */}
        {/* TAB 1: HOME SCREEN (MISSION CONTROL & OVERVIEW)                   */}
        {/* ----------------------------------------------------------------- */}
        {/* ----------------------------------------------------------------- */}
        {/* TAB 1: HOME SCREEN (WELCOME & SYSTEM STATUS)                      */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'home' && (
          <HomeView
            newsArticles={newsArticles}
            pipelineStats={pipelineStats}
            sourceStatus={sourceStatus}
            liveAlerts={liveAlerts}
            urlInput={urlInput}
            setUrlInput={setUrlInput}
            onVerify={(url) => {
              if (url) handleAnalyzeUrl(url);
              else handleAnalyzeUrl();
            }}
            onNavigate={setActiveTab}
            onRefreshSources={fetchSourceStatus}
          />
        )}

        {activeTab === 'live-news' && (
          <div className="space-y-6 animate-fadeIn">

            {/* Quick Breadcrumb */}
            <div className="bg-[#141414]/75 border border-white/[0.08] rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-400">
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-slate-300 hover:text-white flex items-center gap-1.5 font-bold transition-colors cursor-pointer bg-[#1c1c1c] hover:bg-[#242424] px-3 py-1 rounded-xl border border-white/10"
                >
                  <i className="ri-home-4-line text-indigo-400"></i> ← Back to Home
                </button>
                <span className="text-slate-600">/</span>
                <span className="text-cyan-400 font-bold">Live Real-Time News Stream ({filteredArticles.length} visible)</span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span> Auto-polling (5s)
                </span>
                <button
                  onClick={handleTriggerIngest}
                  disabled={isIngesting}
                  className="px-3.5 py-1.5 bg-[#F5B544] hover:bg-[#ffc45a] text-black rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <i className={`ri-refresh-line ${isIngesting ? 'animate-spin' : ''}`}></i>
                  {isIngesting ? 'Fetching...' : 'Fetch Now'}
                </button>
              </div>
            </div>

            {/* Ingestion & Filter Controls Bar */}
            <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 space-y-4 shadow-md">
              <div className="flex flex-col md:flex-row items-center justify-between gap-3">
                
                {/* Search Bar */}
                <div className="relative w-full md:w-96">
                  <i className="ri-search-line absolute left-3 top-2.5 text-slate-500 text-xs"></i>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search news, topics, keywords or entities..."
                    className="w-full bg-[#0c0c0c] border border-white/[0.08] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#F5B544] transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300 text-xs"
                    >
                      <i className="ri-close-circle-line"></i>
                    </button>
                  )}
                </div>

                {/* Ingestion Trigger Button & Status */}
                <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                  <span className="text-[11px] text-slate-500 hidden sm:inline">
                    Updated {lastUpdated || 'just now'}
                  </span>
                  <button
                    onClick={handleTriggerIngest}
                    disabled={isIngesting}
                    className="px-3.5 py-2 bg-gradient-to-r from-[#F5B544] to-[#e0a03a] text-black rounded-xl text-xs font-semibold shadow-md shadow-black/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isIngesting ? (
                      <>
                        <i className="ri-loader-4-line animate-spin"></i> Polling Feeds...
                      </>
                    ) : (
                      <>
                        <i className="ri-download-cloud-line"></i> Poll Live Feeds
                      </>
                    )}
                  </button>
                </div>

              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-[11px] text-slate-500 font-semibold mr-1 shrink-0">Category:</span>
                {['All', ...ALL_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#F5B544] text-black shadow-sm'
                        : 'bg-[#1c1c1c] text-slate-400 hover:bg-[#242424] hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Secondary Filter Dropdowns */}
              <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-white/[0.06] text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">Risk Filter:</span>
                  <select
                    value={selectedRiskFilter}
                    onChange={(e) => setSelectedRiskFilter(e.target.value)}
                    className="bg-[#0c0c0c] border border-white/[0.08] rounded-lg px-2.5 py-1 text-slate-300 focus:outline-none focus:border-[#F5B544]"
                  >
                    <option value="All">All Risk Levels</option>
                    <option value="LOW RISK">Low Risk Only</option>
                    <option value="MODERATE RISK">Moderate Risk</option>
                    <option value="ELEVATED RISK">Elevated Risk</option>
                    <option value="CRITICAL RISK">Critical Misinformation</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">Sentiment:</span>
                  <select
                    value={selectedSentimentFilter}
                    onChange={(e) => setSelectedSentimentFilter(e.target.value)}
                    className="bg-[#0c0c0c] border border-white/[0.08] rounded-lg px-2.5 py-1 text-slate-300 focus:outline-none focus:border-[#F5B544]"
                  >
                    <option value="All">All Sentiments</option>
                    <option value="POSITIVE">Positive</option>
                    <option value="NEUTRAL">Neutral</option>
                    <option value="NEGATIVE">Negative</option>
                  </select>
                </div>

                <div className="ml-auto text-[11px] text-slate-400">
                  Showing <strong className="text-white">{filteredArticles.length}</strong> of {newsArticles.length} items
                </div>
              </div>

            </div>

            {/* Analytical Insights Highlight Banner */}
            {insights && (
              <div className="bg-gradient-to-r from-indigo-950/40 via-slate-900 to-cyan-950/40 border border-indigo-500/20 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold uppercase">
                      Automated Pipeline Insights
                    </span>
                    <h3 className="text-xs font-bold text-white">{insights.headline}</h3>
                  </div>
                  <ul className="text-[11px] text-slate-300 space-y-0.5 pl-4 list-disc marker:text-cyan-400">
                    {insights.insights?.map((item: string, idx: number) => (
                      <li key={idx} dangerouslySetInnerHTML={{ __html: item }} />
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => setActiveTab('emerging')}
                  className="text-xs bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-200 border border-white/10 px-3 py-1.5 rounded-xl shrink-0 cursor-pointer"
                >
                  View Statistical Metrics →
                </button>
              </div>
            )}

            {/* NEWS ARTICLE GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredArticles.map((art) => (
                <div
                  key={art.id}
                  onClick={() => art.url && window.open(art.url, '_blank')}
                  className="bg-[#141414] border border-white/[0.08] hover:border-white/20 rounded-2xl p-3 flex flex-col justify-between transition-all duration-200 hover:shadow-lg hover:shadow-indigo-950/20 group cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="relative h-[168px] overflow-hidden rounded-[16px] bg-[#101010]">
                      <NewsPhoto story={art} alt={art.title || "News photo"} />
                    </div>
                    <div className="space-y-3 px-2">
                    {/* Card Badges Row */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getCategoryColor(art.category)}`}>
                        {art.category}
                      </span>
                      {getRiskBadge(art.risk_level, art.risk_score)}
                    </div>

                    {/* Headline */}
                    <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2">
                      {art.title}
                    </h3>

                    {/* Content Excerpt */}
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {art.content}
                    </p>

                    {/* Sentiment & Entity Tags */}
                    <div className="space-y-1.5 pt-2 border-t border-white/[0.06] text-[11px]">
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-1">
                          <i className={`ri-${art.sentiment?.label === 'POSITIVE' ? 'emotion-happy-line text-emerald-400' : art.sentiment?.label === 'NEGATIVE' ? 'emotion-unhappy-line text-rose-400' : 'emotion-normal-line text-slate-400'}`}></i>
                          {art.sentiment?.label || 'NEUTRAL'}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {art.source}
                        </span>
                      </div>

                      {/* Topic Tags */}
                      {art.topics && art.topics.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          {art.topics.slice(0, 3).map((topic: string, i: number) => (
                            <span key={i} className="text-[10px] bg-[#1c1c1c] text-slate-400 px-1.5 py-0.5 rounded">
                              {topic}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    </div>
                  </div>

                  {/* Enhanced Card-Level Multi-Action Traversal Toolbar */}
                  <div className="mt-4 px-2 pb-2 pt-3 border-t border-white/[0.08] space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCategory(art.category);
                          setActiveTab('emerging');
                        }}
                        className="text-slate-400 hover:text-amber-300 flex items-center gap-1 transition-colors cursor-pointer"
                        title={`Inspect publishing velocity for ${art.category}`}
                      >
                        <i className="ri-pulse-line text-amber-400"></i>
                        <span>{art.category} Velocity →</span>
                      </button>

                      <a
                        href={art.url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
                      >
                        <i className="ri-external-link-line"></i> Source
                      </a>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAnalyzeUrl(art.url || 'https://news.org/demo-venus');
                          setActiveTab('url-analysis');
                        }}
                        className="py-1.5 px-2.5 bg-[#1c1c1c] hover:bg-[#242424] hover:border-cyan-500/40 border border-white/10 rounded-xl text-slate-300 hover:text-cyan-300 font-semibold text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                        title="Open this article in the automated URL & Evidence Analysis Studio"
                      >
                        <i className="ri-links-line text-cyan-400"></i>
                        <span>Verify URL</span>
                      </button>

                      <button
                        onClick={() => {
                          setArticleContent(art.content);
                          setUserComments(`Community review regarding: ${art.title}\nAre these assertions verified by independent data?`);
                          setActiveTab('verify');
                        }}
                        className="py-1.5 px-2.5 bg-indigo-600/20 hover:bg-indigo-600/30 hover:border-indigo-500/50 border border-indigo-500/30 rounded-xl text-indigo-300 hover:text-indigo-200 font-semibold text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                        title="Compute sentence-comment mutual co-attention heatmap"
                      >
                        <i className="ri-brain-line text-indigo-400"></i>
                        <span>Co-Attention</span>
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>

            {filteredArticles.length === 0 && (
              <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-12 text-center text-slate-400 space-y-3">
                <i className="ri-inbox-line text-4xl text-slate-600"></i>
                <h3 className="text-sm font-semibold text-slate-300">No articles match the selected filters</h3>
                <p className="text-xs text-slate-500">Try adjusting your category selection, search terms, or risk filters.</p>
                <button
                  onClick={() => {
                    setSelectedCategory('All');
                    setSelectedRiskFilter('All');
                    setSelectedSentimentFilter('All');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-white text-xs rounded-xl cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}

          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 2: AUTOMATED URL CONTENT ANALYSIS STUDIO                      */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'url-analysis' && (
          <div className="space-y-6 animate-fadeIn">

            {/* Quick Breadcrumb & Traversal Ribbon */}
            <div className="bg-[#141414]/75 border border-white/[0.08] rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-400">
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-slate-300 hover:text-white flex items-center gap-1.5 font-bold transition-colors cursor-pointer bg-[#1c1c1c] hover:bg-[#242424] px-3 py-1 rounded-xl border border-white/10"
                >
                  <i className="ri-arrow-left-line text-indigo-400"></i> ← Back to News Intelligence
                </button>
                <span className="text-slate-600">/</span>
                <span className="text-cyan-400 font-bold">Automated URL Verification Studio</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium hidden sm:inline">Jump to:</span>
                <button
                  onClick={() => setActiveTab('emerging')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-pulse-line text-amber-400"></i> Emerging Spikes ({liveAlerts.length})
                </button>
                <button
                  onClick={() => setActiveTab('verify')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-brain-line text-purple-400"></i> Co-Attention Heatmap
                </button>
              </div>
            </div>
            
            {/* Header Description */}
            <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <i className="ri-terminal-window-line"></i> Automated URL Verification Engine
                </span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Full Pipeline
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Submit any public news URL to automatically scrape article content, generate an executive summary, extract check-worthy claims, retrieve external evidence, and produce an <strong>explainable misinformation-risk score</strong>.
              </p>

              {/* URL Submission Form */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Paste article URL (e.g. https://news.org/article-slug)..."
                  className="flex-1 bg-[#0c0c0c] border border-white/[0.08] rounded-xl px-4 py-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-[#F5B544] transition-all"
                />
                <button
                  onClick={() => handleAnalyzeUrl()}
                  disabled={urlLoading}
                  className="px-6 py-3 bg-[#F5B544] hover:bg-[#ffc45a] text-black font-semibold text-xs rounded-xl shadow-lg shadow-black/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {urlLoading ? (
                    <>
                      <i className="ri-loader-4-line animate-spin text-sm"></i> Analyzing URL & Evidence...
                    </>
                  ) : (
                    <>
                      <i className="ri-search-eye-line text-sm"></i> Run Automated Analysis
                    </>
                  )}
                </button>
              </div>

              {/* Preset Sample URLs for One-Click Testing */}
              <div className="pt-2 border-t border-white/[0.08]">
                <span className="text-[11px] text-slate-500 font-semibold block mb-2">
                  Or test with verified research samples:
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleAnalyzeUrl('https://news.org/demo-venus')}
                    className="text-left px-3 py-1.5 bg-[#1c1c1c] hover:bg-[#242424] text-slate-300 border border-white/10 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                    <strong>Venus Atmospheric Pressure Claim</strong> (Contradicted Rumor)
                  </button>
                  <button
                    onClick={() => handleAnalyzeUrl('https://news.org/demo-quantum')}
                    className="text-left px-3 py-1.5 bg-[#1c1c1c] hover:bg-[#242424] text-slate-300 border border-white/10 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <strong>NIST Post-Quantum Cryptography</strong> (Verified Official)
                  </button>
                  <button
                    onClick={() => handleAnalyzeUrl('https://news.org/demo-cyber')}
                    className="text-left px-3 py-1.5 bg-[#1c1c1c] hover:bg-[#242424] text-slate-300 border border-white/10 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                    <strong>Enterprise Firewall Zero-Day</strong> (Security Advisory)
                  </button>
                </div>
              </div>
            </div>

            {/* URL ANALYSIS RESULTS PRESENTATION */}
            {urlResult && (
              <div className="space-y-6 animate-fadeIn">
                
                {/* 1. Risk Score Overview & Verdict Banner */}
                <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 shadow-xl space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Automated Content Assessment
                      </span>
                      <h2 className="text-lg font-extrabold text-white mt-0.5">
                        {urlResult.metadata?.title}
                      </h2>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                        <span><i className="ri-global-line"></i> {urlResult.metadata?.domain}</span>
                        <span>•</span>
                        <span><i className="ri-user-3-line"></i> {urlResult.metadata?.author}</span>
                        <span>•</span>
                        <span><i className="ri-file-text-line"></i> {urlResult.metadata?.word_count} words</span>
                      </div>
                    </div>

                    {/* Overall Risk Score Badge */}
                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                        Misinformation Risk Index
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className={`text-2xl font-black ${
                            urlResult.risk_assessment?.risk_tier === 'CRITICAL RISK' ? 'text-rose-400' :
                            urlResult.risk_assessment?.risk_tier === 'ELEVATED RISK' ? 'text-orange-400' :
                            urlResult.risk_assessment?.risk_tier === 'MODERATE RISK' ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {urlResult.risk_assessment?.risk_score} / 100
                          </span>
                          <span className="block text-[10px] font-bold uppercase text-slate-400">
                            {urlResult.risk_assessment?.risk_tier}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Summary Verdict Note */}
                  <div className="bg-[#0c0c0c]/80 border border-white/[0.08] rounded-xl p-3 text-xs text-slate-300 flex items-start gap-2">
                    <i className="ri-information-line text-indigo-400 text-sm mt-0.5 shrink-0"></i>
                    <div>
                      <strong className="text-white">Explainable Assessment:</strong> {urlResult.risk_assessment?.summary_verdict}
                    </div>
                  </div>

                  {/* 5-Factor Risk Breakdown Progress Bars */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                      Explainable Factor Breakdown (0 - 100 Risk Engine)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {urlResult.risk_assessment?.breakdown?.map((factor: any, idx: number) => (
                        <div key={idx} className="bg-[#0c0c0c]/80 border border-white/[0.08] rounded-xl p-3 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-200">{factor.factor}</span>
                            <span className="font-bold text-slate-400">
                              {factor.score} / {factor.max_score} pts
                            </span>
                          </div>
                          
                          {/* Progress Bar */}
                          <div className="w-full bg-[#1c1c1c] rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-500 ${
                                factor.score / factor.max_score > 0.6 ? 'bg-rose-500' :
                                factor.score / factor.max_score > 0.3 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, (factor.score / factor.max_score) * 100)}%` }}
                            ></div>
                          </div>

                          <p className="text-[11px] text-slate-400 leading-tight">
                            {factor.notes}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* 2. Automated Content Summary */}
                <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <i className="ri-file-list-3-line text-cyan-400"></i> Automated Content Summarization
                    </span>
                    <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded-full font-medium">
                      Extractive Salience
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed bg-[#0c0c0c]/70 p-3 rounded-xl border border-white/[0.08] italic">
                    "{urlResult.summary?.executive_summary}"
                  </p>

                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-semibold text-slate-400">Key Fact Takeaways:</span>
                    <ul className="space-y-1 text-xs text-slate-300 pl-4 list-disc marker:text-indigo-400">
                      {urlResult.summary?.bullets?.map((b: string, i: number) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 3. Extracted Claims & Grounded Evidence Verification */}
                <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <i className="ri-shield-cross-line text-purple-400"></i> Extracted Claims & Evidence Corroboration
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      urlResult.claims_and_evidence?.overall_verdict === 'CONTRADICTED' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' :
                      urlResult.claims_and_evidence?.overall_verdict === 'SUPPORTED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                      'bg-[#1c1c1c] text-slate-400 border-white/10'
                    }`}>
                      Overall: {urlResult.claims_and_evidence?.overall_verdict}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {urlResult.claims_and_evidence?.extracted_claims?.map((claimItem: any, idx: number) => (
                      <div
                        key={idx}
                        className="bg-[#0c0c0c] border border-white/[0.08] rounded-xl p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              Claim #{idx + 1} • {claimItem.check_worthy_reason}
                            </span>
                            <p className="text-xs font-medium text-white mt-0.5">
                              "{claimItem.claim}"
                            </p>
                          </div>
                          
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-lg shrink-0 ${
                            claimItem.verdict === 'CONTRADICTED' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                            claimItem.verdict === 'SUPPORTED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                            'bg-[#1c1c1c] text-slate-400 border border-white/10'
                          }`}>
                            {claimItem.verdict}
                          </span>
                        </div>

                        {/* Matched Evidence Passage */}
                        {claimItem.matched_evidence ? (
                          <div className="bg-[#141414]/90 border border-white/[0.08] rounded-lg p-2.5 text-[11px] space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                              <span>
                                <i className="ri-book-open-line text-cyan-400"></i> Evidence Source: {claimItem.matched_evidence.source}
                              </span>
                              <span>Score: {claimItem.matched_evidence.similarity_score}</span>
                            </div>
                            <p className="text-slate-300 italic">
                              "{claimItem.matched_evidence.text}"
                            </p>
                            <p className="text-[10px] text-indigo-300 font-medium">
                              Verdict Rationale: {claimItem.explanation}
                            </p>
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-500 italic">
                            No matching verified passages in local corpus or public fact-check indexes.
                          </p>
                        )}

                      </div>
                    ))}
                  </div>

                </div>

              </div>
            )}

            {!urlResult && !urlLoading && (
              <div className="bg-[#141414] border border-white/[0.08] border-dashed rounded-2xl p-12 text-center text-slate-500 space-y-2">
                <i className="ri-links-line text-4xl text-slate-600"></i>
                <h3 className="text-sm font-semibold text-slate-300">Ready for URL Verification</h3>
                <p className="text-xs max-w-md mx-auto">
                  Enter an article link above or click one of the preset research samples to inspect automated extraction and explainable scoring.
                </p>
              </div>
            )}

          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 3: EMERGING NEWS & STATISTICAL ANOMALY MONITOR                */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'emerging' && (
          <div className="space-y-6 animate-fadeIn">

            {/* Quick Breadcrumb & Traversal Ribbon */}
            <div className="bg-[#141414]/75 border border-white/[0.08] rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-400">
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-slate-300 hover:text-white flex items-center gap-1.5 font-bold transition-colors cursor-pointer bg-[#1c1c1c] hover:bg-[#242424] px-3 py-1 rounded-xl border border-white/10"
                >
                  <i className="ri-arrow-left-line text-indigo-400"></i> ← Back to News Intelligence
                </button>
                <span className="text-slate-600">/</span>
                <span className="text-amber-400 font-bold">Emerging Spikes & Time-Window Burstiness</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium hidden sm:inline">Jump to:</span>
                <button
                  onClick={() => setActiveTab('url-analysis')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-links-line text-cyan-400"></i> URL Studio
                </button>
                <button
                  onClick={() => setActiveTab('verify')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-brain-line text-purple-400"></i> Co-Attention Heatmap
                </button>
              </div>
            </div>
            
            <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                  <i className="ri-pulse-line"></i> Time-Window & Statistical Burstiness Engine
                </span>
                <span className="text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full font-medium">
                  Z-Score Anomaly Tracking
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Monitors article publication rates across 15-minute, 1-hour, and 24-hour rolling windows. Flags statistical velocity spikes exceeding historical standard deviations to detect breaking and rapidly developing news.
              </p>
            </div>

            {/* Category Velocity & Z-Score Table */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ALL_CATEGORIES.map((cat) => {
                const cluster = emergingClusters.find(c => c.category === cat);
                const isSurging = cluster?.status === 'BREAKING_SPIKE' || cluster?.status === 'EMERGING';
                return (
                  <div
                    key={cat}
                    className={`bg-[#141414] border rounded-2xl p-4 space-y-3 ${
                      isSurging ? 'border-amber-500/50 bg-amber-950/10' : 'border-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getCategoryColor(cat)}`}>
                        {cat}
                      </span>
                      {isSurging ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                          {cluster?.label}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">Steady State</span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div className="bg-[#0c0c0c]/80 p-2 rounded-xl">
                        <span className="text-[10px] text-slate-500 block">1h Velocity</span>
                        <span className="font-bold text-white text-sm">
                          {cluster ? cluster.velocity_1h : '6.0'} <span className="text-[10px] text-slate-400 font-normal">art/hr</span>
                        </span>
                      </div>
                      <div className="bg-[#0c0c0c]/80 p-2 rounded-xl">
                        <span className="text-[10px] text-slate-500 block">Z-Score Spike</span>
                        <span className={`font-bold text-sm ${isSurging ? 'text-amber-400' : 'text-slate-400'}`}>
                          {cluster ? `+${cluster.z_score}σ` : '+0.2σ'}
                        </span>
                      </div>
                    </div>

                    {cluster && cluster.recent_headlines?.length > 0 && (
                      <div className="pt-2 border-t border-white/[0.08] text-[11px]">
                        <span className="text-[10px] text-slate-500 font-semibold block mb-1">Recent Cluster Lead:</span>
                        <p className="text-slate-300 line-clamp-1 italic">
                          "{cluster.recent_headlines[0]}"
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Live Alerts & Incident Log */}
            <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <i className="ri-notification-3-line text-amber-400"></i> Real-Time Alerts & Incident Log ({liveAlerts.length})
                </span>
                <span className="text-[10px] text-slate-500">Auto-dispatched by anomaly detector</span>
              </div>

              <div className="space-y-3">
                {liveAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="bg-[#0c0c0c] border border-white/[0.08] rounded-xl p-3.5 flex items-start gap-3"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 ${
                      alert.type === 'CRITICAL_MISINFORMATION' ? 'bg-rose-500/20 text-rose-400' :
                      alert.type === 'CYBER_THREAT_ADVISORY' ? 'bg-cyan-500/20 text-cyan-400' :
                      'bg-amber-500/20 text-amber-400'
                    }`}>
                      <i className={`ri-${alert.type === 'CRITICAL_MISINFORMATION' ? 'error-warning-line' : alert.type === 'CYBER_THREAT_ADVISORY' ? 'shield-flash-line' : 'broadcast-line'}`}></i>
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white">{alert.title}</h4>
                        <span className="text-[10px] text-slate-500">{alert.timestamp}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {alert.message}
                      </p>
                    </div>
                  </div>
                ))}

                {liveAlerts.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No active anomaly alerts in the current time-window.
                  </p>
                )}
              </div>
            </div>

          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 4: dEFEND CO-ATTENTION HEATMAP (ORIGINAL RESEARCH VIEW)       */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'verify' && (
          <div className="space-y-5 animate-fadeIn">
            {/* Quick Breadcrumb & Traversal Ribbon */}
            <div className="bg-[#141414]/75 border border-white/[0.08] rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-400">
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-slate-300 hover:text-white flex items-center gap-1.5 font-bold transition-colors cursor-pointer bg-[#1c1c1c] hover:bg-[#242424] px-3 py-1 rounded-xl border border-white/10"
                >
                  <i className="ri-arrow-left-line text-indigo-400"></i> ← Back to News Intelligence
                </button>
                <span className="text-slate-600">/</span>
                <span className="text-purple-400 font-bold">Neural Co-Attention Heatmap Studio</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium hidden sm:inline">Jump to:</span>
                <button
                  onClick={() => setActiveTab('url-analysis')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-links-line text-cyan-400"></i> URL Studio
                </button>
                <button
                  onClick={() => setActiveTab('benchmark')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-bar-chart-box-line text-emerald-400"></i> Benchmarks
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left Column: Sample Picker & Input Form */}
            <div className="lg:col-span-5 space-y-5">
              
              {/* Demo Mode Samples */}
              <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <i className="ri-flashlight-line text-amber-400"></i> Research Samples (FakeNewsNet)
                  </span>
                  <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full">
                    Pre-loaded
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {demoSamples.map((sample) => (
                    <button
                      key={sample.id}
                      onClick={() => loadDemoSample(sample)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                        selectedDemoId === sample.id
                          ? 'bg-indigo-950/60 border-indigo-500/50 text-indigo-200 font-medium'
                          : 'bg-[#1c1c1c]/40 border-white/[0.08] text-slate-400 hover:bg-[#242424] hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${sample.label === 1 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {sample.label === 1 ? 'Fake Sample' : 'Real Sample'}
                        </span>
                        <span className="text-[10px] text-slate-500">{sample.source}</span>
                      </div>
                      <p className="line-clamp-2 font-medium">{sample.title}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Input Form */}
              <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                    <i className="ri-article-line text-indigo-400"></i> News Article Sentences
                  </label>
                  <textarea
                    rows={6}
                    value={articleContent}
                    onChange={(e) => setArticleContent(e.target.value)}
                    placeholder="Paste article text here to compute sentence co-attention weights..."
                    className="w-full bg-[#0c0c0c] border border-white/[0.08] rounded-xl p-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-[#F5B544] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                    <i className="ri-chat-3-line text-indigo-400"></i> User Comments (Social Context, 1 per line)
                  </label>
                  <textarea
                    rows={4}
                    value={userComments}
                    onChange={(e) => setUserComments(e.target.value)}
                    placeholder="Paste social comments or tweet replies here..."
                    className="w-full bg-[#0c0c0c] border border-white/[0.08] rounded-xl p-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-[#F5B544] transition-all"
                  />
                </div>

                <button
                  onClick={handleVerifyAnalyze}
                  disabled={verifyLoading}
                  className="w-full py-3 bg-[#F5B544] hover:bg-[#ffc45a] text-black font-semibold text-sm rounded-xl shadow-lg shadow-black/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {verifyLoading ? (
                    <>
                      <i className="ri-loader-4-line animate-spin text-lg"></i> Running BiLSTM Co-Attention...
                    </>
                  ) : (
                    <>
                      <i className="ri-shield-check-line text-lg"></i> Compute Co-Attention & Verify
                    </>
                  )}
                </button>
              </div>

            </div>

            {/* Right Column: Attention Heatmap & Verification Results */}
            <div className="lg:col-span-7 space-y-5">
              {!verifyResult && !verifyLoading && (
                <div className="bg-[#141414] border border-white/[0.08] border-dashed rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[450px]">
                  <div className="w-16 h-16 bg-[#1c1c1c]/50 rounded-2xl flex items-center justify-center text-slate-500 text-3xl mb-4">
                    <i className="ri-cpu-line"></i>
                  </div>
                  <h3 className="text-base font-semibold text-slate-300">Ready for Analysis</h3>
                  <p className="text-xs text-slate-500 max-w-md mt-1">
                    Select a sample article from the left or paste custom content and comments, then click <strong>Compute Co-Attention & Verify</strong>.
                  </p>
                </div>
              )}

              {verifyResult && (
                <div className="space-y-5 animate-fadeIn">
                  {/* Prediction Banner */}
                  <div className={`border rounded-2xl p-5 flex items-center justify-between ${
                    verifyResult.baseline_defend.prediction === 'FAKE'
                      ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                      : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                  }`}>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Baseline Prediction</span>
                      <div className="flex items-center gap-3 mt-1">
                        <h2 className="text-2xl font-extrabold">{verifyResult.baseline_defend.prediction} NEWS</h2>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#141414]/75 border border-current">
                          {verifyResult.baseline_defend.confidence}% Model Confidence
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Evidence Verification</span>
                      <div className="mt-1">
                        <span className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                          verifyResult.proposed_evidence_verification.overall_verdict === 'CONTRADICTED'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : verifyResult.proposed_evidence_verification.overall_verdict === 'SUPPORTED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-[#1c1c1c] text-slate-300 border border-white/10'
                        }`}>
                          {verifyResult.proposed_evidence_verification.overall_verdict}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sentence Attention Heatmap */}
                  <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <i className="ri-fire-line text-rose-400"></i> Sentence Attention Heatmap
                      </span>
                      <span className="text-[10px] text-slate-500">Higher weight = greater contribution to prediction</span>
                    </div>

                    <div className="space-y-2">
                      {verifyResult.baseline_defend.sentence_highlights.map((item: any, idx: number) => {
                        const alpha = Math.min(1.0, Math.max(0.1, item.attention_weight * 3));
                        return (
                          <div
                            key={idx}
                            className="p-3 rounded-xl border text-xs leading-relaxed transition-all flex items-start gap-3"
                            style={{
                              backgroundColor: `rgba(99, 102, 241, ${alpha * 0.25})`,
                              borderColor: `rgba(99, 102, 241, ${alpha * 0.5})`
                            }}
                          >
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0c0c0c]/70 text-indigo-300 shrink-0">
                              S{idx + 1} ({Math.round(item.attention_weight * 100)}%)
                            </span>
                            <span className="text-slate-200">{item.sentence}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Comment Attention Highlights */}
                  {verifyResult.baseline_defend.comment_highlights.length > 0 && (
                    <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5 space-y-3">
                      <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <i className="ri-chat-check-line text-cyan-400"></i> Social Comment Attention Weights
                      </span>
                      <div className="space-y-2">
                        {verifyResult.baseline_defend.comment_highlights.map((c: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0c0c0c]/70 text-xs flex items-center justify-between gap-3"
                          >
                            <span className="text-slate-300">{c.comment}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
                              {Math.round(c.attention_weight * 100)}% Weight
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Natural Language Explanation Card */}
                  <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5 space-y-2">
                    <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <i className="ri-chat-quote-line text-emerald-400"></i> Multi-Source Grounded Explanation
                    </span>
                    <div className="bg-[#0c0c0c]/80 p-4 rounded-xl border border-white/[0.08] text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                      {verifyResult.final_explanation}
                    </div>
                  </div>

                </div>
              )}
            </div>

          </div>
        </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 5: EMPIRICAL BENCHMARKS & PAPER ARCHITECTURE                  */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'benchmark' && (
          <div className="space-y-6 animate-fadeIn">

            {/* Quick Breadcrumb & Traversal Ribbon */}
            <div className="bg-[#141414]/75 border border-white/[0.08] rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-400">
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-slate-300 hover:text-white flex items-center gap-1.5 font-bold transition-colors cursor-pointer bg-[#1c1c1c] hover:bg-[#242424] px-3 py-1 rounded-xl border border-white/10"
                >
                  <i className="ri-arrow-left-line text-indigo-400"></i> ← Back to News Intelligence
                </button>
                <span className="text-slate-600">/</span>
                <span className="text-emerald-400 font-bold">Empirical Evaluation & Research Architecture</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium hidden sm:inline">Jump to:</span>
                <button
                  onClick={() => setActiveTab('url-analysis')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-links-line text-cyan-400"></i> URL Studio
                </button>
                <button
                  onClick={() => setActiveTab('verify')}
                  className="px-3 py-1 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1 border border-white/10"
                >
                  <i className="ri-brain-line text-purple-400"></i> Co-Attention Heatmap
                </button>
              </div>
            </div>
            <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Empirical Evaluation & Performance Gains</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Benchmark comparison of Generic Baseline, Neural Co-Attention (KDD 2019 Base), and the Proposed Evidence Verification System.
                  </p>
                </div>
                <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full font-semibold">
                  FakeNewsNet Corpus
                </span>
              </div>

              {/* Experiments Comparison Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-slate-400 font-semibold">
                      <th className="py-3 px-4">Model Pipeline</th>
                      <th className="py-3 px-4">Accuracy</th>
                      <th className="py-3 px-4">Precision</th>
                      <th className="py-3 px-4">Recall</th>
                      <th className="py-3 px-4">F1 Score</th>
                      <th className="py-3 px-4">Explainability Mechanism</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {experiments?.experiments?.map((exp: any, i: number) => {
                      const isProposed = exp.model_name.includes('PROPOSED');
                      return (
                        <tr
                          key={i}
                          className={`${isProposed ? 'bg-indigo-950/30 text-indigo-200 font-semibold' : 'text-slate-300'}`}
                        >
                          <td className="py-3 px-4 flex items-center gap-2">
                            {isProposed && <i className="ri-sparkling-fill text-indigo-400"></i>}
                            {exp.model_name}
                          </td>
                          <td className="py-3 px-4">{exp.accuracy}%</td>
                          <td className="py-3 px-4">{exp.precision}%</td>
                          <td className="py-3 px-4">{exp.recall}%</td>
                          <td className="py-3 px-4">{exp.f1_score}%</td>
                          <td className="py-3 px-4 text-slate-400">{exp.explainability}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Architecture Dataflow Diagram */}
            <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white">System Dataflow Architecture</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#0c0c0c] p-4 rounded-xl border border-white/[0.08] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">1</div>
                  <h4 className="font-bold text-white">Data Ingestion</h4>
                  <p className="text-slate-400 text-[11px]">
                    Authorized APIs, RSS feeds, permitted web scraping. Cleaned and deduplicated via cryptographic hashes.
                  </p>
                </div>

                <div className="bg-[#0c0c0c] p-4 rounded-xl border border-white/[0.08] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">2</div>
                  <h4 className="font-bold text-white">NLP & Categorization</h4>
                  <p className="text-slate-400 text-[11px]">
                    7-Category classifier, sentiment polarity, NER extraction, topic hashtags, and rolling time-window z-score tracking.
                  </p>
                </div>

                <div className="bg-[#0c0c0c] p-4 rounded-xl border border-white/[0.08] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">3</div>
                  <h4 className="font-bold text-white">Claim Verification</h4>
                  <p className="text-slate-400 text-[11px]">
                    Identifies check-worthy assertions, retrieves external facts, and performs NLI verification (Supported / Contradicted).
                  </p>
                </div>

                <div className="bg-[#0c0c0c] p-4 rounded-xl border border-white/[0.08] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">4</div>
                  <h4 className="font-bold text-white">Explainable Risk Engine</h4>
                  <p className="text-slate-400 text-[11px]">
                    Synthesizes multi-factor 0-100 risk score and dispatches real-time alerts for elevated misinformation or breaking surges.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* DASHBOARD PREFERENCES MODAL */}
      {showPrefsModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-white/[0.08] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <i className="ri-settings-4-line text-indigo-400"></i> Dashboard Preferences
              </h3>
              <button
                onClick={() => setShowPrefsModal(false)}
                className="text-slate-500 hover:text-white"
              >
                <i className="ri-close-line text-lg"></i>
              </button>
            </div>

            {/* Categories of Interest */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                Categories of Interest (Personalized Feed)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ALL_CATEGORIES.map((cat) => {
                  const isChecked = userPrefs.active_categories?.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center gap-2 text-xs text-slate-300 bg-[#0c0c0c] p-2 rounded-xl border border-white/[0.08] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const current = userPrefs.active_categories || [];
                          const updated = e.target.checked
                            ? [...current, cat]
                            : current.filter((c: string) => c !== cat);
                          setUserPrefs({ ...userPrefs, active_categories: updated });
                        }}
                        className="rounded border-white/10 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{cat}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Alert Sensitivity */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                Alert Sensitivity Level
              </label>
              <select
                value={userPrefs.alert_sensitivity}
                onChange={(e) => setUserPrefs({ ...userPrefs, alert_sensitivity: e.target.value })}
                className="w-full bg-[#0c0c0c] border border-white/[0.08] rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-[#F5B544]"
              >
                <option value="High">High (Notify on any moderate or elevated anomaly)</option>
                <option value="Medium">Medium (Notify on elevated & critical misinformation)</option>
                <option value="Low">Low (Notify on critical breaking spikes only)</option>
              </select>
            </div>

            {/* Breaking Alerts Toggle */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-300 font-semibold">Enable Top Alert Banner</span>
              <input
                type="checkbox"
                checked={userPrefs.enable_breaking_alerts}
                onChange={(e) => setUserPrefs({ ...userPrefs, enable_breaking_alerts: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
              <button
                onClick={() => setShowPrefsModal(false)}
                className="px-4 py-2 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-slate-300 text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePreferences}
                className="px-4 py-2 bg-[#F5B544] hover:bg-[#ffc45a] text-black text-xs font-semibold rounded-xl shadow-md cursor-pointer flex items-center gap-2"
              >
                <i className="ri-save-line"></i> Save Preferences
              </button>
            </div>
            {saveSuccess && (
              <div className="text-center text-xs text-emerald-400 font-medium animate-pulse">
                ✓ Preferences saved successfully
              </div>
            )}
          </div>
        </div>
      )}

      {/* FAST PAGE SWITCHER & COMMAND PALETTE MODAL (CTRL+K) */}
      {showCommandPalette && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-start justify-center pt-20 p-4 animate-fadeIn">
          <div className="bg-[#141414] border border-white/10 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <i className="ri-compass-3-line text-indigo-400"></i> Fast Page Navigation & Traversal Hub
              </span>
              <button
                onClick={() => setShowCommandPalette(false)}
                className="text-slate-500 hover:text-white text-xs bg-[#1c1c1c] px-2 py-0.5 rounded-md cursor-pointer"
              >
                Esc
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <button
                onClick={() => { setActiveTab('home'); setShowCommandPalette(false); }}
                className="w-full text-left p-3 rounded-xl bg-[#0c0c0c]/70 hover:bg-indigo-950/50 hover:border-indigo-500/40 border border-white/[0.08] text-slate-200 flex items-center justify-between transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center text-base group-hover:scale-110 transition-transform">
                    <i className="ri-dashboard-3-line"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-white group-hover:text-indigo-300">1. Live News Intelligence Feed</h4>
                    <p className="text-[11px] text-slate-400">Main index feed with multi-source articles & category filters</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 group-hover:text-indigo-300 font-bold">↵</span>
              </button>

              <button
                onClick={() => { setActiveTab('url-analysis'); setShowCommandPalette(false); }}
                className="w-full text-left p-3 rounded-xl bg-[#0c0c0c]/70 hover:bg-cyan-950/50 hover:border-cyan-500/40 border border-white/[0.08] text-slate-200 flex items-center justify-between transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center text-base group-hover:scale-110 transition-transform">
                    <i className="ri-links-line"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-white group-hover:text-cyan-300">2. Automated URL Verification Studio</h4>
                    <p className="text-[11px] text-slate-400">Scrape URLs, extract claims, and calculate 0–100 risk score</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 group-hover:text-cyan-300 font-bold">↵</span>
              </button>

              <button
                onClick={() => { setActiveTab('emerging'); setShowCommandPalette(false); }}
                className="w-full text-left p-3 rounded-xl bg-[#0c0c0c]/70 hover:bg-amber-950/50 hover:border-amber-500/40 border border-white/[0.08] text-slate-200 flex items-center justify-between transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center text-base group-hover:scale-110 transition-transform">
                    <i className="ri-pulse-line"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-white group-hover:text-amber-300">3. Emerging Spikes & Anomaly Alerts</h4>
                    <p className="text-[11px] text-slate-400">Time-window velocity analysis ($z \ge 2.5\sigma$) & live incident alerts</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 group-hover:text-amber-300 font-bold">↵</span>
              </button>

              <button
                onClick={() => { setActiveTab('verify'); setShowCommandPalette(false); }}
                className="w-full text-left p-3 rounded-xl bg-[#0c0c0c]/70 hover:bg-purple-950/50 hover:border-purple-500/40 border border-white/[0.08] text-slate-200 flex items-center justify-between transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center text-base group-hover:scale-110 transition-transform">
                    <i className="ri-brain-line"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-white group-hover:text-purple-300">4. Neural Co-Attention Heatmap</h4>
                    <p className="text-[11px] text-slate-400">KDD BiLSTM sentence-comment mutual co-attention analyzer</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 group-hover:text-purple-300 font-bold">↵</span>
              </button>

              <button
                onClick={() => { setActiveTab('benchmark'); setShowCommandPalette(false); }}
                className="w-full text-left p-3 rounded-xl bg-[#0c0c0c]/70 hover:bg-emerald-950/50 hover:border-emerald-500/40 border border-white/[0.08] text-slate-200 flex items-center justify-between transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-base group-hover:scale-110 transition-transform">
                    <i className="ri-bar-chart-box-line"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-white group-hover:text-emerald-300">5. Empirical Research Benchmarks</h4>
                    <p className="text-[11px] text-slate-400">FakeNewsNet evaluation (+6.2% F1 gains) & system dataflow</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 group-hover:text-emerald-300 font-bold">↵</span>
              </button>
            </div>

            {/* Direct Category Jump */}
            <div className="pt-2.5 border-t border-white/[0.08]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-2">
                Quick Category Filters:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setActiveTab('home');
                      setShowCommandPalette(false);
                    }}
                    className="px-2.5 py-1 bg-[#0c0c0c] hover:bg-[#242424] text-slate-300 hover:text-white rounded-lg text-xs border border-white/[0.08] transition-colors cursor-pointer"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="bg-[#141414] border-t border-white/[0.08] px-6 py-4 text-center text-xs text-slate-500">
        <p>NewsIntel - Real-Time News Intelligence & Verification Platform</p>
      </footer>

      {/* AI ASSISTANT BUTTON (Bottom-Right) */}
      <button
        onClick={() => setShowAIAssistant(true)}
        className="fixed bottom-6 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#F5B544] text-black shadow-lg hover:scale-110 transition-transform"
        title="AI Assistant"
      >
        <i className="ri-robot-line text-xl"></i>
      </button>

      {/* AI ASSISTANT MODAL */}
      {showAIAssistant && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-[#141414] border border-white/[0.08] rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col shadow-2xl animate-slideUp">
            <div className="flex items-center justify-between border-b border-white/[0.08] p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5B544] text-black">
                  <i className="ri-robot-line text-sm"></i>
                </span>
                <h3 className="text-sm font-bold text-white">NewsIntel AI Assistant</h3>
              </div>
              <button
                onClick={() => setShowAIAssistant(false)}
                className="text-slate-500 hover:text-white"
              >
                <i className="ri-close-line text-lg"></i>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="bg-[#0c0c0c] rounded-xl p-4 border border-white/[0.08]">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Hello! I'm your AI assistant for NewsIntel. I can help you with:
                </p>
                <ul className="mt-3 space-y-2 text-xs text-slate-400">
                  <li className="flex items-start gap-2">
                    <i className="ri-search-line text-indigo-400 mt-0.5"></i>
                    <span>Search and analyze news articles</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <i className="ri-shield-check-line text-emerald-400 mt-0.5"></i>
                    <span>Verify claims and detect misinformation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <i className="ri-pulse-line text-amber-400 mt-0.5"></i>
                    <span>Monitor emerging news spikes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <i className="ri-line-chart-line text-cyan-400 mt-0.5"></i>
                    <span>Explain risk scores and insights</span>
                  </li>
                </ul>
              </div>
              <div className="bg-[#0c0c0c] rounded-xl p-4 border border-white/[0.08]">
                <p className="text-xs text-slate-300 mb-3">Quick Actions</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => { setActiveTab('live-news'); setShowAIAssistant(false); }}
                    className="px-3 py-2 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-xs text-slate-300 rounded-xl border border-white/10 transition-all"
                  >
                    <i className="ri-newspaper-line mr-1"></i> Browse News
                  </button>
                  <button
                    onClick={() => { setActiveTab('url-analysis'); setShowAIAssistant(false); }}
                    className="px-3 py-2 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-xs text-slate-300 rounded-xl border border-white/10 transition-all"
                  >
                    <i className="ri-links-line mr-1"></i> Verify URL
                  </button>
                  <button
                    onClick={() => { setActiveTab('emerging'); setShowAIAssistant(false); }}
                    className="px-3 py-2 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-xs text-slate-300 rounded-xl border border-white/10 transition-all"
                  >
                    <i className="ri-pulse-line mr-1"></i> View Spikes
                  </button>
                  <button
                    onClick={() => { setShowPrefsModal(true); setShowAIAssistant(false); }}
                    className="px-3 py-2 bg-[#1c1c1c] hover:bg-[#2a2a2a] text-xs text-slate-300 rounded-xl border border-white/10 transition-all"
                  >
                    <i className="ri-settings-4-line mr-1"></i> Settings
                  </button>
                </div>
              </div>
            </div>
            <div className="border-t border-white/[0.08] p-4">
              <div className="flex items-center gap-2 bg-[#0c0c0c] rounded-xl px-3 py-2 border border-white/[0.08]">
                <input
                  type="text"
                  placeholder="Ask me anything..."
                  className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
                <button className="text-[#F5B544] hover:text-[#ffc45a] transition-colors">
                  <i className="ri-send-plane-fill"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
