// =============================================================================
// VAAPP Plugin: AVDB API (Complete - playerType: "embed")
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
        "version": "1.0.2",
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
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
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
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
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
    return String(u || "").replace(/\\\//g, "/").trim();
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

function extractList(payload) {
    if (!payload || typeof payload !== "object") return [];
    if (Array.isArray(payload.list)) return payload.list;
    if (Array.isArray(payload.data)) return payload.data;
    if (payload.data && Array.isArray(payload.data.list)) return payload.data.list;
    return [];
}

function extractServers(raw) {
    var servers = [];
    if (!raw || typeof raw !== "object") return servers;

    // 1. Cấu trúc AVDB: episodes: { server_name, server_data: { Full: { slug, link_embed } } }
    if (raw.episodes && raw.episodes.server_data && typeof raw.episodes.server_data === "object") {
        var serverName = String(raw.episodes.server_name || "VIP #1").trim();
        var serverData = raw.episodes.server_data;
        var episodes = [];

        Object.keys(serverData).forEach(function (key, idx) {
            var ep = serverData[key] || {};
            var embedUrl = cleanUrl(ep.link_embed || ep.url || ep.link_m3u8 || "");
            if (!embedUrl) return;
            var epName = String(ep.name || key || "Full").trim();
            episodes.push({
                id: embedUrl,
                name: epName,
                slug: String(ep.slug || key || ("ep-" + (idx + 1)))
            });
        });

        if (episodes.length > 0) {
            servers.push({ name: serverName, episodes: episodes });
        }
    }

    // 2. Fallback: episode_list
    if (servers.length === 0 && Array.isArray(raw.episode_list)) {
        var epList = [];
        raw.episode_list.forEach(function (ep, idx) {
            var embedUrl = cleanUrl((ep && (ep.link_embed || ep.url || ep.link_m3u8)) || "");
            if (!embedUrl) return;
            var epName = String((ep && ep.name) || ("Tập " + (idx + 1))).trim();
            epList.push({
                id: embedUrl,
                name: epName,
                slug: String((ep && ep.slug) || ("ep-" + (idx + 1)))
            });
        });
        if (epList.length > 0) {
            servers.push({ name: "Server HD", episodes: epList });
        }
    }

    // 3. Fallback: vod_play_from + vod_play_url
    if (servers.length === 0 && raw.vod_play_url) {
        var froms = String(raw.vod_play_from || "Server 1").split("$$$");
        var groups = String(raw.vod_play_url).split("$$$");
        for (var i = 0; i < groups.length; i++) {
            var sName = (froms[i] || ("Server " + (i + 1))).trim();
            var eps = [];
            groups[i].split("#").forEach(function (part, idx) {
                if (!part) return;
                var segs = part.split("$");
                var epName = (segs.length > 1 ? segs[0] : "Full").trim();
                var embedUrl = cleanUrl(segs.length > 1 ? segs[1] : segs[0]);
                if (!embedUrl) return;
                eps.push({
                    id: embedUrl,
                    name: epName,
                    slug: "ep-" + (idx + 1)
                });
            });
            if (eps.length > 0) {
                servers.push({ name: sName, episodes: eps });
            }
        }
    }

    // 4. Fallback: link_embed đơn lẻ
    if (servers.length === 0 && raw.link_embed) {
        var singleUrl = cleanUrl(raw.link_embed);
        if (singleUrl) {
            servers.push({
                name: "Server Embed",
                episodes: [{
                    id: singleUrl,
                    name: "Full",
                    slug: "full"
                }]
            });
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
        servers: extractServers(raw),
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
        return JSON.stringify({ id: "", title: "", servers: [] });
    }

    var rawList = extractList(payload);
    var raw = rawList.length > 0 ? rawList[0] : payload;
    var m = normalizeMovie(raw);

    return JSON.stringify({
        id: m.id,
        title: m.title,
        posterUrl: m.posterUrl,
        backdropUrl: m.backdropUrl,
        description: m.description,
        servers: m.servers,
        quality: m.quality,
        year: m.year,
        rating: m.rating,
        status: m.status,
        duration: m.duration,
        casts: m.casts,
        director: m.director,
        category: m.category
    });
}

function parseDetailResponse(html) {
    var raw = cleanUrl(html);
    if (!raw) {
        return JSON.stringify({ url: "", headers: {}, subtitles: [], isEmbed: true });
    }

    var url = "";
    var decoded = raw;
    try {
        if (raw.indexOf("%7B") === 0 || raw.indexOf("%22") !== -1) {
            decoded = decodeURIComponent(raw);
        }
    } catch (e) {}

    var obj = safeJsonParse(decoded, null);
    if (obj && typeof obj === "object") {
        url = cleanUrl(obj.url || obj.link_embed || obj.link_m3u8 || "");
    }

    if (!url && /^https?:\/\//i.test(decoded)) {
        url = decoded;
    }

    if (!url) {
        var match = decoded.match(/https?:\/\/[^\s"'<>]+/i);
        if (match) url = cleanUrl(match[0]);
    }

    if (!url) {
        return JSON.stringify({ url: "", headers: {}, subtitles: [], isEmbed: true });
    }

    return JSON.stringify({
        url: url,
        headers: {
            "Referer": AVDB_BASE_URL + "/"
        },
        subtitles: [],
        isEmbed: true
    });
}

function parseEmbedResponse(html, sourceUrl) {
    var raw = String(html || "");
    var m3u8Match = raw.match(/https?:\/\/[^\s"'<>]+\.m3u8(?:\?[^\s"'<>]*)?/i);
    if (m3u8Match) {
        return JSON.stringify({
            url: cleanUrl(m3u8Match[0]),
            isEmbed: false,
            mimeType: "application/x-mpegURL",
            headers: { "Referer": sourceUrl || (AVDB_BASE_URL + "/") }
        });
    }

    var mp4Match = raw.match(/https?:\/\/[^\s"'<>]+\.mp4(?:\?[^\s"'<>]*)?/i);
    if (mp4Match) {
        return JSON.stringify({
            url: cleanUrl(mp4Match[0]),
            isEmbed: false,
            mimeType: "video/mp4",
            headers: { "Referer": sourceUrl || (AVDB_BASE_URL + "/") }
        });
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
