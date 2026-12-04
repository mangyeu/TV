// =============================================================================
// 1. NHOM CONFIG & METADATA (JAVDOCK)
// =============================================================================

var JAVDOCK_BASE_URL = "https://javdock.com";

function getManifest() {
    return JSON.stringify({
        "id": "javdock",
        "name": "JAVDock",
        "version": "1.0.0",
        "baseUrl": JAVDOCK_BASE_URL,
        "iconUrl": JAVDOCK_BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "embedtoexoplay"
    });
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Mới cập nhật", slug: "recent" },
        { name: "Không Che", slug: "uncensored" },
        { name: "Có Che", slug: "censored" },
        { name: "Vietsub / Sub", slug: "subtitled" },
        { name: "Nghiệp Dư", slug: "amateur" }
    ]);
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "popular", title: "Xem Nhiều", type: "Horizontal", path: "" },
        { slug: "uncensored", title: "Uncensored", type: "Horizontal", path: "" },
        { slug: "censored", title: "Censored", type: "Horizontal", path: "" },
        { slug: "subtitled", title: "Subtitled", type: "Horizontal", path: "" },
        { slug: "recent", title: "Video Mới Cập Nhật", type: "Grid", path: "" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới nhất", value: "recent" },
            { name: "Xem nhiều hôm nay", value: "popular/today" },
            { name: "Xem nhiều trong tuần", value: "popular/week" },
            { name: "Xem nhiều trong tháng", value: "popular/month" },
            { name: "Xem nhiều tất cả", value: "popular" },
            { name: "Đánh giá cao", value: "top-rated" }
        ],
        category: [
            { name: "Uncensored", value: "uncensored" },
            { name: "Censored", value: "censored" },
            { name: "Subtitled", value: "subtitled" },
            { name: "Amateur", value: "amateur" },
            { name: "Creampie", value: "creampie" },
            { name: "Big Tits", value: "big-tits" },
            { name: "Mature", value: "mature" },
            { name: "Hardcore", value: "hardcore" }
        ]
    });
}

// =============================================================================
// 2. URL GENERATION (QUICKJS -> REPOSITORY FETCH)
// =============================================================================

function _normalizePath(raw) {
    if (!raw) return "";
    return String(raw).replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+|\/+$/g, "");
}

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page) || 1;
    var sortSegment = (filters.sort && filters.sort !== "recent") ? (_normalizePath(filters.sort) + "/") : "";

    var targetPath = "";
    if (filters.category) {
        targetPath = _normalizePath(filters.category);
    } else if (slug && String(slug).indexOf("http") === 0) {
        var cleanFull = String(slug).replace(/\/+$/, "");
        return page > 1 ? (cleanFull + "/page/" + page + "/") : (cleanFull + "/");
    } else {
        targetPath = _normalizePath(slug || "recent");
    }

    if (!targetPath) targetPath = "recent";

    var url = JAVDOCK_BASE_URL + "/" + targetPath + "/" + sortSegment;
    url = url.replace(/([^:]\/)\/+/g, "$1");

    if (page > 1) {
        url += "page/" + page + "/";
    }
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page) || 1;
    var baseSearch = JAVDOCK_BASE_URL + "/?s=" + encodeURIComponent(keyword || "");
    if (page > 1) {
        return JAVDOCK_BASE_URL + "/page/" + page + "/?s=" + encodeURIComponent(keyword || "");
    }
    return baseSearch;
}

function getUrlDetail(slug) {
    if (!slug) return JAVDOCK_BASE_URL;
    if (String(slug).indexOf("http") === 0) return slug;
    var clean = _normalizePath(slug);
    return JAVDOCK_BASE_URL + "/" + clean + "/";
}

function getUrlCategories() { return JAVDOCK_BASE_URL + "/categories/"; }
function getUrlCountries() { return JAVDOCK_BASE_URL + "/"; }
function getUrlYears() { return JAVDOCK_BASE_URL + "/"; }

// =============================================================================
// 3. PLUGIN LOGIC LAY LUONG & STREAM EXTRACTION (ES5)
// =============================================================================

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return String(text)
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/&hellip;/g, "...")
            .replace(/\s+/g, " ")
            .trim();
    }
};

