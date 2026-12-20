// =============================================================================
// VAAPP Plugin: AVDB API Crawler (Converted from avdbdoo)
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
        "version": "1.0.0",
        "baseUrl": AVDB_BASE_URL,
        "iconUrl": "",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "detail", title: "Mới Cập Nhật", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Tất cả", slug: "all" }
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

function buildApiUrl(paramsObj) {
    var parts = ["ac=detail"];
    for (var key in paramsObj) {
        if (Object.prototype.hasOwnProperty.call(paramsObj, key) && paramsObj[key] !== undefined && paramsObj[key] !== null && paramsObj[key] !== "") {
            parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(paramsObj[key])));
        }
    }
    return AVDB_BASE_URL + AVDB_API_PATH + "?" + parts.join("&");
}

function getUrlList(slug, filtersJson) {
    var filters = safeJsonParse(filtersJson, {});
    var page = parseInt(filters.page || 1, 10) || 1;
    var query = { pg: page };
    if (filters.category && filters.category !== "all") {
        query.t = filters.category;
    }
    return buildApiUrl(query);
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeJsonParse(filtersJson, {});
    var page = parseInt(filters.page || 1, 10) || 1;
    return buildApiUrl({
        wd: keyword || "",
        pg: page
    });
}

function getUrlDetail(slug) {
    // App có thể truyền id số (AVDB), slug, hoặc URL đầy đủ
    if (/^https?:\/\//i.test(slug)) {
        return slug;
    }
    if (/^\d+$/.test(String(slug).trim())) {
        return buildApiUrl({ ids: String(slug).trim() });
    }
    return buildApiUrl({ wd: String(slug).trim() });
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

function safeJsonParse(raw, fallback) {
    if (!raw || typeof raw !== "string") return fallback;
    try {
        return JSON.parse(raw);
    } catch (e) {
        return fallback;
    }
}

function normalizeListField(val) {
    if (Array.isArray(val)) {
        return val.map(function (x) { return String(x).trim(); }).filter(Boolean).join(", ");
    }
    if (typeof val === "string") {
        return val.split(/[,|\/]/).map(function (x) { return x.trim(); }).filter(Boolean).join(", ");
    }
    return "";
}

function extractRawList(payload) {
    if (!payload) return [];
    if (Array.isArray(payload.list)) return payload.list;
    if (Array.isArray(payload.data)) return payload.data;
    if (payload.data && Array.isArray(payload.data.list)) return payload.data.list;
    return [];
}

function normalizeMovieItem(raw) {
    var slug = raw.slug || raw.vod_en || raw.vod_slug || String(raw.id || raw.vod_id || "");
    var id = raw.id || raw.vod_id || slug;
    var title = raw.name || raw.vod_name || slug;
    var posterUrl = raw.poster_url || raw.vod_pic || raw.thumb_url || "";
    var backdropUrl = raw.thumb_url || raw.vod_pic_screenshot || posterUrl;

    return {
        id: String(id),
        slug: String(slug),
        title: String(title).trim(),
        posterUrl: posterUrl,
        backdropUrl: backdropUrl,
        year: raw.year || raw.vod_year || "",
        quality: raw.quality || raw.vod_remarks || "HD",
        raw: raw
    };
}

function parseListResponse(html) {
    var data = safeJsonParse(html, null);
    if (!data) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }

    var rawList = extractRawList(data);
    var items = rawList.map(function (item) {
        var norm = normalizeMovieItem(item);
        return {
            id: norm.id,
            slug: norm.slug,
            title: norm.title,
            posterUrl: norm.posterUrl,
            quality: norm.quality,
            year: norm.year
        };
    });

    var currentPage = parseInt(data.page || 1, 10) || 1;
    var totalPages = parseInt(data.pagecount || data.last_page || 1, 10) || 1;

    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages,
            perPage: parseInt(data.limit || items.length || 0, 10) || 0,
            totalItems: parseInt(data.total || items.length || 0, 10) || 0
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function extractServers(raw) {
    var servers = [];

    // 1. Cấu trúc episode_list (từ public-crawler.php)
    if (Array.isArray(raw.episode_list) && raw.episode_list.length > 0) {
        var eps = raw.episode_list.map(function (ep, idx) {
            var epName = ep.name || ("Tập " + (idx + 1));
            var url = ep.link_embed || ep.url || ep.link_m3u8 || "";
            return {
                id: encodeURIComponent(JSON.stringify({ url: url, name: epName })),
                name: epName,
                slug: ep.slug || ("ep-" + (idx + 1))
            };
        });
        servers.push({ name: "Server HD", episodes: eps });
        return servers;
    }

    // 2. Cấu trúc episodes.server_data
    if (raw.episodes && raw.episodes.server_data && typeof raw.episodes.server_data === "object") {
        var serverData = raw.episodes.server_data;
        var eps2 = [];
        Object.keys(serverData).forEach(function (key, idx) {
            var ep = serverData[key] || {};
            var epName = typeof key === "string" ? key : (ep.name || ("Tập " + (idx + 1)));
            var url = ep.link_embed || ep.url || "";
            eps2.push({
                id: encodeURIComponent(JSON.stringify({ url: url, name: epName })),
                name: epName,
                slug: "ep-" + (idx + 1)
            });
        });
        if (eps2.length > 0) {
            servers.push({ name: "Server 1", episodes: eps2 });
            return servers;
        }
    }

    // 3. Định dạng chuẩn MacCMS/AVDB: vod_play_from + vod_play_url
    if (raw.vod_play_url) {
        var froms = String(raw.vod_play_from || "Server 1").split("$$$");
        var groups = String(raw.vod_play_url).split("$$$");
        for (var i = 0; i < groups.length; i++) {
            var serverName = (froms[i] || ("Server " + (i + 1))).trim();
            var epParts = groups[i].split("#").filter(Boolean);
            var episodes = epParts.map(function (part, idx) {
                var segs = part.split("$");
                var name = segs.length > 1 ? segs[0] : ("Full");
                var url = segs.length > 1 ? segs[1] : segs[0];
                return {
                    id: encodeURIComponent(JSON.stringify({ url: url, name: name })),
                    name: name,
                    slug: "ep-" + (idx + 1)
                };
            });
            if (episodes.length > 0) {
                servers.push({ name: serverName, episodes: episodes });
            }
        }
        if (servers.length > 0) return servers;
    }

    // 4. Fallback link_embed đơn lẻ
    if (raw.link_embed) {
        servers.push({
            name: "Server Embed",
            episodes: [{
                id: encodeURIComponent(JSON.stringify({ url: raw.link_embed, name: "Full" })),
                name: "Full",
                slug: "full"
            }]
        });
    }

    return servers;
}

function parseMovieDetail(html) {
    var payload = safeJsonParse(html, {});
    var rawList = extractRawList(payload);
    var raw = rawList.length > 0 ? rawList[0] : payload;
    var norm = normalizeMovieItem(raw);

    var description = (raw.description || raw.vod_content || raw.vod_blurb || "")
        .replace(/<[^>]*>/g, "")
        .trim();

    return JSON.stringify({
        id: norm.id,
        title: norm.title,
        posterUrl: norm.posterUrl,
        backdropUrl: norm.backdropUrl,
        description: description,
        servers: extractServers(raw),
        quality: norm.quality,
        year: norm.year,
        rating: parseFloat(raw.vote_average || raw.vod_score || 0) || 0,
        status: raw.vod_remarks || "Full",
        duration: raw.runtime || raw.vod_duration || "",
        casts: normalizeListField(raw.actor || raw.vod_actor),
        director: normalizeListField(raw.director || raw.vod_director),
        category: normalizeListField(raw.category || raw.type_name || raw.vod_class)
    });
}

function parseDetailResponse(html) {
    // Nếu App truyền thẳng JSON payload của episode id đã encode ở trên
    var decoded = safeJsonParse(html, null);
    if (decoded && decoded.url) {
        var url = String(decoded.url);
        var isM3u8 = /\.m3u8(\?|$)/i.test(url);
        var isMp4 = /\.mp4(\?|$)/i.test(url);
        return JSON.stringify({
            url: url,
            headers: {
                "Referer": AVDB_BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: !(isM3u8 || isMp4),
            mimeType: isM3u8 ? "application/x-mpegURL" : (isMp4 ? "video/mp4" : "")
        });
    }

    // Fallback nếu html là trang embed/JSON chứa link stream
    var m3u8Match = String(html || "").match(/https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*/i);
    if (m3u8Match) {
        return JSON.stringify({
            url: m3u8Match[0],
            headers: { "Referer": AVDB_BASE_URL + "/" },
            subtitles: [],
            mimeType: "application/x-mpegURL"
        });
    }

    return JSON.stringify({
        url: "",
        headers: {},
        subtitles: []
    });
}

function parseEmbedResponse(html, sourceUrl) {
    var m3u8Match = String(html || "").match(/https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*/i);
    if (m3u8Match) {
        return JSON.stringify({
            url: m3u8Match[0],
            isEmbed: false,
            mimeType: "application/x-mpegURL",
            headers: { "Referer": sourceUrl || (AVDB_BASE_URL + "/") }
        });
    }

    var mp4Match = String(html || "").match(/https?:\/\/[^\s"'<>]+\.mp4[^\s"'<>]*/i);
    if (mp4Match) {
        return JSON.stringify({
            url: mp4Match[0],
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
