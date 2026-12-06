// =============================================================================
// VAAPP Plugin - Stripchat Global (vi.stripchat.global)
// Phiên bản hoàn chỉnh: API JSON danh sách + Chi tiết theo username + LL-HLS
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var CDN_ASSETS_URL = "https://assets.chapturist.com";
var HLS_CDN_HOST = "https://media-hls.doppiocdn.org";

var API_HEADERS = {
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
    "Referer": BASE_URL + "/",
    "Origin": BASE_URL,
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
};

var STREAM_HEADERS = {
    "Accept": "*/*",
    "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
    "Referer": BASE_URL + "/",
    "Origin": BASE_URL,
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
};

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "stripchat",
        "name": "Stripchat",
        "version": "1.1.0",
        "baseUrl": BASE_URL,
        "iconUrl": CDN_ASSETS_URL + "/assets/icons/appicon_stripchat.global.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "exoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "vietnamese", title: "Người Việt Live", type: "Horizontal", path: "" },
        { slug: "girls", title: "Trực Tiếp Nổi Bật", type: "Horizontal", path: "" },
        { slug: "new-models", title: "Thành Viên Mới", type: "Horizontal", path: "" },
        { slug: "hd-cam", title: "HD Cam", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Người Việt", slug: "vietnamese" },
        { name: "Nữ / Girls", slug: "girls" },
        { name: "Mới Lên Sóng", slug: "new-models" },
        { name: "HD Cam", slug: "hd-cam" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { label: "Phổ biến nhất", value: "popular" },
            { label: "Đang xem nhiều", value: "viewers" },
            { label: "Mới nhất", value: "newest" }
        ],
        category: [
            { label: "Người Việt", value: "vietnamese" },
            { label: "Nữ / Girls", value: "girls" },
            { label: "Mới Lên Sóng", value: "new-models" },
            { label: "HD Cam", value: "hd-cam" }
        ]
    });
}

// Hàm bổ trợ nếu runtime của App hỗ trợ lấy header chung cho request danh sách/ảnh
function getRequestHeaders() {
    return JSON.stringify(API_HEADERS);
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm -> nhận URL -> tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    var limit = 40;
    var offset = (page - 1) * limit;
    var cleanSlug = (slug || "girls").replace(/^\/+|\/+$/g, "").toLowerCase();

    var params = [
        "limit=" + limit,
        "offset=" + offset,
        "primaryTag=girls",
        "uniq=" + Math.random().toString(36).substring(2, 12)
    ];

    if (cleanSlug === "vietnamese") {
        params.push("filterGroupTags=" + encodeURIComponent('[["vietnamese"]]'));
    } else if (cleanSlug === "new-models") {
        params.push("filterGroupTags=" + encodeURIComponent('[["autoTagNew"]]'));
    } else if (cleanSlug === "hd-cam") {
        params.push("filterGroupTags=" + encodeURIComponent('[["hd"]]'));
    } else if (cleanSlug && cleanSlug !== "girls") {
        params.push("filterGroupTags=" + encodeURIComponent('[["' + cleanSlug + '"]]'));
    }

    if (filters.sort === "viewers") {
        params.push("sortBy=viewersCount");
    } else if (filters.sort === "newest") {
        params.push("sortBy=new");
    }

    return BASE_URL + "/api/front/models?" + params.join("&");
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    var limit = 40;
    var offset = (page - 1) * limit;
    var q = encodeURIComponent((keyword || "").trim());

    return BASE_URL + "/api/front/models?limit=" + limit + "&offset=" + offset + "&query=" + q;
}

function getUrlDetail(slug) {
    var raw = String(slug || "").trim();
    if (!raw) return "";

    if (/^https?:\/\//i.test(raw)) {
        return raw;
    }

    var clean = raw.replace(/^\/+/, "");
    if (clean.indexOf("api/") === 0) {
        return BASE_URL + "/" + clean;
    }

    return BASE_URL + "/api/front/models/username/" + encodeURIComponent(clean);
}

// Trả về rỗng để App dùng trực tiếp getPrimaryCategories(), tránh gọi nhầm HTML gây lỗi 406
function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong -> ném HTML/JSON thô vào đây)
// =============================================================================

function parseListResponse(raw) {
    try {
        if (!raw) {
            return emptyListResult(1, 1);
        }

        var trimmed = raw.trim();

        // 1. Parse JSON từ /api/front/models
        if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") {
            var json = safeParseJson(trimmed, null);
            var jsonItems = extractItemsFromJson(json);
            var pagination = extractPaginationFromJson(json);
            return JSON.stringify({
                items: jsonItems,
                pagination: pagination
            });
        }

        // 2. Fallback nếu response là HTML chứa state nhúng
        var embeddedItems = extractEmbeddedStateItems(raw);
        if (embeddedItems.length > 0) {
            return JSON.stringify({
                items: embeddedItems,
                pagination: { currentPage: 1, totalPages: 1 }
            });
        }

        return emptyListResult(1, 1);
    } catch (e) {
        return emptyListResult(1, 1);
    }
}

