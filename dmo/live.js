// =============================================================================
// VAAPP Plugin - Stripchat (No Cookie / Stream Extraction Focus - ES5)
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var SESSION_COOKIE = "";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "stripchat_vi",
        "name": "Stripchat VI",
        "version": "1.0.3",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "exoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "girls", title: "Nữ", type: "Horizontal", path: "" },
        { slug: "couples", title: "Cặp Đôi", type: "Horizontal", path: "" },
        { slug: "men", title: "Nam", type: "Horizontal", path: "" },
        { slug: "trans", title: "Chuyển Giới", type: "Horizontal", path: "" }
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
            { label: "HD", value: "hd" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page, 10) || 1;
    var cleanSlug = String(slug || "girls").replace(/^\/+|\/+$/g, "");
    var url = BASE_URL + "/" + cleanSlug;

    if (page > 1) {
        url += (url.indexOf("?") === -1 ? "?" : "&") + "page=" + page;
    }

    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page, 10) || 1;
    var q = encodeURIComponent(String(keyword || "").trim());
    var url = BASE_URL + "/search/" + q;

    if (page > 1) {
        url += "?page=" + page;
    }

    return url;
}

function getUrlDetail(slug) {
    var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "");
    if (!cleanSlug) {
        return BASE_URL;
    }
    if (cleanSlug.indexOf("http") === 0 || cleanSlug.indexOf(".m3u8") !== -1 || cleanSlug.indexOf(".mp4") !== -1) {
        return cleanSlug;
    }
    return BASE_URL + "/" + cleanSlug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: HÀM HỖ TRỢ TRÍCH XUẤT LUỒNG PHÁT (ES5)
// =============================================================================

function _normalizeThumb(url) {
    if (!url) return "";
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

function _isReservedSlug(slug) {
    var reserved = [
        "girls", "couples", "men", "trans", "tags", "categories",
        "search", "api", "terms", "privacy", "dmca", "support",
        "login", "signup", "studio", "billing", "affiliates"
    ];
    for (var i = 0; i < reserved.length; i++) {
        if (reserved[i] === slug) return true;
    }
    return false;
}

function _buildStreamHeaders() {
    var headers = {
        "Referer": BASE_URL + "/",
        "Origin": BASE_URL
    };
    if (SESSION_COOKIE && String(SESSION_COOKIE).replace(/^\s+|\s+$/g, "").length > 0) {
        headers["Cookie"] = String(SESSION_COOKIE).replace(/^\s+|\s+$/g, "");
    }
    return headers;
}

function _selectBestUrl(candidates) {
    if (!candidates || candidates.length === 0) {
        return "";
    }

    var preferred = ["master.m3u8", "1080p", "720p"];
    for (var p = 0; p < preferred.length; p++) {
        for (var i = 0; i < candidates.length; i++) {
            if (candidates[i].indexOf(preferred[p]) !== -1) {
                return candidates[i];
            }
        }
    }

    return candidates[0];
}

function _extractDirectStreamUrl(text) {
    if (!text) return "";

    var normalized = String(text)
        .replace(/\\u002F/gi, "/")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&");

    var matches = normalized.match(/https?:\/\/[^"'\\\s<>]+\.(?:m3u8|mp4)[^"'\\\s<>]*/gi);
    var candidates = [];

    if (matches && matches.length > 0) {
        for (var i = 0; i < matches.length; i++) {
            var cleanUrl = matches[i].replace(/[)\],;]+$/, "");
            if (cleanUrl) {
                candidates.push(cleanUrl);
            }
        }
    }

    // Bắt thêm URL stream nằm trong biến cấu hình JSON/script nếu thiếu phần mở rộng cuối
    var jsonStreamRegex = /"(?:hlsUrl|streamUrl|videoUrl|playlistUrl|masterUrl|src|file)"\s*:\s*"(https?:\/\/[^"]+)"/gi;
    var m;
    while ((m = jsonStreamRegex.exec(normalized)) !== null) {
        var u = m[1].replace(/[)\],;]+$/, "");
        if (u && (u.indexOf("m3u8") !== -1 || u.indexOf("mp4") !== -1 || u.indexOf("playlist") !== -1)) {
            candidates.push(u);
        }
    }

    return _selectBestUrl(candidates);
}

