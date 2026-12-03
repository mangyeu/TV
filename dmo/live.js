// =============================================================================
// VAAPP Plugin - Stripchat (VI)
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var API_MODELS_URL = "https://vi.stripchat.global/api/front/v2/models";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "stripchat_vi",
        "name": "Stripchat VI",
        "version": "1.0.0",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": false, // Bỏ qua cờ xác thực độ tuổi ở tầng manifest theo yêu cầu
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "popular", title: "Phổ Biến", type: "Horizontal", path: "" },
        { slug: "new", title: "Mới Lên Sóng", type: "Horizontal", path: "" },
        { slug: "hd", title: "Chất Lượng HD", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Nữ", slug: "girls" },
        { name: "Cặp Đôi", slug: "couples" },
        { name: "Nam", slug: "men" },
        { name: "Chuyển Giới", slug: "trans" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { label: "Phổ biến", value: "popular" },
            { label: "Mới nhất", value: "new" },
            { label: "Đánh giá cao", value: "rating" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page, 10) || 1;
    var limit = 24;
    var offset = (page - 1) * limit;
    var sort = filters.sort || slug || "popular";

    if (["girls", "couples", "men", "trans"].indexOf(slug) !== -1) {
        return API_MODELS_URL + "?primaryTag=" + encodeURIComponent(slug) +
               "&sortBy=" + encodeURIComponent(sort) +
               "&limit=" + limit + "&offset=" + offset;
    }

    return API_MODELS_URL + "?sortBy=" + encodeURIComponent(sort) +
           "&limit=" + limit + "&offset=" + offset;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page, 10) || 1;
    var limit = 24;
    var offset = (page - 1) * limit;

    return API_MODELS_URL + "?query=" + encodeURIComponent(keyword || "") +
           "&limit=" + limit + "&offset=" + offset;
}

function getUrlDetail(slug) {
    var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "");
    if (cleanSlug.indexOf("http") === 0) {
        return cleanSlug;
    }
    return BASE_URL + "/" + cleanSlug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function _normalizeThumb(url) {
    if (!url) return "";
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("/") === 0) return BASE_URL + url;
    return url;
}

function parseListResponse(html) {
    try {
        var items = [];
        var trimmed = (html || "").trim();

        // 1. Thử parse dạng JSON từ API
        if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") {
            var json = JSON.parse(trimmed);
            var list = Array.isArray(json) ? json : (json.models || json.items || json.data || []);

            for (var i = 0; i < list.length; i++) {
                var m = list[i];
                var username = m.username || m.slug || m.id || "";
                if (!username) continue;

                items.push({
                    id: String(username),
                    title: m.username || m.title || String(username),
                    posterUrl: _normalizeThumb(m.previewUrl || m.snapshotUrl || m.avatarUrl || m.thumb || ""),
                    quality: m.isHd ? "HD" : "SD",
                    status: m.status || "live"
                });
            }

            var total = json.total || json.count || items.length;
            var totalPages = Math.max(1, Math.ceil(total / 24));

            return JSON.stringify({
                items: items,
                pagination: { currentPage: 1, totalPages: totalPages }
            });
        }

        // 2. Fallback parse HTML nếu server trả trang web
        var regex = /href="\/([a-zA-Z0-9_-]+)"[^>]*>[\s\S]*?<img[^>]+src="([^"]+)"/g;
        var match;
        var seen = {};
        while ((match = regex.exec(html)) !== null) {
            var slug = match[1];
            if (!seen[slug] && ["girls", "couples", "men", "trans", "api", "terms", "privacy"].indexOf(slug) === -1) {
                seen[slug] = true;
                items.push({
                    id: slug,
                    title: slug,
                    posterUrl: _normalizeThumb(match[2])
                });
            }
        }

        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 1 }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var title = "";
        var posterUrl = "";
        var description = "";
        var streamUrl = "";

        // Tìm stream URL (.m3u8) nhúng sẵn trong HTML/script nếu có
        var m3u8Match = (html || "").match(/(https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*)/i);
        if (m3u8Match) {
            streamUrl = m3u8Match[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/");
        }

        var titleMatch = (html || "").match(/<title>([^<]+)<\/title>/i);
        if (titleMatch) {
            title = titleMatch[1].replace(/\s*[-|–]\s*Stripchat.*$/i, "").trim();
        }

        var ogImgMatch = (html || "").match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
        if (ogImgMatch) {
            posterUrl = _normalizeThumb(ogImgMatch[1]);
        }

        var descMatch = (html || "").match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        if (descMatch) {
            description = descMatch[1].trim();
        }

        var episodeTarget = streamUrl || "live-stream";

        return JSON.stringify({
            id: title || "stripchat-room",
            title: title || "Phòng Trực Tiếp",
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description || "Luồng phát trực tiếp từ Stripchat",
            servers: [
                {
                    name: "Live Stream",
                    episodes: [
                        {
                            id: episodeTarget,
                            name: "Xem Trực Tiếp",
                            slug: "live"
                        }
                    ]
                }
            ],
            quality: "HD",
            status: "Live",
            category: "Live Cam"
        });
    } catch (e) {
        return JSON.stringify({
            id: "error",
            title: "Không thể tải chi tiết",
            servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var trimmed = (html || "").trim();
        var streamUrl = "";

        if (trimmed.indexOf("http") === 0 && trimmed.indexOf(".m3u8") !== -1) {
            streamUrl = trimmed;
        } else {
            var match = trimmed.match(/(https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*)/i);
            if (match) {
                streamUrl = match[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/");
            }
        }

        if (streamUrl) {
            return JSON.stringify({
                url: streamUrl,
                mimeType: "application/x-mpegURL",
                headers: {
                    "Referer": BASE_URL + "/",
                    "Origin": BASE_URL
                },
                subtitles: []
            });
        }

        return JSON.stringify({ url: "", subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    var match = (html || "").match(/(https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*)/i);
    if (match) {
        return JSON.stringify({
            url: match[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/"),
            isEmbed: false,
            mimeType: "application/x-mpegURL",
            headers: {
                "Referer": BASE_URL + "/",
                "Origin": BASE_URL
            }
        });
    }
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
