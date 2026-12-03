// =============================================================================
// VAAPP Plugin: javcc.me (Tích hợp theo plugin_template.js - ES5)
// =============================================================================

var BASE_URL = "https://javcc.me";
var ICON_URL = "https://javcc.me/favicon.ico";
var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javcc_me",
        "name": "JAVCC",
        "version": "1.2.0",
        "baseUrl": BASE_URL,
        "iconUrl": ICON_URL,
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "", title: "Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "category/uncensored", title: "Không Che", type: "Horizontal", path: "" },
        { slug: "category/reducing-mosaic", title: "Giảm Che", type: "Horizontal", path: "" },
        { slug: "category/censored", title: "Có Che", type: "Horizontal", path: "" },
        { slug: "", title: "Tất Cả Video", type: "Grid", path: "" }
    ]);
}

function getPrimaryCategories() {
    var defaultHeaders = {
        "User-Agent": DEFAULT_UA,
        "Referer": BASE_URL + "/"
    };
    return JSON.stringify([
        { name: "Mới Cập Nhật", slug: "", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Giảm Che", slug: "category/reducing-mosaic", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Không Che", slug: "category/uncensored", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Có Che", slug: "category/censored", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Diễn Viên Nổi Bật", slug: "tag/featured-actress", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Phụ Nữ Trưởng Thành", slug: "tag/mature-woman", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Mẹ Kế", slug: "tag/stepmom", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới nhất", value: "" },
            { name: "Xem nhiều", value: "views" }
        ],
        category: [
            { name: "Giảm Che", value: "category/reducing-mosaic" },
            { name: "Không Che", value: "category/uncensored" },
            { name: "Có Che", value: "category/censored" },
            { name: "Diễn Viên Nổi Bật", value: "tag/featured-actress" },
            { name: "Phụ Nữ Trưởng Thành", value: "tag/mature-woman" },
            { name: "Mẹ Kế", value: "tag/stepmom" }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function normalizeUrl(url) {
    if (!url) return "";
    var s = String(url).trim();
    if (!s || s.indexOf("javascript:") === 0 || s.indexOf("data:") === 0 || s.indexOf("blob:") === 0) {
        return "";
    }
    if (s.indexOf("//") === 0) return "https:" + s;
    if (s.indexOf("http://") === 0 || s.indexOf("https://") === 0) return s;
    if (s.charAt(0) === "/") return BASE_URL + s;
    return BASE_URL + "/" + s;
}

function extractSlugFromUrl(href) {
    if (!href) return "";
    var s = String(href).trim();
    if (s.indexOf("http://") === 0 || s.indexOf("https://") === 0) {
        var hostMatch = s.match(/^https?:\/\/([^/]+)/i);
        var baseHost = BASE_URL.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
        if (hostMatch && hostMatch[1].toLowerCase() !== baseHost.toLowerCase()) {
            return "";
        }
    }
    return s
        .replace(/^https?:\/\/[^/]+/i, "")
        .replace(/\?.*$/, "")
        .replace(/#.*$/, "")
        .replace(/^\/+|\/+$/g, "");
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page, 10) || 1;
    if (page < 1) page = 1;

    var targetSlug = filters.category || slug || "";
    targetSlug = String(targetSlug).replace(/^\/+|\/+$/g, "");

    var basePath = targetSlug ? (BASE_URL + "/" + targetSlug + "/") : (BASE_URL + "/");
    var finalUrl = page > 1 ? (basePath + "page/" + page + "/") : basePath;

    if (filters.sort && filters.sort !== "") {
        var sep = finalUrl.indexOf("?") !== -1 ? "&" : "?";
        finalUrl += sep + "sort=" + encodeURIComponent(filters.sort);
    }

    return finalUrl;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page, 10) || 1;
    if (page < 1) page = 1;

    var q = encodeURIComponent(String(keyword || "").trim());
    var url = BASE_URL + "/?s=" + q;
    if (page > 1) {
        url += "&paged=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL + "/";
    var s = String(slug).trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf("//") === 0) return "https:" + s;
    if (s.charAt(0) === "/") return BASE_URL + s;
    return BASE_URL + "/" + s.replace(/^\/+|\/+$/g, "") + "/";
}

function getUrlCategories() { return BASE_URL + "/"; }
function getUrlCountries() { return BASE_URL + "/"; }
function getUrlYears() { return BASE_URL + "/"; }

// =============================================================================
// HÀM TIỆN ÍCH NỘI BỘ (Decode, Unpack, Extract Stream & Embed)
// =============================================================================

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return String(text)
            .replace(/&#(\d+);/g, function (_, dec) {
                var code = parseInt(dec, 10);
                return (!isNaN(code) && code > 0) ? String.fromCharCode(code) : "";
            })
            .replace(/&#x([0-9a-fA-F]+);/g, function (_, hex) {
                var code = parseInt(hex, 16);
                return (!isNaN(code) && code > 0) ? String.fromCharCode(code) : "";
            })
            .replace(/<[^>]*>/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/&apos;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\s+/g, " ")
            .trim();
    },

    decodeBase64: function (input) {
        if (!input) return "";
        var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
        var clean = String(input).replace(/[^A-Za-z0-9\+\/\=]/g, "");
        var output = "";
        var i = 0;

        while (i < clean.length) {
            var enc1 = chars.indexOf(clean.charAt(i++));
            var enc2 = chars.indexOf(clean.charAt(i++));
            var enc3 = chars.indexOf(clean.charAt(i++));
            var enc4 = chars.indexOf(clean.charAt(i++));
            if (enc1 < 0 || enc2 < 0) break;

            var chr1 = (enc1 << 2) | (enc2 >> 4);
            output += String.fromCharCode(chr1);

            if (enc3 >= 0 && enc3 !== 64) {
                var chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
                output += String.fromCharCode(chr2);
            }
            if (enc4 >= 0 && enc4 !== 64) {
                var chr3 = ((enc3 & 3) << 6) | enc4;
                output += String.fromCharCode(chr3);
            }
        }

        try {
            return decodeURIComponent(escape(output));
        } catch (e) {
            return output;
        }
    },

    unpackJsEval: function (code) {
        if (!code || code.indexOf("eval(") === -1) return code;
        var packedRe = /eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\(\s*(['"])([\s\S]*?)\1\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(['"])([\s\S]*?)\5\.split\((['"])(.*?)\6\)/gi;
        var match;
        var out = code;
        while ((match = packedRe.exec(code)) !== null) {
            var p = match[2];
            var a = parseInt(match[3], 10);
            var c = parseInt(match[4], 10);
            var k = match[6].split(match[8]);
            if (!a || !c || !k.length) continue;

            function toBase(num, base) {
                return (num < base ? "" : toBase(parseInt(num / base, 10), base)) +
                    ((num = num % base) > 35 ? String.fromCharCode(num + 29) : num.toString(36));
            }

            var dict = {};
            while (c--) {
                dict[toBase(c, a)] = k[c] || toBase(c, a);
            }
            out += "\n" + p.replace(/\b[\w]+\b/g, function (w) {
                return dict.hasOwnProperty(w) && dict[w] ? dict[w] : w;
            });
        }
        return out;
    },

    pickBestStream: function (list) {
        if (!list || !list.length) return "";
        var unique = [];
        var seen = {};
        for (var i = 0; i < list.length; i++) {
            var u = String(list[i] || "").trim();
            if (!u || seen[u]) continue;
            seen[u] = true;
            unique.push(u);
        }

        var rankPatterns = [
            /master\.m3u8/i,
            /1080p/i,
            /720p/i,
            /\.m3u8(?:\?|$)/i,
            /\.mp4(?:\?|$)/i
        ];

        for (var r = 0; r < rankPatterns.length; r++) {
            for (var j = 0; j < unique.length; j++) {
                if (rankPatterns[r].test(unique[j])) {
                    return unique[j];
                }
            }
        }
        return unique[0] || "";
    },

    extractStreamUrl: function (text) {
        if (!text) return "";
        var clean = PluginUtils.unpackJsEval(String(text))
            .replace(/\\\//g, "/")
            .replace(/\\u0026/g, "&")
            .replace(/\\u003d/g, "=")
            .replace(/&amp;/g, "&");

        var candidates = [];
        var reStream = /(https?:\/\/[^\s"'<>\\]+?\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?)/gi;
        var m;
        while ((m = reStream.exec(clean)) !== null) {
            candidates.push(m[1]);
        }

        var reField = /["']?(?:file|src|url|hls|video_url|stream|source|playlist)["']?\s*[:=]\s*["'](https?:\/\/[^"']+?\.(?:m3u8|mp4)[^"']*?)["']/gi;
        while ((m = reField.exec(clean)) !== null) {
            candidates.push(m[1]);
        }

        return PluginUtils.pickBestStream(candidates);
    },

    extractEmbedUrl: function (html) {
        if (!html) return "";
        var expanded = PluginUtils.unpackJsEval(html);

        var b64Re = /<script[^>]*data-rocketlazyloadscript=["']data:text\/javascript;base64,([A-Za-z0-9+\/=]+)["'][^>]*>/gi;
        var match;
        while ((match = b64Re.exec(expanded)) !== null) {
            var decoded = PluginUtils.unpackJsEval(PluginUtils.decodeBase64(match[1]));
            var varM = decoded.match(/(?:defaultUrl|embedUrl|iframeUrl|videoUrl|playerUrl|datalink|data-link)\s*[:=]\s*["']([^"']+)["']/i);
            if (varM && varM[1]) {
                var u1 = normalizeUrl(varM[1]);
                if (u1) return u1;
            }
            var ifM = decoded.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);
            if (ifM && ifM[1]) {
                var u2 = normalizeUrl(ifM[1]);
                if (u2 && u2.indexOf("about:blank") !== 0) return u2;
            }
        }

        var directVar = expanded.match(/(?:defaultUrl|embedUrl|iframeUrl|playerUrl)\s*[:=]\s*["']([^"']+)["']/i);
        if (directVar && directVar[1]) {
            var u3 = normalizeUrl(directVar[1]);
            if (u3) return u3;
        }

        var dataLink = expanded.match(/(?:datalink|data-src|data-embed|data-url)=["']([^"']+)["']/i);
        if (dataLink && dataLink[1]) {
            var u4 = normalizeUrl(dataLink[1]);
            if (u4 && u4.indexOf("about:blank") !== 0) return u4;
        }

        var iframeRe = /<iframe[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/gi;
        while ((match = iframeRe.exec(expanded)) !== null) {
            var src = normalizeUrl(match[1]);
            if (src && src.indexOf("about:blank") !== 0 && !/google-analytics|googletagmanager|facebook\.com|disqus/i.test(src)) {
                return src;
            }
        }

        return "";
    },

    isNonVideoSlug: function (slug) {
        if (!slug) return true;
        return /^(?:category|categories|tag|tags|actor|actors|studios|studio|page|wp-content|wp-admin|wp-includes|wp-json|search|dmca|privacy|terms|contact|login|register)(?:\/|$)/i.test(slug);
    },

    isMenuSlug: function (slug) {
        if (!slug) return false;
        if (/^(?:wp-content|wp-admin|wp-includes|wp-json|wp-login|feed|page|search|dmca|privacy|terms|contact|login|register|signup)(?:\/|$)/i.test(slug)) {
            return false;
        }
        return /^(?:category|categories|tag|tags|actor|actors|studios|studio|genre|genres|type|types|uncensored|censored|reducing-mosaic|jav)/i.test(slug);
    }
};

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

function parseListResponse(html) {
    try {
        var responseHtml = html || "";
        var paginationHtml = "";
        var defaultHeaders = {
            "User-Agent": DEFAULT_UA,
            "Referer": BASE_URL + "/"
        };

        if (responseHtml.trim().indexOf("{") === 0) {
            try {
                var parsedJson = JSON.parse(responseHtml);
                if (parsedJson && parsedJson.html) {
                    responseHtml = parsedJson.html;
                    if (parsedJson.pagination) paginationHtml = parsedJson.pagination;
                }
            } catch (e) {
                // Giữ nguyên HTML
            }
        }

        var items = [];
        var seen = {};
        var cardRegex = /<(?:article|div|li)[^>]*class=["'][^"']*(?:video|post|thumb|item|movie|card)[^"']*["'][^>]*>([\s\S]*?)<\/(?:article|div|li)>|<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = cardRegex.exec(responseHtml)) !== null) {
            var blockHtml = match[1] || match[3] || "";
            var href = match[2] || "";

            if (!href) {
                var aMatch = blockHtml.match(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
                if (!aMatch) continue;
                href = aMatch[1];
                if (!blockHtml) blockHtml = aMatch[2];
            }

            var slug = extractSlugFromUrl(href);
            if (!slug || PluginUtils.isNonVideoSlug(slug) || seen[slug]) continue;

            var imgMatch = blockHtml.match(/<img[^>]+(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i);
            if (!imgMatch || !imgMatch[1]) continue;

            var poster = normalizeUrl(imgMatch[1]);
            if (!poster || /^data:image/i.test(poster)) continue;

            var titleMatch = blockHtml.match(/<a[^>]+title=["']([^"']+)["']/i)
                || blockHtml.match(/<img[^>]+alt=["']([^"']+)["']/i)
                || blockHtml.match(/<(?:h1|h2|h3|h4|span|p|div)[^>]*class=["'][^"']*(?:title|name|caption|video-title)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h1|h2|h3|h4|span|p|div)>/i)
                || blockHtml.match(/<(?:h2|h3|h4)[^>]*>([\s\S]*?)<\/(?:h2|h3|h4)>/i);

            var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "";
            if (!title || title.length < 2) continue;

            seen[slug] = true;
            items.push({
                id: slug,
                title: title,
                posterUrl: poster,
                backdropUrl: poster,
                thumb: poster,
                image: poster,
                headers: defaultHeaders
            });
        }

        var totalPages = 1;
        var currentPage = 1;
        var paginationSrc = paginationHtml || responseHtml;

        var activeMatch = paginationSrc.match(/<(?:span|a|li)[^>]*class=["'][^"']*(?:current|active)[^"']*["'][^>]*>\s*(\d+)\s*<\/(?:span|a|li)>/i);
        if (activeMatch) {
            currentPage = parseInt(activeMatch[1], 10) || 1;
        }

        var pageMatches = paginationSrc.match(/(?:\/page\/|[\?&]paged=)([0-9]+)/gi);
        if (pageMatches) {
            for (var i = 0; i < pageMatches.length; i++) {
                var numMatch = pageMatches[i].match(/([0-9]+)$/);
                if (numMatch) {
                    var p = parseInt(numMatch[1], 10);
                    if (!isNaN(p) && p > totalPages && p < 5000) {
                        totalPages = p;
                    }
                }
            }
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

function parseMovieDetail(html) {
    try {
        if (!html) {
            return JSON.stringify({
                id: "",
                title: "",
                posterUrl: "",
                backdropUrl: "",
                description: "",
                servers: []
            });
        }

        var defaultHeaders = {
            "User-Agent": DEFAULT_UA,
            "Referer": BASE_URL + "/"
        };

        function getMeta(propOrName) {
            var re = new RegExp(
                '<meta[^>]+(?:itemprop|property|name)=["\']' + propOrName + '["\'][^>]+content=["\']([^"\']*)["\']',
                "i"
            );
            var m = html.match(re);
            return m ? PluginUtils.cleanText(m[1]) : "";
        }

        var title = getMeta("og:title") || getMeta("name");
        if (!title) {
            var h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
            title = h1Match ? PluginUtils.cleanText(h1Match[1]) : "";
        }

        var posterUrl = normalizeUrl(getMeta("thumbnailUrl") || getMeta("og:image")) || ICON_URL;
        var contentUrl = getMeta("contentURL") || getMeta("og:url");
        if (!contentUrl) {
            var canon = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
            if (canon) contentUrl = canon[1];
        }
        var targetUrl = normalizeUrl(contentUrl) || (BASE_URL + "/");
        var slugId = extractSlugFromUrl(targetUrl);

        var description = getMeta("description");
        if (!description) {
            var descMatch = html.match(/<div[^>]*class=["'][^"']*(?:video-description|description|entry-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
            if (descMatch) description = PluginUtils.cleanText(descMatch[1]);
        }

        var casts = [];
        var studios = [];
        var linkRe = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var lm;
        while ((lm = linkRe.exec(html)) !== null) {
            var href = lm[1];
            var label = PluginUtils.cleanText(lm[2]);
            if (!label || label.length > 80) continue;
            if (/\/(?:actor|actors)\//i.test(href) && casts.indexOf(label) === -1) {
                casts.push(label);
            } else if (/\/(?:studios|studio)\//i.test(href) && studios.indexOf(label) === -1) {
                studios.push(label);
            }
        }

        var categoriesArr = [];
        var tagsBlock = html.match(/<div[^>]*class=["'][^"']*(?:tags-list|post-tags|video-tags)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
        if (tagsBlock) {
            var tagRe = /<a[^>]*>([\s\S]*?)<\/a>/gi;
            var tm;
            while ((tm = tagRe.exec(tagsBlock[1])) !== null) {
                var catName = PluginUtils.cleanText(tm[1]);
                if (catName && categoriesArr.indexOf(catName) === -1) {
                    categoriesArr.push(catName);
                }
            }
        }

        var durationMatch = html.match(/(?:Duration|Thời lượng)[^0-9]*([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?)/i);
        var duration = durationMatch ? PluginUtils.cleanText(durationMatch[1]) : "";

        var directStream = PluginUtils.extractStreamUrl(html);
        var embedUrl = PluginUtils.extractEmbedUrl(html);
        var fallbackEpId = directStream || embedUrl || targetUrl;

        var servers = [];
        var btnRe = /<(?:a|button)[^>]*(?:datalink|data-link|data-url|data-src|data-embed)=["']([^"']+)["'][^>]*>([\s\S]*?)<\/(?:a|button)>/gi;
        var bm;
        while ((bm = btnRe.exec(html)) !== null) {
            var epId = normalizeUrl(bm[1]) || fallbackEpId;
            var valMatch = bm[2].match(/value=["']([^"']+)["']/i);
            var svName = valMatch ? PluginUtils.cleanText(valMatch[1]) : (PluginUtils.cleanText(bm[2]) || ("Server " + (servers.length + 1)));

            servers.push({
                name: svName,
                episodes: [
                    { id: epId, name: "Full", slug: "full-" + (servers.length + 1) }
                ]
            });
        }

        if (servers.length === 0) {
            servers.push({
                name: "Default",
                episodes: [
                    { id: fallbackEpId, name: "Full", slug: "full" }
                ]
            });
        }

        return JSON.stringify({
            id: slugId,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            thumb: posterUrl,
            image: posterUrl,
            headers: defaultHeaders,
            description: description,
            servers: servers,
            quality: "HD",
            year: 2026,
            rating: 0,
            status: "Full",
            duration: duration,
            casts: casts.join(", "),
            director: studios.join(", "),
            category: categoriesArr.join(", ")
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var headers = {
            "User-Agent": DEFAULT_UA,
            "Referer": BASE_URL + "/"
        };

        var directStream = PluginUtils.extractStreamUrl(html);
        if (directStream) {
            var isHls = directStream.indexOf(".m3u8") !== -1;
            return JSON.stringify({
                url: directStream,
                headers: headers,
                subtitles: [],
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
            });
        }

        var embedUrl = PluginUtils.extractEmbedUrl(html);
        if (embedUrl) {
            return JSON.stringify({
                url: embedUrl,
                headers: headers,
                subtitles: [],
                isEmbed: true
            });
        }

        return JSON.stringify({ url: "", headers: headers, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", headers: {}, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var ref = (sourceUrl && /^https?:\/\//i.test(sourceUrl)) ? sourceUrl : (BASE_URL + "/");
        var headers = {
            "User-Agent": DEFAULT_UA,
            "Referer": ref
        };

        if (html) {
            var streamUrl = PluginUtils.extractStreamUrl(html);
            if (streamUrl) {
                var isHls = streamUrl.indexOf(".m3u8") !== -1;
                return JSON.stringify({
                    url: streamUrl,
                    headers: headers,
                    subtitles: [],
                    isEmbed: false,
                    mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
                });
            }

            var nextIframe = html.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);
            if (nextIframe && nextIframe[1]) {
                var nextUrl = normalizeUrl(nextIframe[1]);
                if (nextUrl && nextUrl.indexOf("about:blank") !== 0) {
                    return JSON.stringify({
                        url: nextUrl,
                        headers: headers,
                        subtitles: [],
                        isEmbed: true
                    });
                }
            }
        }

        if (sourceUrl && /^https?:\/\//i.test(sourceUrl)) {
            return JSON.stringify({
                url: sourceUrl,
                headers: headers,
                subtitles: [],
                isEmbed: true
            });
        }

        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) {
    var defaultHeaders = {
        "User-Agent": DEFAULT_UA,
        "Referer": BASE_URL + "/"
    };

    var fallback = [
        { name: "Giảm Che", slug: "category/reducing-mosaic", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Không Che", slug: "category/uncensored", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Có Che", slug: "category/censored", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Diễn Viên Nổi Bật", slug: "tag/featured-actress", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Phụ Nữ Trưởng Thành", slug: "tag/mature-woman", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders },
        { name: "Mẹ Kế", slug: "tag/stepmom", posterUrl: ICON_URL, thumb: ICON_URL, image: ICON_URL, headers: defaultHeaders }
    ];

    if (!html) return JSON.stringify(fallback);

    var navBlocks = [];
    var navRe = /<(?:nav|header|ul|div)[^>]*(?:class|id)=["'][^"']*(?:menu|nav|header|categories|cat-list|tag-cloud)[^"']*["'][^>]*>([\s\S]*?)<\/(?:nav|header|ul|div)>/gi;
    var nb;
    while ((nb = navRe.exec(html)) !== null) {
        if (nb[1] && nb[1].length > 10 && nb[1].length < 250000) {
            navBlocks.push(nb[1]);
        }
    }
    var scanHtml = navBlocks.length > 0 ? navBlocks.join("\n") : html;

    var parsed = [];
    var seen = {};
    var linkRe = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var m;

    while ((m = linkRe.exec(scanHtml)) !== null) {
        var slug = extractSlugFromUrl(m[1]);
        if (!slug || !PluginUtils.isMenuSlug(slug)) continue;

        var name = PluginUtils.cleanText(m[2]);
        if (!name || name.length < 2 || name.length > 40) continue;

        var key = slug.toLowerCase();
        if (seen[key]) continue;
        seen[key] = true;

        var imgMatch = m[2].match(/<img[^>]+(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i);
        var poster = (imgMatch && imgMatch[1]) ? normalizeUrl(imgMatch[1]) : ICON_URL;
        if (!poster || /^data:image/i.test(poster)) {
            poster = ICON_URL;
        }

        parsed.push({
            name: name,
            slug: slug,
            posterUrl: poster,
            thumb: poster,
            image: poster,
            headers: defaultHeaders
        });
    }

    if (parsed.length === 0) {
        return JSON.stringify(fallback);
    }

    var merged = [];
    var added = {};
    for (var i = 0; i < fallback.length; i++) {
        merged.push(fallback[i]);
        added[fallback[i].slug.toLowerCase()] = true;
    }
    for (var j = 0; j < parsed.length; j++) {
        var sKey = parsed[j].slug.toLowerCase();
        if (!added[sKey]) {
            added[sKey] = true;
            merged.push(parsed[j]);
        }
    }

    return JSON.stringify(merged.slice(0, 30));
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
