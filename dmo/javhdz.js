// =============================================================================
// VAAPP Plugin - JAVHDZ.TODAY
// =============================================================================

var BASE_URL = "https://javhdz.today";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhdz_today",
        "name": "Javhdz.today",
        "version": "1.0.0",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "english-sub", title: "Jav English Sub", type: "Horizontal", path: "" },
        { slug: "uncensored", title: "Uncensored", type: "Horizontal", path: "" },
        { slug: "reducing-mosaic", title: "Reducing Mosaic", type: "Horizontal", path: "" },
        { slug: "amateur", title: "Amateur", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Jav Sub", slug: "english-sub" },
        { name: "Chinese Subtitle", slug: "chinese-sub" },
        { name: "Uncensored", slug: "uncensored" },
        { name: "Reducing Mosaic", slug: "reducing-mosaic" },
        { name: "Amateur", slug: "amateur" },
        { name: "Creampie", slug: "creampie" },
        { name: "Big Tits", slug: "big-tits" },
        { name: "Beautiful Girl", slug: "beautiful-girl" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { label: "Mới nhất", value: "recent" },
            { label: "Phổ biến", value: "popular" },
            { label: "Ngày phát hành", value: "release-date" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function _normalizeUrl(url) {
    if (!url) return "";
    url = url.trim();
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("http") === 0) return url;
    if (url.charAt(0) === "/") return BASE_URL + url;
    return BASE_URL + "/" + url;
}

function _stripTags(str) {
    return (str || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10) || 1;
    var cleanSlug = (slug || "").replace(/^\/+|\/+$/g, "");

    if (!cleanSlug) {
        return page > 1 ? BASE_URL + "/page/" + page + "/" : BASE_URL + "/";
    }
    return page > 1
        ? BASE_URL + "/" + cleanSlug + "/page/" + page + "/"
        : BASE_URL + "/" + cleanSlug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10) || 1;
    var q = encodeURIComponent(keyword || "");
    return BASE_URL + "/?s=" + q + (page > 1 ? "&paged=" + page : "");
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (slug.indexOf("http") === 0) return slug;
    var cleanSlug = slug.replace(/^\/+|\/+$/g, "");
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function _extractTotalPages(html) {
    var maxPage = 1;
    var pageRegex = /(?:\/page\/(\d+)\/?|paged=(\d+)|[?&]page=(\d+))/gi;
    var m;
    while ((m = pageRegex.exec(html)) !== null) {
        var num = parseInt(m[1] || m[2] || m[3], 10);
        if (!isNaN(num) && num > maxPage && num < 10000) {
            maxPage = num;
        }
    }
    return maxPage;
}

function _extractCurrentPage(html) {
    var activeRegex = /<span[^>]*class="[^"]*current[^"]*"[^>]*>(\d+)<\/span>/i;
    var m = activeRegex.exec(html);
    return m ? (parseInt(m[1], 10) || 1) : 1;
}

function parseListResponse(html) {
    try {
        if (!html) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        var items = [];
        var seenIds = {};

        // Quét các thẻ <a> chứa link video và ảnh thumbnail bên trong
        var cardRegex = /<a[^>]*href="((?:https?:\/\/javhdz\.today)?\/[^"#?]+\/?)"[^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = cardRegex.exec(html)) !== null) {
            var rawHref = match[1];
            var innerHtml = match[2];

            // Bỏ qua các link điều hướng / danh mục / phân trang / tag
            if (/\/(category|categories|genre|genres|tag|tags|studio|studios|pornstar|pornstars|idol|idols|page|news|login|signup|dmca|privacy|terms|contact)(\/|$)/i.test(rawHref)) {
                continue;
            }

            var imgMatch = /<img[^>]*?(?:data-src|data-lazy-src|src)="([^"]+)"[^>]*>/i.exec(innerHtml);
            if (!imgMatch) continue;

            var posterUrl = _normalizeUrl(imgMatch[1]);
            if (!posterUrl || /avatar|logo|icon|banner|ads/i.test(posterUrl)) continue;

            var cleanPath = rawHref
                .replace(/^https?:\/\/[^/]+/i, "")
                .replace(/^\/+|\/+$/g, "");

            if (!cleanPath || seenIds[cleanPath]) continue;

            var titleMatch =
                /title="([^"]+)"/i.exec(match[0]) ||
                /alt="([^"]+)"/i.exec(imgMatch[0]) ||
                /<h[2-5][^>]*>([\s\S]*?)<\/h[2-5]>/i.exec(innerHtml) ||
                /<span[^>]*class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/span>/i.exec(innerHtml);

            var title = titleMatch ? _stripTags(titleMatch[1]) : cleanPath;
            if (!title || title.length < 2) continue;

            var durMatch = /(\d{1,2}:\d{2}(?::\d{2})?)/.exec(_stripTags(innerHtml));

            seenIds[cleanPath] = true;
            items.push({
                id: cleanPath,
                title: title,
                posterUrl: posterUrl,
                duration: durMatch ? durMatch[1] : ""
            });
        }

        var currentPage = _extractCurrentPage(html);
        var totalPages = Math.max(currentPage, _extractTotalPages(html));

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

