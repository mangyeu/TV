// =============================================================================
// 1. NHOM CONFIG & METADATA
// =============================================================================

var BASE_URL = "https://javhdz.today";
var DEFAULT_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.4370.61";
var DEFAULT_SEC_CH_UA = "\"Chromium\";v=\"158\", \"Not.A/Brand\";v=\"24\", \"Microsoft Edge\";v=\"158\"";

function getManifest() {
    return JSON.stringify({
        "id": "javhd",
        "name": "JavHD",
        "version": "1.3.0",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "embedtoexoplay"
    });
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Mới cập nhật', slug: 'recent' },
        { name: 'Không Che', slug: 'uncensored-jav' },
        { name: 'Khử Che', slug: 'reducing-mosaic' },
        { name: 'Vietsub', slug: 'jav-sub' },
        { name: 'Nghiệp Dư', slug: 'amateur' }
    ]);
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'popular/today', title: 'Xem Nhiều Hôm Nay', type: 'Horizontal', path: '' },
        { slug: 'uncensored-jav', title: 'Jav Uncensored', type: 'Horizontal', path: '' },
        { slug: 'reducing-mosaic', title: 'Reducing Mosaic', type: 'Horizontal', path: '' },
        { slug: 'jav-sub', title: 'Jav Sub', type: 'Horizontal', path: '' },
        { slug: 'recent', title: 'Video Mới Cập Nhật', type: 'Grid', path: '' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới nhất', value: 'recent' },
            { name: 'Xem nhiều hôm nay', value: 'popular/today' },
            { name: 'Xem nhiều trong tuần', value: 'popular/week' },
            { name: 'Xem nhiều trong tháng', value: 'popular/month' },
            { name: 'Xem nhiều tất cả', value: 'popular/year' },
            { name: 'Nhiều lượt thích', value: 'rated/year' }
        ],
        category: [
            { name: "Uncensored Jav", value: "uncensored-jav" },
            { name: "Reducing Mosaic", value: "reducing-mosaic" },
            { name: "Jav Sub", value: "jav-sub" },
            { name: "Chinese Sub", value: "chinese-subtitle" },
            { name: "Creampie", value: "creampie" },
            { name: "Big Tits", value: "big-tits" },
            { name: "Amateur", value: "amateur" },
            { name: "Married Woman", value: "married-woman" },
            { name: "Beautiful Girl", value: "beautiful-girl" },
            { name: "Mature Woman", value: "mature-woman" },
            { name: "Cuckold", value: "cuckold" },
            { name: "Squirting", value: "squirting" },
            { name: "Nasty", value: "nasty" },
            { name: "Hardcore", value: "hardcore" }
        ]
    });
}

// =============================================================================
// 2. URL GENERATION (QUICKJS -> REPOSITORY FETCH)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page, 10) || 1;
    var sortVal = String(filters.sort || "").replace(/^\/+|\/+$/g, "");
    var cleanSlug = String(slug || "recent").replace(/^\/+|\/+$/g, "");
    var cleanCat = String(filters.category || "").replace(/^\/+|\/+$/g, "");

    var targetSlug = cleanCat || cleanSlug || "recent";
    var isBrowse = false;
    var browsePrefixes = ['recent', 'popular', 'rated', 'discussed', 'downloaded', 'longest', 'watched'];
    for (var i = 0; i < browsePrefixes.length; i++) {
        if (targetSlug.indexOf(browsePrefixes[i]) === 0) {
            isBrowse = true;
            break;
        }
    }

    var finalUrl = "";
    if (cleanSlug.indexOf("http://") === 0 || cleanSlug.indexOf("https://") === 0) {
        finalUrl = cleanSlug.replace(/\/+$/, "") + "/";
    } else if (cleanCat) {
        var catSortPath = (sortVal && sortVal !== 'recent' && isBrowse) ? (sortVal + "/") : "";
        finalUrl = BASE_URL + "/" + cleanCat + "/" + catSortPath;
    } else if (!cleanSlug || cleanSlug === 'recent') {
        var recentSortPath = (sortVal && sortVal !== 'recent') ? (sortVal + "/") : "recent/";
        finalUrl = BASE_URL + "/" + recentSortPath;
    } else {
        var slugSortPath = (sortVal && sortVal !== 'recent' && isBrowse) ? (sortVal + "/") : "";
        finalUrl = BASE_URL + "/" + cleanSlug + "/" + slugSortPath;
    }

    var params = [];
    params.push(isBrowse ? "ajax=browse_videos" : "ajax=1");
    if (page > 1) {
        params.push("page=" + page);
    }

    var separator = (finalUrl.indexOf('?') !== -1) ? '&' : '?';
    return finalUrl + separator + params.join('&');
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page, 10) || 1;
    var url = BASE_URL + "/search/video/?s=" + encodeURIComponent(keyword || "") + "&ajax=1";
    if (page > 1) {
        url += "&page=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    var s = String(slug || "").trim();
    if (!s) return BASE_URL + "/";
    if (s.indexOf("http://") === 0 || s.indexOf("https://") === 0) return s;
    if (s.indexOf("/") === 0) return BASE_URL + s;
    return BASE_URL + "/" + s;
}

