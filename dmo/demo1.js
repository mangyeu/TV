// =============================================================================
// VAAPP Plugin - Stripchat Vietnamese (Template Implementation)
// Dựa trên cấu trúc plugin_template_2.js
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var DEFAULT_HEADERS = {
    "Referer": "https://vi.stripchat.global/",
    "Origin": "https://vi.stripchat.global"
};

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "stripchat",
        "name": "Stripchat",
        "version": "1.3.0",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "exoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "girls/vietnamese", title: "Vietnamese Live", type: "Horizontal", path: "" },
        { slug: "girls", title: "All Girls Live", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Vietnamese", slug: "girls/vietnamese" },
        { name: "New Models", slug: "girls/new" },
        { name: "HD Cams", slug: "girls/hd" },
        { name: "Tag: TagPage", slug: "girls/vietnamese" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { label: "Mặc định", value: "" },
            { label: "Mới nhất", value: "newest" },
            { label: "Đang hot", value: "popular" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page || 1, 10);
    if (isNaN(page) || page < 1) page = 1;

    var cleanSlug = String(slug || "girls/vietnamese").replace(/^\/+/, "");
    var url = BASE_URL + "/" + cleanSlug;

    var params = [];
    if (page > 1) {
        params.push("page=" + page);
    }
    if (filters.sort) {
        params.push("sort=" + encodeURIComponent(filters.sort));
    }

    if (params.length > 0) {
        url += (url.indexOf("?") === -1 ? "?" : "&") + params.join("&");
    }

    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try {
        var filters = JSON.parse(filtersJson || "{}");
        page = parseInt(filters.page || 1, 10) || 1;
    } catch (e) {
        page = 1;
    }

    var q = encodeURIComponent(String(keyword || "").trim());
    return BASE_URL + "/search?q=" + q + "&page=" + page;
}

function getUrlDetail(slug) {
    var cleanSlug = String(slug || "").trim();
    if (cleanSlug.indexOf("http") === 0) {
        return cleanSlug;
    }
    cleanSlug = cleanSlug.replace(/^\/+/, "");
    if (cleanSlug.indexOf("api/") === 0) {
        return BASE_URL + "/" + cleanSlug;
    }
    return BASE_URL + "/" + cleanSlug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

function _normalizeUrl(url) {
    if (!url) return "";
    url = String(url).trim();
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("/") === 0) return BASE_URL + url;
    return url;
}

function _decodeHtmlEntities(str) {
    if (!str) return "";
    return String(str)
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
}

/**
 * Parse danh sách kênh/mục từ HTML hoặc JSON.
 */
function parseListResponse(html) {
    try {
        if (!html || typeof html !== "string") {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        var trimmed = html.trim();
        var items = [];

        // Trường hợp 1: Response là JSON
        if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") {
            var json = JSON.parse(trimmed);
            var list = Array.isArray(json) ? json : (json.models || json.items || json.data || []);
            for (var i = 0; i < list.length; i++) {
                var row = list[i] || {};
                var id = row.username || row.slug || row.id || "";
                var title = row.username || row.title || row.name || ("Model #" + id);
                var poster = row.snapshotUrl || row.previewUrl || row.posterUrl || row.thumb || row.avatarUrl || "";
                if (id) {
                    items.push({
                        id: String(id),
                        title: _decodeHtmlEntities(String(title)),
                        posterUrl: _normalizeUrl(poster)
                    });
                }
            }
            return JSON.stringify({
                items: items,
                pagination: {
                    currentPage: json.currentPage || json.page || 1,
                    totalPages: json.totalPages || json.pagesCount || 1
                }
            });
        }

        // Trường hợp 2: Response là HTML -> trích xuất liên kết & ảnh xem trước mẫu
        var seenIds = {};
        var linkRegex = /<a[^>]*href=["'](\/[a-zA-Z0-9_-]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        while ((match = linkRegex.exec(html)) !== null) {
            var href = match[1];
            var inner = match[2];
            var slug = href.replace(/^\/+/, "");

            // Bỏ qua các route điều hướng chung
            if (!slug || /^(girls|boys|couples|trans|categories|search|api|login|signup)/i.test(slug)) {
                continue;
            }
            if (seenIds[slug]) continue;

            var imgMatch = inner.match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i);
            var titleMatch = inner.match(/alt=["']([^"']+)["']/i) || inner.match(/<(?:span|div|h\d)[^>]*>([^<]+)<\/(?:span|div|h\d)>/i);

            if (imgMatch || titleMatch) {
                seenIds[slug] = true;
                items.push({
                    id: slug,
                    title: _decodeHtmlEntities(titleMatch ? titleMatch[1] : slug),
                    posterUrl: _normalizeUrl(imgMatch ? imgMatch[1] : "")
                });
            }
        }

        var pageMatch = html.match(/[?&]page=(\d+)/i);
        var currentPage = pageMatch ? (parseInt(pageMatch[1], 10) || 1) : 1;

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: items.length > 0 ? currentPage + 1 : 1
            }
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

/**
 * Parse chi tiết kênh / luồng phát.
 * episode.id có thể là URL/endpoint hoặc tham số để resolve stream ở parseDetailResponse().
 */
function parseMovieDetail(html) {
    try {
        var trimmed = (html || "").trim();
        var modelId = "";
        var title = "Live Stream";
        var posterUrl = "";
        var description = "";
        var streamUrl = "";

        if (trimmed.charAt(0) === "{") {
            var data = JSON.parse(trimmed);
            var model = data.model || data.user || data.data || data;
            modelId = String(model.id || model.username || "");
            title = _decodeHtmlEntities(model.username || model.title || "Live Stream");
            posterUrl = _normalizeUrl(model.snapshotUrl || model.avatarUrl || model.posterUrl || "");
            description = _decodeHtmlEntities(model.topic || model.status || model.description || "");
            streamUrl = model.streamUrl || model.hlsUrl || model.url || "";
        } else {
            var titleMatch = html.match(/<title>([^<]+)<\/title>/i);
            if (titleMatch) {
                title = _decodeHtmlEntities(titleMatch[1].replace(/\s*[-|].*$/, ""));
            }

            var ogImgMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
            if (ogImgMatch) {
                posterUrl = _normalizeUrl(ogImgMatch[1]);
            }

            var ogDescMatch = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
            if (ogDescMatch) {
                description = _decodeHtmlEntities(ogDescMatch[1]);
            }

            var idMatch = html.match(/\/api\/front\/models\/(\d+)\/members/i) || html.match(/"modelId"\s*:\s*"?(\d+)"?/i);
            if (idMatch) {
                modelId = idMatch[1];
            }

            var hlsMatch = html.match(/(https?:\/\/[^"'\s<>]+\.m3u8[^"'\s<>]*)/i);
            if (hlsMatch) {
                streamUrl = _decodeHtmlEntities(hlsMatch[1]);
            }
        }

        // Nếu chưa có streamUrl trực tiếp nhưng có modelId, trỏ tới endpoint members để resolve tiếp
        var episodeTarget = streamUrl || (modelId ? (BASE_URL + "/api/front/models/" + modelId + "/members") : "");

        var episodes = [];
        if (episodeTarget) {
            episodes.push({
                id: episodeTarget,
                name: "Live HD",
                slug: "live-hd"
            });
        }

        return JSON.stringify({
            id: modelId || title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description || "Luồng phát trực tiếp",
            servers: [
                {
                    name: "HLS Stream",
                    episodes: episodes
                }
            ],
            quality: "HD",
            year: 2026,
            rating: 0,
            status: episodes.length > 0 ? "Live" : "Offline",
            duration: "",
            casts: "",
            director: "",
            category: "Vietnamese"
        });
    } catch (e) {
        return JSON.stringify({
            id: "unknown",
            title: "Live Stream",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: [],
            quality: "HD",
            year: 2026,
            rating: 0,
            status: "Offline",
            duration: "",
            casts: "",
            director: "",
            category: "Vietnamese"
        });
    }
}

/**
 * Parse link video (.m3u8 / .mp4) hoặc cấu hình fetch tiếp để lấy stream.
 */
function parseDetailResponse(html) {
    try {
        var trimmed = (html || "").trim();
        var streamUrl = "";

        if (trimmed.charAt(0) === "{") {
            var json = JSON.parse(trimmed);
            streamUrl =
                json.hlsUrl ||
                json.streamUrl ||
                json.url ||
                (json.cam && (json.cam.hlsUrl || json.cam.url)) ||
                (json.data && (json.data.hlsUrl || json.data.streamUrl || json.data.url)) ||
                "";
        }

        if (!streamUrl) {
            var m3u8Match = trimmed.match(/(https?:\/\/[^"'\s<>\\]+\.m3u8[^"'\s<>\\]*)/i);
            if (m3u8Match) {
                streamUrl = _decodeHtmlEntities(m3u8Match[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/"));
            }
        }

        if (!streamUrl) {
            var mp4Match = trimmed.match(/(https?:\/\/[^"'\s<>\\]+\.mp4[^"'\s<>\\]*)/i);
            if (mp4Match) {
                streamUrl = _decodeHtmlEntities(mp4Match[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/"));
            }
        }

        if (!streamUrl) {
            return JSON.stringify({
                url: "",
                headers: DEFAULT_HEADERS,
                subtitles: []
            });
        }

        var isHls = streamUrl.indexOf(".m3u8") !== -1;

        return JSON.stringify({
            url: streamUrl,
            headers: DEFAULT_HEADERS,
            subtitles: [],
            isEmbed: false,
            mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            headers: DEFAULT_HEADERS,
            subtitles: []
        });
    }
}

/**
 * [TÙY CHỌN] Xử lý nhiều bước nếu stream cần qua trung gian/JSON/embed.
 */
function parseEmbedResponse(html, sourceUrl) {
    return parseDetailResponse(html);
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
