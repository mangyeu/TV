// =============================================================================
// 1. NHOM CONFIG & MENU (ES5 - JAVDOCK)
// =============================================================================

var JAVDOCK_BASE_URL = "https://javdock.com";

function _toJsonString(data, fallback) {
    try {
        return JSON.stringify(data);
    } catch (e) {
        return fallback || "[]";
    }
}

function getManifest() {
    return _toJsonString({
        "id": "javdock",
        "name": "JAVDock",
        "title": "JAVDock",
        "version": "1.3.0",
        "baseUrl": JAVDOCK_BASE_URL,
        "iconUrl": JAVDOCK_BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "embedtoexoplay"
    }, "{}");
}

function getPrimaryCategories() {
    return _toJsonString([
        { id: "recent", name: "Mới cập nhật", title: "Mới cập nhật", label: "Mới cập nhật", slug: "recent", path: "/recent/", url: JAVDOCK_BASE_URL + "/recent/" },
        { id: "uncensored", name: "Không Che", title: "Không Che", label: "Không Che", slug: "uncensored", path: "/uncensored/", url: JAVDOCK_BASE_URL + "/uncensored/" },
        { id: "censored", name: "Có Che", title: "Có Che", label: "Có Che", slug: "censored", path: "/censored/", url: JAVDOCK_BASE_URL + "/censored/" },
        { id: "subtitled", name: "Subtitled", title: "Subtitled", label: "Subtitled", slug: "subtitled", path: "/subtitled/", url: JAVDOCK_BASE_URL + "/subtitled/" },
        { id: "amateur", name: "Amateur", title: "Amateur", label: "Amateur", slug: "amateur", path: "/amateur/", url: JAVDOCK_BASE_URL + "/amateur/" }
    ], "[]");
}

function getHomeSections() {
    return _toJsonString([
        { id: "popular", slug: "popular", name: "Xem Nhiều", title: "Xem Nhiều", label: "Xem Nhiều", type: "Horizontal", path: "", url: JAVDOCK_BASE_URL + "/popular/" },
        { id: "uncensored", slug: "uncensored", name: "Uncensored", title: "Uncensored", label: "Uncensored", type: "Horizontal", path: "", url: JAVDOCK_BASE_URL + "/uncensored/" },
        { id: "censored", slug: "censored", name: "Censored", title: "Censored", label: "Censored", type: "Horizontal", path: "", url: JAVDOCK_BASE_URL + "/censored/" },
        { id: "subtitled", slug: "subtitled", name: "Subtitled", title: "Subtitled", label: "Subtitled", type: "Horizontal", path: "", url: JAVDOCK_BASE_URL + "/subtitled/" },
        { id: "recent", slug: "recent", name: "Video Mới Cập Nhật", title: "Video Mới Cập Nhật", label: "Video Mới Cập Nhật", type: "Grid", path: "", url: JAVDOCK_BASE_URL + "/recent/" }
    ], "[]");
}

function getFilterConfig() {
    return _toJsonString({
        sort: [
            { name: "Mới nhất", label: "Mới nhất", title: "Mới nhất", value: "recent" },
            { name: "Xem nhiều hôm nay", label: "Xem nhiều hôm nay", title: "Xem nhiều hôm nay", value: "popular/today" },
            { name: "Xem nhiều trong tuần", label: "Xem nhiều trong tuần", title: "Xem nhiều trong tuần", value: "popular/week" },
            { name: "Xem nhiều trong tháng", label: "Xem nhiều trong tháng", title: "Xem nhiều trong tháng", value: "popular/month" },
            { name: "Xem nhiều tất cả", label: "Xem nhiều tất cả", title: "Xem nhiều tất cả", value: "popular" },
            { name: "Đánh giá cao", label: "Đánh giá cao", title: "Đánh giá cao", value: "top-rated" }
        ],
        category: [
            { name: "Uncensored", label: "Uncensored", title: "Uncensored", value: "uncensored" },
            { name: "Censored", label: "Censored", title: "Censored", value: "censored" },
            { name: "Subtitled", label: "Subtitled", title: "Subtitled", value: "subtitled" },
            { name: "Amateur", label: "Amateur", title: "Amateur", value: "amateur" },
            { name: "Creampie", label: "Creampie", title: "Creampie", value: "creampie" },
            { name: "Big Tits", label: "Big Tits", title: "Big Tits", value: "big-tits" },
            { name: "Mature", label: "Mature", title: "Mature", value: "mature" },
            { name: "Hardcore", label: "Hardcore", title: "Hardcore", value: "hardcore" }
        ]
    }, '{"sort":[],"category":[]}');
}