function parseMovieDetail(html) {
    try {
        if (!html) {
            return JSON.stringify({ title: "", servers: [] });
        }

        var h1Match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
        var ogTitleMatch = /<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i.exec(html);
        var title = h1Match
            ? _stripTags(h1Match[1])
            : (ogTitleMatch ? _stripTags(ogTitleMatch[1]) : "Untitled");

        var posterMatch =
            /<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i.exec(html) ||
            /<video[^>]*poster="([^"]+)"/i.exec(html);
        var posterUrl = posterMatch ? _normalizeUrl(posterMatch[1]) : "";

        var descMatch =
            /<meta[^>]*name="description"[^>]*content="([^"]+)"/i.exec(html) ||
            /<div[^>]*class="[^"]*(?:desc|description|plot|synopsis|entry-content)[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(html);
        var description = descMatch ? _stripTags(descMatch[1]) : "";

        // Thu thập các server / nguồn phát (iframe, data-src, data-url, hoặc link stream)
        var episodes = [];
        var seenSources = {};

        var iframeRegex = /<(?:iframe|embed)[^>]*?(?:data-src|src)="([^"]+)"[^>]*>/gi;
        var m;
        var idx = 1;
        while ((m = iframeRegex.exec(html)) !== null) {
            var src = _normalizeUrl(m[1]);
            if (!src || /google|facebook|twitter|histats|disqus|addthis|ad|analytics/i.test(src)) continue;
            if (seenSources[src]) continue;
            seenSources[src] = true;
            episodes.push({
                id: src,
                name: "Server " + idx,
                slug: "server-" + idx
            });
            idx++;
        }

        // Nếu không tìm thấy iframe trực tiếp, truyền chính HTML/URL trang chi tiết để parseDetailResponse xử lý
        if (episodes.length === 0) {
            episodes.push({
                id: BASE_URL,
                name: "Server 1",
                slug: "server-1"
            });
        }

        var catMatches = [];
        var catRegex = /<a[^>]*href="[^"]*\/(?:genre|category|tag)\/([^"/?]+)\/?"[^>]*>([\s\S]*?)<\/a>/gi;
        while ((m = catRegex.exec(html)) !== null) {
            var cName = _stripTags(m[2]);
            if (cName && catMatches.indexOf(cName) === -1) {
                catMatches.push(cName);
            }
        }

        return JSON.stringify({
            id: title,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "Nguồn chính",
                    episodes: episodes
                }
            ],
            category: catMatches.join(", ")
        });
    } catch (e) {
        return JSON.stringify({ title: "", servers: [] });
    }
}

function parseDetailResponse(html) {
    try {
        if (!html) {
            return JSON.stringify({ url: "" });
        }

        // 1. Tìm trực tiếp link .m3u8 hoặc .mp4 trong HTML/script
        var streamMatch = /(https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:[^\s"'<>\\]*)?)/i.exec(html);
        if (streamMatch) {
            var directUrl = streamMatch[1].replace(/\\\//g, "/");
            var mime = directUrl.toLowerCase().indexOf(".m3u8") !== -1
                ? "application/x-mpegURL"
                : "video/mp4";
            return JSON.stringify({
                url: directUrl,
                mimeType: mime,
                headers: {
                    "Referer": BASE_URL + "/"
                },
                subtitles: []
            });
        }

        // 2. Nếu có iframe embed, trả về để WebView / parseEmbedResponse xử lý tiếp
        var iframeMatch = /<(?:iframe|embed)[^>]*?(?:data-src|src)="([^"]+)"[^>]*>/i.exec(html);
        if (iframeMatch) {
            var embedUrl = _normalizeUrl(iframeMatch[1]);
            return JSON.stringify({
                url: embedUrl,
                isEmbed: true,
                headers: {
                    "Referer": BASE_URL + "/"
                },
                subtitles: []
            });
        }

        return JSON.stringify({
            url: "",
            headers: {
                "Referer": BASE_URL + "/"
            },
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({ url: "" });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        if (!html) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        // Tìm link stream trong trang embed
        var streamMatch = /(https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:[^\s"'<>\\]*)?)/i.exec(html);
        if (streamMatch) {
            var videoUrl = streamMatch[1].replace(/\\\//g, "/");
            var mime = videoUrl.toLowerCase().indexOf(".m3u8") !== -1
                ? "application/x-mpegURL"
                : "video/mp4";
            return JSON.stringify({
                url: videoUrl,
                isEmbed: false,
                mimeType: mime,
                headers: {
                    "Referer": sourceUrl || (BASE_URL + "/")
                }
            });
        }

        // Nếu có thêm iframe lồng nhau
        var nextIframe = /<(?:iframe|embed)[^>]*?(?:data-src|src)="([^"]+)"[^>]*>/i.exec(html);
        if (nextIframe) {
            return JSON.stringify({
                url: _normalizeUrl(nextIframe[1]),
                isEmbed: true,
                headers: {
                    "Referer": sourceUrl || (BASE_URL + "/")
                }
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
