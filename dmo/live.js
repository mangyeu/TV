// =============================================================================
// 1. CONFIG & MENU (ES5 SAFE FOR QUICKJS)
// =============================================================================

var JAVDOCK_BASE_URL = "https://javdock.com";

function _safeJson(val, fallbackStr) {
    try {
        return JSON.stringify(val);
    } catch (e) {
        return fallbackStr;
    }
}
function getPrimaryCategories() {
    var items = [
        { id: "recent", name: "Mới cập nhật", title: "Mới cập nhật", slug: "recent", path: "/recent/", url: "https://javdock.com/recent/" },
        { id: "uncensored", name: "Không Che", title: "Không Che", slug: "uncensored", path: "/uncensored/", url: "https://javdock.com/uncensored/" },
        { id: "censored", name: "Có Che", title: "Có Che", slug: "censored", path: "/censored/", url: "https://javdock.com/censored/" },
        { id: "subtitled", name: "Subtitled", title: "Subtitled", slug: "subtitled", path: "/subtitled/", url: "https://javdock.com/subtitled/" },
        { id: "amateur", name: "Amateur", title: "Amateur", slug: "amateur", path: "/amateur/", url: "https://javdock.com/amateur/" }
    ];
    return JSON.stringify(items);
}

function getHomeSections() {
    var sections = [
        { id: "popular", slug: "popular", name: "Xem Nhiều", title: "Xem Nhiều", type: "Horizontal", path: "", url: "https://javdock.com/popular/" },
        { id: "uncensored", slug: "uncensored", name: "Uncensored", title: "Uncensored", type: "Horizontal", path: "", url: "https://javdock.com/uncensored/" },
        { id: "censored", slug: "censored", name: "Censored", title: "Censored", type: "Horizontal", path: "", url: "https://javdock.com/censored/" },
        { id: "subtitled", slug: "subtitled", name: "Subtitled", title: "Subtitled", type: "Horizontal", path: "", url: "https://javdock.com/subtitled/" },
        { id: "recent", slug: "recent", name: "Video Mới Cập Nhật", title: "Video Mới Cập Nhật", type: "Grid", path: "", url: "https://javdock.com/recent/" }
    ];
    return JSON.stringify(sections);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới nhất", label: "Mới nhất", value: "recent" },
            { name: "Xem nhiều hôm nay", label: "Xem nhiều hôm nay", value: "popular/today" },
            { name: "Xem nhiều trong tuần", label: "Xem nhiều trong tuần", value: "popular/week" },
            { name: "Xem nhiều trong tháng", label: "Xem nhiều trong tháng", value: "popular/month" },
            { name: "Xem nhiều tất cả", label: "Xem nhiều tất cả", value: "popular" },
            { name: "Đánh giá cao", label: "Đánh giá cao", value: "top-rated" }
        ],
        category: [
            { name: "Uncensored", label: "Uncensored", value: "uncensored" },
            { name: "Censored", label: "Censored", value: "censored" },
            { name: "Subtitled", label: "Subtitled", value: "subtitled" },
            { name: "Amateur", label: "Amateur", value: "amateur" },
            { name: "Creampie", label: "Creampie", value: "creampie" },
            { name: "Big Tits", label: "Big Tits", value: "big-tits" },
            { name: "Mature", label: "Mature", value: "mature" },
            { name: "Hardcore", label: "Hardcore", value: "hardcore" }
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
    if (page > 1) {
        return JAVDOCK_BASE_URL + "/page/" + page + "/?s=" + encodeURIComponent(keyword || "");
    }
    return JAVDOCK_BASE_URL + "/?s=" + encodeURIComponent(keyword || "");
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

var JavdockStreamFilter = {
    isAdOrTrackingUrl: function (url) {
        if (!url) return true;
        var u = String(url).toLowerCase();
        var adPatterns = [
            "/in/comeback",
            "/in/track",
            "campaign_type=",
            "pop_type=",
            "auction_time=",
            "verify_hash=",
            "spot_id=",
            "site_id=",
            "is_native=",
            "tag_id=",
            "adblock=",
            "screen_resolution=",
            "admanager.js"
        ];
        for (var i = 0; i < adPatterns.length; i++) {
            if (u.indexOf(adPatterns[i]) !== -1) {
                return true;
            }
        }
        return false;
    },

    extractRealPlayerOrStreamUrl: function (sourceText) {
        if (!sourceText) return "";

        // 1. Uu tien link stream truc tiep (.m3u8 / .mp4) khong phai link quang cao
        var streamMatches = sourceText.match(/(https?:\\?\/\\?\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:[^\s"'<>\\]*)?)/gi);
        if (streamMatches) {
            var validStreams = [];
            for (var i = 0; i < streamMatches.length; i++) {
                var cleanStream = StreamExtractor.unescapeUrl(streamMatches[i]);
                if (!JavdockStreamFilter.isAdOrTrackingUrl(cleanStream)) {
                    validStreams.push(cleanStream);
                }
            }
            var best = StreamExtractor.pickBestStreamUrl(validStreams);
            if (best) return best;
        }

        // 2. Neu chua co stream truc tiep, bat link video.javdock.com/p/...
        var playerMatch = sourceText.match(/(https?:\\?\/\\?\/video\.javdock\.com\\?\/p\\?\/[^\s"'<>\\]+)/i);
        if (playerMatch) {
            var pUrl = StreamExtractor.unescapeUrl(playerMatch[1]);
            if (!JavdockStreamFilter.isAdOrTrackingUrl(pUrl)) {
                return pUrl;
            }
        }

        // 3. Fallback: lay tham so page= hoac referrer= tro den video.javdock.com
        var encodedPageMatch = sourceText.match(/[?&](?:page|referrer)=([^&"'\s]+)/i);
        if (encodedPageMatch && encodedPageMatch[1]) {
            try {
                var decodedOnce = decodeURIComponent(encodedPageMatch[1]);
                var decodedTwice = decodeURIComponent(decodedOnce);
                var target = decodedTwice.indexOf("http") === 0 ? decodedTwice : decodedOnce;
                if (target.indexOf("video.javdock.com") !== -1 && !JavdockStreamFilter.isAdOrTrackingUrl(target)) {
                    return target;
                }
            } catch (e) {}
        }

        return "";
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
            if (
                u &&
                u.indexOf("http") === 0 &&
                !JavdockStreamFilter.isAdOrTrackingUrl(u) &&
                unique.indexOf(u) === -1
            ) {
                unique.push(u);
            }
        }
        if (unique.length === 0) return "";

        // Uu tien master.m3u8 -> 1080p -> 720p -> m3u8 bat ky -> mp4 bat ky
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

        var streamRegex = /(https?:\\?\/\\?\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:[^\s"'<>\\]*)?)/gi;
        var match;
        while ((match = streamRegex.exec(sourceText)) !== null) {
            var u1 = StreamExtractor.unescapeUrl(match[1]);
            if (!JavdockStreamFilter.isAdOrTrackingUrl(u1)) {
                found.push(u1);
            }
        }

        var attrRegex = /(?:file|src|url)\s*[:=]\s*["'](https?:[^"']+\.(?:m3u8|mp4)[^"']*)["']/gi;
        while ((match = attrRegex.exec(sourceText)) !== null) {
            var u2 = StreamExtractor.unescapeUrl(match[1]);
            if (!JavdockStreamFilter.isAdOrTrackingUrl(u2)) {
                found.push(u2);
            }
        }

        return found;
    },

    extractTsPlayerData: function (html) {
        if (!html) return null;

        var wrapperMatch = html.match(/<[^>]*\bdata-ts-live=["']([^"']+)["'][^>]*>/i);
        if (!wrapperMatch) return null;

        var tag = wrapperMatch[0];
        var tsLive = wrapperMatch[1] || "";
        var idMatch = tag.match(/\bdata-ts-id=["']([^"']+)["']/i);
        var verMatch = tag.match(/\bdata-ts-ver=["']([^"']+)["']/i);

        return {
            tsLive: StreamExtractor.unescapeUrl(tsLive),
            tsId: idMatch ? idMatch[1] : "",
            tsVer: verMatch ? verMatch[1] : ""
        };
    },

    extractJwEmbedPayload: function (html) {
        if (!html) return null;

        var cfgMatch = html.match(/<div[^>]*id=["']jwplayer["'][^>]*\bdata-config=["']([^"']+)["'][^>]*>/i);
        if (!cfgMatch) return null;

        var fileIdMatch = html.match(/<meta[^>]*name=["']file_id["'][^>]*\bcontent=["']([^"']*)["'][^>]*>/i);
        var xRegMatch = html.match(/<meta[^>]*name=["']x_reg["'][^>]*\bcontent=["']([^"']*)["'][^>]*>/i);
        var mainJsMatch = html.match(/<script[^>]*\bsrc=["']([^"']*main\.js[^"']*)["'][^>]*>/i);

        var rawXReg = xRegMatch ? xRegMatch[1] : "";
        var decodedXReg = rawXReg ? StreamExtractor.decodeBase64(rawXReg) : "";

        return {
            dataConfig: cfgMatch[1],
            fileId: fileIdMatch ? fileIdMatch[1] : "",
            xRegRaw: rawXReg,
            xReg: decodedXReg || rawXReg,
            mainJsSrc: mainJsMatch ? StreamExtractor.unescapeUrl(mainJsMatch[1]) : "/main.js?ver=0.17.0"
        };
    },

    decryptJwConfig: function (payload) {
        // Gan logic giai ma tu /main.js?ver=0.17.0 vao day khi co.
        if (!payload || !payload.dataConfig) return "";
        var decoded = StreamExtractor.decodeBase64(payload.dataConfig);
        if (decoded) {
            var streams = StreamExtractor.extractDirectStreams(decoded);
            var best = StreamExtractor.pickBestStreamUrl(streams);
            if (best) return best;
        }
        return "";
    },

    extractIframeUrl: function (html) {
        if (!html) return "";

        var realFromFilter = JavdockStreamFilter.extractRealPlayerOrStreamUrl(html);
        if (realFromFilter && !/\.(m3u8|mp4)(\?|$)/i.test(realFromFilter)) {
            return realFromFilter;
        }

        var playerBlockMatch = html.match(/<(?:div|section)[^>]*class=["'][^"']*(?:player|video-frame|embed-responsive|entry-content|video-player-area)[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|section)>/i);
        var searchScope = playerBlockMatch ? playerBlockMatch[1] : html;

        var iframeMatch = searchScope.match(/<iframe[^>]*\b(?:src|data-src)=["']([^"']+)["'][^>]*>/i)
            || html.match(/<iframe[^>]*\b(?:src|data-src)=["']([^"']+)["'][^>]*>/i);
        if (iframeMatch && iframeMatch[1]) {
            var iframeUrl = StreamExtractor.unescapeUrl(iframeMatch[1]);
            if (iframeUrl.indexOf("//") === 0) iframeUrl = "https:" + iframeUrl;
            if (!JavdockStreamFilter.isAdOrTrackingUrl(iframeUrl)) {
                return iframeUrl;
            }
        }

        var embedLinkMatch = html.match(/(?:data-embed|data-src|data-url)=["']([^"']+)["']/i);
        if (embedLinkMatch && embedLinkMatch[1]) {
            var rawEmbed = embedLinkMatch[1];
            var candidate = rawEmbed;
            if (rawEmbed.indexOf("http") !== 0) {
                var b64 = StreamExtractor.decodeBase64(rawEmbed);
                if (b64 && b64.indexOf("http") === 0) candidate = b64;
            }
            candidate = StreamExtractor.unescapeUrl(candidate);
            if (candidate && !JavdockStreamFilter.isAdOrTrackingUrl(candidate)) {
                return candidate;
            }
        }

        return "";
    },

    extractServers: function (html) {
        var servers = [];

        // 1. Nut chon server co data-embed / data-url
        var btnRegex = /<(?:button|a|li)[^>]*\b(?:data-embed|data-url)=["']([^"']+)["'][^>]*>([\s\S]*?)<\/(?:button|a|li)>/gi;
        var btnMatch;
        while ((btnMatch = btnRegex.exec(html)) !== null) {
            var rawVal = btnMatch[1];
            var serverLabel = PluginUtils.cleanText(btnMatch[2]) || "Server";
            var candidate = rawVal;
            if (rawVal.indexOf("http") !== 0) {
                var b64 = StreamExtractor.decodeBase64(rawVal);
                if (b64 && b64.indexOf("http") === 0) candidate = b64;
            }
            candidate = StreamExtractor.unescapeUrl(candidate);
            if (candidate && candidate.indexOf("http") === 0 && !JavdockStreamFilter.isAdOrTrackingUrl(candidate)) {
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

        // 3. Iframe hoac video.javdock.com/p/...
        if (servers.length === 0) {
            var iframeUrl = StreamExtractor.extractIframeUrl(html);
            if (iframeUrl) {
                servers.push({
                    name: "Embed Server",
                    episodes: [{
                        id: iframeUrl,
                        name: "Full",
                        slug: "full"
                    }]
                });
            }
        }

        // 4. Fallback payload data-ts-live (#player-wrapper)
        if (servers.length === 0) {
            var tsData = StreamExtractor.extractTsPlayerData(html);
            if (tsData && tsData.tsLive) {
                servers.push({
                    name: "TS Player",
                    episodes: [{
                        id: "ts://player?live=" + encodeURIComponent(tsData.tsLive) +
                            "&id=" + encodeURIComponent(tsData.tsId) +
                            "&ver=" + encodeURIComponent(tsData.tsVer),
                        name: "Full",
                        slug: "full"
                    }]
                });
            }
        }

        if (servers.length === 0) {
            servers.push({
                name: "Unknown",
                episodes: [{
                    id: "",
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
        var tsData = StreamExtractor.extractTsPlayerData(srcHtml);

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
            id: tsData ? tsData.tsId : "",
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

        var cleanFallback = JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl)
            ? ""
            : StreamExtractor.unescapeUrl(fallbackUrl || "");
        var resolvedUrl = StreamExtractor.extractIframeUrl(srcHtml) || cleanFallback;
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
            url: JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl) ? "" : (fallbackUrl || ""),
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

        var jwPayload = StreamExtractor.extractJwEmbedPayload(srcHtml);
        if (jwPayload) {
            var decryptedUrl = StreamExtractor.decryptJwConfig(jwPayload);
            if (decryptedUrl) {
                return JSON.stringify({
                    url: decryptedUrl,
                    headers: StreamExtractor.defaultHeaders,
                    subtitles: [],
                    isEmbed: false
                });
            }
        }

        var nestedIframe = StreamExtractor.extractIframeUrl(srcHtml);
        if (nestedIframe && nestedIframe !== fallbackUrl) {
            return JSON.stringify({
                url: nestedIframe,
                headers: StreamExtractor.defaultHeaders,
                subtitles: [],
                isEmbed: true
            });
        }

        var safeFallback = JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl)
            ? ""
            : StreamExtractor.unescapeUrl(fallbackUrl || "");

        return JSON.stringify({
            url: safeFallback,
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: false
        });
    } catch (e) {
        return JSON.stringify({
            url: JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl) ? "" : (fallbackUrl || ""),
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
