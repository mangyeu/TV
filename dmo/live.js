// =============================================================================
// VAAPP Plugin - JAVDOCK (Hoàn chỉnh)
// =============================================================================

var BASE_URL = "https://www.javdock.com";
var PLAYER_ORIGIN = "https://video.javdock.com";
var DEFAULT_USER_AGENT = "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javdock",
        "name": "JAVDOCK",
        "version": "1.0.2",
        "baseUrl": BASE_URL,
        "iconUrl": "https://pics.pornfhd.com/javdock/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embedtoexoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "uncensored", title: "Uncensored", type: "Horizontal", path: "/category/uncensored/" },
        { slug: "decensored", title: "Decensored", type: "Horizontal", path: "/category/decensored/" },
        { slug: "english-subtitle", title: "English Subtitle", type: "Horizontal", path: "/category/english-subtitle/" },
        { slug: "amateur", title: "Amateur", type: "Horizontal", path: "/v21/category/amateur/" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Uncensored", slug: "uncensored" },
        { name: "Decensored", slug: "decensored" },
        { name: "English Subtitle", slug: "english-subtitle" },
        { name: "Amateur", slug: "amateur" },
        { name: "Censored", slug: "censored" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function _buildPagedUrl(basePath, page) {
    var cleanPath = basePath.charAt(0) === "/" ? basePath : "/" + basePath;
    if (cleanPath.charAt(cleanPath.length - 1) !== "/") {
        cleanPath += "/";
    }
    if (!page || page <= 1) {
        return BASE_URL + cleanPath;
    }
    return BASE_URL + cleanPath + "page/" + page + "/";
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = filters.page || 1;

    var categoryPathMap = {
        "uncensored": "/category/uncensored/",
        "decensored": "/category/decensored/",
        "english-subtitle": "/category/english-subtitle/",
        "amateur": "/v21/category/amateur/",
        "censored": "/v10/category/censored/"
    };

    var path = categoryPathMap[slug] || ("/category/" + slug + "/");
    return _buildPagedUrl(path, page);
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try {
        page = JSON.parse(filtersJson || "{}").page || 1;
    } catch (e) {
        page = 1;
    }
    var q = encodeURIComponent((keyword || "").trim());
    if (!q) {
        return BASE_URL + "/";
    }
    if (page > 1) {
        return BASE_URL + "/page/" + page + "/?s=" + q;
    }
    return BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    var cleanSlug = slug.replace(/^\/+|\/+$/g, "");
    if (cleanSlug.indexOf("video/") === 0 || cleanSlug.indexOf("v1/video/") === 0) {
        return BASE_URL + "/" + cleanSlug + "/";
    }
    return BASE_URL + "/video/" + cleanSlug + "/";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER & XỬ LÝ LUỒNG PHÁT VIDEO
// =============================================================================

function _decodeHtml(str) {
    if (!str) return "";
    return str
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#8217;/g, "'")
        .replace(/&#8211;/g, "-")
        .replace(/&#8230;/g, "...")
        .trim();
}

function _normalizeUrl(url) {
    if (!url) return "";
    url = _decodeHtml(url).trim();
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("/") === 0) return BASE_URL + url;
    return url;
}

function _extractSlugFromUrl(url) {
    if (!url) return "";
    var match = url.match(/\/(?:v\d+\/)?video\/([^/?#]+)/i);
    return match ? match[1] : url;
}

function _buildHeaders(referer) {
    return {
        "Referer": referer || (BASE_URL + "/"),
        "User-Agent": DEFAULT_USER_AGENT
    };
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};

        var blockRegex = /<div[^>]*class="[^"]*thumbnail[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
        var match;

        while ((match = blockRegex.exec(html)) !== null) {
            var block = match[1];
            var hrefMatch = block.match(/href="([^"]*\/video\/[^"]+)"/i);
            if (!hrefMatch) continue;

            var fullUrl = _normalizeUrl(hrefMatch[1]);
            var slug = _extractSlugFromUrl(fullUrl);
            if (!slug || seen[slug]) continue;
            seen[slug] = true;

            var posterMatch = block.match(/data-lazy-src="([^"]+)"/i) || block.match(/src="(https?:\/\/[^"]+)"/i);
            var titleMatch = block.match(/alt="([^"]+)"/i);
            var durMatch = block.match(/>(\d{2}:\d{2}(?::\d{2})?)<\/span>/i);

            items.push({
                id: slug,
                title: _decodeHtml(titleMatch ? titleMatch[1] : slug),
                posterUrl: posterMatch ? _normalizeUrl(posterMatch[1]) : "",
                duration: durMatch ? durMatch[1] : ""
            });
        }

        var currentPage = 1;
        var totalPages = 1;
        var pageMatch = html.match(/\/page\/(\d+)\//i);
        if (pageMatch) {
            currentPage = parseInt(pageMatch[1], 10) || 1;
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages
            }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function _extractPlayerMeta(html) {
    var wrapperTag = html.match(/<div[^>]*id="player-wrapper"[^>]*>/i);
    var tagStr = wrapperTag ? wrapperTag[0] : html;

    var tsLiveMatch = tagStr.match(/data-ts-live="([^"]*)"/i);
    var tsIdMatch = tagStr.match(/data-ts-id="([^"]*)"/i);
    var tsVerMatch = tagStr.match(/data-ts-ver="([^"]*)"/i);

    var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i)
        || html.match(/<meta[^>]*property="og:url"[^>]*content="([^"]+)"/i);
    var pageUrl = canonicalMatch ? _normalizeUrl(canonicalMatch[1]) : (BASE_URL + "/");

    return {
        tsLive: tsLiveMatch ? _decodeHtml(tsLiveMatch[1]) : "",
        tsId: tsIdMatch ? _decodeHtml(tsIdMatch[1]) : "",
        tsVer: tsVerMatch ? _decodeHtml(tsVerMatch[1]) : "1",
        pageUrl: pageUrl
    };
}

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<title>([\s\S]*?)<\/title>/i);
        var rawTitle = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").replace(/\s*-\s*JAVDOCK\s*$/i, "") : "Video";
        var title = _decodeHtml(rawTitle);

        var posterMatch = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i);
        var posterUrl = posterMatch ? _normalizeUrl(posterMatch[1]) : "";

        var meta = _extractPlayerMeta(html);
        var slug = _extractSlugFromUrl(meta.pageUrl) || title;

        var codeMatch = html.match(/>Code:<\/span>\s*<span[^>]*>([^<]+)<\/span>/i);
        var dateMatch = html.match(/>Date:<\/span>\s*([^<]+)/i);
        var timeMatch = html.match(/>Time:<\/span>\s*([^<]+)/i);
        var studioMatch = html.match(/>Studio:<\/span>\s*<a[^>]*>([^<]+)<\/a>/i);

        var casts = [];
        var castSection = html.match(/>Pornstars:<\/span>([\s\S]*?)<\/div>/i);
        if (castSection) {
            var cRegex = /<a[^>]*>([^<]+)<\/a>/gi;
            var cm;
            while ((cm = cRegex.exec(castSection[1])) !== null) {
                casts.push(_decodeHtml(cm[1]));
            }
        }

        var tags = [];
        var tagSection = html.match(/>Tags:<\/span>([\s\S]*?)<\/div>/i);
        if (tagSection) {
            var tRegex = /<a[^>]*>([^<]+)<\/a>/gi;
            var tm;
            while ((tm = tRegex.exec(tagSection[1])) !== null) {
                tags.push(_decodeHtml(tm[1]));
            }
        }

        var descParts = [];
        if (codeMatch) descParts.push("Code: " + _decodeHtml(codeMatch[1]));
        if (studioMatch) descParts.push("Studio: " + _decodeHtml(studioMatch[1]));
        if (dateMatch) descParts.push("Date: " + _decodeHtml(dateMatch[1]));

        var playId = meta.pageUrl || slug;

        return JSON.stringify({
            id: slug,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: descParts.join(" | ") || title,
            servers: [
                {
                    name: "JAVDOCK Player",
                    episodes: [
                        {
                            id: playId,
                            name: "Full Video",
                            slug: slug
                        }
                    ]
                }
            ],
            quality: "HD",
            year: dateMatch ? parseInt(dateMatch[1].slice(0, 4), 10) || 0 : 0,
            rating: 0,
            status: "Full",
            duration: timeMatch ? _decodeHtml(timeMatch[1]) : "",
            casts: casts.join(", "),
            director: "",
            category: tags.join(", ")
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "Error",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: [],
            quality: "",
            year: 0,
            rating: 0,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    }
}

