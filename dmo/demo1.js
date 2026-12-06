// =============================================================================
// VAAPP Plugin - Stripchat Global (vi.stripchat.global)
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var CDN_ASSETS_URL = "https://assets.chapturist.com";
var HLS_CDN_HOST = "https://media-hls.doppiocdn.org";

var DEFAULT_HEADERS = {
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
        "version": "1.0.0",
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
        { slug: "girls", title: "Trực Tiếp Nổi Bật", type: "Horizontal", path: "" },
        { slug: "vietnamese", title: "Người Việt Live", type: "Horizontal", path: "" },
        { slug: "new-models", title: "Thành Viên Mới", type: "Horizontal", path: "" }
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
            { label: "Mới nhất", value: "newest" },
            { label: "Đang xem nhiều", value: "viewers" }
        ],
        category: [
            { label: "Người Việt", value: "vietnamese" },
            { label: "Nữ / Girls", value: "girls" },
            { label: "Mới Lên Sóng", value: "new-models" }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm -> nhận URL -> tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    var cleanSlug = (slug || "girls").replace(/^\/+|\/+$/g, "");
    var query = [];

    if (page > 1) {
        query.push("page=" + page);
    }
    if (filters.sort) {
        query.push("sort=" + encodeURIComponent(filters.sort));
    }

    var url = BASE_URL + "/" + cleanSlug;
    return query.length > 0 ? (url + "?" + query.join("&")) : url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    var q = encodeURIComponent((keyword || "").trim());
    return BASE_URL + "/search?q=" + q + "&page=" + page;
}

function getUrlDetail(slug) {
    var cleanSlug = String(slug || "").trim();
    if (/^https?:\/\//i.test(cleanSlug)) {
        return cleanSlug;
    }
    cleanSlug = cleanSlug.replace(/^\/+/, "");
    if (cleanSlug.indexOf("api/") === 0 || cleanSlug.indexOf("models/") === 0) {
        return BASE_URL + "/" + cleanSlug.replace(/^\/+/, "");
    }
    return BASE_URL + "/" + cleanSlug;
}

function getUrlCategories() {
    return BASE_URL;
}

function getUrlCountries() {
    return "";
}

function getUrlYears() {
    return "";
}

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong -> ném HTML/JSON thô vào đây)
// =============================================================================

