import { parseStringPromise } from "xml2js";

export interface NewsArticle {
    title: string;
    link: string;
    description: string;
    pubDate: string;
    source: string;
    category: string;
}

// ─── RSS フィード定義 ───────────────────────────────────────────────

interface FeedConfig {
    name: string;
    url: string;
    lang: string;
}

const FEEDS: Record<string, FeedConfig[]> = {
    world: [
        { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", lang: "en" },
        { name: "Reuters World", url: "https://www.reutersagency.com/feed/?best-topics=political-general&post_type=best", lang: "en" },
        { name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", lang: "en" },
        { name: "AP News", url: "https://rsshub.app/apnews/topics/world-news", lang: "en" },
        { name: "NHK World", url: "https://www3.nhk.or.jp/nhkworld/en/news/list/rss.xml", lang: "en" },
        { name: "Google News World", url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRFp0Y1RjU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en", lang: "en" },
    ],
    tech: [
        { name: "TechCrunch", url: "https://techcrunch.com/feed/", lang: "en" },
        { name: "The Verge", url: "https://www.theverge.com/rss/index.xml", lang: "en" },
        { name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index", lang: "en" },
        { name: "Hacker News", url: "https://hnrss.org/frontpage", lang: "en" },
        { name: "Google News Tech", url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en", lang: "en" },
    ],
    business: [
        { name: "CNBC", url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114", lang: "en" },
        { name: "Bloomberg", url: "https://feeds.bloomberg.com/markets/news.rss", lang: "en" },
        { name: "Google News Biz", url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en", lang: "en" },
    ],
    science: [
        { name: "Nature", url: "https://www.nature.com/nature.rss", lang: "en" },
        { name: "Science Daily", url: "https://www.sciencedaily.com/rss/top.xml", lang: "en" },
        { name: "NASA", url: "https://www.nasa.gov/news-release/feed/", lang: "en" },
        { name: "Google News Sci", url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRFp0Y1RjU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en", lang: "en" },
    ],
    sports: [
        { name: "ESPN", url: "https://www.espn.com/espn/rss/news", lang: "en" },
        { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml", lang: "en" },
        { name: "Google News Sports", url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRFp1ZEdvU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en", lang: "en" },
    ],
    entertainment: [
        { name: "Variety", url: "https://variety.com/feed/", lang: "en" },
        { name: "Hollywood Reporter", url: "https://www.hollywoodreporter.com/feed/", lang: "en" },
        { name: "Google News Ent", url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNREpxYW5RU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en", lang: "en" },
    ],
    japan: [
        { name: "Yahoo!ニュース", url: "https://news.yahoo.co.jp/rss/topics/top-picks.xml", lang: "ja" },
        { name: "NHKニュース", url: "https://www.nhk.or.jp/rss/news/cat0.xml", lang: "ja" },
        { name: "はてなブックマーク", url: "https://b.hatena.ne.jp/hotentry.rss", lang: "ja" },
    ],
};

// ─── RSS 取得・パース ────────────────────────────────────────────────

async function fetchFeed(config: FeedConfig, category: string): Promise<NewsArticle[]> {
    try {
        const response = await fetch(config.url, {
            headers: {
                "User-Agent": "NewsCheckerMCP/1.0.0",
                Accept: "application/rss+xml, application/xml, text/xml, application/atom+xml",
            },
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) return [];

        const xml = await response.text();
        const parsed = await parseStringPromise(xml, {
            explicitArray: false,
            ignoreAttrs: false,
        });

        const articles: NewsArticle[] = [];

        // RSS 2.0
        if (parsed?.rss?.channel?.item) {
            const items = toArray(parsed.rss.channel.item);
            for (const item of items) {
                articles.push({
                    title: item.title || "",
                    link: item.link || "",
                    description: stripHtml(item.description || "").substring(0, 300),
                    pubDate: item.pubDate || "",
                    source: config.name,
                    category,
                });
            }
        }

        // Atom
        if (parsed?.feed?.entry) {
            const entries = toArray(parsed.feed.entry);
            for (const entry of entries) {
                articles.push({
                    title: entry.title?._ || entry.title || "",
                    link: entry.link?.$?.href || entry.link || "",
                    description: stripHtml(entry.summary?._ || entry.summary || entry.content?._ || "").substring(0, 300),
                    pubDate: entry.updated || entry.published || "",
                    source: config.name,
                    category,
                });
            }
        }

        // RDF
        if (parsed?.["rdf:RDF"]?.item) {
            const items = toArray(parsed["rdf:RDF"].item);
            for (const item of items) {
                articles.push({
                    title: item.title || "",
                    link: item.link || "",
                    description: stripHtml(item.description || "").substring(0, 300),
                    pubDate: item["dc:date"] || "",
                    source: config.name,
                    category,
                });
            }
        }

        return articles;
    } catch {
        return [];
    }
}

function toArray(val: any): any[] {
    return Array.isArray(val) ? val : [val];
}

function stripHtml(html: string): string {
    return html
        .replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

// ─── 公開API ────────────────────────────────────────────────────────

export function getAvailableCategories(): string[] {
    return Object.keys(FEEDS);
}

/**
 * 指定カテゴリの最新ニュースを取得
 */
export async function getLatestNews(
    category: string = "world",
    count: number = 20
): Promise<NewsArticle[]> {
    const feeds = FEEDS[category];
    if (!feeds) {
        throw new Error(`不明なカテゴリ: ${category}。利用可能: ${getAvailableCategories().join(", ")}`);
    }

    const results = await Promise.allSettled(
        feeds.map((f) => fetchFeed(f, category))
    );

    const allArticles: NewsArticle[] = [];
    for (const result of results) {
        if (result.status === "fulfilled") {
            allArticles.push(...result.value);
        }
    }

    // 日付順でソート
    allArticles.sort((a, b) => {
        const da = a.pubDate ? new Date(a.pubDate).getTime() : 0;
        const db = b.pubDate ? new Date(b.pubDate).getTime() : 0;
        return db - da;
    });

    // 重複タイトル除去
    const seen = new Set<string>();
    const unique: NewsArticle[] = [];
    for (const a of allArticles) {
        const key = a.title.toLowerCase().substring(0, 60);
        if (!seen.has(key)) {
            seen.add(key);
            unique.push(a);
        }
    }

    return unique.slice(0, count);
}

/**
 * 複数カテゴリから横断的にニュースを取得
 */
export async function getTopNews(count: number = 20): Promise<NewsArticle[]> {
    const categories = ["world", "tech", "business", "science"];
    const perCategory = Math.ceil(count / categories.length);

    const results = await Promise.allSettled(
        categories.map((c) => getLatestNews(c, perCategory))
    );

    const all: NewsArticle[] = [];
    for (const result of results) {
        if (result.status === "fulfilled") {
            all.push(...result.value);
        }
    }

    all.sort((a, b) => {
        const da = a.pubDate ? new Date(a.pubDate).getTime() : 0;
        const db = b.pubDate ? new Date(b.pubDate).getTime() : 0;
        return db - da;
    });

    return all.slice(0, count);
}

// ─── フォーマット ────────────────────────────────────────────────────

function formatRelativeTime(dateStr: string): string {
    if (!dateStr) return "";
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    if (isNaN(then)) return dateStr;

    const diffMs = now - then;
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "たった今";
    if (mins < 60) return `${mins}分前`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}時間前`;
    const days = Math.floor(hours / 24);
    return `${days}日前`;
}

const CATEGORY_EMOJI: Record<string, string> = {
    world: "🌍",
    tech: "💻",
    business: "💰",
    science: "🔬",
    sports: "⚽",
    entertainment: "🎬",
    japan: "🇯🇵",
};

export function formatNews(articles: NewsArticle[], title: string): string {
    if (articles.length === 0) {
        return "ニュースが見つかりませんでした。";
    }

    let output = `# 📰 ${title}\n\n`;
    output += `取得日時: ${new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}\n`;
    output += `件数: ${articles.length}\n\n`;

    for (let i = 0; i < articles.length; i++) {
        const a = articles[i];
        const emoji = CATEGORY_EMOJI[a.category] || "📄";
        const time = formatRelativeTime(a.pubDate);

        output += `## ${i + 1}. ${a.title}\n`;
        output += `${emoji} **${a.source}**`;
        if (time) output += ` · ${time}`;
        output += `\n`;
        output += `🔗 ${a.link}\n`;
        if (a.description) {
            output += `> ${a.description}\n`;
        }
        output += `\n`;
    }

    return output;
}
