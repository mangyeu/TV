// =============================================================================
// VAAPP Plugin - JAV HD Porn
// =============================================================================

var BASE_URL = "https://www.javhdporn.net";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhdporn_net",
        "name": "JAVHDPorn",
        "version": "1.0.0",
        "baseUrl": BASE_URL,
        "iconUrl": "https://pics.pornfhd.com/javhdporn/favicon.ico",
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
        { name: "English Subtitle", slug: "v4/category/censored/english-subtitle" },
        { name: "Decensored", slug: "v10/category/decensored" },
        { name: "Uncensored", slug: "v7/category/uncensored" },
        { name: "Amateur", slug: "v1/category/amateur" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function _normalizeSlug(slug) {
    return String(slug || "")
        .replace(/^https?:\/\/[^/]+/i, "")
        .replace(/^\/+|\/+$/g, "");
}

function _withPage(basePath, page) {
    var clean = _normalizeSlug(basePath);
    if (!clean) {
        return page > 1 ? BASE_URL + "/page/" + page + "/" : BASE_URL + "/";
    }
    if (page > 1) {
        return BASE_URL + "/" + clean + "/page/" + page + "/";
    }
    return BASE_URL + "/" + clean + "/";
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
    var q = encodeURIComponent(String(keyword || "").trim());
    // Lưu ý: cần xác nhận tham số tìm kiếm thực tế của site (vd: ?s= hoặc /search/)
    return page > 1
        ? BASE_URL + "/?s=" + q + "&paged=" + page
        : BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    var clean = _normalizeSlug(slug);
    if (clean.indexOf("video/") === 0) {
        return BASE_URL + "/" + clean + "/";
    }
    return BASE_URL + "/video/" + clean + "/";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function _decodeHtml(str) {
    return String(str || "")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;|&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
}

function _absUrl(url) {
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    return BASE_URL + (url.charAt(0) === "/" ? "" : "/") + url;
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};

        // Regex khái quát cho thẻ <a href=".../video/<slug>/"> kèm ảnh & tiêu đề
        var regex = /<a[^>]*href=["']([^"']*\/video\/([^"'/?#]+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        while ((match = regex.exec(html || "")) !== null) {
            var slug = match[2];
            if (seen[slug]) continue;

            var block = match[3];
            var imgMatch = block.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i);
            var titleMatch =
                block.match(/(?:title|alt)=["']([^"']+)["']/i) ||
                block.match(/<(?:h2|h3|h4|span|p)[^>]*>([\s\S]*?)<\/(?:h2|h3|h4|span|p)>/i);

            var title = titleMatch ? _decodeHtml(titleMatch[1].replace(/<[^>]+>/g, "")) : slug;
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

        var currentMatch = (html || "").match(/class=["'][^"']*current[^"']*["'][^>]*>(\d+)</i);
        var currentPage = currentMatch ? parseInt(currentMatch[1], 10) : 1;

        var totalPages = currentPage;
        var pageRegex = /\/page\/(\d+)\//g;
        var pMatch;
        while ((pMatch = pageRegex.exec(html || "")) !== null) {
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
    var src = html || "";
    var titleMatch =
        src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
        src.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
    var posterMatch = src.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    var descMatch = src.match(/<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']+)["']/i);

    var title = titleMatch ? _decodeHtml(titleMatch[1].replace(/<[^>]+>/g, "")) : "Untitled";
    var posterUrl = posterMatch ? _absUrl(posterMatch[1]) : "";
    var description = descMatch ? _decodeHtml(descMatch[1]) : "";

    // Tìm iframe/embed hoặc nguồn video trực tiếp trong trang chi tiết
    var iframeMatch = src.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);
    var sourceMatch = src.match(/<source[^>]+src=["']([^"']+)["']/i);
    var streamUrl = sourceMatch ? _absUrl(sourceMatch[1]) : (iframeMatch ? _absUrl(iframeMatch[1]) : "");

    var episodes = [];
    if (streamUrl) {
        episodes.push({
            id: streamUrl,
            name: "Server 1",
            slug: "server-1"
        });
    }

    return JSON.stringify({
        id: title,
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
    var src = html || "";
    var m3u8Match = src.match(/(https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*)/i);
    var mp4Match = src.match(/(https?:\/\/[^"'\\\s]+\.mp4[^"'\\\s]*)/i);
    var iframeMatch = src.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);

    var headers = { "Referer": BASE_URL + "/" };

    if (m3u8Match) {
        return JSON.stringify({
            url: m3u8Match[1],
            headers: headers,
            mimeType: "application/x-mpegURL",
            isEmbed: false,
            subtitles: []
        });
    }

    if (mp4Match) {
        return JSON.stringify({
            url: mp4Match[1],
            headers: headers,
            mimeType: "video/mp4",
            isEmbed: false,
            subtitles: []
        });
    }

    if (iframeMatch) {
        return JSON.stringify({
            url: _absUrl(iframeMatch[1]),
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
    var src = html || "";
    var fileMatch =
        src.match(/["']?file["']?\s*[:=]\s*["'](https?:\/\/[^"']+\.(?:m3u8|mp4)[^"']*)["']/i) ||
        src.match(/(https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*)/i) ||
        src.match(/(https?:\/\/[^"'\\\s]+\.mp4[^"'\\\s]*)/i);

    if (fileMatch) {
        var url = fileMatch[1];
        var isHls = /\.m3u8/i.test(url);
        return JSON.stringify({
            url: url,
            isEmbed: false,
            mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
            headers: { "Referer": sourceUrl || BASE_URL + "/" }
        });
    }

    var nextIframe = src.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);
    if (nextIframe) {
        return JSON.stringify({
            url: _absUrl(nextIframe[1]),
            isEmbed: true,
            headers: { "Referer": sourceUrl || BASE_URL + "/" }
        });
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

