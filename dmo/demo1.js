// =============================================================================
// VAAPP Plugin - Stripchat Global (vi.stripchat.global)
// Chế độ Embed / Auto + Cơ chế dự phòng an toàn khi gặp lỗi 418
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
        "id": "stripchat_global_vi",
        "name": "Stripchat Global (VI)",
        "version": "1.2.0",
        "baseUrl": BASE_URL,
        "iconUrl": CDN_ASSETS_URL + "/assets/icons/appicon_stripchat.global.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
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

// Khi API chi tiết bị 418, trỏ sang trang phòng/model của site để dùng hướng embed/WebView an toàn
function getUrlDetail(slug) {
    var raw = String(slug || "").trim();
    if (!raw) return "";

    if (/^https?:\/\//i.test(raw)) {
        return raw;
    }

    var clean = raw.replace(/^\/+/, "");
    return BASE_URL + "/" + encodeURIComponent(clean);
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong -> ném HTML/JSON thô vào đây)
// =============================================================================

function parseListResponse(raw) {
    try {
        if (!raw || isBlockedResponse(raw)) {
            return emptyListResult(1, 1);
        }

        var trimmed = raw.trim();
        if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") {
            var json = safeParseJson(trimmed, null);
            var jsonItems = extractItemsFromJson(json);
            var pagination = extractPaginationFromJson(json);
            return JSON.stringify({
                items: jsonItems,
                pagination: pagination
            });
        }

        var embeddedItems = extractEmbeddedStateItems(raw);
        return JSON.stringify({
            items: embeddedItems,
            pagination: { currentPage: 1, totalPages: 1 }
        });
    } catch (e) {
        return emptyListResult(1, 1);
    }
}

function parseSearchResponse(raw) {
    return parseListResponse(raw);
}

function parseMovieDetail(raw) {
    var fallbackPoster = CDN_ASSETS_URL + "/assets/icons/appicon_stripchat.global.png";
    try {
        var text = String(raw || "");
        var blocked = isBlockedResponse(text);
        var trimmed = text.trim();
        var data = (!blocked && trimmed.charAt(0) === "{") ? safeParseJson(trimmed, null) : null;

        var modelObj = (data && (data.model || data.user || (data.data && data.data.model) || data.data)) || {};
        var camObj = (modelObj.cam || (data && data.cam) || (data && data.data && data.data.cam)) || {};
        var streamObj = (modelObj.stream || camObj.stream || (data && data.stream)) || {};

        var username = String(modelObj.username || modelObj.slug || "");
        var modelId = String(modelObj.id || modelObj.userId || camObj.modelId || streamObj.streamId || "");

        var title = modelObj.name || modelObj.username || username || "";
        if (!title) {
            var titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
            if (titleMatch && !/418|teapot|error|forbidden|blocked/i.test(titleMatch[1])) {
                title = decodeHtml(titleMatch[1]).replace(/\s*\|\s*Stripchat.*$/i, "").trim();
            }
        }
        if (!title) {
            title = "Live Stream";
        }

        var posterUrl = normalizeUrl(
            modelObj.previewUrlThumbSmall ||
            modelObj.snapshotUrl ||
            modelObj.previewUrl ||
            modelObj.avatarUrl ||
            ""
        ) || fallbackPoster;

        var description = blocked
            ? "Nguồn đang giới hạn truy cập trực tiếp (418). Đang chuyển sang chế độ xem nhúng / dự phòng."
            : (modelObj.topic || modelObj.statusText || ("Phòng phát trực tiếp: " + title));

        // Tìm link stream trực tiếp nếu có
        var directStream = blocked ? "" : extractM3u8FromAny(data || text);

        // Tìm iframe / embed URL nếu có trong trang
        var embedUrl = "";
        if (!directStream && !blocked) {
            var iframeMatch = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
            if (iframeMatch && iframeMatch[1]) {
                embedUrl = normalizeUrl(iframeMatch[1]);
            }
        }

        // Nếu bị 418 hoặc chưa có link trực tiếp, dùng trang phòng/embed làm nguồn phát dự phòng
        var roomPageUrl = username ? (BASE_URL + "/" + encodeURIComponent(username)) : BASE_URL;
        var playTarget = directStream || embedUrl || roomPageUrl;

        return JSON.stringify({
            id: username || modelId || title,
            title: String(title),
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: String(description),
            servers: [
                {
                    name: directStream ? "Direct Stream" : "Embed / Dự phòng",
                    episodes: [
                        {
                            id: playTarget,
                            name: directStream ? "Phát trực tiếp" : "Mở Embed / Dự phòng",
                            slug: "live-embed"
                        }
                    ]
                }
            ],
            quality: modelObj.isHd ? "HD" : "LIVE",
            year: 2026,
            rating: 0,
            status: blocked ? "Dự phòng" : "Live",
            duration: "Trực tiếp",
            casts: String(title),
            director: "",
            category: "Live Cam"
        });
    } catch (e) {
        return JSON.stringify({
            id: "fallback",
            title: "Live Stream",
            posterUrl: fallbackPoster,
            backdropUrl: fallbackPoster,
            description: "Chế độ dự phòng an toàn khi gặp lỗi tải trang.",
            servers: [
                {
                    name: "Dự phòng",
                    episodes: [
                        {
                            id: BASE_URL,
                            name: "Mở trang chính",
                            slug: "fallback-home"
                        }
                    ]
                }
            ],
            quality: "LIVE",
            year: 2026,
            rating: 0,
            status: "Dự phòng",
            duration: "",
            casts: "",
            director: "",
            category: "Live Cam"
        });
    }
}