/**
 * Xử lý luồng phát từ trang chi tiết:
 * - Nếu HTML có link trực tiếp (.m3u8 / .mp4) -> trả về phát ngay.
 * - Nếu có iframe player -> trả về URL iframe kèm Referer.
 * - Nếu dùng #player-wrapper (data-ts-live, data-ts-id, data-ts-ver) -> trả về pageUrl
 *   để WebView/embed thực thi JS của trang và kết nối tới video.javdock.com.
 */
function parseDetailResponse(html, fetchedUrl) {
    try {
        var meta = _extractPlayerMeta(html);
        var pageUrl = meta.pageUrl || fetchedUrl || (BASE_URL + "/");
        var headers = _buildHeaders(pageUrl);

        var directStreamMatch = html.match(/(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/i);
        if (directStreamMatch) {
            var directUrl = _normalizeUrl(directStreamMatch[1]);
            var isHls = directUrl.indexOf(".m3u8") !== -1;
            return JSON.stringify({
                url: directUrl,
                headers: headers,
                mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
                subtitles: []
            });
        }

        var iframeMatch = html.match(/<iframe[^>]*(?:src|data-src)="([^"]*(?:javdock|player|embed|stream)[^"]*)"/i)
            || html.match(/<iframe[^>]*src="([^"]+)"/i);
        if (iframeMatch && iframeMatch[1]) {
            var iframeUrl = _normalizeUrl(iframeMatch[1]);
            return JSON.stringify({
                url: iframeUrl,
                headers: _buildHeaders(pageUrl),
                subtitles: []
            });
        }

        return JSON.stringify({
            url: pageUrl,
            headers: headers,
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({
            url: BASE_URL + "/",
            headers: _buildHeaders(BASE_URL + "/"),
            subtitles: []
        });
    }
}

/**
 * Xử lý phản hồi trung gian (nếu luồng trả về JSON hoặc trang embed chứa stream/iframe).
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        if (!html) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        var referer = sourceUrl || (PLAYER_ORIGIN + "/");
        var headers = _buildHeaders(referer);
        var trimmed = html.trim();

        if (trimmed.charAt(0) === "{") {
            var data = JSON.parse(trimmed);
            var candidate = data.url || data.stream || data.file || data.hls || data.mp4 || data.iframe || data.player || "";
            if (candidate) {
                var srcMatch = String(candidate).match(/src=["']([^"']+)["']/i);
                var finalUrl = _normalizeUrl(srcMatch ? srcMatch[1] : candidate);
                var isDirectMedia = /\.(m3u8|mp4)(\?|$)/i.test(finalUrl);
                return JSON.stringify({
                    url: finalUrl,
                    isEmbed: !isDirectMedia,
                    mimeType: finalUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : (finalUrl.indexOf(".mp4") !== -1 ? "video/mp4" : ""),
                    headers: headers
                });
            }
        }

        var streamMatch = html.match(/(https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?)/i);
        if (streamMatch) {
            var streamUrl = _normalizeUrl(streamMatch[1].replace(/\\\//g, "/"));
            return JSON.stringify({
                url: streamUrl,
                isEmbed: false,
                mimeType: streamUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: headers
            });
        }

        var iframeMatch = html.match(/<iframe[^>]*src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            return JSON.stringify({
                url: _normalizeUrl(iframeMatch[1]),
                isEmbed: true,
                headers: headers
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
