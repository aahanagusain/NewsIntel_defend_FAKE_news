import type { FormEvent } from "react";
import { issueNumber, NewsPhoto } from "./newsImage";

type Tab = "home" | "live-news" | "url-analysis" | "emerging" | "verify" | "benchmark";

interface HomeViewProps {
  newsArticles: any[];
  pipelineStats: any;
  sourceStatus: Record<string, any>;
  liveAlerts: any[];
  urlInput: string;
  setUrlInput: (value: string) => void;
  onVerify: (url?: string) => void;
  onNavigate: (tab: Tab) => void;
  onRefreshSources: () => void;
}

const FALLBACK_ISSUES = [
  {
    id: "desk-214",
    no: "214",
    category: "NATIONAL",
    date: "LIVE",
    title: "The slow check is coming back",
    content:
      "Why the stories that travel furthest are the ones a desk paused to source before they moved.",
    minutes: "7 min read",
    tab: "live-news" as Tab,
  },
  {
    id: "desk-213",
    no: "213",
    category: "TECHNOLOGY",
    date: "LIVE",
    title: "Signals that disappear",
    content:
      "On a story so smooth you forget a claim was ever unchecked, and the trace it takes to get there.",
    minutes: "6 min read",
    tab: "verify" as Tab,
  },
  {
    id: "desk-212",
    no: "212",
    category: "CRAFT",
    date: "LIVE",
    title: "A case for unfinished claims",
    content:
      "Holding the draft, keeping the source list, and why a score is not the same thing as a verdict.",
    minutes: "8 min read",
    tab: "url-analysis" as Tab,
  },
  {
    id: "desk-211",
    no: "211",
    category: "POLITICS",
    date: "LIVE",
    title: "When a spike is just a crowd",
    content:
      "Velocity can mean a story breaking, or a line being repeated. The window tells them apart.",
    minutes: "5 min read",
    tab: "emerging" as Tab,
  },
  {
    id: "desk-210",
    no: "210",
    category: "SCIENCE",
    date: "LIVE",
    title: "Attention, made visible",
    content:
      "Sentence and comment leaning on each other. The heatmap is the part of the model you can read.",
    minutes: "9 min read",
    tab: "verify" as Tab,
  },
  {
    id: "desk-209",
    no: "209",
    category: "BUSINESS",
    date: "LIVE",
    title: "What the benchmarks actually say",
    content:
      "A quiet look at how the co-attention check holds up once the demo samples are set aside.",
    minutes: "6 min read",
    tab: "benchmark" as Tab,
  },
];

function readMins(text: string) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(4, Math.min(12, Math.round(words / 40) || 6));
}

function formatIssueDate(art: any) {
  const raw = art.published_at || art.published || art.date || art.timestamp;
  if (!raw) return "LIVE";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "LIVE";
  return d
    .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    .toUpperCase();
}

function sourceTone(active?: boolean, configured?: boolean) {
  if (active) return { dot: "bg-emerald-400", label: "Active", tone: "text-emerald-400" };
  if (configured) return { dot: "bg-[#F5B544]", label: "Auth required", tone: "text-[#F5B544]" };
  return { dot: "bg-neutral-600", label: "Configurable", tone: "text-neutral-500" };
}

