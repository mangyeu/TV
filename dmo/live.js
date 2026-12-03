// =============================================================================
// VAAPP Plugin - Stripchat VI (HTML Parser - ES5)
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "stripchat_vi",
        "name": "Stripchat VI",
        "version": "1.0.1",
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
            { label: "HD", value: "hd" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL (Tải trang HTML trực tiếp, tránh lỗi API 406)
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

    var pathMap = {
        "popular": "girls",
        "new": "girls/new",
        "hd": "girls/hd",
        "girls": "girls",
        "couples": "couples",
        "men": "men",
        "trans": "trans"
    };

    var targetPath = pathMap[cleanSlug] || cleanSlug;
    var url = BASE_URL + "/" + targetPath;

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
    if (cleanSlug.indexOf("http") === 0) {
        return cleanSlug;
    }
    return BASE_URL + "/" + cleanSlug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: HÀM HỖ TRỢ & PARSER (ES5)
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

function _extractBestStreamUrl(text) {
    if (!text) return "";
    var normalized = String(text)
        .replace(/\\u002F/gi, "/")
        .replace(/\\\//g, "/");

    var matches = normalized.match(/https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/gi);
    if (!matches || matches.length === 0) {
        return "";
    }

    var preferred = ["master.m3u8", "1080p", "720p"];
    for (var p = 0; p < preferred.length; p++) {
        for (var i = 0; i < matches.length; i++) {
            if (matches[i].indexOf(preferred[p]) !== -1) {
                return matches[i];
            }
        }
    }

    return matches[0];
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var content = String(html || "");

        var cardRegex = /<a[^>]*href=["'](?:https?:\/\/vi\.stripchat\.global)?\/([a-zA-Z0-9_-]{2,})["'][^>]*>([\s\S]*?)<\/a>/gi;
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

            var isHd = /\bHD\b/i.test(innerHtml);

            seen[slug] = true;
            items.push({
                id: slug,
                title: title,
                posterUrl: posterUrl,
                quality: isHd ? "HD" : "SD"
            });
        }

        var maxPage = 1;
        var pageRegex = /[?&]page=(\d+)/gi;
        var pageMatch;
        while ((pageMatch = pageRegex.exec(content)) !== null) {
            var p = parseInt(pageMatch[1], 10);
            if (p > maxPage && p < 500) {
                maxPage = p;
            }
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: 1,
                totalPages: maxPage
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

function parseMovieDetail(html) {
    try {
        var content = String(html || "");
        var title = "";
        var posterUrl = "";
        var description = "";
        var streamUrl = _extractBestStreamUrl(content);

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

        var canonicalMatch = content.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
        var roomSlug = "live-stream";
        if (canonicalMatch) {
            var parts = canonicalMatch[1].replace(/\/+$/, "").split("/");
            if (parts.length > 0 && parts[parts.length - 1]) {
                roomSlug = parts[parts.length - 1];
            }
        }

        var episodeId = streamUrl || roomSlug;

        return JSON.stringify({
            id: roomSlug,
            title: title || roomSlug,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description || "Luồng phát trực tiếp từ Stripchat",
            servers: [
                {
                    name: "Live Stream",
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
            title: "Không thể tải chi tiết",
            servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var content = String(html || "").trim();
        var streamUrl = "";

        if (content.indexOf("http") === 0 && content.indexOf(".m3u8") !== -1) {
            streamUrl = content;
        } else {
            streamUrl = _extractBestStreamUrl(content);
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
    var streamUrl = _extractBestStreamUrl(html);
    if (streamUrl) {
        return JSON.stringify({
            url: streamUrl,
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
