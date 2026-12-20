// =============================================================================
// VAAPP Plugin: AVDB API (Complete ES5 - Stream-aware + Token/Header support)
// =============================================================================

var AVDB_BASE_URL = "https://avdbapi.com";
var AVDB_API_PATH = "/api.php/provide/vod/";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "avdb_api",
        "name": "AVDB API",
        "version": "1.0.4",
        "baseUrl": AVDB_BASE_URL,
        "iconUrl": "",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "all", title: "Tất Cả Trang", type: "Grid", path: "" },
        { slug: "detail", title: "Mới Cập Nhật", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Tất cả", slug: "all" },
        { name: "Censored", slug: "Censored" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm -> nhận URL -> tự fetch HTTP)
// =============================================================================

function buildApiUrl(params) {
    var query = ["ac=detail"];
    Object.keys(params || {}).forEach(function (key) {
        var val = params[key];
        if (val !== undefined && val !== null && String(val).trim() !== "") {
            query.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(val).trim()));
        }
    });
    return AVDB_BASE_URL + AVDB_API_PATH + "?" + query.join("&");
}

function getUrlList(slug, filtersJson) {
    var filters = safeJsonParse(filtersJson, {});
    var page = parseInt(filters.page, 10);
    if (!page || page < 1) page = 1;

    var params = { pg: page };
    if (filters.category && filters.category !== "all") {
        params.t = filters.category;
    } else if (slug && slug !== "detail" && slug !== "all") {
        params.t = slug;
    }

    return buildApiUrl(params);
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeJsonParse(filtersJson, {});
    var page = parseInt(filters.page, 10);
    if (!page || page < 1) page = 1;

    return buildApiUrl({
        wd: keyword || "",
        pg: page
    });
}

