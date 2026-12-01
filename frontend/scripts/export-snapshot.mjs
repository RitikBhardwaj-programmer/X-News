// Export the live X-NEWS API into static JSON files for the archive build.
//
// Usage (from frontend/):
//   XNEWS_EXPORT_TOKEN=<jwt> node scripts/export-snapshot.mjs --dry-run
//   XNEWS_EXPORT_TOKEN=<jwt> node scripts/export-snapshot.mjs
//
// Only GET requests. The token is read from the environment and is never
// written to a file or printed.

import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API =
    process.env.XNEWS_EXPORT_API ||
    "https://xnews-backend.kindflower-bb4efb59.uaenorth.azurecontainerapps.io/api/v1";
const TOKEN = process.env.XNEWS_EXPORT_TOKEN;
const DRY_RUN = process.argv.includes("--dry-run");
const CONCURRENCY = 6;
const DESCRIPTION_CHARS = 200;

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "..", "public");
const outDir = path.join(publicDir, "data");
const tmpDir = path.join(publicDir, "data.tmp");

// The token is sent to this host, so only allow HTTPS or a local backend.
const apiUrl = new URL(API);
if (apiUrl.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(apiUrl.hostname)) {
    console.error("XNEWS_EXPORT_API must be https:// or a localhost URL.");
    process.exit(1);
}

if (!TOKEN) {
    console.error("XNEWS_EXPORT_TOKEN is not set. Sign in on the live site and copy xnews_token from localStorage.");
    process.exit(1);
}

async function get(endpoint) {
    for (let attempt = 1; ; attempt++) {
        let response;
        try {
            response = await fetch(`${API}${endpoint}`, {
                headers: { Authorization: `Bearer ${TOKEN}` }
            });
        } catch (error) {
            if (attempt >= 3) throw new Error(`GET ${endpoint}: ${error.message}`);
            await new Promise((r) => setTimeout(r, 1000 * attempt));
            continue;
        }
        if (response.ok) return response.json();
        if (response.status >= 500 && attempt < 3) {
            await new Promise((r) => setTimeout(r, 1000 * attempt));
            continue;
        }
        throw new Error(`GET ${endpoint}: HTTP ${response.status}`);
    }
}

async function mapLimit(items, limit, fn) {
    const results = new Array(items.length);
    let next = 0;
    let done = 0;
    async function worker() {
        while (next < items.length) {
            const i = next++;
            results[i] = await fn(items[i]);
            done++;
            if (done % 50 === 0 || done === items.length) {
                console.log(`  ${done}/${items.length} events`);
            }
        }
    }
    await Promise.all(Array.from({ length: limit }, worker));
    return results;
}

async function eventBundle(id) {
    const [event, timeline, entities, matches, coverage, claims] = await Promise.all([
        get(`/events/${id}`),
        get(`/events/${id}/timeline`),
        get(`/events/${id}/entities`),
        get(`/events/${id}/matches`),
        get(`/events/${id}/coverage`),
        get(`/events/${id}/claims`)
    ]);
    // The event page reads only these article fields; the rest (keywords,
    // entities, sentiment, summary, ...) roughly doubles the file size.
    if (Array.isArray(event.articles)) {
        event.articles = event.articles.map((a) => ({
            id: a.id,
            title: a.title,
            description: a.description,
            url: a.url,
            source: a.source,
            publishedAt: a.publishedAt
        }));
    }
    return { event, timeline, entities, matches, coverage, claims };
}

// Archive data is public news data only. Stop if anything user-shaped slips in.
function assertNoPersonalData(name, json) {
    if (/"(email|password|passwordHash)"\s*:/i.test(json)) {
        throw new Error(`${name} contains an email or password field; export stopped`);
    }
}

function mb(bytes) {
    return (bytes / 1e6).toFixed(2) + " MB";
}

async function main() {
    console.log(`API host: ${new URL(API).host}`);

    const events = await get("/events");
    // When exporting from a restored copy, the local RSS scheduler may have
    // collected new articles; keep only those that existed in the dump.
    const maxArticleId = Number(process.env.XNEWS_EXPORT_MAX_ARTICLE_ID || Infinity);
    const articles = (await get("/articles")).filter((a) => a.id <= maxArticleId);
    console.log(`${events.length} events, ${articles.length} articles`);

    const ids = events.map((e) => e.id);
    const sample = DRY_RUN ? ids.slice(0, 5) : ids;
    const bundles = await mapLimit(sample, CONCURRENCY, eventBundle);

    const articleEvent = new Map();
    for (const bundle of bundles) {
        for (const entry of bundle.coverage?.timeline ?? []) {
            articleEvent.set(entry.articleId, bundle.event.id);
        }
    }

    const searchIndex = articles.map((a) => ({
        articleId: a.id,
        title: a.title,
        description: a.description ? a.description.slice(0, DESCRIPTION_CHARS) : null,
        source: a.source,
        url: a.url,
        publishedAt: a.publishedAt,
        eventId: articleEvent.get(a.id) ?? null
    }));

    const eventsJson = JSON.stringify(events);
    const searchJson = JSON.stringify(searchIndex);
    const bundleJsons = bundles.map((b) => JSON.stringify(b));
    const bundleBytes = bundleJsons.reduce((sum, s) => sum + s.length, 0);

    assertNoPersonalData("events.json", eventsJson);
    assertNoPersonalData("search-index.json", searchJson);
    bundleJsons.forEach((s, i) => assertNoPersonalData(`events/${sample[i]}.json`, s));

    if (DRY_RUN) {
        const avg = bundles.length ? bundleBytes / bundles.length : 0;
        console.log(`events.json        ${mb(eventsJson.length)}`);
        console.log(`search-index.json  ${mb(searchJson.length)}`);
        console.log(`event bundles      ~${mb(avg * ids.length)} (estimated from ${bundles.length})`);
        console.log("Dry run: nothing written.");
        return;
    }

    const meta = {
        snapshotAt: new Date().toISOString(),
        eventCount: events.length,
        articleCount: articles.length
    };

    await rm(tmpDir, { recursive: true, force: true });
    await mkdir(path.join(tmpDir, "events"), { recursive: true });
    await writeFile(path.join(tmpDir, "meta.json"), JSON.stringify(meta, null, 2));
    await writeFile(path.join(tmpDir, "events.json"), eventsJson);
    await writeFile(path.join(tmpDir, "search-index.json"), searchJson);
    for (let i = 0; i < ids.length; i++) {
        await writeFile(path.join(tmpDir, "events", `${ids[i]}.json`), bundleJsons[i]);
    }

    await rm(outDir, { recursive: true, force: true });
    await rename(tmpDir, outDir);

    console.log(`Wrote ${outDir}`);
    console.log(`Total ${mb(eventsJson.length + searchJson.length + bundleBytes)}`);
}

main().catch((error) => {
    console.error(error.message);
    process.exit(1);
});