// =============================================================================
// NHÓM 4: PARSER
// =============================================================================

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var content = String(html || "");

        var cardRegex = /<a[^>]*href=["'](?:https?:\/\/[a-z0-9.-]*stripchat\.[a-z]+)?\/([a-zA-Z0-9_-]{2,})["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = cardRegex.exec(content)) !== null) {
            var slug = match[1];
            var innerHtml = match[2];

            if (_isReservedSlug(slug) || seen[slug]) {
                continue;
            }

            var imgMatch = innerHtml.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["'][^>]*>/i);
            if (!imgMatch) {
                continue;
            }

            var rawThumb = imgMatch[1].split(",")[0].trim().split(" ")[0];
            var posterUrl = _normalizeThumb(_decodeHtmlEntities(rawThumb));
            if (!posterUrl || posterUrl.indexOf("data:image") === 0) {
                continue;
            }

            var title = slug;
            var titleMatch = innerHtml.match(/(?:title|alt)=["']([^"']{1,80})["']/i);
            if (titleMatch && _decodeHtmlEntities(titleMatch[1]).length > 0) {
                title = _decodeHtmlEntities(titleMatch[1]);
            }

            seen[slug] = true;
            items.push({
                id: slug,
                title: title,
                posterUrl: posterUrl,
                quality: /\bHD\b/i.test(innerHtml) ? "HD" : "SD"
            });
        }

        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 1 }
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

function parseMovieDetail(html) {
    try {
        var content = String(html || "");
        var title = "";
        var posterUrl = "";
        var description = "";
        var streamUrl = _extractDirectStreamUrl(content);

        var titleMatch = content.match(/<title>([^<]+)<\/title>/i);
        if (titleMatch) {
            title = _decodeHtmlEntities(titleMatch[1].replace(/\s*[-|–]\s*Stripchat.*$/i, ""));
        }

        var ogImgMatch = content.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
        if (ogImgMatch) {
            posterUrl = _normalizeThumb(_decodeHtmlEntities(ogImgMatch[1]));
        }

        var descMatch = content.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        if (descMatch) {
            description = _decodeHtmlEntities(descMatch[1]);
        }

        var roomSlug = "live-stream";
        var canonicalMatch = content.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
        if (canonicalMatch) {
            var parts = canonicalMatch[1].replace(/\/+$/, "").split("/");
            if (parts.length > 0 && parts[parts.length - 1]) {
                roomSlug = parts[parts.length - 1];
            }
        }

        // Nếu trang chi tiết đã có sẵn link .m3u8/.mp4 thì gắn thẳng làm episode.id để phát luôn
        var episodeId = streamUrl || roomSlug;

        return JSON.stringify({
            id: roomSlug,
            title: title || roomSlug,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description || "Luồng phát trực tiếp",
            servers: [
                {
                    name: "Direct Stream",
                    episodes: [
                        {
                            id: episodeId,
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
            title: "Lỗi tải chi tiết",
            servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var content = String(html || "").trim();
        var streamUrl = "";

        if (content.indexOf("http") === 0 && (content.indexOf(".m3u8") !== -1 || content.indexOf(".mp4") !== -1)) {
            streamUrl = content;
        } else {
            streamUrl = _extractDirectStreamUrl(content);
        }

        if (streamUrl) {
            var isMp4 = /\.mp4(\?|$)/i.test(streamUrl);
            return JSON.stringify({
                url: streamUrl,
                mimeType: isMp4 ? "video/mp4" : "application/x-mpegURL",
                headers: _buildStreamHeaders(),
                subtitles: []
            });
        }

        return JSON.stringify({ url: "", subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var streamUrl = _extractDirectStreamUrl(html);
        if (streamUrl) {
            var isMp4 = /\.mp4(\?|$)/i.test(streamUrl);
            return JSON.stringify({
                url: streamUrl,
                isEmbed: false,
                mimeType: isMp4 ? "video/mp4" : "application/x-mpegURL",
                headers: _buildStreamHeaders()
            });
        }
        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