function parseSearchResponse(raw) {
    return parseListResponse(raw);
}

function parseMovieDetail(raw) {
    try {
        var trimmed = (raw || "").trim();
        var data = trimmed.charAt(0) === "{" ? safeParseJson(trimmed, null) : null;

        var modelObj = (data && (data.model || data.user || (data.data && data.data.model) || data.data)) || {};
        var camObj = (modelObj.cam || (data && data.cam) || (data && data.data && data.data.cam)) || {};
        var streamObj = (modelObj.stream || camObj.stream || (data && data.stream)) || {};

        var username = String(modelObj.username || modelObj.slug || "");
        var modelId = String(
            modelObj.id ||
            modelObj.userId ||
            camObj.modelId ||
            streamObj.streamId ||
            streamObj.id ||
            ""
        );

        var title = modelObj.name || modelObj.username || username || ("Stream " + modelId);
        var posterUrl = normalizeUrl(
            modelObj.previewUrlThumbSmall ||
            modelObj.snapshotUrl ||
            modelObj.previewUrl ||
            modelObj.avatarUrl ||
            ""
        );
        var description = modelObj.topic || modelObj.statusText || modelObj.bio || ("Phòng phát trực tiếp: " + title);

        // Ưu tiên tìm link .m3u8 có sẵn trong JSON trả về
        var m3u8Url = extractM3u8FromAny(data);

        // Nếu chưa có URL đầy đủ nhưng có modelId/streamId -> dựng URL LL-HLS chuẩn
        if (!m3u8Url && modelId) {
            var streamId = String(streamObj.streamId || streamObj.id || camObj.streamId || modelId);
            var pkey = streamObj.pkey || camObj.pkey || modelObj.pkey || (data && data.pkey) || "";
            var psch = streamObj.psch || camObj.psch || "v2";
            var hlsHost = normalizeUrl(streamObj.hlsHost || camObj.hlsHost || HLS_CDN_HOST).replace(/\/+$/, "");

            var builtUrl = hlsHost + "/b-hls-21/" + streamId + "/" + streamId + ".m3u8" +
                "?playlistType=lowLatency&preferredVideoCodec=h264&psch=" + encodeURIComponent(psch);

            if (pkey) {
                builtUrl += "&pkey=" + encodeURIComponent(pkey);
            }
            m3u8Url = builtUrl;
        }

        var episodeTarget = m3u8Url || (modelId ? ("api/front/models/" + modelId + "/cam") : "");
        var episodes = [];

        if (episodeTarget) {
            episodes.push({
                id: episodeTarget,
                name: "Live LL-HLS",
                slug: "live-ll-hls"
            });
        }

        return JSON.stringify({
            id: username || modelId || title,
            title: String(title),
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: String(description),
            servers: [
                {
                    name: "LL-HLS / Auto",
                    episodes: episodes
                }
            ],
            quality: modelObj.isHd ? "HD" : "LIVE",
            year: 2026,
            rating: 0,
            status: (modelObj.isLive === false || modelObj.status === "offline") ? "Offline" : "Live",
            duration: "Trực tiếp",
            casts: String(title),
            director: "",
            category: "Live Cam"
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "Live Cam",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: [],
            quality: "HD",
            year: 2026,
            rating: 0,
            status: "Live",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    }
}

function parseDetailResponse(raw) {
    try {
        var trimmed = (raw || "").trim();
        var streamUrl = "";
        var mimeType = "";

        if (/^https?:\/\/.+\.(m3u8|mp4)(\?.*)?$/i.test(trimmed)) {
            streamUrl = trimmed;
        } else if (trimmed.charAt(0) === "{") {
            var json = safeParseJson(trimmed, null);
            streamUrl = extractM3u8FromAny(json);
        } else {
            var match = raw.match(/(https?:\/\/(?:media-hls|edge-hls)\.[a-z0-9.-]+\/[^"'\s<>]+\.m3u8[^"'\s<>]*)/i) ||
                        raw.match(/(https?:\/\/[^"'\s<>]+\.(?:m3u8|mp4)[^"'\s<>]*)/i);
            if (match) {
                streamUrl = decodeEscapedUrl(match[1]);
            }
        }

        streamUrl = normalizeUrl(streamUrl);
        if (!streamUrl) {
            return JSON.stringify({
                url: "",
                headers: STREAM_HEADERS,
                subtitles: []
            });
        }

        if (streamUrl.indexOf(".m3u8") !== -1 || streamUrl.indexOf("playlistType=") !== -1) {
            mimeType = "application/x-mpegURL";
        } else if (streamUrl.indexOf(".mp4") !== -1) {
            mimeType = "video/mp4";
        }

        return JSON.stringify({
            url: streamUrl,
            headers: STREAM_HEADERS,
            mimeType: mimeType,
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            headers: STREAM_HEADERS,
            subtitles: []
        });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var match = (html || "").match(/(https?:\/\/[^"'\s<>]+\.(?:m3u8|mp4)[^"'\s<>]*)/i);
        if (match) {
            var finalUrl = normalizeUrl(decodeEscapedUrl(match[1]));
            return JSON.stringify({
                url: finalUrl,
                isEmbed: false,
                mimeType: finalUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: STREAM_HEADERS
            });
        }
    } catch (e) {}

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(raw) { return "[]"; }
function parseCountriesResponse(raw) { return "[]"; }
function parseYearsResponse(raw) { return "[]"; }

// =============================================================================
// HÀM HỖ TRỢ NỘI BỘ (Helpers)
// =============================================================================

function safeParseJson(str, fallback) {
    try {
        return JSON.parse(str);
    } catch (e) {
        return fallback;
    }
}

function emptyListResult(currentPage, totalPages) {
    return JSON.stringify({
        items: [],
        pagination: {
            currentPage: currentPage || 1,
            totalPages: totalPages || 1
        }
    });
}

function normalizeUrl(url) {
    if (!url) return "";
    var u = decodeEscapedUrl(String(url).trim());
    if (u.indexOf("//") === 0) {
        return "https:" + u;
    }
    if (u.indexOf("/") === 0) {
        return BASE_URL + u;
    }
    return u;
}

function decodeEscapedUrl(str) {
    return String(str || "")
        .replace(/\\u002F/gi, "/")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&");
}

function extractItemsFromJson(json) {
    if (!json) return [];
    var rawList = [];

    if (Array.isArray(json)) {
        rawList = json;
    } else if (Array.isArray(json.models)) {
        rawList = json.models;
    } else if (Array.isArray(json.items)) {
        rawList = json.items;
    } else if (json.data && Array.isArray(json.data.models)) {
        rawList = json.data.models;
    } else if (json.data && Array.isArray(json.data.items)) {
        rawList = json.data.items;
    }

    var result = [];
    for (var i = 0; i < rawList.length; i++) {
        var m = rawList[i] || {};
        var username = String(m.username || m.slug || "");
        var poster = normalizeUrl(
            m.previewUrlThumbSmall ||
            m.snapshotUrl ||
            m.previewUrl ||
            m.avatarUrl ||
            m.thumb ||
            m.posterUrl ||
            ""
        );

        if (username) {
            result.push({
                id: username,
                title: String(m.name || username),
                posterUrl: poster,
                quality: m.isHd ? "HD" : "LIVE",
                status: (m.isLive === false || m.status === "offline") ? "Offline" : "Đang phát"
            });
        }
    }
    return result;
}

function extractPaginationFromJson(json) {
    if (!json || typeof json !== "object") {
        return { currentPage: 1, totalPages: 1 };
    }
    var limit = 40;
    var totalCount = parseInt(json.totalCount || json.filteredCount || json.count || 0, 10);
    var offset = parseInt(json.offset || 0, 10);

    if (totalCount > 0) {
        return {
            currentPage: Math.floor(offset / limit) + 1,
            totalPages: Math.max(1, Math.ceil(totalCount / limit))
        };
    }

    var p = json.pagination || json.meta || {};
    return {
        currentPage: parseInt(p.currentPage || p.page || 1, 10) || 1,
        totalPages: parseInt(p.totalPages || p.pages || 1, 10) || 1
    };
}

function extractEmbeddedStateItems(html) {
    var matches = html.match(/\{[^{}]*"models"\s*:\s*\[[\s\S]*?\]\s*[^{}]*\}/g) || [];
    for (var i = 0; i < matches.length; i++) {
        var parsed = safeParseJson(matches[i], null);
        var items = extractItemsFromJson(parsed);
        if (items.length > 0) {
            return items;
        }
    }
    return [];
}

function extractM3u8FromAny(obj) {
    if (!obj) return "";
    if (typeof obj === "string") {
        var decoded = decodeEscapedUrl(obj);
        if (/^https?:\/\/[^"'\s]+\.m3u8(\?[^"'\s]*)?$/i.test(decoded)) {
            return decoded;
        }
        return "";
    }
    if (Array.isArray(obj)) {
        for (var i = 0; i < obj.length; i++) {
            var foundArr = extractM3u8FromAny(obj[i]);
            if (foundArr) return foundArr;
        }
        return "";
    }
    if (typeof obj === "object") {
        var priorityKeys = ["hlsUrl", "streamUrl", "playlistUrl", "masterPlaylist", "url", "src"];
        for (var k = 0; k < priorityKeys.length; k++) {
            var key = priorityKeys[k];
            if (typeof obj[key] === "string") {
                var val = decodeEscapedUrl(obj[key]);
                if (val.indexOf(".m3u8") !== -1 || val.indexOf("playlistType=") !== -1) {
                    return normalizeUrl(val);
                }
            }
        }
        for (var prop in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, prop)) {
                var foundObj = extractM3u8FromAny(obj[prop]);
                if (foundObj) return foundObj;
            }
        }
    }
    return "";
}