function getUrlDetail(slug) {
    var val = String(slug || "").trim();
    if (!val) return "";
    if (/^https?:\/\//i.test(val)) return val;
    if (/^\d+$/.test(val)) {
        return buildApiUrl({ ids: val });
    }
    return buildApiUrl({ wd: val });
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER, STREAM NORMALIZER & TOKEN/HEADER HELPERS
// =============================================================================

function safeJsonParse(raw, fallback) {
    if (!raw) return fallback;
    if (typeof raw === "object") return raw;
    try {
        return JSON.parse(String(raw));
    } catch (e) {
        return fallback;
    }
}

function cleanUrl(u) {
    return String(u || "")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&")
        .trim();
}

function extractOrigin(urlStr) {
    var m = String(urlStr || "").match(/^(https?:\/\/[^\/?#]+)/i);
    return m ? m[1] : "";
}

function decodeStreamUrl(rawUrl) {
    var u = String(rawUrl || "")
        .replace(/\\\//g, "/")
        .replace(/\\u0026/gi, "&")
        .replace(/&amp;/g, "&")
        .replace(/["'\\]+$/g, "")
        .trim();

    if (!u) return "";

    try {
        if (/^https?%3A%2F%2F/i.test(u)) {
            u = decodeURIComponent(u);
        }
    } catch (e) {}

    return u;
}

function buildPlaybackHeaders(sourceUrl, targetUrl) {
    var src = decodeStreamUrl(sourceUrl);
    var dst = decodeStreamUrl(targetUrl);
    var referer = src || (AVDB_BASE_URL + "/");
    var origin = extractOrigin(src) || extractOrigin(dst) || AVDB_BASE_URL;

    return {
        "Referer": referer,
        "Origin": origin
    };
}

function stripHtml(text) {
    return String(text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function joinField(val) {
    if (Array.isArray(val)) {
        return val.map(function (v) { return String(v || "").trim(); }).filter(Boolean).join(", ");
    }
    if (typeof val === "string") {
        return val.split(/[,|\/]/).map(function (v) { return v.trim(); }).filter(Boolean).join(", ");
    }
    return "";
}

function detectStreamType(url) {
    var u = decodeStreamUrl(url);
    if (!u) return { isDirect: false, mimeType: "" };
    if (/\.m3u8(?:\?|#|$)/i.test(u)) {
        return { isDirect: true, mimeType: "application/x-mpegURL" };
    }
    if (/\.mp4(?:\?|#|$)/i.test(u)) {
        return { isDirect: true, mimeType: "video/mp4" };
    }
    if (/\.mpd(?:\?|#|$)/i.test(u)) {
        return { isDirect: true, mimeType: "application/dash+xml" };
    }
    return { isDirect: false, mimeType: "" };
}

function buildTokenizedStreamDescriptor(rawUrl, fallbackFlag, sourceUrl) {
    var url = decodeStreamUrl(rawUrl);
    var flag = String(fallbackFlag || "").toLowerCase();
    var info = detectStreamType(url);
    var hasTokenQuery = /[?&](token|sig|sign|auth|expires|exp|hdnts|key|hash)=/i.test(url);
    var isDirect = info.isDirect || flag === "m3u8" || flag === "hls";
    var headers = buildPlaybackHeaders(sourceUrl, url);

    return {
        url: url,
        streamUrl: isDirect ? url : "",
        embedUrl: isDirect ? "" : url,
        mimeType: info.mimeType || (isDirect ? "application/x-mpegURL" : ""),
        isDirectStream: isDirect,
        isEmbed: Boolean(url) && !isDirect,
        hasTokenQuery: hasTokenQuery,
        headers: headers
    };
}

function buildEpisodeItem(epName, epSlug, rawStream, rawEmbed, flag) {
    var streamUrl = decodeStreamUrl(rawStream);
    var embedUrl = decodeStreamUrl(rawEmbed);
    var primary = streamUrl || embedUrl;
    if (!primary) return null;

    var info = detectStreamType(streamUrl || embedUrl);
    var isDirect = Boolean(streamUrl) || info.isDirect;
    var resolvedStream = isDirect ? (streamUrl || embedUrl) : "";
    var resolvedEmbed = embedUrl || (!isDirect ? primary : "");
    var headers = buildPlaybackHeaders(resolvedEmbed || (AVDB_BASE_URL + "/"), resolvedStream || resolvedEmbed);

    return {
        id: primary,
        name: epName || "Full",
        slug: epSlug || "full",
        flag: flag || (isDirect ? "m3u8" : "embed"),
        streamUrl: resolvedStream,
        embedUrl: resolvedEmbed,
        mimeType: info.mimeType || (isDirect ? "application/x-mpegURL" : ""),
        isDirectStream: isDirect,
        isEmbed: Boolean(resolvedEmbed) && !isDirect,
        hasTokenQuery: /[?&](token|sig|sign|auth|expires|exp|hdnts|key|hash)=/i.test(primary),
        headers: headers
    };
}

function extractList(payload) {
    if (!payload || typeof payload !== "object") return [];
    if (Array.isArray(payload.list)) return payload.list;
    if (Array.isArray(payload.data)) return payload.data;
    if (payload.data && Array.isArray(payload.data.list)) return payload.data.list;
    return [];
}

function pushServerGroup(servers, name, episodes) {
    if (episodes && episodes.length > 0) {
        servers.push({
            name: String(name || "Server").trim(),
            episodes: episodes
        });
    }
}

function extractServers(raw) {
    var servers = [];
    if (!raw || typeof raw !== "object") return servers;

    // 1. AVDB JSON: episodes có thể là object đơn hoặc mảng nhiều server
    if (raw.episodes) {
        var groups = Array.isArray(raw.episodes) ? raw.episodes : [raw.episodes];
        groups.forEach(function (grp, gIdx) {
            if (!grp || !grp.server_data || typeof grp.server_data !== "object") return;
            var serverName = String(grp.server_name || ("VIP #" + (gIdx + 1))).trim();
            var serverData = grp.server_data;
            var episodes = [];

            Object.keys(serverData).forEach(function (key, idx) {
                var ep = serverData[key] || {};
                var item = buildEpisodeItem(
                    String(ep.name || key || "Full").trim(),
                    String(ep.slug || key || ("ep-" + (idx + 1))),
                    ep.link_m3u8 || "",
                    ep.link_embed || ep.url || "",
                    ep.flag || ""
                );
                if (item) episodes.push(item);
            });

            pushServerGroup(servers, serverName, episodes);
        });
    }

    // 2. Fallback: episode_list
    if (servers.length === 0 && Array.isArray(raw.episode_list)) {
        var epList = [];
        raw.episode_list.forEach(function (ep, idx) {
            if (!ep) return;
            var item = buildEpisodeItem(
                String(ep.name || ("Tập " + (idx + 1))).trim(),
                String(ep.slug || ("ep-" + (idx + 1))),
                ep.link_m3u8 || "",
                ep.link_embed || ep.url || "",
                ep.flag || ""
            );
            if (item) epList.push(item);
        });
        pushServerGroup(servers, "Server HD", epList);
    }

    // 3. Fallback: vod_play_from + vod_play_url (tương thích RSS/MacCMS)
    if (servers.length === 0 && raw.vod_play_url) {
        var froms = String(raw.vod_play_from || "Server 1").split("$$$");
        var playGroups = String(raw.vod_play_url).split("$$$");
        for (var i = 0; i < playGroups.length; i++) {
            var sName = (froms[i] || ("Server " + (i + 1))).trim();
            var eps = [];
            playGroups[i].split("#").forEach(function (part, idx) {
                if (!part) return;
                var segs = part.split("$");
                var epName = (segs.length > 1 ? segs[0] : "Full").trim();
                var rawUrl = decodeStreamUrl(segs.length > 1 ? segs.slice(1).join("$") : segs[0]);
                var isM3u8 = detectStreamType(rawUrl).isDirect || /m3u8/i.test(sName);
                var item = buildEpisodeItem(
                    epName,
                    "ep-" + (idx + 1),
                    isM3u8 ? rawUrl : "",
                    isM3u8 ? "" : rawUrl,
                    sName
                );
                if (item) eps.push(item);
            });
            pushServerGroup(servers, sName, eps);
        }
    }

    // 4. Fallback: link_m3u8 / link_embed đơn lẻ
    if (servers.length === 0 && (raw.link_m3u8 || raw.link_embed)) {
        var single = buildEpisodeItem("Full", "full", raw.link_m3u8, raw.link_embed, "single");
        if (single) {
            pushServerGroup(servers, "Server Embed", [single]);
        }
    }

    return servers;
}

function normalizeMovie(raw) {
    raw = raw || {};
    var id = raw.id || raw.vod_id || raw.slug || "";
    var slug = raw.slug || raw.vod_slug || id;
    var title = raw.name || raw.vod_name || raw.origin_name || slug;
    var posterUrl = cleanUrl(raw.poster_url || raw.vod_pic || raw.thumb_url || "");
    var backdropUrl = cleanUrl(raw.thumb_url || raw.poster_url || "");
    var servers = extractServers(raw);
    var firstEp = (servers[0] && servers[0].episodes[0]) ? servers[0].episodes[0] : null;

    var categories = joinField(raw.category);
    if (!categories && raw.type_name) {
        categories = String(raw.type_name).trim();
    }

    return {
        id: String(id),
        slug: String(slug),
        title: String(title).trim(),
        originalTitle: String(raw.origin_name || raw.original_name || "").trim(),
        movieCode: String(raw.movie_code || "").trim(),
        posterUrl: posterUrl,
        backdropUrl: backdropUrl,
        description: stripHtml(raw.description || raw.vod_content || ""),
        servers: servers,
        streamUrl: firstEp ? firstEp.streamUrl : "",
        embedUrl: firstEp ? firstEp.embedUrl : "",
        playbackHeaders: firstEp ? firstEp.headers : buildPlaybackHeaders(AVDB_BASE_URL + "/", AVDB_BASE_URL + "/"),
        quality: String(raw.quality || raw.vod_remarks || "HD").trim(),
        year: String(raw.year || raw.vod_year || "").trim(),
        rating: parseFloat(raw.vote_average || raw.vod_score || 0) || 0,
        status: String(raw.status || raw.vod_remarks || "Full").trim(),
        duration: String(raw.time || raw.runtime || raw.vod_duration || "").trim(),
        casts: joinField(raw.actor || raw.vod_actor),
        director: joinField(raw.director || raw.vod_director),
        category: categories,
        country: joinField(raw.country || raw.vod_area)
    };
}

function parseListResponse(html) {
    var payload = safeJsonParse(html, null);
    if (!payload) {
        return JSON.stringify({
            items: [],
            pages: [],
            pagination: {
                currentPage: 1,
                totalPages: 1,
                hasNextPage: false,
                allPages: [1]
            }
        });
    }

    var rawList = extractList(payload);
    var items = rawList.map(function (raw) {
        var m = normalizeMovie(raw);
        return {
            id: m.id,
            slug: m.slug,
            movieCode: m.movieCode,
            title: m.title,
            posterUrl: m.posterUrl,
            quality: m.quality,
            year: m.year
        };
    });

    var currentPage = parseInt(payload.page, 10) || 1;
    var totalPages = parseInt(payload.pagecount || payload.last_page, 10) || 1;
    if (totalPages < 1) totalPages = 1;

    var allPages = [];
    for (var p = 1; p <= totalPages; p++) {
        allPages.push(p);
    }

    return JSON.stringify({
        items: items,
        pages: allPages,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages,
            perPage: parseInt(payload.limit, 10) || items.length,
            totalItems: parseInt(payload.total, 10) || items.length,
            hasNextPage: currentPage < totalPages,
            allPages: allPages
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    var payload = safeJsonParse(html, null);
    if (!payload) {
        return JSON.stringify({ id: "", slug: "", movieCode: "", title: "", servers: [] });
    }

    var rawList = extractList(payload);
    var raw = rawList.length > 0 ? rawList[0] : payload;
    var m = normalizeMovie(raw);

    return JSON.stringify({
        id: m.id,
        slug: m.slug,
        movieCode: m.movieCode,
        title: m.title,
        originalTitle: m.originalTitle,
        posterUrl: m.posterUrl,
        backdropUrl: m.backdropUrl,
        description: m.description,
        servers: m.servers,
        streamUrl: m.streamUrl,
        embedUrl: m.embedUrl,
        playbackHeaders: m.playbackHeaders,
        quality: m.quality,
        year: m.year,
        rating: m.rating,
        status: m.status,
        duration: m.duration,
        casts: m.casts,
        director: m.director,
        category: m.category,
        country: m.country
    });
}

function parseDetailResponse(html) {
    var raw = String(html || "").trim();
    if (!raw) {
        return JSON.stringify({
            url: "",
            streamUrl: "",
            embedUrl: "",
            headers: {},
            subtitles: [],
            isDirectStream: false,
            isEmbed: true
        });
    }

    var decoded = raw;
    try {
        if (raw.indexOf("%7B") === 0 || raw.indexOf("%22") !== -1) {
            decoded = decodeURIComponent(raw);
        }
    } catch (e) {}

    var obj = safeJsonParse(decoded, null);
    var streamUrl = "";
    var embedUrl = "";
    var customHeaders = null;

    if (obj && typeof obj === "object") {
        streamUrl = decodeStreamUrl(obj.link_m3u8 || obj.streamUrl || obj.m3u8 || "");
        embedUrl = decodeStreamUrl(obj.link_embed || obj.embedUrl || obj.url || "");
        if (!streamUrl && detectStreamType(embedUrl).isDirect) {
            streamUrl = embedUrl;
            embedUrl = "";
        }
        if (obj.headers && typeof obj.headers === "object") {
            customHeaders = obj.headers;
        }
    } else {
        var match = decoded.match(/https?:\/\/[^\s"'<>]+/i);
        var candidate = decodeStreamUrl(match ? match[0] : decoded);
        if (detectStreamType(candidate).isDirect) {
            streamUrl = candidate;
        } else {
            embedUrl = candidate;
        }
    }

    var chosen = streamUrl || embedUrl;
    var desc = buildTokenizedStreamDescriptor(
        chosen,
        streamUrl ? "m3u8" : "embed",
        embedUrl || (AVDB_BASE_URL + "/")
    );

    desc.streamUrl = streamUrl || desc.streamUrl;
    desc.embedUrl = embedUrl || desc.embedUrl;
    desc.isDirectStream = Boolean(desc.streamUrl);
    desc.isEmbed = !desc.isDirectStream && Boolean(desc.embedUrl);
    desc.subtitles = [];

    if (customHeaders) {
        if (customHeaders.Referer || customHeaders.referer) {
            desc.headers.Referer = customHeaders.Referer || customHeaders.referer;
        }
        if (customHeaders.Origin || customHeaders.origin) {
            desc.headers.Origin = customHeaders.Origin || customHeaders.origin;
        }
    }

    return JSON.stringify(desc);
}

function parseEmbedResponse(html, sourceUrl) {
    var raw = String(html || "")
        .replace(/\\\//g, "/")
        .replace(/\\u0026/gi, "&")
        .replace(/&amp;/g, "&");
    var referer = decodeStreamUrl(sourceUrl) || (AVDB_BASE_URL + "/");

    var streamPatterns = [
        /(?:["']?(?:file|src|url|hls|m3u8|streamUrl)["']?\s*[:=]\s*["'])?(https?:\/\/[^"'<>\s\\]+\.(?:m3u8|mpd)(?:\?[^"'<>\s\\]*)?)/i,
        /(https?:\/\/[^"'<>\s\\]+\.mp4(?:\?[^"'<>\s\\]*)?)/i
    ];

    var i, m, directUrl;
    for (i = 0; i < streamPatterns.length; i++) {
        m = raw.match(streamPatterns[i]);
        if (m && m[1]) {
            directUrl = decodeStreamUrl(m[1]);
            if (directUrl) {
                return JSON.stringify(buildTokenizedStreamDescriptor(directUrl, "m3u8", referer));
            }
        }
    }

    var iframeMatch = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframeMatch && iframeMatch[1]) {
        var nestedUrl = decodeStreamUrl(iframeMatch[1]);
        var nestedDesc = buildTokenizedStreamDescriptor(nestedUrl, "embed", referer);
        nestedDesc.headers = buildPlaybackHeaders(referer, nestedUrl);
        return JSON.stringify(nestedDesc);
    }

    var fallback = buildTokenizedStreamDescriptor(referer, "embed", AVDB_BASE_URL + "/");
    fallback.headers = buildPlaybackHeaders(AVDB_BASE_URL + "/", referer);
    return JSON.stringify(fallback);
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