function parseDetailResponse(raw) {
    try {
        var text = String(raw || "");
        var trimmed = text.trim();

        // Nếu đầu vào rỗng hoặc bị chặn 418 -> trả URL dự phòng an toàn cho chế độ embed
        if (!trimmed || isBlockedResponse(text)) {
            return JSON.stringify({
                url: BASE_URL,
                headers: STREAM_HEADERS,
                isEmbed: false,
                subtitles: []
            });
        }

        // Nếu đã là link .m3u8 hoặc .mp4 trực tiếp
        if (/^https?:\/\/.+\.(m3u8|mp4)(\?.*)?$/i.test(trimmed)) {
            return JSON.stringify({
                url: trimmed,
                headers: STREAM_HEADERS,
                mimeType: trimmed.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                isEmbed: false,
                subtitles: []
            });
        }

        // Thử bóc tách link stream từ JSON hoặc HTML
        var extracted = (trimmed.charAt(0) === "{")
            ? extractM3u8FromAny(safeParseJson(trimmed, null))
            : extractM3u8FromAny(text);

        if (extracted) {
            return JSON.stringify({
                url: normalizeUrl(extracted),
                headers: STREAM_HEADERS,
                mimeType: extracted.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                isEmbed: false,
                subtitles: []
            });
        }

        // Tìm iframe để chuyển tiếp qua parseEmbedResponse nếu cần
        var iframeMatch = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            return JSON.stringify({
                url: normalizeUrl(iframeMatch[1]),
                headers: STREAM_HEADERS,
                isEmbed: true,
                subtitles: []
            });
        }

        // Trả về URL trang hiện tại để WebView / embed player xử lý
        return JSON.stringify({
            url: /^https?:\/\//i.test(trimmed) ? trimmed : BASE_URL,
            headers: STREAM_HEADERS,
            isEmbed: false,
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({
            url: BASE_URL,
            headers: STREAM_HEADERS,
            isEmbed: false,
            subtitles: []
        });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var text = String(html || "");
        if (!text || isBlockedResponse(text)) {
            return JSON.stringify({
                url: sourceUrl || BASE_URL,
                isEmbed: false,
                headers: STREAM_HEADERS
            });
        }

        var streamMatch = text.match(/(https?:\/\/[^"'\s<>]+\.(?:m3u8|mp4)[^"'\s<>]*)/i);
        if (streamMatch && streamMatch[1]) {
            var finalUrl = normalizeUrl(decodeEscapedUrl(streamMatch[1]));
            return JSON.stringify({
                url: finalUrl,
                isEmbed: false,
                mimeType: finalUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: STREAM_HEADERS
            });
        }

        var nextIframe = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (nextIframe && nextIframe[1]) {
            var nextUrl = normalizeUrl(nextIframe[1]);
            if (nextUrl !== sourceUrl) {
                return JSON.stringify({
                    url: nextUrl,
                    isEmbed: true,
                    headers: STREAM_HEADERS
                });
            }
        }

        return JSON.stringify({
            url: sourceUrl || BASE_URL,
            isEmbed: false,
            headers: STREAM_HEADERS
        });
    } catch (e) {
        return JSON.stringify({
            url: sourceUrl || BASE_URL,
            isEmbed: false,
            headers: STREAM_HEADERS
        });
    }
}

function parseCategoriesResponse(raw) { return "[]"; }
function parseCountriesResponse(raw) { return "[]"; }
function parseYearsResponse(raw) { return "[]"; }

// =============================================================================
// HÀM HỖ TRỢ NỘI BỘ (Helpers)
// =============================================================================

function isBlockedResponse(text) {
    var s = String(text || "");
    if (!s) return false;
    return (
        /\b418\b/.test(s) && /teapot|error|status|code|blocked|forbidden/i.test(s)
    ) || /i'm a teapot|access denied|bot protection|challenge-platform/i.test(s);
}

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

function decodeHtml(str) {
    return String(str || "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#x2F;/g, "/");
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
        var m3u8Match = decoded.match(/(https?:\/\/[^"'\s<>]+\.m3u8[^"'\s<>]*)/i);
        if (m3u8Match) {
            return m3u8Match[1];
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
