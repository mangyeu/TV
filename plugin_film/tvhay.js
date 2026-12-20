// =============================================================================
// VAAPP Plugin - TVHay (https://tvhay.buzz)
// Hoàn chỉnh theo plugin_template.js + tích hợp parseEmbedResponse
// =============================================================================

var BASE_URL = "https://tvhay.buzz";

// =============================================================================
// HELPER DÙNG CHUNG (ES5-compatible)
// =============================================================================

function toAbsUrl(rawUrl, baseUrl) {
    if (!rawUrl) return "";
    var u = String(rawUrl)
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&")
        .trim();
    if (!u) return "";
    if (/^\/\//.test(u)) return "https:" + u;
    if (/^https?:\/\//i.test(u)) return u;

    var base = baseUrl || BASE_URL;
    try {
        var baseMatch = base.match(/^(https?:\/\/[^\/]+)(\/[^?#]*)?/i);
        if (!baseMatch) return u;
        var origin = baseMatch[1];
        var basePath = baseMatch[2] || "/";
        if (u.charAt(0) === "/") return origin + u;
        var dir = basePath.replace(/[^\/]*$/, "");
        return origin + dir + u;
    } catch (e) {
        return u;
    }
}

function stripTags(str) {
    if (!str) return "";
    return String(str)
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#039;/gi, "'")
        .replace(/&#x27;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/\s+/g, " ")
        .trim();
}

function detectMime(url) {
    var clean = String(url || "").split("?")[0].toLowerCase();
    if (clean.indexOf(".m3u8") !== -1) return "application/x-mpegURL";
    if (clean.indexOf(".mpd") !== -1) return "application/dash+xml";
    if (clean.indexOf(".mp4") !== -1) return "video/mp4";
    if (clean.indexOf(".webm") !== -1) return "video/webm";
    return "";
}

function buildHeaders(refUrl) {
    var h = {};
    var ref = refUrl || (BASE_URL + "/");
    h["Referer"] = ref;
    var originMatch = ref.match(/^(https?:\/\/[^\/]+)/i);
    if (originMatch) {
        h["Origin"] = originMatch[1];
    }
    return h;
}

function extractStreamFromText(text, refUrl) {
    if (!text) return null;

    var fieldPatterns = [
        /"(?:file|hls|m3u8|stream|source|src|url)"\s*:\s*"([^"]*(?:\.m3u8|\.mpd|\.mp4|\.webm)[^"]*)"/i,
        /(?:file|hls|src|source)\s*[:=]\s*["']([^"']*(?:\.m3u8|\.mpd|\.mp4|\.webm)[^"']*)["']/i
    ];
    for (var i = 0; i < fieldPatterns.length; i++) {
        var m = text.match(fieldPatterns[i]);
        if (m && m[1]) {
            var streamUrl = toAbsUrl(m[1], refUrl);
            return {
                url: streamUrl,
                isEmbed: false,
                mimeType: detectMime(streamUrl) || "application/x-mpegURL",
                headers: buildHeaders(refUrl)
            };
        }
    }

    var directMatch = text.match(/https?:\/\/[^"'\\\s<>]+\.(?:m3u8|mpd|mp4)(?:\?[^"'\\\s<>]*)?/i);
    if (directMatch && directMatch[0]) {
        var directUrl = toAbsUrl(directMatch[0], refUrl);
        return {
            url: directUrl,
            isEmbed: false,
            mimeType: detectMime(directUrl) || "application/x-mpegURL",
            headers: buildHeaders(refUrl)
        };
    }

    return null;
}

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "tvhay_buzz",
        "name": "TVHay",
        "version": "1.0.1",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi", title: "Phim Mới", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "" },
        { slug: "short-drama", title: "Short Drama", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Chính Kịch", slug: "chinh-kich" },
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Hài Hước", slug: "hai-huoc" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var cleanSlug = String(slug || "").replace(/^\/+/, "");
    return BASE_URL + "/" + cleanSlug + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return BASE_URL + "/index.php?view=tim-kiem&keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (/^https?:\/\//i.test(slug)) return slug;
    var clean = String(slug).replace(/^\/+/, "");
    if (
        clean.indexOf("phim/") === 0 ||
        clean.indexOf("xem/") === 0 ||
        clean.indexOf("index.php") === 0
    ) {
        return BASE_URL + "/" + clean;
    }
    return BASE_URL + "/phim/" + clean;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

function parseListResponse(html) {
    try {
        if (!html) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        var body = html.trim();
        var items = [];
        var seen = {};

        if (body.charAt(0) === "{" || body.charAt(0) === "[") {
            try {
                var data = JSON.parse(body);
                var arr = data.items || data.data || (Array.isArray(data) ? data : []);
                for (var i = 0; i < arr.length; i++) {
                    var row = arr[i] || {};
                    var id = row.slug || row.id || "";
                    if (!id) continue;
                    items.push({
                        id: String(id),
                        title: stripTags(row.title || row.name || ""),
                        posterUrl: toAbsUrl(row.posterUrl || row.thumb || row.poster || "", BASE_URL)
                    });
                }
                return JSON.stringify({
                    items: items,
                    pagination: data.pagination || { currentPage: 1, totalPages: 1 }
                });
            } catch (je) {
                // Rơi xuống parse HTML
            }
        }

        var regex = /<a[^>]+href=["']((?:https?:\/\/[^"']+)?\/phim\/([^"'?#]+))["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        while ((match = regex.exec(body)) !== null) {
            var slug = match[2].replace(/\/+$/, "");
            if (!slug || seen[slug]) continue;

            var inner = match[3] || "";
            var imgMatch = inner.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i);
            var titleMatch = inner.match(/<(?:h[1-6]|div|span|p)[^>]*class=["'][^"']*(?:title|name)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h[1-6]|div|span|p)>/i)
                || inner.match(/title=["']([^"']+)["']/i)
                || inner.match(/alt=["']([^"']+)["']/i);

            var title = titleMatch ? stripTags(titleMatch[1]) : "";
            var posterUrl = imgMatch ? toAbsUrl(imgMatch[1], BASE_URL) : "";

            if (title || posterUrl) {
                seen[slug] = true;
                items.push({
                    id: slug,
                    title: title || slug,
                    posterUrl: posterUrl
                });
            }
        }

        var currentPage = 1;
        var totalPages = 1;
        var curMatch = body.match(/class=["'][^"']*(?:active|current)[^"']*["'][^>]*>\s*(\d+)\s*</i);
        if (curMatch) currentPage = parseInt(curMatch[1], 10) || 1;

        var pageMatches = body.match(/[?&]page=(\d+)/gi);
        if (pageMatches) {
            for (var p = 0; p < pageMatches.length; p++) {
                var pm = pageMatches[p].match(/(\d+)/);
                if (pm) {
                    var num = parseInt(pm[1], 10);
                    if (num > totalPages) totalPages = num;
                }
            }
        }
        if (currentPage > totalPages) totalPages = currentPage;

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
    var body = html || "";

    var titleMatch = body.match(/<h1[^>]*class=["'][^"']*movie-h1[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i)
        || body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
        || body.match(/property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
    var subTitleMatch = body.match(/<h2[^>]*class=["'][^"']*movie-h2[^"']*["'][^>]*>([\s\S]*?)<\/h2>/i);
    var descMatch = body.match(/<div[^>]*class=["'][^"']*movie-desc[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)
        || body.match(/property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
    var posterMatch = body.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    var yearMatch = (subTitleMatch ? subTitleMatch[1] : body).match(/\((\d{4})\)/);

    var rawTitle = titleMatch ? stripTags(titleMatch[1]) : "Đang cập nhật";
    var cleanTitle = rawTitle.replace(/\s*TẬP\s*\d+.*$/i, "").trim() || rawTitle;

    var servers = [];
    var sourceRegex = /<div[^>]*class=["'][^"']*source-container[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
    var sm;
    while ((sm = sourceRegex.exec(body)) !== null) {
        var block = sm[1];
        var nameMatch = block.match(/<div[^>]*class=["'][^"']*source-title[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
        var serverName = nameMatch ? stripTags(nameMatch[1]) : "Server";

        var episodes = [];
        var epRegex = /<a[^>]+href=["']([^"']*\/xem\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var em;
        while ((em = epRegex.exec(block)) !== null) {
            var epUrl = toAbsUrl(em[1], BASE_URL);
            var epLabel = stripTags(em[2]);
            if (!epUrl || !epLabel) continue;
            episodes.push({
                id: epUrl,
                name: /^tập/i.test(epLabel) ? epLabel : ("Tập " + epLabel),
                slug: epLabel.toLowerCase().replace(/\s+/g, "-")
            });
        }

        if (episodes.length > 0) {
            servers.push({ name: serverName, episodes: episodes });
        }
    }

    if (servers.length === 0) {
        var fallbackEps = [];
        var seen = {};
        var fbRegex = /<a[^>]+href=["']([^"']*\/xem\/[^"']+)["'][^>]*class=["'][^"']*ep-btn[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
        var fm;
        while ((fm = fbRegex.exec(body)) !== null) {
            var u = toAbsUrl(fm[1], BASE_URL);
            if (seen[u]) continue;
            seen[u] = true;
            var label = stripTags(fm[2]);
            fallbackEps.push({
                id: u,
                name: /^tập/i.test(label) ? label : ("Tập " + label),
                slug: label.toLowerCase().replace(/\s+/g, "-")
            });
        }
        if (fallbackEps.length > 0) {
            servers.push({ name: "Thuyết Minh #1", episodes: fallbackEps });
        }
    }

    var canonicalMatch = body.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    var slugMatch = (canonicalMatch ? canonicalMatch[1] : "").match(/\/xem\/([^\/?#]+)/i);

    return JSON.stringify({
        id: slugMatch ? slugMatch[1] : cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        title: cleanTitle,
        posterUrl: posterMatch ? toAbsUrl(posterMatch[1], BASE_URL) : "",
        backdropUrl: posterMatch ? toAbsUrl(posterMatch[1], BASE_URL) : "",
        description: descMatch ? stripTags(descMatch[1]) : "",
        servers: servers,
        quality: "HD",
        year: yearMatch ? parseInt(yearMatch[1], 10) : 0,
        rating: 0,
        status: "",
        duration: "",
        casts: "",
        director: "",
        category: ""
    });
}

function parseDetailResponse(html) {
    var body = html || "";
    var ref = BASE_URL + "/";

    var iframeMatch = body.match(/<iframe[^>]+id=["']movie-iframe["'][^>]+src=["']([^"']+)["']/i)
        || body.match(/var\s+linkHPro\s*=\s*["']([^"']+)["']/i)
        || body.match(/var\s+linkSPro\s*=\s*["']([^"']+)["']/i)
        || body.match(/<div[^>]*class=["'][^"']*player-frame[^"']*["'][^>]*>[\s\S]*?<iframe[^>]+src=["']([^"']+)["']/i);

    if (iframeMatch && iframeMatch[1]) {
        var embedUrl = toAbsUrl(iframeMatch[1], ref);
        return JSON.stringify({
            url: embedUrl,
            isEmbed: true,
            headers: buildHeaders(ref),
            subtitles: []
        });
    }

    var fallback = JSON.parse(parseEmbedResponse(body, ref));
    fallback.headers = fallback.headers || buildHeaders(ref);
    fallback.subtitles = fallback.subtitles || [];
    return JSON.stringify(fallback);
}

function parseEmbedResponse(html, sourceUrl) {
    if (!html || typeof html !== "string") {
        return JSON.stringify({ url: "", isEmbed: false });
    }

    var body = html.trim();
    var srcUrl = sourceUrl || (BASE_URL + "/");

    if (body.charAt(0) === "{" || body.charAt(0) === "[") {
        try {
            var data = JSON.parse(body);
            var serialized = JSON.stringify(data);

            var jsonStream = extractStreamFromText(serialized, srcUrl);
            if (jsonStream) return JSON.stringify(jsonStream);

            var candidateHtml = "";
            if (typeof data === "string") {
                candidateHtml = data;
            } else if (data && typeof data === "object") {
                candidateHtml = data.player || data.html || data.iframe || data.embed || data.content || data.data || "";
                if (typeof candidateHtml !== "string") {
                    candidateHtml = JSON.stringify(candidateHtml);
                }
            }

            if (candidateHtml) {
                var innerStream = extractStreamFromText(candidateHtml, srcUrl);
                if (innerStream) return JSON.stringify(innerStream);

                var jsonIframe = candidateHtml.match(/<iframe[^>]+(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i);
                if (jsonIframe && jsonIframe[1]) {
                    var nextJsonUrl = toAbsUrl(jsonIframe[1], srcUrl);
                    if (nextJsonUrl && nextJsonUrl !== srcUrl) {
                        return JSON.stringify({
                            url: nextJsonUrl,
                            isEmbed: true,
                            headers: buildHeaders(srcUrl)
                        });
                    }
                }
            }
        } catch (e) {
            // Không phải JSON hợp lệ
        }
    }

    var stream = extractStreamFromText(body, srcUrl);
    if (stream) {
        return JSON.stringify(stream);
    }

    var watchIframe = body.match(/<iframe[^>]+id=["']movie-iframe["'][^>]+src=["']([^"']+)["']/i)
        || body.match(/var\s+linkHPro\s*=\s*["']([^"']+)["']/i);
    if (watchIframe && watchIframe[1]) {
        var nextWatchEmbed = toAbsUrl(watchIframe[1], srcUrl);
        if (nextWatchEmbed && nextWatchEmbed !== srcUrl) {
            return JSON.stringify({
                url: nextWatchEmbed,
                isEmbed: true,
                headers: buildHeaders(srcUrl)
            });
        }
    }

    if (srcUrl.indexOf("embed.php") !== -1 || srcUrl.indexOf("streamc.xyz") !== -1) {
        return JSON.stringify({
            url: srcUrl,
            isEmbed: false,
            headers: buildHeaders(BASE_URL + "/")
        });
    }

    var iframeMatch = body.match(/<iframe[^>]+(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i);
    if (iframeMatch && iframeMatch[1]) {
        var nextUrl = toAbsUrl(iframeMatch[1], srcUrl);
        if (nextUrl && nextUrl !== srcUrl) {
            return JSON.stringify({
                url: nextUrl,
                isEmbed: true,
                headers: buildHeaders(srcUrl)
            });
        }
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
