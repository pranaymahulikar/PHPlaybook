import { Source } from "./types";

interface GoogleSearchItem {
  title: string;
  link: string;
  snippet: string;
}

interface GoogleSearchResponse {
  items?: GoogleSearchItem[];
  error?: { message: string };
}

export async function searchPHDiscussions(question: string): Promise<Source[]> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const engineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

  if (!apiKey || !engineId) {
    throw new Error("Google Search API credentials not configured");
  }

  const query = encodeURIComponent(
    `site:producthunt.com/discussions OR site:producthunt.com/p/general ${question} launch tips`
  );
  const url = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${engineId}&q=${query}&num=5`;

  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) {
    throw new Error(`Google Search failed: ${res.status}`);
  }

  const data: GoogleSearchResponse = await res.json();
  if (!data.items || data.items.length === 0) {
    return [];
  }

  return data.items.map((item) => ({
    title: item.title,
    url: item.link,
    snippet: item.snippet,
  }));
}

interface PHPost {
  name: string;
  votesCount?: number;
  commentsCount?: number;
  url?: string;
}

interface PHDiscussion {
  title: string;
  votesCount?: number;
  commentsCount?: number;
  url?: string;
}

export async function enrichWithPHData(sources: Source[]): Promise<Source[]> {
  const token = process.env.PH_API_TOKEN;
  if (!token) return sources;

  const enriched = await Promise.all(
    sources.map(async (source) => {
      try {
        const slugMatch = source.url.match(/producthunt\.com\/posts\/([^/?#]+)/);
        const discussionMatch = source.url.match(/producthunt\.com\/discussions\/([^/?#]+)/);

        if (slugMatch) {
          const slug = slugMatch[1];
          const query = `
            query {
              post(slug: "${slug}") {
                name
                votesCount
                commentsCount
              }
            }
          `;
          const res = await fetch("https://api.producthunt.com/v2/api/graphql", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query }),
          });

          if (res.ok) {
            const data = await res.json();
            const post: PHPost = data?.data?.post;
            if (post) {
              return {
                ...source,
                votes: post.votesCount,
                comments: post.commentsCount,
              };
            }
          }
        } else if (discussionMatch) {
          const id = discussionMatch[1];
          const query = `
            query {
              discussion(id: "${id}") {
                title
                votesCount
                commentsCount
              }
            }
          `;
          const res = await fetch("https://api.producthunt.com/v2/api/graphql", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query }),
          });

          if (res.ok) {
            const data = await res.json();
            const discussion: PHDiscussion = data?.data?.discussion;
            if (discussion) {
              return {
                ...source,
                votes: discussion.votesCount,
                comments: discussion.commentsCount,
              };
            }
          }
        }
      } catch {
        // Enrichment is best-effort; return original on failure
      }
      return source;
    })
  );

  return enriched;
}
