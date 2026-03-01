/**
 * 記事の本文を取得・抽出
 */
export async function readArticle(url: string): Promise<{
    title: string;
    content: string;
    url: string;
}> {
    const response = await fetch(url, {
        headers: {
            "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Accept: "text/html",
            "Accept-Language": "en,ja;q=0.9",
        },
        signal: AbortSignal.timeout(15000),
        redirect: "follow",
    });

    if (!response.ok) {
        throw new Error(`記事の取得に失敗: ${response.status}`);
    }

    const html = await response.text();

    // タイトル
    const ogTitle = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    const titleTag = html.match(/<title[^>]*>(.*?)<\/title>/is);
    const title = ogTitle?.[1] || titleTag?.[1]?.trim() || "タイトル不明";

    // 本文
    let bodyHtml = "";
    const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    bodyHtml = articleMatch?.[1] || mainMatch?.[1] || "";

    if (!bodyHtml) {
        const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        bodyHtml = bodyMatch?.[1] || "";
    }

    // クリーンアップ
    bodyHtml = bodyHtml
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<nav[\s\S]*?<\/nav>/gi, "")
        .replace(/<footer[\s\S]*?<\/footer>/gi, "")
        .replace(/<aside[\s\S]*?<\/aside>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "");

    let content = bodyHtml
        .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, "\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<h([1-6])[^>]*>/gi, (_, l) => "#".repeat(Number(l)) + " ")
        .replace(/<li[^>]*>/gi, "- ")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s*\n\s*\n/g, "\n\n")
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
        .join("\n");

    // OG description を先頭に
    const ogDesc = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
    if (ogDesc) {
        content = `> ${ogDesc[1]}\n\n${content}`;
    }

    if (content.length > 5000) {
        content = content.substring(0, 5000) + "\n\n...(以下省略)";
    }

    return { title: decodeEntities(title), content, url };
}

function decodeEntities(text: string): string {
    return text
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
}
