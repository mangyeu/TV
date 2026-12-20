// =============================================================================
// VAAPP Plugin - JAV HD Porn (ES5)
// =============================================================================

var BASE_URL = "https://www.javhdporn.net";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhdporn_net",
        "name": "JAV HD Porn",
        "version": "1.0.1",
        "baseUrl": BASE_URL,
        "iconUrl": "",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "v3/category/censored", title: "Censored Mới", type: "Horizontal", path: "" },
        { slug: "v10/category/decensored", title: "Decensored", type: "Horizontal", path: "" },
        { slug: "v7/category/uncensored", title: "Uncensored", type: "Horizontal", path: "" },
        { slug: "v1/category/amateur", title: "Amateur", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Censored", slug: "v3/category/censored" },
        { name: "English Subtitle", slug: "v5/category/censored/english-subtitle" },
        { name: "Decensored", slug: "v10/category/decensored" },
        { name: "Uncensored", slug: "v7/category/uncensored" },
        { name: "Amateur", slug: "v1/category/amateur" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL (ES5)
// =============================================================================

function _trim(str) {
    return String(str || "").replace(/^\s+|\s+$/g, "");
}

function _normalizeSlug(slug) {
    return _trim(slug)
        .replace(/^https?:\/\/[^/]+/i, "")
        .replace(/^\/+|\/+$/g, "");
}

function _withPage(basePath, page) {
    var clean = _normalizeSlug(basePath);
    if (!clean) {
        return page > 1 ? BASE_URL + "/page/" + page + "/" : BASE_URL + "/";
    }
    return page > 1
        ? BASE_URL + "/" + clean + "/page/" + page + "/"
        : BASE_URL + "/" + clean + "/";
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page, 10) || 1;
    return _withPage(slug, page);
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page, 10) || 1;
    var q = encodeURIComponent(_trim(keyword));
    return page > 1
        ? BASE_URL + "/?s=" + q + "&paged=" + page
        : BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    var clean = _normalizeSlug(slug);
    if (!clean) return BASE_URL + "/";
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean.indexOf("video/") === 0) return BASE_URL + "/" + clean + "/";
    return BASE_URL + "/video/" + clean + "/";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (ES5)
// =============================================================================

