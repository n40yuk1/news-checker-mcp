#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import {
    getLatestNews,
    getTopNews,
    getAvailableCategories,
    formatNews,
} from "./news-fetcher.js";
import { readArticle } from "./article-reader.js";

const server = new McpServer({
    name: "news-checker",
    version: "1.0.0",
});

// ─── Tool 1: 最新ニュースチェック ───────────────────────────────────
server.tool(
    "check_news",
    "最新ニュースを取得します。ジャンルを指定して世界中のニュースソースから最新記事を一覧表示。デフォルトでは世界の主要ニュースを横断的に取得します。",
    {
        category: z
            .enum([
                "world",
                "tech",
                "business",
                "science",
                "sports",
                "entertainment",
                "japan",
            ])
            .optional()
            .describe(
                "ニュースカテゴリ: world(世界), tech(テクノロジー), business(ビジネス), science(科学), sports(スポーツ), entertainment(エンタメ), japan(日本)。省略時は複数カテゴリ横断"
            ),
        count: z
            .number()
            .min(1)
            .max(50)
            .default(15)
            .describe("取得件数 (1-50)"),
    },
    async ({ category, count }) => {
        try {
            let articles;
            let title;

            if (category) {
                articles = await getLatestNews(category, count);
                const labels: Record<string, string> = {
                    world: "🌍 世界ニュース",
                    tech: "💻 テクノロジー",
                    business: "💰 ビジネス",
                    science: "🔬 サイエンス",
                    sports: "⚽ スポーツ",
                    entertainment: "🎬 エンタメ",
                    japan: "🇯🇵 日本",
                };
                title = labels[category] || category;
            } else {
                articles = await getTopNews(count);
                title = "🌐 世界の最新ニュース";
            }

            const formatted = formatNews(articles, title);
            return { content: [{ type: "text", text: formatted }] };
        } catch (error) {
            return {
                content: [
                    {
                        type: "text",
                        text: `ニュースの取得に失敗しました: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
);

// ─── Tool 2: 記事を読む ─────────────────────────────────────────────
server.tool(
    "read_article",
    "ニュース記事のURLを指定して本文を取得します。check_newsで見つけた記事の詳細を読むのに使います。",
    {
        url: z.string().url().describe("読みたい記事のURL"),
    },
    async ({ url }) => {
        try {
            const article = await readArticle(url);
            let output = `# 📄 ${article.title}\n\n`;
            output += `🔗 ${article.url}\n\n---\n\n`;
            output += article.content;
            return { content: [{ type: "text", text: output }] };
        } catch (error) {
            return {
                content: [
                    {
                        type: "text",
                        text: `記事の取得に失敗しました: ${error instanceof Error ? error.message : String(error)}`,
                    },
                ],
                isError: true,
            };
        }
    }
);

// ─── Tool 3: カテゴリ一覧 ───────────────────────────────────────────
server.tool(
    "list_categories",
    "利用可能なニュースカテゴリの一覧を表示します。",
    {},
    async () => {
        const categories = getAvailableCategories();
        const labels: Record<string, string> = {
            world: "🌍 世界ニュース - BBC, Reuters, Al Jazeera, AP, NHK World",
            tech: "💻 テクノロジー - TechCrunch, The Verge, Ars Technica, Hacker News",
            business: "💰 ビジネス - CNBC, Bloomberg, Google News",
            science: "🔬 サイエンス - Nature, Science Daily, NASA",
            sports: "⚽ スポーツ - ESPN, BBC Sport",
            entertainment: "🎬 エンタメ - Variety, Hollywood Reporter",
            japan: "🇯🇵 日本 - Yahoo!ニュース, NHK, はてなブックマーク",
        };

        let output = "# 📋 ニュースカテゴリ一覧\n\n";
        for (const cat of categories) {
            output += `- **${cat}**: ${labels[cat] || cat}\n`;
        }
        output += `\n使い方: \`check_news\` でカテゴリを指定してください。`;
        return { content: [{ type: "text", text: output }] };
    }
);

// ─── サーバー起動 ───────────────────────────────────────────────────
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("📰 News Checker MCP Server is running on stdio");
}

main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
