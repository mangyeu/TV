// =============================================================================
// VAAPP Plugin: javcc.me (Hoàn chỉnh)
// =============================================================================

var BASE_URL = "https://javcc.me";
var ICON_URL = "https://javcc.me/favicon.ico";
var DEFAULT_UA = "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javcc_me",
        "name": "JAVCC",
        "version": "1.0.8",
        "baseUrl": BASE_URL,
        "iconUrl": ICON_URL,
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embedtoexoplay"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "", title: "Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "category/uncensored", title: "Không Che", type: "Horizontal", path: "" },
        { slug: "category/reducing-mosaic", title: "Giảm Che", type: "Horizontal", path: "" },
        { slug: "category/censored", title: "Có Che", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Giảm Che", slug: "category/reducing-mosaic" },
        { name: "Không Che", slug: "category/uncensored" },
        { name: "Có Che", slug: "category/censored" },
        { name: "Diễn Viên Nổi Bật", slug: "tag/featured-actress" },
        { name: "Phụ Nữ Trưởng Thành", slug: "tag/mature-woman" },
        { name: "Mẹ Kế", slug: "tag/stepmom" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { label: "Mới nhất", value: "latest" },
            { label: "Xem nhiều", value: "views" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL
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

function parsePageFromFilters(filtersJson) {
    try {
        var filters = JSON.parse(filtersJson || "{}");
        var p = parseInt(filters.page || 1, 10);
        return (!isNaN(p) && p > 0) ? p : 1;
    } catch (e) {
        return 1;
    }
}

function getUrlList(slug, filtersJson) {
    var page = parsePageFromFilters(filtersJson);
    var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "");

    if (!cleanSlug) {
        return page > 1 ? BASE_URL + "/page/" + page + "/" : BASE_URL + "/";
    }
    if (page > 1) {
        return BASE_URL + "/" + cleanSlug + "/page/" + page + "/";
    }
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var page = parsePageFromFilters(filtersJson);
    var q = encodeURIComponent(String(keyword || "").trim());
    return page > 1
        ? BASE_URL + "/?s=" + q + "&paged=" + page
        : BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL + "/";
    var s = String(slug).trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf("//") === 0) return "https:" + s;
    if (s.charAt(0) === "/") return BASE_URL + s;
    return BASE_URL + "/" + s.replace(/^\/+|\/+$/g, "") + "/";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HÀM TIỆN ÍCH GIẢI MÃ & TRÍCH XUẤT
// =============================================================================

function decodeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&#(\d+);/g, function (_, dec) {
            var code = parseInt(dec, 10);
            return (!isNaN(code) && code > 0) ? String.fromCharCode(code) : "";
        })
        .replace(/&#x([0-9a-fA-F]+);/g, function (_, hex) {
            var code = parseInt(hex, 16);
            return (!isNaN(code) && code > 0) ? String.fromCharCode(code) : "";
        })
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\s+/g, " ")
        .trim();
}

function decodeBase64(input) {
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
}

function unpackJsEval(code) {
    if (!code || code.indexOf("eval(") === -1) return code;
    var packedRe = /eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\(\s*(['"])([\s\S]*?)\1\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(['"])([\s\S]*?)\5\.split\((['"])(.*?)\6\)/gi;
    var match;
    var result = code;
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

        var unpacked = p.replace(/\b[\w]+\b/g, function (w) {
            return dict.hasOwnProperty(w) && dict[w] ? dict[w] : w;
        });
        result += "\n" + unpacked;
    }
    return result;
}

