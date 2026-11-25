import { useEffect, useState } from "react";

type Story = {
  image_url?: string;
  image?: string;
  title?: string;
  content?: string;
  category?: string;
};

const TOPIC_PHOTOS: { test: RegExp; src: string }[] = [
  {
    test: /cricket|ipl|bcci|kohli|rohit|bumrah|t20|odi|wicket|asia cup|gambhir|dhoni/i,
    src: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80",
  },
  {
    test: /football|isl|hockey|olympics|badminton|wrestling|kabaddi/i,
    src: "https://images.unsplash.com/photo-1461896836934-ffe607ba6851?auto=format&fit=crop&w=1200&q=80",
  },
  {
    test: /film|cinema|bollywood|actor|actress|box office|movie/i,
    src: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
  },
  {
    test: /parliament|election|minister|bjp|congress|governor|commission|politics/i,
    src: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=80",
  },
  {
    test: /rupee|stock|market|sensex|nifty|rbi|gdp|economy|business/i,
    src: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80",
  },
  {
    test: /cyber|hack|breach|firewall|malware|phishing/i,
    src: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    test: /isro|space|science|research|satellite|climate/i,
    src: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80",
  },
  {
    test: /ai\b|chip|startup|software|technology|tech\b|app\b/i,
    src: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
  },
];

const CATEGORY_PHOTOS: Record<string, string> = {
  Sports: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80",
  Politics: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=80",
  Technology: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
  Business: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80",
  Science: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80",
  Cybersecurity: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
  Entertainment: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
  International: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
  National: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80",
};

export function relatedPhoto(story: Story): string {
  const hay = `${story.title || ""} ${story.category || ""} ${story.content || ""}`;
  for (const topic of TOPIC_PHOTOS) {
    if (topic.test.test(hay)) return topic.src;
  }
  const category = story.category || "";
  return (
    CATEGORY_PHOTOS[category] ||
    CATEGORY_PHOTOS[category.charAt(0).toUpperCase() + category.slice(1).toLowerCase()] ||
    CATEGORY_PHOTOS.National
  );
}

export function storyPhoto(story: Story): string {
  const direct = story.image_url || story.image || "";
  if (/^https?:\/\//i.test(direct)) return direct;
  return relatedPhoto(story);
}

export function issueNumber(id: unknown, index: number, total: number) {
  const raw = String(id ?? "");
  if (/^\d{1,4}$/.test(raw)) return raw;
  return String(Math.max(total, 1) - index);
}

export function NewsPhoto({
  story,
  alt,
  className,
}: {
  story: Story;
  alt: string;
  className?: string;
}) {
  const direct = storyPhoto(story);
  const fallback = relatedPhoto(story);
  const [src, setSrc] = useState(direct);

  useEffect(() => {
    setSrc(direct);
  }, [direct]);

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (src !== fallback) setSrc(fallback);
      }}
      className={className || "absolute inset-0 h-full w-full object-cover"}
    />
  );
}