function _decodeHtmlEntities(str) {
    return _trim(
        String(str || "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, "\"")
            .replace(/&#039;|&apos;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
    );
}

function _absUrl(url) {
    var u = _trim(url);
    if (!u) return "";
    u = u.replace(/&amp;/g, "&");
    if (/^https?:\/\//i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    return BASE_URL + (u.charAt(0) === "/" ? "" : "/") + u;
}

function _extractAttr(html, attrName) {
    var re = new RegExp(attrName + "\\s*=\\s*[\"']([^\"']*)[\"']", "i");
    var m = re.exec(html || "");
    return m ? _decodeHtmlEntities(m[1]) : "";
}

function _extractEmbedUrl(html) {
    var src = String(html || "");
    var m =
        /<iframe[^>]+(?:src|data-src)=["']([^"']*video\.javhdporn\.net\/p\/[^"']+)["']/i.exec(src) ||
        /<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i.exec(src) ||
        /(https?:\/\/video\.javhdporn\.net\/p\/[^"'\\\s<]+)/i.exec(src);
    return m ? _absUrl(m[1]) : "";
}

function _extractDirectStream(html) {
    var src = String(html || "");
    var m =
        /["']?(?:file|hls|src)["']?\s*[:=]\s*["'](https?:\/\/[^"']+\.(?:m3u8|mp4)[^"']*)["']/i.exec(src) ||
        /(https?:\/\/[^"'\\\s]+\.(?:m3u8|mp4)[^"'\\\s]*)/i.exec(src);
    if (!m) return "";
    return m[1].replace(/\\\//g, "/").replace(/&amp;/g, "&");
}

function parseListResponse(html) {
    try {
        var src = String(html || "");
        var items = [];
        var seen = {};

        var regex = /<a[^>]*href=["']([^"']*\/video\/([^"'/?#]+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        while ((match = regex.exec(src)) !== null) {
            var slug = match[2];
            if (seen[slug]) continue;

            var block = match[3];
            var imgMatch = /<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i.exec(block);
            var titleMatch =
                /(?:title|alt)=["']([^"']+)["']/i.exec(block) ||
                /<(?:h2|h3|h4|span|p)[^>]*>([\s\S]*?)<\/(?:h2|h3|h4|span|p)>/i.exec(block);

            var title = titleMatch ? _decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, "")) : slug;
            var posterUrl = imgMatch ? _absUrl(imgMatch[1]) : "";

            if (title && posterUrl) {
                seen[slug] = true;
                items.push({
                    id: slug,
                    title: title,
                    posterUrl: posterUrl
                });
            }
        }

        var currentMatch = /class=["'][^"']*current[^"']*["'][^>]*>(\d+)</i.exec(src);
        var currentPage = currentMatch ? parseInt(currentMatch[1], 10) : 1;

        var totalPages = currentPage;
        var pageRegex = /\/page\/(\d+)\//g;
        var pMatch;
        while ((pMatch = pageRegex.exec(src)) !== null) {
            var p = parseInt(pMatch[1], 10);
            if (p > totalPages) totalPages = p;
        }

        return JSON.stringify({
            items: items,
            pagination: { currentPage: currentPage, totalPages: totalPages }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    var src = String(html || "");

    var h1Match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(src);
    var ogTitle = /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i.exec(src);
    var title = h1Match
        ? _decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, ""))
        : (ogTitle ? _decodeHtmlEntities(ogTitle[1]) : "Untitled");

    var ogImg = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(src);
    var imgMatch =
        /<img[^>]+src=["']([^"']+)["'][^>]*>/i.exec(src) ||
        /<img[^>]+data-404-fallback=["']([^"']+)["']/i.exec(src);
    var posterUrl = ogImg ? _absUrl(ogImg[1]) : (imgMatch ? _absUrl(imgMatch[1]) : "");

    var descMatch = /<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']*)["']/i.exec(src);
    var description = descMatch ? _decodeHtmlEntities(descMatch[1]) : "";

    var areaMatch = /<div[^>]*id=["']video-player-area["'][^>]*>/i.exec(src);
    var videoId = areaMatch ? _extractAttr(areaMatch[0], "data-video-id") : "";

    var canonicalMatch = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(src);
    var detailSlug = canonicalMatch ? _normalizeSlug(canonicalMatch[1]) : videoId;

    var embedUrl = _extractEmbedUrl(src);
    var directStream = _extractDirectStream(src);
    var episodeTarget = directStream || embedUrl || detailSlug || title;

    var episodes = [];
    if (episodeTarget) {
        episodes.push({
            id: episodeTarget,
            name: "Server 1",
            slug: "server-1"
        });
    }

    return JSON.stringify({
        id: videoId || detailSlug || title,
        title: title,
        posterUrl: posterUrl,
        backdropUrl: posterUrl,
        description: description,
        servers: [
            {
                name: "Default",
                episodes: episodes
            }
        ],
        quality: "HD",
        year: 2026,
        rating: 0,
        status: "Full",
        duration: "",
        casts: "",
        director: "",
        category: "JAV"
    });
}

function parseDetailResponse(html) {
    var src = String(html || "");
    var headers = { "Referer": BASE_URL + "/" };

    var streamUrl = _extractDirectStream(src);
    if (streamUrl) {
        var isHls = /\.m3u8/i.test(streamUrl);
        return JSON.stringify({
            url: streamUrl,
            headers: headers,
            mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
            isEmbed: false,
            subtitles: []
        });
    }

    var embedUrl = _extractEmbedUrl(src);
    if (embedUrl) {
        return JSON.stringify({
            url: embedUrl,
            headers: headers,
            isEmbed: true,
            subtitles: []
        });
    }

    return JSON.stringify({
        url: "",
        headers: headers,
        isEmbed: false,
        subtitles: []
    });
}

function parseEmbedResponse(html, sourceUrl) {
    var src = String(html || "");
    var ref = sourceUrl || (BASE_URL + "/");

    var streamUrl = _extractDirectStream(src);
    if (streamUrl) {
        var isHls = /\.m3u8/i.test(streamUrl);
        return JSON.stringify({
            url: streamUrl,
            isEmbed: false,
            mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
            headers: { "Referer": ref }
        });
    }

    var nextIframe = /<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i.exec(src);
    if (nextIframe) {
        return JSON.stringify({
            url: _absUrl(nextIframe[1]),
            isEmbed: true,
            headers: { "Referer": ref }
        });
    }

    return JSON.stringify({
        url: ref,
        isEmbed: false,
        headers: { "Referer": BASE_URL + "/" }
    });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