// =============================================================================
// 2. URL GENERATION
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

        var playerMatch = sourceText.match(/(https?:\\?\/\\?\/video\.javdock\.com\\?\/p\\?\/[^\s"'<>\\]+)/i);
        if (playerMatch) {
            var pUrl = StreamExtractor.unescapeUrl(playerMatch[1]);
            if (!JavdockStreamFilter.isAdOrTrackingUrl(pUrl)) {
                return pUrl;
            }
        }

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

    xorBytes: function (text, keyStr) {
        if (!text || !keyStr) return "";
        var out = "";
        for (var i = 0; i < text.length; i++) {
            var cCode = text.charCodeAt(i);
            var kCode = keyStr.charCodeAt(i % keyStr.length);
            out += String.fromCharCode(cCode ^ kCode);
        }
        return out;
    },

    tryExtractStreamFromText: function (rawText) {
        if (!rawText) return "";

        var streams = StreamExtractor.extractDirectStreams(rawText);
        var best = StreamExtractor.pickBestStreamUrl(streams);
        if (best) return best;

        var trimmed = String(rawText).trim();
        if (trimmed.indexOf("{") === 0 || trimmed.indexOf("[") === 0) {
            try {
                var parsed = JSON.parse(trimmed);
                var jsonStreams = StreamExtractor.extractDirectStreams(JSON.stringify(parsed));
                var bestJson = StreamExtractor.pickBestStreamUrl(jsonStreams);
                if (bestJson) return bestJson;
            } catch (e) {}
        }

        return "";
    },

    decryptJwConfig: function (payload) {
        if (!payload || !payload.dataConfig) return "";

        var cipher = String(payload.dataConfig).trim();
        var fileId = payload.fileId || "";
        var xReg = payload.xReg || "";
        var candidates = [];

        var b64Plain = StreamExtractor.decodeBase64(cipher);
        if (b64Plain) {
            candidates.push(b64Plain);
            var b64Twice = StreamExtractor.decodeBase64(b64Plain);
            if (b64Twice) candidates.push(b64Twice);
        }

        var keys = [xReg, fileId, xReg + fileId, fileId + xReg];
        for (var k = 0; k < keys.length; k++) {
            if (!keys[k]) continue;
            if (b64Plain) {
                candidates.push(StreamExtractor.xorBytes(b64Plain, keys[k]));
            }
            candidates.push(StreamExtractor.xorBytes(cipher, keys[k]));
        }

        var reversedCipher = cipher.split("").reverse().join("");
        var revB64 = StreamExtractor.decodeBase64(reversedCipher);
        if (revB64) candidates.push(revB64);
        if (b64Plain) candidates.push(b64Plain.split("").reverse().join(""));

        for (var i = 0; i < candidates.length; i++) {
            var foundUrl = StreamExtractor.tryExtractStreamFromText(candidates[i]);
            if (foundUrl) {
                return foundUrl;
            }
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

        return _toJsonString({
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
        }, "null");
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
            return _toJsonString({
                url: bestDirectUrl,
                headers: StreamExtractor.defaultHeaders,
                subtitles: [],
                isEmbed: false,
                embedRegex: ""
            }, "{}");
        }

        var cleanFallback = JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl)
            ? ""
            : StreamExtractor.unescapeUrl(fallbackUrl || "");
        var resolvedUrl = StreamExtractor.extractIframeUrl(srcHtml) || cleanFallback;
        var isDirectNow = /\.(m3u8|mp4)(\?|$)/i.test(resolvedUrl);

        return _toJsonString({
            url: resolvedUrl,
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: !isDirectNow,
            embedRegex: "['\"](https?:\\/\\/[^\\s'\"]+\\.(?:m3u8|mp4)[^'\"]*)['\"]"
        }, "{}");
    } catch (e) {
        return _toJsonString({
            url: JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl) ? "" : (fallbackUrl || ""),
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: true
        }, "{}");
    }
}

function parseEmbedResponse(html, fallbackUrl) {
    try {
        var srcHtml = html || "";
        var streams = StreamExtractor.extractDirectStreams(srcHtml);
        var bestStream = StreamExtractor.pickBestStreamUrl(streams);

        if (bestStream) {
            return _toJsonString({
                url: bestStream,
                headers: StreamExtractor.defaultHeaders,
                subtitles: [],
                isEmbed: false
            }, "{}");
        }

        var jwPayload = StreamExtractor.extractJwEmbedPayload(srcHtml);
        if (jwPayload) {
            var decryptedUrl = StreamExtractor.decryptJwConfig(jwPayload);
            if (decryptedUrl) {
                return _toJsonString({
                    url: decryptedUrl,
                    headers: StreamExtractor.defaultHeaders,
                    subtitles: [],
                    isEmbed: false
                }, "{}");
            }
        }

        var nestedIframe = StreamExtractor.extractIframeUrl(srcHtml);
        if (nestedIframe && nestedIframe !== fallbackUrl) {
            return _toJsonString({
                url: nestedIframe,
                headers: StreamExtractor.defaultHeaders,
                subtitles: [],
                isEmbed: true
            }, "{}");
        }

        var safeFallback = JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl)
            ? ""
            : StreamExtractor.unescapeUrl(fallbackUrl || "");

        return _toJsonString({
            url: safeFallback,
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: false
        }, "{}");
    } catch (e) {
        return _toJsonString({
            url: JavdockStreamFilter.isAdOrTrackingUrl(fallbackUrl) ? "" : (fallbackUrl || ""),
            headers: StreamExtractor.defaultHeaders,
            subtitles: [],
            isEmbed: false
        }, "{}");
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

    return _toJsonString({
        items: movies,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages,
            totalItems: movies.length,
            itemsPerPage: 20
        }
    }, '{"items":[],"pagination":{"currentPage":1,"totalPages":1,"totalItems":0,"itemsPerPage":20}}');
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

    return _toJsonString(categories, "[]");
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