function getUrlCategories() { return BASE_URL + "/categories/"; }
function getUrlCountries() { return BASE_URL + "/"; }
function getUrlYears() { return BASE_URL + "/"; }

// =============================================================================
// 3. TIEN ICH & STREAM EXTRACTION (ES5)
// =============================================================================

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return String(text)
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\s+/g, " ")
            .trim();
    },

    getAttr: function (tagHtml, attrName) {
        if (!tagHtml || !attrName) return "";
        var regex = new RegExp("\\b" + attrName + "\\s*=\\s*([\"'])([\\s\\S]*?)\\1", "i");
        var m = String(tagHtml).match(regex);
        return m ? m[2] : "";
    }
};

var StreamExtractor = {
    defaultHeaders: {
        "User-Agent": DEFAULT_UA,
        "sec-ch-ua": DEFAULT_SEC_CH_UA,
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": "\"Linux\"",
        "Accept": "*/*",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        "Referer": BASE_URL + "/"
    },

    decodeBase64: function (input) {
        if (!input) return "";
        if (typeof atob === "function") {
            try { return atob(input); } catch (e) {}
        }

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
            .replace(/\\u003d/gi, "=")
            .replace(/\\u002f/gi, "/")
            .trim();
    },

    resolveUrl: function (rawUrl, baseUrl) {
        var u = StreamExtractor.unescapeUrl(rawUrl || "");
        if (!u) return "";
        if (u.indexOf("http://") === 0 || u.indexOf("https://") === 0) {
            return u;
        }
        if (u.indexOf("//") === 0) {
            return "https:" + u;
        }
        var base = StreamExtractor.unescapeUrl(baseUrl || (BASE_URL + "/"));
        var rootMatch = base.match(/^(https?:\/\/[^\/]+)/i);
        var root = rootMatch ? rootMatch[1] : BASE_URL;
        if (u.charAt(0) === "/") {
            return root + u;
        }
        var dir = base.indexOf("?") !== -1 ? base.substring(0, base.indexOf("?")) : base;
        dir = dir.replace(/[^\/]*$/, "");
        return dir + u;
    },

    buildHeaders: function (refererUrl, isIframeRequest) {
        var baseRef = BASE_URL + "/";
        var ref = isIframeRequest
            ? baseRef
            : (StreamExtractor.unescapeUrl(refererUrl || "") || baseRef);

        var originMatch = ref.match(/^(https?:\/\/[^\/]+)/i);
        var origin = originMatch ? originMatch[1] : BASE_URL;

        var headers = {
            "User-Agent": DEFAULT_UA,
            "sec-ch-ua": DEFAULT_SEC_CH_UA,
            "sec-ch-ua-mobile": "?0",
            "sec-ch-ua-platform": "\"Linux\"",
            "Accept": isIframeRequest
                ? "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7"
                : "*/*",
            "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
            "Referer": ref
        };

        if (isIframeRequest) {
            headers["Upgrade-Insecure-Requests"] = "1";
            headers["Sec-Fetch-Site"] = "cross-site";
            headers["Sec-Fetch-Mode"] = "navigate";
            headers["Sec-Fetch-Dest"] = "iframe";
        } else if (origin) {
            headers["Origin"] = origin;
        }

        return headers;
    },

    isDirectStreamUrl: function (url) {
        if (!url) return false;
        var clean = String(url).trim();
        if (/\/trailers\//i.test(clean)) return false;
        return /\.(m3u8|mp4)(\?|$|#)/i.test(clean);
    },

    pickBestStreamUrl: function (candidates) {
        if (!candidates || candidates.length === 0) return "";

        var unique = [];
        for (var i = 0; i < candidates.length; i++) {
            var u = StreamExtractor.unescapeUrl(candidates[i]);
            if (!u || /\/trailers\//i.test(u)) continue;
            if ((u.indexOf("http://") === 0 || u.indexOf("https://") === 0) && unique.indexOf(u) === -1) {
                unique.push(u);
            }
        }
        if (unique.length === 0) return "";

        var priorities = [
            /index-v1-a1\.m3u8/i,
            /master\.m3u8/i,
            /1080p.*\.(m3u8|mp4)/i,
            /720p.*\.(m3u8|mp4)/i,
            /\.m3u8(\?|$|#)/i,
            /\.mp4(\?|$|#)/i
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

    unpackDeanEdwards: function (sourceText) {
        if (!sourceText || sourceText.indexOf("eval(function(p,a,c,k,e") === -1) {
            return "";
        }
        try {
            var regex = /eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\(\s*(['"])([\s\S]*?)\1\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(['"])([\s\S]*?)\5\.split\(['"]\|['"]\)/g;
            var unpackedAll = "";
            var match;

            while ((match = regex.exec(sourceText)) !== null) {
                var p = match[2].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
                var a = parseInt(match[3], 10) || 36;
                var c = parseInt(match[4], 10) || 0;
                var k = match[6].split("|");

                var baseChars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
                var toBase = function (num, radix) {
                    if (num === 0) return "0";
                    var sign = num < 0 ? "-" : "";
                    var n = Math.abs(num);
                    var out = "";
                    while (n > 0) {
                        out = baseChars.charAt(n % radix) + out;
                        n = Math.floor(n / radix);
                    }
                    return sign + out;
                };

                var dict = {};
                while (c--) {
                    var key = toBase(c, a);
                    dict[key] = k[c] ? k[c] : key;
                }

                var decoded = p.replace(/\b([0-9a-zA-Z]+)\b/g, function (token) {
                    return dict.hasOwnProperty(token) ? dict[token] : token;
                });
                unpackedAll += "\n" + decoded;
            }

            return unpackedAll;
        } catch (e) {
            return "";
        }
    },

    extractPlayerSources: function (sourceText, baseUrl) {
        if (!sourceText) return [];
        var candidates = [];
        var m;

        var streamRegex = /(https?:\\?\/\\?\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:[^\s"'<>\\]*)?)/gi;
        while ((m = streamRegex.exec(sourceText)) !== null) {
            if (!/\/trailers\//i.test(m[1])) {
                candidates.push(StreamExtractor.resolveUrl(m[1], baseUrl));
            }
        }

        var mycloudzRegex = /(?:https?:\\?\/\\?\/mycloudz\.cc)?\\?\/stream\\?\/[^\s"'<>\\]+\.m3u8(?:[^\s"'<>\\]*)?/gi;
        while ((m = mycloudzRegex.exec(sourceText)) !== null) {
            candidates.push(StreamExtractor.resolveUrl(m[0], baseUrl));
        }

        var propRegex = /(?:src|file|source|hls|mp4|url)\s*[:=]\s*["']([^"']+\.(?:m3u8|mp4)[^"']*)["']/gi;
        while ((m = propRegex.exec(sourceText)) !== null) {
            if (!/\/trailers\//i.test(m[1])) {
                candidates.push(StreamExtractor.resolveUrl(m[1], baseUrl));
            }
        }

        var relRegex = /["']((?:\/|\.\.\/|\/\/)[^\s"'<>]+\.(?:m3u8|mp4)(?:[^\s"'<>]*)?)["']/gi;
        while ((m = relRegex.exec(sourceText)) !== null) {
            if (!/\/trailers\//i.test(m[1])) {
                candidates.push(StreamExtractor.resolveUrl(m[1], baseUrl));
            }
        }

        return candidates;
    },

    extractAllStreams: function (html, baseUrl) {
        if (!html) return [];
        var all = StreamExtractor.extractPlayerSources(html, baseUrl);

        var unpacked = StreamExtractor.unpackDeanEdwards(html);
        if (unpacked) {
            var unpackedStreams = StreamExtractor.extractPlayerSources(unpacked, baseUrl);
            for (var i = 0; i < unpackedStreams.length; i++) {
                all.push(unpackedStreams[i]);
            }
        }

        return all;
    },

    extractIframeUrl: function (html, baseUrl) {
        if (!html) return "";

        var mainPlayerIdx = html.indexOf('id="main-player"');
        if (mainPlayerIdx !== -1) {
            var srcIdx = html.indexOf('src="', mainPlayerIdx);
            if (srcIdx !== -1 && srcIdx - mainPlayerIdx < 500) {
                var start = srcIdx + 5;
                var end = html.indexOf('"', start);
                if (end !== -1) {
                    var mpSrc = html.substring(start, end).trim();
                    if (mpSrc) {
                        return StreamExtractor.resolveUrl(mpSrc, baseUrl);
                    }
                }
            }
        }

        var fallbackMatch = html.match(/src=["'](https?:\/\/[a-z0-9A-Z.-]+\/(?:v|e|embed)\/[^"']+)["']/i);
        if (fallbackMatch) {
            return StreamExtractor.resolveUrl(fallbackMatch[1], baseUrl);
        }

        var iframeRegex = /<iframe[^>]*\ssrc=["']([^"']+)["'][^>]*>/gi;
        var m;
        while ((m = iframeRegex.exec(html)) !== null) {
            var resolved = StreamExtractor.resolveUrl(m[1], baseUrl);
            if (resolved && resolved.indexOf("about:blank") !== 0 && resolved.indexOf("javascript:") !== 0) {
                return resolved;
            }
        }

        return "";
    },

    extractServers: function (html, baseUrl, preferredServerName) {
        var servers = [];
        var buttonRegex = /<button\b[^>]*>[\s\S]*?<\/button>|<button\b[^>]*>/gi;
        var match;

        while ((match = buttonRegex.exec(html || "")) !== null) {
            var btnHtml = match[0];
            var cls = PluginUtils.getAttr(btnHtml, "class");
            if (cls.indexOf("button_choice_server") === -1) continue;

            var serverName = PluginUtils.cleanText(PluginUtils.getAttr(btnHtml, "data-name")) || "Server";
            var playerType = PluginUtils.getAttr(btnHtml, "data-player") || "0";
            var rawEmbeds = PluginUtils.getAttr(btnHtml, "data-embeds");
            var rawEmbed = PluginUtils.getAttr(btnHtml, "data-embed");
            var urls = [];
            var i;

            if (rawEmbeds) {
                try {
                    var decodedListJson = StreamExtractor.decodeBase64(rawEmbeds);
                    var embedList = JSON.parse(decodedListJson);
                    if (embedList && embedList.length) {
                        for (i = 0; i < embedList.length; i++) {
                            var u1 = StreamExtractor.resolveUrl(embedList[i], baseUrl);
                            if (u1 && !/\/trailers\//i.test(u1) && urls.indexOf(u1) === -1) {
                                urls.push(u1);
                            }
                        }
                    }
                } catch (e) {}
            }

            if (urls.length === 0 && rawEmbed) {
                var u2 = StreamExtractor.resolveUrl(StreamExtractor.decodeBase64(rawEmbed), baseUrl);
                if (u2 && !/\/trailers\//i.test(u2)) {
                    urls.push(u2);
                }
            }

            if (urls.length > 0) {
                var episodes = [];
                for (i = 0; i < urls.length; i++) {
                    episodes.push({
                        id: urls[i],
                        name: urls.length > 1 ? ("Mirror " + (i + 1)) : "Full",
                        slug: urls.length > 1 ? ("mirror-" + (i + 1)) : "full"
                    });
                }

                servers.push({
                    name: serverName,
                    player: playerType,
                    urls: urls,
                    episodes: episodes
                });
            }
        }

        if (preferredServerName && servers.length > 1) {
            var prefIdx = -1;
            for (var pIdx = 0; pIdx < servers.length; pIdx++) {
                if (servers[pIdx].name === preferredServerName) {
                    prefIdx = pIdx;
                    break;
                }
            }
            if (prefIdx > 0) {
                var preferred = servers.splice(prefIdx, 1)[0];
                servers.unshift(preferred);
            }
        }

        if (servers.length === 0) {
            var iframeUrl = StreamExtractor.extractIframeUrl(html, baseUrl);
            if (iframeUrl && !/\/trailers\//i.test(iframeUrl)) {
                servers.push({
                    name: "Embed Server",
                    player: "0",
                    urls: [iframeUrl],
                    episodes: [{ id: iframeUrl, name: "Full", slug: "full" }]
                });
            }
        }

        return servers;
    }
};

function parseMovieDetail(html) {
    try {
        var base = BASE_URL + "/";
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
        var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "";

        var descMatch = html.match(/<p[^>]*class=["']description["'][^>]*>([\s\S]*?)<\/p>/);
        var description = descMatch ? PluginUtils.cleanText(descMatch[1]) : "";

        var servers = StreamExtractor.extractServers(html, base, null);

        var thumbMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/);
        var thumb = thumbMatch ? StreamExtractor.resolveUrl(thumbMatch[1], base) : "";

        var codeMatch = html.match(/Label:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
        var code = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "Full";

        var categoryRegex = /<a[^>]*href=["']\/([^"']+)["'][^>]*><i[^>]*class=["']fa fa-th-list["'][^>]*><\/i>([^<]+)<\/a>/g;
        var categoriesArr = [];
        var catMatch;
        while ((catMatch = categoryRegex.exec(html)) !== null) {
            categoriesArr.push(PluginUtils.cleanText(catMatch[2]));
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: thumb,
            backdropUrl: thumb,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            year: 0,
            rating: 0,
            casts: "",
            director: "",
            country: "",
            category: categoriesArr.join(", "),
            status: code
        });
    } catch (e) {
        return "null";
    }
}

function parseDetailResponse(html, fallbackUrl) {
    var cleanFallback = StreamExtractor.resolveUrl(fallbackUrl || "", BASE_URL + "/");

    try {
        if (StreamExtractor.isDirectStreamUrl(cleanFallback)) {
            return JSON.stringify({
                url: cleanFallback,
                headers: StreamExtractor.buildHeaders(cleanFallback, false),
                subtitles: [],
                isEmbed: false,
                embedRegex: ""
            });
        }

        var streams = StreamExtractor.extractAllStreams(html, cleanFallback);
        var bestDirectUrl = StreamExtractor.pickBestStreamUrl(streams);
        if (bestDirectUrl) {
            return JSON.stringify({
                url: bestDirectUrl,
                headers: StreamExtractor.buildHeaders(cleanFallback, false),
                subtitles: [],
                isEmbed: false,
                embedRegex: ""
            });
        }

        if (cleanFallback && cleanFallback.indexOf(BASE_URL + "/") !== 0) {
            return JSON.stringify({
                url: cleanFallback,
                headers: StreamExtractor.buildHeaders(cleanFallback, true),
                subtitles: [],
                isEmbed: true,
                embedRegex: "['\"](https?:\\/\\/[^\\s'\"]+\\.(?:m3u8|mp4)[^'\"]*)['\"]"
            });
        }

        var nextUrl = StreamExtractor.extractIframeUrl(html, cleanFallback) || cleanFallback;
        var isDirectNow = StreamExtractor.isDirectStreamUrl(nextUrl);

        return JSON.stringify({
            url: nextUrl,
            headers: StreamExtractor.buildHeaders(isDirectNow ? cleanFallback : nextUrl, !isDirectNow),
            subtitles: [],
            isEmbed: !isDirectNow,
            embedRegex: "['\"](https?:\\/\\/[^\\s'\"]+\\.(?:m3u8|mp4)[^'\"]*)['\"]"
        });
    } catch (e) {
        return JSON.stringify({
            url: cleanFallback,
            headers: StreamExtractor.buildHeaders(cleanFallback, true),
            subtitles: [],
            isEmbed: !StreamExtractor.isDirectStreamUrl(cleanFallback)
        });
    }
}

function parseEmbedResponse(html, fallbackUrl) {
    var cleanFallback = StreamExtractor.resolveUrl(fallbackUrl || "", BASE_URL + "/");

    try {
        var streams = StreamExtractor.extractAllStreams(html, cleanFallback);
        var bestStream = StreamExtractor.pickBestStreamUrl(streams);

        if (bestStream) {
            return JSON.stringify({
                url: bestStream,
                headers: StreamExtractor.buildHeaders(cleanFallback, false),
                subtitles: [],
                isEmbed: false
            });
        }

        var nestedIframe = StreamExtractor.extractIframeUrl(html, cleanFallback);
        if (nestedIframe && nestedIframe !== cleanFallback) {
            var nestedDirect = StreamExtractor.isDirectStreamUrl(nestedIframe);
            return JSON.stringify({
                url: nestedIframe,
                headers: StreamExtractor.buildHeaders(nestedDirect ? cleanFallback : nestedIframe, !nestedDirect),
                subtitles: [],
                isEmbed: !nestedDirect
            });
        }

        var isDirect = StreamExtractor.isDirectStreamUrl(cleanFallback);
        return JSON.stringify({
            url: cleanFallback,
            headers: StreamExtractor.buildHeaders(cleanFallback, !isDirect),
            subtitles: [],
            isEmbed: !isDirect
        });
    } catch (e) {
        return JSON.stringify({
            url: cleanFallback,
            headers: StreamExtractor.buildHeaders(cleanFallback, true),
            subtitles: [],
            isEmbed: !StreamExtractor.isDirectStreamUrl(cleanFallback)
        });
    }
}

// =============================================================================
// 4. LIST & TAXONOMY PARSERS
// =============================================================================

function parseListResponse(html) {
    var responseHtml = html || "";
    var paginationHtml = "";

    if (responseHtml.trim().indexOf('{') === 0) {
        try {
            var data = JSON.parse(responseHtml);
            if (data && data.html) {
                responseHtml = data.html;
                if (data.pagination) {
                    paginationHtml = data.pagination;
                }
            }
        } catch (e) {}
    }

    var moviesMap = {};
    var parts = responseHtml.split(/<li[^>]*id=["']video-[^"']*["'][^>]*>/);

    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];
        var fullUrl = "";
        var title = "";

        var aRegex = /<a([^>]+)>/g;
        var aMatch;
        while ((aMatch = aRegex.exec(itemHtml)) !== null) {
            var attrs = aMatch[1];
            if (attrs.indexOf('thumbnail') !== -1) {
                fullUrl = PluginUtils.getAttr(attrs, "href");
                title = PluginUtils.getAttr(attrs, "title");
                break;
            }
        }

        var slug = fullUrl.replace(/^https?:\/\/[^\/]+/i, "");
        if (slug && slug.charAt(0) === "/") slug = slug.substring(1);

        var thumb = "";
        var imgMatch = itemHtml.match(/<img([^>]+)>/);
        if (imgMatch) {
            var imgAttrs = imgMatch[1];
            var srcVal = PluginUtils.getAttr(imgAttrs, "src");
            var dataSrcVal = PluginUtils.getAttr(imgAttrs, "data-src");
            var rawThumb = dataSrcVal || srcVal;
            thumb = rawThumb ? StreamExtractor.resolveUrl(rawThumb, BASE_URL + "/") : "";
        }

        if (slug) {
            var rawTitle = PluginUtils.cleanText(title);
            var durationMatch = itemHtml.match(/<span[^>]*class=["']video-overlay badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
            var duration = durationMatch ? PluginUtils.cleanText(durationMatch[1]) : "";

            var codeMatch = itemHtml.match(/<span[^>]*class=["']video-overlay1 badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
            var code = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "";

            var labels = [];
            if (duration) labels.push(duration);
            if (code) labels.push(code);

            if (!moviesMap[slug]) {
                moviesMap[slug] = {
                    id: slug,
                    title: rawTitle || "Phim không tiêu đề",
                    posterUrl: thumb,
                    backdropUrl: thumb,
                    year: 0,
                    quality: "HD",
                    episode_current: labels.join(" | ") || "HD",
                    lang: "Vietsub"
                };
            }
        }
    }

    var movies = [];
    for (var key in moviesMap) {
        if (moviesMap.hasOwnProperty(key)) {
            movies.push(moviesMap[key]);
        }
    }

    var totalPages = 1;
    var currentPage = 1;
    var paginationSrc = paginationHtml || responseHtml;
    var pagNav = "";
    var paginationBlock = paginationSrc.match(/<ul[^>]*class="[^"]*pagination[^"]*"[^>]*>([\s\S]*?)<\/ul>/i);
    if (paginationBlock) {
        pagNav = paginationBlock[1];
    } else if (paginationHtml) {
        pagNav = paginationHtml;
    }

    if (pagNav) {
        var activeMatch = pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<a[^>]*>(\d+)<\/a>/i)
            || pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<span[^>]*>(\d+)<\/span>/i);
        if (activeMatch) {
            currentPage = parseInt(activeMatch[1], 10) || 1;
        }

        var queryPageLinks = pagNav.match(/href="[^"]*(?:[?&]|&amp;)page=(\d+)[^"]*"/gi);
        if (queryPageLinks) {
            for (var q = 0; q < queryPageLinks.length; q++) {
                var qm = queryPageLinks[q].match(/(?:[?&]|&amp;)page=(\d+)/i);
                if (qm) {
                    var qp = parseInt(qm[1], 10);
                    if (qp > totalPages) totalPages = qp;
                }
            }
        }

        var pagePathLinks = pagNav.match(/href="[^"]*\/page\/(\d+)\/?[^"]*"/gi);
        if (pagePathLinks) {
            for (var pp = 0; pp < pagePathLinks.length; pp++) {
                var ppm = pagePathLinks[pp].match(/\/page\/(\d+)\/?/i);
                if (ppm) {
                    var ppp = parseInt(ppm[1], 10);
                    if (ppp > totalPages) totalPages = ppp;
                }
            }
        }

        if (totalPages <= 1) {
            var numLinks = pagNav.match(/href="[^"]*\/(\d+)\/?(?:\?|#|"|$)/g);
            if (numLinks) {
                for (var j = 0; j < numLinks.length; j++) {
                    var pMatch = numLinks[j].match(/\/(\d+)\/?(?:\?|#|"|$)/);
                    if (pMatch) {
                        var p = parseInt(pMatch[1], 10);
                        if (p > totalPages && p < 100000) totalPages = p;
                    }
                }
            }
        }
    }

    var estimatedTotal = totalPages > 1 ? (totalPages * 20) : movies.length;

    return JSON.stringify({
        items: movies,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages || 1,
            totalItems: estimatedTotal,
            itemsPerPage: 20
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseCategoriesResponse(html) {
    var categories = [];
    var parts = html.split(/<li[^>]*id=["']category-[^"']*["'][^>]*>/);
    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];
        var linkMatch = itemHtml.match(/href=["']\/([^"']+)[\/]?["']/);
        var nameMatch = itemHtml.match(/<div[^>]*class=["']category-title["'][^>]*>([\s\S]*?)<\/div>/);

        if (linkMatch && nameMatch) {
            var slug = linkMatch[1];
            if (slug.slice(-1) === '/') slug = slug.substring(0, slug.length - 1);
            var name = PluginUtils.cleanText(nameMatch[1]);
            categories.push({
                name: name,
                slug: slug
            });
        }
    }
    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