export function HomeView({
  newsArticles,
  pipelineStats,
  sourceStatus,
  liveAlerts,
  urlInput,
  setUrlInput,
  onVerify,
  onNavigate,
  onRefreshSources,
}: HomeViewProps) {
  const indexed = pipelineStats?.total_articles || newsArticles.length || 0;
  const sources = pipelineStats?.active_sources || 25;

  const issues =
    newsArticles.length > 0
      ? newsArticles.slice(0, 6).map((art, i) => ({
          id: art.id ?? `art-${i}`,
          no: issueNumber(art.id, i, newsArticles.length),
          category: String(art.category || "DESK").toUpperCase(),
          date: formatIssueDate(art),
          title: art.title || "Untitled dispatch",
          content: art.content || "Opened from the live ingestion desk.",
          minutes: `${readMins(art.content || art.title || "")} min read`,
          url: art.url as string | undefined,
          image_url: art.image_url as string | undefined,
          tab: "url-analysis" as Tab,
          story: art,
        }))
      : FALLBACK_ISSUES.map((issue) => ({ ...issue, story: issue }));

  const toast = liveAlerts[0]
    ? {
        mark: "!",
        title: liveAlerts[0].title || "A claim just spiked",
        meta: "Alert · just now",
        tab: "emerging" as Tab,
      }
    : newsArticles[0]
      ? {
          mark: String(newsArticles[0].source || "D").slice(0, 1).toUpperCase(),
          title: `${newsArticles[0].source || "A desk"} just filed`,
          meta: `${newsArticles[0].category || "News"} · just now`,
          tab: "live-news" as Tab,
        }
      : {
          mark: "D",
          title: "The desk is listening",
          meta: "Feeds · live",
          tab: "live-news" as Tab,
        };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onNavigate("url-analysis");
    if (urlInput.trim().length >= 5) onVerify(urlInput);
  };

  const rss = sourceTone(true, true);
  const gdelt = sourceTone(true, true);
  const reddit = sourceTone(sourceStatus.reddit?.active, sourceStatus.reddit?.configured);
  const newsapi = sourceTone(sourceStatus.newsapi?.active, sourceStatus.newsapi?.configured);

  const feeds = [
    {
      name: "Indian RSS",
      detail: "The Hindu, Times of India, Indian Express, NDTV, Livemint and PTI.",
      meta: `${sourceStatus.rss?.feeds || 15} feeds`,
      ...rss,
    },
    {
      name: "GDELT India",
      detail: "Events, language and tone, kept to the India filter.",
      meta: "Global stream",
      ...gdelt,
    },
    {
      name: "Reddit",
      detail: "r/india, r/IndiaSpeaks and the threads that travel with a story.",
      meta: sourceStatus.reddit?.active ? `${sourceStatus.reddit?.articles_total || 0} fetched` : reddit.label,
      ...reddit,
    },
    {
      name: "NewsAPI",
      detail: "National headlines for country=in, polled with the rest of the desk.",
      meta: sourceStatus.newsapi?.active ? `${sourceStatus.newsapi?.articles_total || 0} fetched` : newsapi.label,
      ...newsapi,
    },
  ];

  return (
    <div className="relative">
      <section className="mx-auto flex min-h-[calc(100vh-72px)] max-w-[920px] flex-col items-center justify-center px-6 pb-24 pt-16 text-center">
        <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-black/45 py-1.5 pl-3 pr-4 backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#F5B544] opacity-75 animate-ping"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F5B544] shadow-[0_0_8px_rgba(245,181,68,0.6)]"></span>
          </span>
          <p className="text-[13px] text-[#b5b5b5]">
            <span className="font-medium text-white">
              {indexed > 0 ? `${indexed.toLocaleString()} stories` : "The desk"}
            </span>{" "}
            {indexed > 0 ? "opened this week" : "is opening this week"}
          </p>
        </div>

        <h1 className="mt-8 text-[52px] font-semibold leading-[0.96] tracking-[-0.04em] text-white sm:text-[84px]">
          Claims worth <span className="font-serif-italic font-normal text-[#F5B544]">checking.</span>
        </h1>

        <p className="mt-6 max-w-[540px] text-[16px] leading-relaxed text-[#a3a3a3] sm:text-[17px]">
          A smarter way to explore Indian news, verify important claims, and uncover the facts behind every headline.
        </p>

        <form onSubmit={submit} className="mt-9 w-full max-w-[540px]">
          <div className="flex items-center rounded-full border border-white/10 bg-[#141414]/80 p-1.5 pl-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
            <input
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
              placeholder="Paste a news URL"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-[#737373]"
            />
            <button
              type="submit"
              className="ml-3 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#F5B544] px-5 text-[14px] font-medium text-black transition hover:bg-[#ffc45a]"
            >
              Verify
              <i className="ri-arrow-right-line text-base" />
            </button>
          </div>
        </form>

        <p className="mt-4 text-[13px] text-[#8d8d8d]">
          Thousands of stories. Trusted sources. One smarter way to find the facts.
        </p>
      </section>

      <section className="mx-auto max-w-[1180px] px-5 pb-20 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#8a8a8a]">THE ARCHIVE</p>
            <h2 className="mt-2 text-[40px] font-semibold tracking-[-0.03em] text-white sm:text-[52px]">
              Latest <span className="font-serif-italic font-normal text-[#d6d6d6]">issues</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("live-news")}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-[14px] text-white transition hover:border-white/30 hover:bg-white/5"
          >
            Read every issue
            <i className="ri-arrow-right-line" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {issues.map((issue) => (
            <article
              key={issue.id}
              className="group flex h-full flex-col rounded-[26px] border border-white/[0.08] bg-[#121212] p-3 transition hover:border-white/20"
            >
              <div className="relative h-[198px] overflow-hidden rounded-[18px] bg-[#101010]">
                <NewsPhoto
                  story={"story" in issue ? issue.story : issue}
                  alt={issue.title}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[12px] text-white backdrop-blur-sm">
                  No. {issue.no}
                </span>
              </div>
              <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
                <p className="text-[11px] font-medium tracking-[0.16em]">
                  <span className="text-[#F5B544]">{issue.category}</span>
                  <span className="text-[#737373]"> · {issue.date}</span>
                </p>
                <h3 className="mt-2 text-[22px] font-semibold leading-snug tracking-[-0.02em] text-white">
                  {issue.title}
                </h3>
                <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-[#9a9a9a]">{issue.content}</p>
                <div className="mt-auto flex items-center justify-between text-[13px] text-[#8a8a8a]">
                  <span>{issue.minutes}</span>
                  <button
                    type="button"
                    aria-label={`Open ${issue.title}`}
                    onClick={() => {
                      if ("url" in issue && issue.url) {
                        window.open(issue.url, '_blank');
                      } else {
                        onNavigate(issue.tab);
                      }
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white transition group-hover:border-[#F5B544]/50 group-hover:text-[#F5B544]"
                  >
                    <i className="ri-arrow-right-up-line" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-5 pb-28 sm:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#8a8a8a]">THE DESK</p>
            <h2 className="mt-2 text-[32px] font-semibold tracking-[-0.03em] text-white sm:text-[40px]">
              What is <span className="font-serif-italic font-normal text-[#d6d6d6]">open</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onRefreshSources}
            className="text-[13px] text-[#a3a3a3] transition hover:text-white"
          >
            Refresh sources
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate("live-news")}
            className="rounded-[24px] border border-white/[0.08] bg-[#121212] p-6 text-left transition hover:border-white/20"
          >
            <p className="text-[11px] font-medium tracking-[0.16em] text-[#F5B544]">INDEX</p>
            <p className="mt-3 text-[42px] font-semibold leading-none tracking-[-0.04em]">{indexed.toLocaleString()}</p>
            <p className="mt-3 text-[14px] leading-relaxed text-[#9a9a9a]">
              Stories fetched, deduplicated and waiting on the live desk.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("emerging")}
            className="rounded-[24px] border border-white/[0.08] bg-[#121212] p-6 text-left transition hover:border-white/20"
          >
            <p className="text-[11px] font-medium tracking-[0.16em] text-[#F5B544]">SPIKES</p>
            <p className="mt-3 text-[42px] font-semibold leading-none tracking-[-0.04em]">{liveAlerts.length}</p>
            <p className="mt-3 text-[14px] leading-relaxed text-[#9a9a9a]">
              Coverage bursts the anomaly window is holding open right now.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("benchmark")}
            className="rounded-[24px] border border-white/[0.08] bg-[#121212] p-6 text-left transition hover:border-white/20"
          >
            <p className="text-[11px] font-medium tracking-[0.16em] text-[#F5B544]">ENGINE</p>
            <p className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.03em]">Co-attention</p>
            <p className="mt-3 text-[14px] leading-relaxed text-[#9a9a9a]">
              Sentence and comment attention, with the benchmark numbers beside it.
            </p>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {feeds.map((feed) => (
            <div key={feed.name} className="rounded-[22px] border border-white/[0.08] bg-[#121212] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-medium text-white">{feed.name}</h3>
                <span className={`h-2 w-2 rounded-full ${feed.dot}`} />
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[#8d8d8d]">{feed.detail}</p>
              <p className={`mt-4 text-[12px] ${feed.tone}`}>{feed.meta}</p>
            </div>
          ))}
        </div>
      </section>

      <button
        type="button"
        onClick={() => onNavigate(toast.tab)}
        className="fixed bottom-6 left-5 z-30 flex max-w-[280px] items-center gap-3 rounded-2xl border border-white/10 bg-[#1a1a1a]/95 px-3 py-2.5 text-left shadow-2xl backdrop-blur-md"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2a2418] text-[13px] font-medium text-[#F5B544]">
          {toast.mark}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium text-white">{toast.title}</span>
          <span className="block text-[12px] text-[#8a8a8a]">{toast.meta}</span>
        </span>
      </button>
    </div>
  );
}