function parseListResponse(raw) {
    try {
        if (!raw) {
            return emptyListResult(1, 1);
        }

        // Trường hợp 1: Response dạng JSON từ API/state
        var trimmed = raw.trim();
        if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") {
            var json = safeParseJson(trimmed, null);
            var jsonItems = extractItemsFromJson(json);
            if (jsonItems.length > 0) {
                var pagination = extractPaginationFromJson(json);
                return JSON.stringify({
                    items: jsonItems,
                    pagination: pagination
                });
            }
        }

        // Trường hợp 2: Tìm JSON nhúng trong script/state của HTML SPA
        var embeddedItems = extractEmbeddedStateItems(raw);
        if (embeddedItems.length > 0) {
            return JSON.stringify({
                items: embeddedItems,
                pagination: { currentPage: 1, totalPages: 1 }
            });
        }

        // Trường hợp 3: Fallback parse thẻ liên kết / ảnh trong HTML
        var htmlItems = [];
        var seenIds = {};
        var anchorRegex = /<a[^>]*href="(\/[a-zA-Z0-9_-]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = anchorRegex.exec(raw)) !== null) {
            var href = match[1];
            var inner = match[2];
            var slug = href.replace(/^\/+/, "");

            if (!slug || isIgnoredRoute(slug) || seenIds[slug]) {
                continue;
            }

            var imgMatch = inner.match(/<img[^>]+(?:data-src|src)="([^"]+)"[^>]*>/i);
            var posterUrl = imgMatch ? normalizeUrl(imgMatch[1]) : "";

            var titleMatch = inner.match(/alt="([^"]+)"/i) ||
                             inner.match(/<(?:h2|h3|h4|span|div)[^>]*>([^<]{2,80})<\//i);
            var title = titleMatch ? decodeHtml(titleMatch[1]).trim() : slug;

            if (posterUrl || title) {
                seenIds[slug] = true;
                htmlItems.push({
                    id: slug,
                    title: title,
                    posterUrl: posterUrl,
                    quality: "LIVE",
                    status: "Đang phát"
                });
            }
        }

        return JSON.stringify({
            items: htmlItems,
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
    try {
        var trimmed = (raw || "").trim();
        var data = null;

        if (trimmed.charAt(0) === "{") {
            data = safeParseJson(trimmed, null);
        }

        var modelId = "";
        var title = "Live Cam";
        var posterUrl = "";
        var description = "";
        var streamUrl = "";

        if (data) {
            var modelObj = data.model || data.user || data;
            modelId = String(modelObj.id || modelObj.userId || modelObj.username || "");
            title = modelObj.username || modelObj.name || modelObj.title || ("Stream " + modelId);
            posterUrl = normalizeUrl(modelObj.snapshotUrl || modelObj.previewUrl || modelObj.avatarUrl || "");
            description = modelObj.topic || modelObj.statusText || modelObj.bio || ("Phòng phát trực tiếp: " + title);
            streamUrl = extractStreamUrlFromObject(data);
        } else {
            var titleMatch = raw.match(/<title[^>]*>([^<]+)<\/title>/i);
            if (titleMatch) {
                title = decodeHtml(titleMatch[1]).replace(/\s*\|\s*Stripchat.*$/i, "").trim();
            }

            var descMatch = raw.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i) ||
                            raw.match(/<meta[^>]+property="og:description"[^>]+content="([^"]*)"/i);
            if (descMatch) {
                description = decodeHtml(descMatch[1]).trim();
            }

            var idMatch = raw.match(/\/models\/(\d+)\/members/i) || raw.match(/"modelId"\s*:\s*"?(\d+)"?/i);
            if (idMatch) {
                modelId = idMatch[1];
            }

            var m3u8Match = raw.match(/(https?:\/\/[^"'\s<>]+\.m3u8[^"'\s<>]*)/i);
            if (m3u8Match) {
                streamUrl = decodeEscapedUrl(m3u8Match[1]);
            }
        }

        var episodeTarget = streamUrl || (modelId ? ("api/front/models/" + modelId + "/cam") : "");

        var episodes = [];
        if (episodeTarget) {
            episodes.push({
                id: episodeTarget,
                name: "Live Stream",
                slug: "live-stream"
            });
        }

        return JSON.stringify({
            id: modelId || title,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "LL-HLS / Auto",
                    episodes: episodes
                }
            ],
            quality: "HD",
            year: 2026,
            rating: 0,
            status: "Live",
            duration: "Trực tiếp",
            casts: title,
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

        // Nếu đầu vào đã là URL .m3u8 hoặc .mp4
        if (/^https?:\/\/.+\.(m3u8|mp4)(\?.*)?$/i.test(trimmed)) {
            streamUrl = trimmed;
        } else if (trimmed.charAt(0) === "{") {
            var json = safeParseJson(trimmed, null);
            streamUrl = extractStreamUrlFromObject(json);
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
                headers: DEFAULT_HEADERS,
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
            headers: DEFAULT_HEADERS,
            mimeType: mimeType,
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            headers: DEFAULT_HEADERS,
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
                headers: DEFAULT_HEADERS
            });
        }
    } catch (e) {}

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(raw) {
    return getPrimaryCategories();
}

function parseCountriesResponse(raw) {
    return "[]";
}

function parseYearsResponse(raw) {
    return "[]";
}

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

function decodeHtml(str) {
    return String(str || "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#x2F;/g, "/");
}

function isIgnoredRoute(slug) {
    var blocked = [
        "signup", "login", "logout", "terms", "privacy", "dmca",
        "2257", "support", "studios", "models", "tokens", "about"
    ];
    var lower = slug.toLowerCase();
    for (var i = 0; i < blocked.length; i++) {
        if (lower === blocked[i] || lower.indexOf(blocked[i] + "/") === 0) {
            return true;
        }
    }
    return false;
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
        var id = String(m.username || m.slug || m.id || "");
        var title = m.username || m.name || m.title || id;
        var poster = normalizeUrl(m.snapshotUrl || m.previewUrl || m.avatarUrl || m.thumb || m.posterUrl || "");
        if (id && title) {
            result.push({
                id: id,
                title: String(title),
                posterUrl: poster,
                quality: m.isHd ? "HD" : "LIVE",
                status: m.status || "Live"
            });
        }
    }
    return result;
}

function extractPaginationFromJson(json) {
    if (!json || typeof json !== "object") {
        return { currentPage: 1, totalPages: 1 };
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

function extractStreamUrlFromObject(obj) {
    if (!obj || typeof obj !== "object") return "";
    var candidates = [
        obj.streamUrl,
        obj.hlsUrl,
        obj.playlistUrl,
        obj.url,
        obj.cam && obj.cam.streamUrl,
        obj.cam && obj.cam.hlsUrl,
        obj.stream && obj.stream.url,
        obj.data && obj.data.streamUrl,
        obj.data && obj.data.hlsUrl
    ];
    for (var i = 0; i < candidates.length; i++) {
        if (typeof candidates[i] === "string" && candidates[i].length > 0) {
            return normalizeUrl(candidates[i]);
        }
    }
    return "";
}
