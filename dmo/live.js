// =============================================================================
// VAAPP Plugin - Stripchat (Mobile HTML - ES5)
// =============================================================================

var BASE_URL = "https://m.stripchat.com";

function getManifest() {
    return JSON.stringify({
        "id": "stripchat_vi",
        "name": "Stripchat",
        "version": "1.0.2",
        "baseUrl": BASE_URL,
        "iconUrl": "https://stripchat.com/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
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
    return JSON.stringify({ sort: [], category: [] });
}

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
        url += "?page=" + page;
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
    var url = BASE_URL + "/search/" + encodeURIComponent(String(keyword || "").trim());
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
        var streamUrl = _extractBestStreamUrl(content);

        var titleMatch = content.match(/<title>([^<]+)<\/title>/i);
        if (titleMatch) {
            title = _decodeHtmlEntities(titleMatch[1].replace(/\s*[-|–]\s*Stripchat.*$/i, ""));
        }

        var ogImgMatch = content.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
        if (ogImgMatch) {
            posterUrl = _normalizeThumb(_decodeHtmlEntities(ogImgMatch[1]));
        }

        var roomSlug = title || "live-stream";
        return JSON.stringify({
            id: roomSlug,
            title: roomSlug,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: "Luồng phát trực tiếp từ Stripchat",
            servers: [
                {
                    name: "Live Stream",
                    episodes: [
                        {
                            id: streamUrl || roomSlug,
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
        return JSON.stringify({ id: "error", title: "Lỗi tải chi tiết", servers: [] });
    }
}

function parseDetailResponse(html) {
    var streamUrl = _extractBestStreamUrl(html);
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
