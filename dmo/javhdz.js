// =============================================================================
// VAAPP Plugin: javcc.me (Tích hợp hoàn chỉnh)
// =============================================================================

var BASE_URL = "https://javcc.me";
var ICON_URL = "https://javcc.me/favicon.ico";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javcc_me",
        "name": "JAVCC",
        "version": "1.0.0",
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
        { slug: "category/reducing-mosaic", title: "Giảm Che", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Giảm Che", slug: "category/reducing-mosaic" },
        { name: "Không Che", slug: "category/uncensored" },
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
    url = String(url).trim();
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("http://") === 0 || url.indexOf("https://") === 0) return url;
    if (url.charAt(0) === "/") return BASE_URL + url;
    return BASE_URL + "/" + url;
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = filters.page || 1;
    var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "");

    if (!cleanSlug) {
        return page > 1 ? BASE_URL + "/page/" + page : BASE_URL + "/";
    }
    if (page > 1) {
        return BASE_URL + "/" + cleanSlug + "/page/" + page;
    }
    return BASE_URL + "/" + cleanSlug;
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try {
        page = JSON.parse(filtersJson || "{}").page || 1;
    } catch (e) {
        page = 1;
    }
    var q = encodeURIComponent(keyword || "");
    return page > 1
        ? BASE_URL + "/?s=" + q + "&paged=" + page
        : BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    var s = String(slug).trim();
    if (s.indexOf("http") === 0 || s.indexOf("/") === 0) {
        return normalizeUrl(s);
    }
    return BASE_URL + "/" + s.replace(/^\/+|\/+$/g, "");
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HÀM TIỆN ÍCH GIẢI MÃ & CHUẨN HÓA
// =============================================================================

function decodeHtml(str) {
    if (!str) return "";
    return String(str)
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

        var chr1 = (enc1 << 2) | (enc2 >> 4);
        var chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
        var chr3 = ((enc3 & 3) << 6) | enc4;

        output += String.fromCharCode(chr1);
        if (enc3 !== 64 && !isNaN(enc3)) {
            output += String.fromCharCode(chr2);
        }
        if (enc4 !== 64 && !isNaN(enc4)) {
            output += String.fromCharCode(chr3);
        }
    }

    try {
        return decodeURIComponent(escape(output));
    } catch (e) {
        return output;
    }
}

