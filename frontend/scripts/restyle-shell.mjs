import fs from "fs";

const path = new URL("../src/App.tsx", import.meta.url);
let s = fs.readFileSync(path, "utf8");

const rootStart = s.indexOf(
  `<div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative selection:bg-orange-500 selection:text-white">`
);
const headerEnd = s.indexOf("{/* ALERT TICKER BANNER");
if (rootStart < 0 || headerEnd < 0) {
  throw new Error(`markers missing root=${rootStart} headerEnd=${headerEnd}`);
}

const newShell = `<div className="min-h-screen bg-[#070707] text-[#f5f5f5] flex flex-col font-sans relative selection:bg-[#F5B544] selection:text-black">
      <LightRays />

      <header className="sticky top-0 z-40">
        <div className="relative mx-auto flex h-[72px] max-w-[1180px] items-center px-5 sm:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#F5B544] text-black">
              <i className="ri-shield-check-fill text-[16px]"></i>
            </span>
            <span className="text-[16px] font-semibold tracking-[-0.02em]">dEFEND</span>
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
                className={\`inline-flex items-center gap-1.5 transition \${
                  activeTab === id ? 'text-white' : 'text-[#a3a3a3] hover:text-white'
                }\`}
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
              className={\`shrink-0 \${activeTab === id ? 'text-white' : 'text-[#a3a3a3]'}\`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      `;

s = s.slice(0, rootStart) + newShell + s.slice(headerEnd);

const homeStart = s.indexOf("{activeTab === 'home' && (");
const homeEnd = s.indexOf("{activeTab === 'live-news' && (");
if (homeStart < 0 || homeEnd < 0) {
  throw new Error(`home markers missing ${homeStart} ${homeEnd}`);
}

const home = `{activeTab === 'home' && (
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

        `;

s = s.slice(0, homeStart) + home + s.slice(homeEnd);

s = s.replace(
  `<main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6 relative z-10">`,
  `<main className={\`relative z-10 flex-1 w-full \${activeTab === 'home' ? '' : 'mx-auto max-w-7xl space-y-6 p-6'}\`}>`
);

fs.writeFileSync(path, s);
console.log("shell updated", s.length);
