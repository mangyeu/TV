// =============================================================================
// VAAPP Plugin - TVHay (https://tvhay.buzz)
// Tích hợp bóc tách luồng phát video nhiều bước (parseEmbedResponse)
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
        .replace(/&#039;/g, "'")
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
    var ref = refUrl || BASE_URL + "/";
    h["Referer"] = ref;
    var originMatch = ref.match(/^(https?:\/\/[^\/]+)/i);
    if (originMatch) {
        h["Origin"] = originMatch[1];
    }
    return h;
}

function extractStreamFromText(text, refUrl) {
    if (!text) return null;

    // 1. Tìm trong các field JSON / JS phổ biến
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

    // 2. Fallback: tìm trực tiếp URL .m3u8 / .mpd / .mp4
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
        "version": "1.0.0",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-le", title: "Phim Lẻ Mới", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ Mới", type: "Horizontal", path: "" },
        { slug: "hoat-hinh", title: "Hoạt Hình", type: "Horizontal", path: "" },
        { slug: "tv-shows", title: "TV Shows", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Hài Hước", slug: "hai-huoc" },
        { name: "Viễn Tưởng", slug: "vien-tuong" },
        { name: "Cổ Trang", slug: "co-trang" }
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
    return BASE_URL + "/tim-kiem?q=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (/^https?:\/\//i.test(slug)) return slug;
    var clean = String(slug).replace(/^\/+/, "");
    if (clean.indexOf("phim/") === 0 || clean.indexOf("xem-phim/") === 0 || clean.indexOf("index.php") === 0) {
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

/**
 * Parse danh sách phim từ HTML/JSON trang danh sách.
 * App mong đợi: { items: [{id, title, posterUrl, ...}], pagination: {...} }
 */
function parseListResponse(html) {
    try {
        if (!html) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        var body = html.trim();
        var items = [];
        var seen = {};

        // Nếu response là JSON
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

        // Parse HTML: bắt thẻ <a> chứa /phim/... kèm <img>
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

        // Lấy thông tin phân trang nếu có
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

/**
 * Parse chi tiết phim: title, description, servers + episodes.
 */
function parseMovieDetail(html) {
    var body = html || "";

    var titleMatch = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
        || body.match(/property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
    var posterMatch = body.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
        || body.match(/<img[^>]+class=["'][^"']*poster[^"']*["'][^>]+(?:data-src|src)=["']([^"']+)["']/i);
    var descMatch = body.match(/property=["']og:description["'][^>]+content=["']([^"']+)["']/i)
        || body.match(/<div[^>]+class=["'][^"']*(?:description|content|film-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    var yearMatch = body.match(/(?:Năm|Year)[^0-9]{0,20}(19\d{2}|20\d{2})/i);

    var title = titleMatch ? stripTags(titleMatch[1]) : "Đang cập nhật";
    var posterUrl = posterMatch ? toAbsUrl(posterMatch[1], BASE_URL) : "";
    var description = descMatch ? stripTags(descMatch[1]) : "";
    var year = yearMatch ? parseInt(yearMatch[1], 10) : 0;

    // Thu thập danh sách tập phim
    var episodes = [];
    var seenEp = {};
    var epRegex = /<a[^>]+href=["']([^"']*(?:xem-phim|tap-|ep=)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var em;
    while ((em = epRegex.exec(body)) !== null) {
        var epUrl = toAbsUrl(em[1], BASE_URL);
        var epName = stripTags(em[2]);
        if (!epUrl || !epName || seenEp[epUrl]) continue;
        seenEp[epUrl] = true;
        episodes.push({
            id: epUrl,
            name: epName,
            slug: epName.toLowerCase().replace(/\s+/g, "-")
        });
    }

    // Nếu không tìm thấy link tập riêng, kiểm tra trực tiếp stream hoặc để trống
    var servers = [];
    if (episodes.length > 0) {
        servers.push({
            name: "Server Chính",
            episodes: episodes
        });
    }

    return JSON.stringify({
        id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        title: title,
        posterUrl: posterUrl,
        backdropUrl: posterUrl,
        description: description,
        servers: servers,
        quality: "HD",
        year: year,
        rating: 0,
        status: "",
        duration: "",
        casts: "",
        director: "",
        category: ""
    });
}

/**
 * Parse link video cuối cùng để Player phát.
 * Tái sử dụng parseEmbedResponse để thống nhất luồng xử lý.
 */
function parseDetailResponse(html) {
    var result = JSON.parse(parseEmbedResponse(html, BASE_URL + "/"));
    if (result && result.url) {
        if (!result.headers) {
            result.headers = buildHeaders(BASE_URL + "/");
        }
        if (!result.subtitles) {
            result.subtitles = [];
        }
        return JSON.stringify(result);
    }

    return JSON.stringify({
        url: "",
        headers: buildHeaders(BASE_URL + "/"),
        subtitles: []
    });
}

/**
 * [TÙY CHỌN] Xử lý embed nhiều bước.
 * App gọi hàm này trong vòng lặp (tối đa 3 lần):
 *   - isEmbed: true  → App fetch tiếp URL trả về
 *   - isEmbed: false → URL cuối cùng, phát luôn
 *   - url: ""        → Dừng lặp
 *
 * @param {string} html - HTML/JSON response từ bước trước
 * @param {string} sourceUrl - URL đã fetch để lấy html này
 */
function parseEmbedResponse(html, sourceUrl) {
    if (!html || typeof html !== "string") {
        return JSON.stringify({ url: "", isEmbed: false });
    }

    var body = html.trim();
    var srcUrl = sourceUrl || BASE_URL + "/";

    // Bước A: Xử lý JSON (AJAX response)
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
                            isEmbed: true
                        });
                    }
                }
            }
        } catch (e) {
            // Không phải JSON hợp lệ -> chuyển sang xử lý HTML
        }
    }

    // Bước B: Ưu tiên tìm stream trực tiếp (.m3u8 / .mpd / .mp4)
    var streamResult = extractStreamFromText(body, srcUrl);
    if (streamResult) return JSON.stringify(streamResult);

    // Bước C: Tìm iframe / embed URL tiếp theo
    var iframePatterns = [
        /<iframe[^>]+(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i,
        /["'](?:iframe_url|embed_url|player_url|iframeSrc)["']\s*[:=]\s*["']([^"']+)["']/i
    ];
    for (var j = 0; j < iframePatterns.length; j++) {
        var im = body.match(iframePatterns[j]);
        if (im && im[1]) {
            var nextUrl = toAbsUrl(im[1], srcUrl);
            if (nextUrl && nextUrl !== srcUrl) {
                return JSON.stringify({
                    url: nextUrl,
                    isEmbed: true
                });
            }
        }
    }

    // Bước D: Trang chi tiết -> gọi AJAX endpoint (nếu có)
    var ajaxMatch = body.match(/["']([^"']*(?:ajax|get_player|embed_link|load_player)[^"']*)["']/i);
    if (ajaxMatch && ajaxMatch[1]) {
        var ajaxUrl = toAbsUrl(ajaxMatch[1], srcUrl);
        if (ajaxUrl && ajaxUrl !== srcUrl) {
            return JSON.stringify({
                url: ajaxUrl,
                isEmbed: true
            });
        }
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
