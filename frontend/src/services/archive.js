// Static archive mode: the backend is shut down and the site reads the JSON
// snapshot written by scripts/export-snapshot.mjs into public/data/.

export const STATIC_MODE =
    import.meta.env.VITE_STATIC_MODE === "true";

const DATA_URL = `${import.meta.env.BASE_URL}data`;

const SEARCH_LIMIT = 50;


const cache = new Map();

function loadJson(file) {

    if (!cache.has(file)) {

        const request = fetch(`${DATA_URL}/${file}`)
            .then((response) => {

                if (!response.ok) {

                    const error = new Error(
                        response.status === 404
                            ? "Not found in the archive"
                            : `Request failed (${response.status})`
                    );

                    error.status = response.status;

                    throw error;
                }

                return response.json();
            });

        // A failed request is not cached, so a retry can succeed.
        request.catch(() => cache.delete(file));

        cache.set(file, request);
    }

    return cache.get(file);
}


export function readOnlyError() {

    return Promise.reject(
        new Error("The X-NEWS archive is read-only")
    );
}


export function getArchiveMeta() {

    return loadJson("meta.json");
}


export function getArchivedEvents() {

    return loadJson("events.json");
}


export async function getArchivedEventPart(id, part) {

    if (!/^\d+$/.test(String(id))) {

        const error = new Error("Not found in the archive");
        error.status = 404;
        throw error;
    }

    const bundle = await loadJson(`events/${id}.json`);

    return bundle[part];
}


function words(text) {

    return text
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean);
}


/*
 * Keyword search over the snapshot. Returns the same shape as the live
 * /search endpoint: { query, mode, results }.
 * Every query word must appear in the title, description or source.
 * Title hits rank above description hits; newer articles break ties.
 */
export async function searchArchive(query) {

    const text = (query || "").trim();

    if (!text) {
        throw new Error("Search query is required");
    }

    const terms = words(text);
    const index = await loadJson("search-index.json");

    const results = [];

    for (const article of index) {

        const title = (article.title || "").toLowerCase();
        const rest = `${article.description || ""} ${article.source || ""}`.toLowerCase();

        let score = 0;
        let matchedAll = true;

        for (const term of terms) {

            if (title.includes(term)) {
                score += 2;
            } else if (rest.includes(term)) {
                score += 1;
            } else {
                matchedAll = false;
                break;
            }
        }

        if (matchedAll && terms.length > 0) {

            results.push({
                articleId: article.articleId,
                title: article.title,
                source: article.source,
                url: article.url,
                publishedAt: article.publishedAt,
                eventId: article.eventId,
                score: score / (2 * terms.length)
            });
        }
    }

    results.sort((a, b) =>
        b.score - a.score ||
        String(b.publishedAt || "").localeCompare(String(a.publishedAt || ""))
    );

    return {
        query: text,
        mode: "text",
        results: results.slice(0, SEARCH_LIMIT)
    };
}