function extractSlugFromUrl(href) {
    if (!href) return "";
    var s = String(href).trim();
    if (s.indexOf("http://") === 0 || s.indexOf("https://") === 0) {
        var baseHost = BASE_URL.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
        var hrefHostMatch = s.match(/^https?:\/\/([^/]+)/i);
        if (hrefHostMatch && hrefHostMatch[1].toLowerCase() !== baseHost.toLowerCase()) {
            return "";
        }
    }
    var clean = s
        .replace(/^https?:\/\/[^/]+/i, "")
        .replace(/\?.*$/, "")
        .replace(/#.*$/, "");
    return clean.replace(/^\/+|\/+$/g, "");
}

function isNonVideoSlug(slug) {
    if (!slug) return true;
    return /^(?:category|categories|tag|tags|actor|actors|studios|studio|page|wp-content|wp-admin|wp-includes|wp-json|search|dmca|privacy|terms|contact|login|register)(?:\/|$)/i.test(slug);
}

function extractEmbedFromHtml(html) {
    if (!html) return "";
    var expanded = unpackJsEval(html);

    var b64Re = /<script[^>]*data-rocketlazyloadscript=["']data:text\/javascript;base64,([A-Za-z0-9+\/=]+)["'][^>]*>/gi;
    var match;
    while ((match = b64Re.exec(expanded)) !== null) {
        var decoded = unpackJsEval(decodeBase64(match[1]));
        var varMatch = decoded.match(/(?:defaultUrl|embedUrl|iframeUrl|videoUrl|playerUrl|data-link|datalink)\s*[:=]\s*["']([^"']+)["']/i);
        if (varMatch && varMatch[1]) {
            var u1 = normalizeUrl(varMatch[1]);
            if (u1) return u1;
        }
        var iframeMatch = decoded.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            var u2 = normalizeUrl(iframeMatch[1]);
            if (u2 && u2.indexOf("about:blank") !== 0) return u2;
        }
    }

    var directVar = expanded.match(/(?:defaultUrl|embedUrl|iframeUrl|playerUrl)\s*[:=]\s*["']([^"']+)["']/i);
    if (directVar && directVar[1]) {
        var u3 = normalizeUrl(directVar[1]);
        if (u3) return u3;
    }

    var dataLinkMatch = expanded.match(/(?:datalink|data-src|data-embed|data-url)=["']([^"']+)["']/i);
    if (dataLinkMatch && dataLinkMatch[1]) {
        var u4 = normalizeUrl(dataLinkMatch[1]);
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
}

function extractStreamFromAnyText(text) {
    if (!text) return "";
    var clean = unpackJsEval(String(text))
        .replace(/\\\//g, "/")
        .replace(/\\u0026/g, "&")
        .replace(/\\u003d/g, "=")
        .replace(/&amp;/g, "&");

    var m1 = clean.match(/(https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?)/i);
    if (m1 && m1[1]) return m1[1];

    var m2 = clean.match(/["']?(?:file|src|url|hls|video_url|stream|source|playlist)["']?\s*[:=]\s*["'](https?:\/\/[^"']+?\.(?:m3u8|mp4)[^"']*?)["']/i);
    if (m2 && m2[1]) return m2[1];

    var m3 = clean.match(/<source[^>]+src=["']([^"']+)["']/i);
    if (m3 && m3[1]) {
        var normSource = normalizeUrl(m3[1]);
        if (normSource) return normSource;
    }

    return "";
}

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function parseListResponse(html) {
    try {
        if (!html) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        var trimmed = html.trim();
        if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") {
            var jsonData = JSON.parse(trimmed);
            var rawList = Array.isArray(jsonData) ? jsonData : (jsonData.items || jsonData.data || []);
            var jsonItems = rawList.map(function (item) {
                return {
                    id: extractSlugFromUrl(item.slug || item.url || item.id || "") || (item.id || ""),
                    title: decodeHtml(item.title || item.name || ""),
                    posterUrl: normalizeUrl(item.posterUrl || item.thumb || item.image || item.poster || "")
                };
            }).filter(function (it) { return it.id && it.title; });

            return JSON.stringify({
                items: jsonItems,
                pagination: { currentPage: 1, totalPages: 1 }
            });
        }

        var items = [];
        var seen = {};
        var cardRegex = /<(?:article|div|li)[^>]*class=["'][^"']*(?:video|post|thumb|item|movie|card)[^"']*["'][^>]*>([\s\S]*?)<\/(?:article|div|li)>|<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = cardRegex.exec(html)) !== null) {
            var blockHtml = match[1] || match[3] || "";
            var href = match[2] || "";

            if (!href) {
                var aMatch = blockHtml.match(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
                if (!aMatch) continue;
                href = aMatch[1];
                if (!blockHtml) blockHtml = aMatch[2];
            }

            var slug = extractSlugFromUrl(href);
            if (!slug || seen[slug] || isNonVideoSlug(slug)) continue;

            var imgMatch = blockHtml.match(/<img[^>]+(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i);
            if (!imgMatch || !imgMatch[1]) continue;

            var poster = normalizeUrl(imgMatch[1]);
            if (!poster || /^data:image/i.test(poster)) continue;

            var titleMatch = blockHtml.match(/<a[^>]+title=["']([^"']+)["']/i)
                || blockHtml.match(/<img[^>]+alt=["']([^"']+)["']/i)
                || blockHtml.match(/<(?:h1|h2|h3|h4|span|p|div)[^>]*class=["'][^"']*(?:title|name|caption|video-title)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h1|h2|h3|h4|span|p|div)>/i)
                || blockHtml.match(/<(?:h2|h3|h4)[^>]*>([\s\S]*?)<\/(?:h2|h3|h4)>/i);

            var title = titleMatch ? decodeHtml(titleMatch[1].replace(/<[^>]+>/g, " ")) : "";
            if (!title || title.length < 2) continue;

            seen[slug] = true;
            items.push({
                id: slug,
                title: title,
                posterUrl: poster
            });
        }

        var totalPages = 1;
        var pageMatches = html.match(/(?:\/page\/|[\?&]paged=)(\d+)/gi);
        if (pageMatches) {
            for (var i = 0; i < pageMatches.length; i++) {
                var numMatch = pageMatches[i].match(/(\d+)$/);
                if (numMatch) {
                    var num = parseInt(numMatch[1], 10);
                    if (!isNaN(num) && num > totalPages && num < 5000) {
                        totalPages = num;
                    }
                }
            }
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: 1,
                totalPages: totalPages
            }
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

        function getMeta(propOrName) {
            var re = new RegExp(
                '<meta[^>]+(?:itemprop|property|name)=["\']' + propOrName + '["\'][^>]+content=["\']([^"\']*)["\']',
                "i"
            );
            var m = html.match(re);
            return m ? decodeHtml(m[1]) : "";
        }

        var title = getMeta("og:title") || getMeta("name");
        if (!title) {
            var h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
            title = h1 ? decodeHtml(h1[1].replace(/<[^>]+>/g, " ")) : "";
        }

        var posterUrl = normalizeUrl(getMeta("thumbnailUrl") || getMeta("og:image"));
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
            if (descMatch) {
                description = decodeHtml(descMatch[1].replace(/<[^>]+>/g, " "));
            }
        }

        var casts = [];
        var studios = [];
        var linkRe = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var lm;
        while ((lm = linkRe.exec(html)) !== null) {
            var href = lm[1];
            var label = decodeHtml(lm[2].replace(/<[^>]+>/g, " "));
            if (!label || label.length > 80) continue;
            if (/\/(?:actor|actors)\//i.test(href) && casts.indexOf(label) === -1) {
                casts.push(label);
            } else if (/\/(?:studios|studio)\//i.test(href) && studios.indexOf(label) === -1) {
                studios.push(label);
            }
        }

        var categories = [];
        var tagsMatch = html.match(/<div[^>]*class=["'][^"']*(?:tags-list|post-tags|video-tags)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
        if (tagsMatch) {
            var tagRe = /<a[^>]*>([\s\S]*?)<\/a>/gi;
            var tm;
            while ((tm = tagRe.exec(tagsMatch[1])) !== null) {
                var txt = decodeHtml(tm[1].replace(/<[^>]+>/g, " "));
                if (txt && categories.indexOf(txt) === -1) categories.push(txt);
            }
        }

        var durationMatch = html.match(/(?:Duration|Thời lượng)[^0-9]*([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?)/i);
        var duration = durationMatch ? durationMatch[1] : "";

        var directStream = extractStreamFromAnyText(html);
        var embedUrl = extractEmbedFromHtml(html);
        var defaultEpisodeId = directStream || embedUrl || targetUrl;

        var servers = [];
        var btnRe = /<(?:a|button)[^>]*(?:datalink|data-link|data-url|data-src|data-embed)=["']([^"']+)["'][^>]*>([\s\S]*?)<\/(?:a|button)>/gi;
        var bm;
        while ((bm = btnRe.exec(html)) !== null) {
            var rawLink = normalizeUrl(bm[1]);
            var valMatch = bm[2].match(/value=["']([^"']+)["']/i);
            var innerLabel = decodeHtml(bm[2].replace(/<[^>]+>/g, " "));
            var svName = valMatch ? decodeHtml(valMatch[1]) : (innerLabel || ("Server " + (servers.length + 1)));

            servers.push({
                name: svName,
                episodes: [
                    {
                        id: rawLink || defaultEpisodeId,
                        name: "Full (" + svName + ")",
                        slug: "full-" + (servers.length + 1)
                    }
                ]
            });
        }

        if (servers.length === 0) {
            servers.push({
                name: "Default",
                episodes: [
                    {
                        id: defaultEpisodeId,
                        name: "Full",
                        slug: "full"
                    }
                ]
            });
        }

        return JSON.stringify({
            id: slugId,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers,
            quality: "HD",
            year: 2026,
            rating: 0,
            status: "Full",
            duration: duration,
            casts: casts.join(", "),
            director: studios.join(", "),
            category: categories.join(", ")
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
        if (!html) {
            return JSON.stringify({ url: "", headers: {}, subtitles: [] });
        }

        var headers = {
            "Referer": BASE_URL + "/",
            "User-Agent": DEFAULT_UA
        };

        var directStream = extractStreamFromAnyText(html);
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

        var embedUrl = extractEmbedFromHtml(html);
        if (embedUrl) {
            return JSON.stringify({
                url: embedUrl,
                headers: headers,
                subtitles: [],
                isEmbed: true
            });
        }

        return JSON.stringify({ url: "", headers: {}, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", headers: {}, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var ref = (sourceUrl && /^https?:\/\//i.test(sourceUrl)) ? sourceUrl : (BASE_URL + "/");
        var headers = {
            "Referer": ref,
            "User-Agent": DEFAULT_UA
        };

        if (html) {
            var streamUrl = extractStreamFromAnyText(html);
            if (streamUrl) {
                var isHls = streamUrl.indexOf(".m3u8") !== -1;
                return JSON.stringify({
                    url: streamUrl,
                    isEmbed: false,
                    mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
                    headers: headers
                });
            }

            var nextIframe = html.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);
            if (nextIframe && nextIframe[1]) {
                var nextUrl = normalizeUrl(nextIframe[1]);
                if (nextUrl && nextUrl.indexOf("about:blank") !== 0) {
                    return JSON.stringify({
                        url: nextUrl,
                        isEmbed: true,
                        headers: headers
                    });
                }
            }
        }

        // Nếu trang embed yêu cầu JS/WebView render để lộ luồng, trả về sourceUrl với isEmbed: true
        if (sourceUrl && /^https?:\/\//i.test(sourceUrl)) {
            return JSON.stringify({
                url: sourceUrl,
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