function extractSlugFromUrl(href) {
    if (!href) return "";
    var clean = String(href)
        .replace(/^https?:\/\/[^/]+/i, "")
        .replace(/\?.*$/, "")
        .replace(/#.*$/, "");
    return clean.replace(/^\/+|\/+$/g, "");
}

function extractEmbedFromHtml(html) {
    if (!html) return "";

    // 1. Giải mã script lazy-load base64 chứa defaultUrl / iframe
    var b64ScriptRe = /<script[^>]*data-rocketlazyloadscript=["']data:text\/javascript;base64,([A-Za-z0-9+\/=]+)["'][^>]*>/gi;
    var match;
    while ((match = b64ScriptRe.exec(html)) !== null) {
        var decoded = decodeBase64(match[1]);
        var urlVar = decoded.match(/(?:defaultUrl|embedUrl|iframeUrl|videoUrl)\s*=\s*["']([^"']+)["']/i);
        if (urlVar && urlVar[1]) {
            return normalizeUrl(urlVar[1]);
        }
        var iframeInDecoded = decoded.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframeInDecoded && iframeInDecoded[1]) {
            return normalizeUrl(iframeInDecoded[1]);
        }
    }

    // 2. Tìm trực tiếp biến defaultUrl / embedUrl trong script thường
    var directVar = html.match(/(?:defaultUrl|embedUrl)\s*=\s*["']([^"']+)["']/i);
    if (directVar && directVar[1]) {
        return normalizeUrl(directVar[1]);
    }

    // 3. Tìm iframe hợp lệ
    var iframeRe = /<iframe[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/gi;
    while ((match = iframeRe.exec(html)) !== null) {
        var src = normalizeUrl(match[1]);
        if (src && src.indexOf("about:blank") !== 0) {
            return src;
        }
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
                    id: item.slug || item.id || "",
                    title: decodeHtml(item.title || item.name || ""),
                    posterUrl: normalizeUrl(item.posterUrl || item.thumb || item.image || "")
                };
            }).filter(function (it) { return it.id && it.title; });

            return JSON.stringify({
                items: jsonItems,
                pagination: { currentPage: 1, totalPages: 1 }
            });
        }

        var items = [];
        var seen = {};
        var cardRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = cardRegex.exec(html)) !== null) {
            var href = match[1];
            var inner = match[2];
            var slug = extractSlugFromUrl(href);

            if (!slug || seen[slug]) continue;
            if (/^(category|tag|actor|studios|page|wp-|#|javascript:)/i.test(slug)) continue;

            var imgMatch = inner.match(/<img[^>]+(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i);
            if (!imgMatch) continue;

            var titleMatch = inner.match(/(?:title|alt)=["']([^"']+)["']/i)
                || inner.match(/<(?:h2|h3|h4|span|p)[^>]*>([^<]+)</i);

            var title = titleMatch ? decodeHtml(titleMatch[1]) : "";
            if (!title || title.length < 2) continue;

            seen[slug] = true;
            items.push({
                id: slug,
                title: title,
                posterUrl: normalizeUrl(imgMatch[1])
            });
        }

        var totalPages = 1;
        var pageMatches = html.match(/\/page\/(\d+)/g);
        if (pageMatches) {
            for (var i = 0; i < pageMatches.length; i++) {
                var num = parseInt(pageMatches[i].replace("/page/", ""), 10);
                if (!isNaN(num) && num > totalPages) {
                    totalPages = num;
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

        var title = getMeta("name");
        if (!title) {
            var h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
            title = h1 ? decodeHtml(h1[1].replace(/<[^>]+>/g, "")) : "";
        }

        var posterUrl = normalizeUrl(getMeta("thumbnailUrl") || getMeta("og:image"));
        var contentUrl = getMeta("contentURL") || getMeta("og:url");
        var slugId = extractSlugFromUrl(contentUrl);

        var description = getMeta("description");
        if (!description) {
            var descMatch = html.match(/<div[^>]*class=["'][^"']*video-description[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
            if (descMatch) {
                description = decodeHtml(descMatch[1].replace(/<[^>]+>/g, " "));
            }
        }

        var casts = [];
        var studios = [];
        var actorBlockMatch = html.match(/<div[^>]*id=["']video-actors["'][^>]*>([\s\S]*?)<\/div>/i);
        if (actorBlockMatch) {
            var linkRe = /<a[^>]+href=["']([^"']+)["'][^>]*>([^<]+)<\/a>/gi;
            var lm;
            while ((lm = linkRe.exec(actorBlockMatch[1])) !== null) {
                var href = lm[1];
                var label = decodeHtml(lm[2]);
                if (href.indexOf("/actor/") !== -1) casts.push(label);
                else if (href.indexOf("/studios/") !== -1) studios.push(label);
            }
        }

        var categories = [];
        var tagsMatch = html.match(/<div[^>]*class=["'][^"']*tags-list[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
        if (tagsMatch) {
            var tagRe = /<a[^>]*>[\s\S]*?<\/a>/gi;
            var tm;
            while ((tm = tagRe.exec(tagsMatch[1])) !== null) {
                var txt = decodeHtml(tm[0].replace(/<[^>]+>/g, ""));
                if (txt && categories.indexOf(txt) === -1) categories.push(txt);
            }
        }

        var durationMatch = html.match(/Duration:\s*([0-9:]+)/i);
        var duration = durationMatch ? durationMatch[1] : "";

        var detailUrl = contentUrl || BASE_URL;
        var servers = [];
        var btnRe = /<a[^>]*datalink=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var bm;
        while ((bm = btnRe.exec(html)) !== null) {
            var valMatch = bm[2].match(/value=["']([^"']+)["']/i);
            var svName = valMatch ? decodeHtml(valMatch[1]) : ("Server " + (servers.length + 1));

            servers.push({
                name: svName,
                episodes: [
                    {
                        id: detailUrl,
                        name: "Full (" + svName + ")",
                        slug: "full-" + svName.toLowerCase()
                    }
                ]
            });
        }

        if (servers.length === 0) {
            servers.push({
                name: "Default",
                episodes: [
                    {
                        id: detailUrl,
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

        var directStream = html.match(/(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/i);
        if (directStream) {
            var mediaUrl = directStream[1].replace(/\\\//g, "/");
            return JSON.stringify({
                url: mediaUrl,
                headers: {
                    "Referer": BASE_URL + "/",
                    "User-Agent": "Mozilla/5.0"
                },
                subtitles: [],
                isEmbed: false,
                mimeType: mediaUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4"
            });
        }

        var embedUrl = extractEmbedFromHtml(html);
        if (embedUrl) {
            return JSON.stringify({
                url: embedUrl,
                headers: {
                    "Referer": BASE_URL + "/",
                    "User-Agent": "Mozilla/5.0"
                },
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
        if (!html) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        var streamMatch = html.match(/(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/i);
        if (streamMatch) {
            var directUrl = streamMatch[1].replace(/\\\//g, "/");
            return JSON.stringify({
                url: directUrl,
                isEmbed: false,
                mimeType: directUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: {
                    "Referer": sourceUrl || (BASE_URL + "/")
                }
            });
        }

        var fileJsonMatch = html.match(/["'](?:file|src|url|hls)["']\s*:\s*["'](https?:\/\/[^"']+\.(?:m3u8|mp4)[^"']*)["']/i);
        if (fileJsonMatch) {
            var jsonUrl = fileJsonMatch[1].replace(/\\\//g, "/");
            return JSON.stringify({
                url: jsonUrl,
                isEmbed: false,
                mimeType: jsonUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: {
                    "Referer": sourceUrl || (BASE_URL + "/")
                }
            });
        }

        var nextIframe = html.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i);
        if (nextIframe && nextIframe[1]) {
            return JSON.stringify({
                url: normalizeUrl(nextIframe[1]),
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