var StreamExtractor = {
    defaultHeaders: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": JAVDOCK_BASE_URL + "/"
    },

    decodeBase64: function (input) {
        if (!input) return "";
        try {
            if (typeof atob === "function") {
                return atob(input);
            }
        } catch (e) {}

        var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
        var str = String(input).replace(/[\t\n\f\r ]+/g, "");
        if (str.length % 4 === 1) return "";

        var output = "";
        var bc = 0;
        var bs = 0;
        var idx = 0;
        while (idx < str.length) {
            var buffer = chars.indexOf(str.charAt(idx++));
            if (buffer === -1) continue;
            if (buffer === 64) break;
            bs = bc % 4 ? bs * 64 + buffer : buffer;
            if (bc++ % 4) {
                output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)));
            }
        }
        return output;
    },

    unescapeUrl: function (raw) {
        if (!raw) return "";
        return String(raw)
            .replace(/\\\//g, "/")
            .replace(/&amp;/g, "&")
            .replace(/\\u0026/g, "&")
            .trim();
    },

    pickBestStreamUrl: function (candidates) {
        if (!candidates || candidates.length === 0) return "";

        var unique = [];
        for (var i = 0; i < candidates.length; i++) {
            var u = StreamExtractor.unescapeUrl(candidates[i]);
            if (u && u.indexOf("http") === 0 && unique.indexOf(u) === -1) {
                unique.push(u);
            }
        }
        if (unique.length === 0) return "";

        var priorities = [
            /master\.m3u8/i,
            /1080p.*\.(m3u8|mp4)/i,
            /720p.*\.(m3u8|mp4)/i,
            /\.m3u8(\?|$)/i,
            /\.mp4(\?|$)/i
        ];

        for (var p = 0; p < priorities.length; p++) {
            for (var k = 0; k < unique.length; k++) {
                if (priorities[p].test(unique[k])) {
                    return unique[k];
                }
            }
        }
        return unique[0];
    },

    extractDirectStreams: function (sourceText) {
        if (!sourceText) return [];
        var found = [];

        // Bat link .m3u8 / .mp4 truc tiep hoac da escape
        var streamRegex = /(https?:\\?\/\\?\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:[^\s"'<>\\]*)?)/gi;
        var match;
        while ((match = streamRegex.exec(sourceText)) !== null) {
            found.push(StreamExtractor.unescapeUrl(match[1]));
        }

        // Bat link trong thuoc tinh <source src="..."> hoac file:"..." / src:"..."
        var attrRegex = /(?:file|src|url)\s*[:=]\s*["'](https?:[^"']+\.(?:m3u8|mp4)[^"']*)["']/gi;
        while ((match = attrRegex.exec(sourceText)) !== null) {
            found.push(StreamExtractor.unescapeUrl(match[1]));
        }

        return found;
    },

    extractIframeUrl: function (html) {
        if (!html) return "";

        // Uu tien iframe nam trong vung player / video container
        var playerBlockMatch = html.match(/<(?:div|section)[^>]*class=["'][^"']*(?:player|video-frame|embed-responsive|entry-content)[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|section)>/i);
        var searchScope = playerBlockMatch ? playerBlockMatch[1] : html;

        var iframeMatch = searchScope.match(/<iframe[^>]*\b(?:src|data-src)=["']([^"']+)["'][^>]*>/i)
            || html.match(/<iframe[^>]*\b(?:src|data-src)=["']([^"']+)["'][^>]*>/i);
        if (iframeMatch && iframeMatch[1]) {
            var iframeUrl = StreamExtractor.unescapeUrl(iframeMatch[1]);
            if (iframeUrl.indexOf("//") === 0) {
                iframeUrl = "https:" + iframeUrl;
            }
            return iframeUrl;
        }

        var embedLinkMatch = html.match(/(?:data-embed|data-src|data-url)=["']([^"']+)["']/i);
        if (embedLinkMatch && embedLinkMatch[1]) {
            var rawEmbed = embedLinkMatch[1];
            var decoded = StreamExtractor.decodeBase64(rawEmbed);
            if (decoded && decoded.indexOf("http") === 0) {
                return StreamExtractor.unescapeUrl(decoded);
            }
            return StreamExtractor.unescapeUrl(rawEmbed);
        }

        return "";
    },

    extractServers: function (html) {
        var servers = [];

        // 1. Cac nut chon server co data-embed / data-url
        var btnRegex = /<(?:button|a|li)[^>]*\b(?:data-embed|data-url)=["']([^"']+)["'][^>]*>([\s\S]*?)<\/(?:button|a|li)>/gi;
        var btnMatch;
        while ((btnMatch = btnRegex.exec(html)) !== null) {
            var rawVal = btnMatch[1];
            var serverLabel = PluginUtils.cleanText(btnMatch[2]) || "Server";
            var candidate = rawVal;
            if (rawVal.indexOf("http") !== 0) {
                var b64 = StreamExtractor.decodeBase64(rawVal);
                if (b64 && b64.indexOf("http") === 0) {
                    candidate = b64;
                }
            }
            candidate = StreamExtractor.unescapeUrl(candidate);
            if (candidate && candidate.indexOf("http") === 0) {
                servers.push({
                    name: serverLabel,
                    episodes: [{
                        id: candidate,
                        name: "Full",
                        slug: "full"
                    }]
                });
            }
        }

        // 2. Link stream truc tiep trong trang chi tiet
        if (servers.length === 0) {
            var directStreams = StreamExtractor.extractDirectStreams(html);
            var bestDirect = StreamExtractor.pickBestStreamUrl(directStreams);
            if (bestDirect) {
                servers.push({
                    name: "Direct Stream",
                    episodes: [{
                        id: bestDirect,
                        name: "Full",
                        slug: "full"
                    }]
                });
            }
        }

        // 3. Fallback iframe / embed url
        if (servers.length === 0) {
            var iframeUrl = StreamExtractor.extractIframeUrl(html);
            servers.push({
                name: iframeUrl ? "Embed Server" : "Unknown",
                episodes: [{
                    id: iframeUrl,
                    name: "Full",
                    slug: "full"
                }]
            });
        }

        return servers;
    }
};

function parseMovieDetail(html) {
    try {
        var srcHtml = html || "";
        var titleMatch = srcHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
            || srcHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        var title = titleMatch ? PluginUtils.cleanText(titleMatch[1].replace(/\s*[-–|]\s*JAVDOCK.*$/i, "")) : "";

        var descMatch = srcHtml.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)
            || srcHtml.match(/<p[^>]*class=["'][^"']*description[^"']*["'][^>]*>([\s\S]*?)<\/p>/i);
        var description = descMatch ? PluginUtils.cleanText(descMatch[1]) : "";

        var thumbMatch = srcHtml.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i)
            || srcHtml.match(/<video[^>]*poster=["']([^"']+)["']/i);
        var thumb = thumbMatch ? StreamExtractor.unescapeUrl(thumbMatch[1]) : "";

        var servers = StreamExtractor.extractServers(srcHtml);

        var codeMatch = srcHtml.match(/\b([A-Z]{2,6}-\d{2,5})\b/);
        var statusCode = codeMatch ? codeMatch[1] : "Full";

        var catMatches = [];
        var catRegex = /<a[^>]*rel=["'][^"']*category[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
        var cm;
        while ((cm = catRegex.exec(srcHtml)) !== null) {
            var cName = PluginUtils.cleanText(cm[1]);
            if (cName && catMatches.indexOf(cName) === -1) {
                catMatches.push(cName);
            }
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: thumb,
            backdropUrl: thumb,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Sub",
            year: 0,
            rating: 0,
            casts: "",
            director: "",
            country: "Japan",
            category: catMatches.join(", "),
            status: statusCode
        });
    } catch (e) {
        return "null";
    }
}

function parseDetailResponse(html, fallbackUrl) {
    try {
        var srcHtml = html || "";
        var directStreams = StreamExtractor.extractDirectStreams(srcHtml);
        var bestDirectUrl = StreamExtractor.pickBestStreamUrl(directStreams);

        if (bestDirectUrl) {
            return JSON.stringify({
                url: bestDirectUrl,
                headers: StreamExtractor.defaultHeaders,
                subtitles: [],
                isEmbed: false,
                embedRegex: ""
            });
        }

        var resolvedUrl = StreamExtractor.extractIframeUrl(srcHtml) || StreamExtractor.unescapeUrl(fallbackUrl || "");
        var isDirectNow = /\.(m3u8|mp4)(\?|$)/i.test(resolvedUrl);

        return JSON.stringify({
            url: resolvedUrl,
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: !isDirectNow,
            embedRegex: "['\"](https?:\\/\\/[^\\s'\"]+\\.(?:m3u8|mp4)[^'\"]*)['\"]"
        });
    } catch (e) {
        return JSON.stringify({
            url: fallbackUrl || "",
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: true
        });
    }
}

function parseEmbedResponse(html, fallbackUrl) {
    try {
        var srcHtml = html || "";
        var streams = StreamExtractor.extractDirectStreams(srcHtml);
        var bestStream = StreamExtractor.pickBestStreamUrl(streams);

        if (bestStream) {
            return JSON.stringify({
                url: bestStream,
                headers: StreamExtractor.defaultHeaders,
                subtitles: [],
                isEmbed: false
            });
        }

        // Neu trong iframe co iframe/script chua link stream
        var nestedIframe = StreamExtractor.extractIframeUrl(srcHtml);
        if (nestedIframe && nestedIframe !== fallbackUrl) {
            return JSON.stringify({
                url: nestedIframe,
                headers: StreamExtractor.defaultHeaders,
                subtitles: [],
                isEmbed: true
            });
        }

        return JSON.stringify({
            url: StreamExtractor.unescapeUrl(fallbackUrl || ""),
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: false
        });
    } catch (e) {
        return JSON.stringify({
            url: fallbackUrl || "",
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: false
        });
    }
}

// =============================================================================
// 4. LIST & TAXONOMY PARSERS
// =============================================================================

function parseListResponse(html) {
    var responseHtml = html || "";
    var moviesMap = {};

    // Tach cac card video pho bien tren giao dien WordPress / tube
    var articleParts = responseHtml.split(/<(?:article|div|li)[^>]*(?:class=["'][^"']*(?:video|thumb|post|item)[^"']*["']|id=["'](?:post|video)-[^"']*["'])[^>]*>/i);

    for (var i = 1; i < articleParts.length; i++) {
        var cardHtml = articleParts[i];

        var hrefMatch = cardHtml.match(/<a[^>]*href=["'](https?:\/\/(?:www\.)?javdock\.com\/[^"']+|\/[^"']+)["'][^>]*>/i);
        if (!hrefMatch) continue;

        var rawHref = hrefMatch[1];
        var slug = _normalizePath(rawHref);
        if (!slug || slug.indexOf("category") === 0 || slug.indexOf("tag") === 0 || slug.indexOf("page") === 0) {
            continue;
        }

        var titleMatch = hrefMatch[0].match(/title=["']([^"']+)["']/i)
            || cardHtml.match(/<(?:h2|h3|h4|span|p)[^>]*class=["'][^"']*(?:title|video-title|entry-title)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h2|h3|h4|span|p)>/i);
        var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "";

        var imgMatch = cardHtml.match(/<img[^>]*>/i);
        var thumb = "";
        if (imgMatch) {
            var imgTag = imgMatch[0];
            var dataSrc = imgTag.match(/\b(?:data-src|data-lazy-src|data-original)=["']([^"']+)["']/i);
            var srcAttr = imgTag.match(/\bsrc=["']([^"']+)["']/i);
            thumb = (dataSrc && dataSrc[1]) ? dataSrc[1] : (srcAttr ? srcAttr[1] : "");
            thumb = StreamExtractor.unescapeUrl(thumb);
            if (thumb.indexOf("//") === 0) thumb = "https:" + thumb;
        }

        var durationMatch = cardHtml.match(/<span[^>]*class=["'][^"']*(?:duration|time|length)[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
        var duration = durationMatch ? PluginUtils.cleanText(durationMatch[1]) : "";

        var qualityMatch = cardHtml.match(/\b(1080p|720p|4k|hd)\b/i);
        var quality = qualityMatch ? qualityMatch[1].toUpperCase() : "HD";

        if (!moviesMap[slug]) {
            moviesMap[slug] = {
                id: slug,
                title: title || slug,
                posterUrl: thumb,
                backdropUrl: thumb,
                year: 0,
                quality: quality,
                episode_current: duration || quality,
                lang: "Sub"
            };
        }
    }

    var movies = [];
    for (var key in moviesMap) {
        if (moviesMap.hasOwnProperty(key)) {
            movies.push(moviesMap[key]);
        }
    }

    var currentPage = 1;
    var totalPages = 1;

    var curMatch = responseHtml.match(/<span[^>]*class=["'][^"']*current[^"']*["'][^>]*>(\d+)<\/span>/i)
        || responseHtml.match(/<li[^>]*class=["'][^"']*active[^"']*["'][^>]*>\s*(?:<a[^>]*>|<span[^>]*>)?(\d+)/i);
    if (curMatch) {
        currentPage = parseInt(curMatch[1]) || 1;
    }

    var pageLinkRegex = /(?:\/page\/(\d+)\/|[?&]page=(\d+))/gi;
    var pMatch;
    while ((pMatch = pageLinkRegex.exec(responseHtml)) !== null) {
        var num = parseInt(pMatch[1] || pMatch[2]) || 1;
        if (num > totalPages) totalPages = num;
    }
    if (currentPage > totalPages) totalPages = currentPage;

    return JSON.stringify({
        items: movies,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages,
            totalItems: movies.length,
            itemsPerPage: 20
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseCategoriesResponse(html) {
    var categories = [];
    var seen = {};
    var linkRegex = /<a[^>]*href=["'](https?:\/\/(?:www\.)?javdock\.com\/[^"']+|\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var match;

    while ((match = linkRegex.exec(html || "")) !== null) {
        var slug = _normalizePath(match[1]);
        var name = PluginUtils.cleanText(match[2]);
        if (!slug || !name || seen[slug]) continue;
        if (slug.indexOf("page/") === 0 || slug === "categories") continue;

        seen[slug] = true;
        categories.push({
            name: name,
            slug: slug
        });
    }

    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
