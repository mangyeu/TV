// =============================================================================
// VAAPP Plugin: AVDB API
// Chuyển logic nguồn AVDB API thành plugin theo cấu trúc plugin_template.js
// API mặc định: https://avdbapi.com/api.php/provide/vod/
// =============================================================================

var AVDB_API_BASE = "https://avdbapi.com/api.php/provide/vod/";

// -----------------------------
// NHÓM 1: CẤU HÌNH
// -----------------------------

function getManifest() {
    return JSON.stringify({
        id: "avdb_api",
        name: "AVDB Movie",
        version: "1.0.1",
        baseUrl: AVDB_API_BASE,
        iconUrl: "",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "latest", title: "Phim mới cập nhật", type: "Horizontal", path: "list" },
        { slug: "latest-detail", title: "Phim mới", type: "Horizontal", path: "detail" }
    ]);
}

function getPrimaryCategories() {
    // API có thể trả danh mục động; các mục dưới đây là danh mục dự phòng.
    return JSON.stringify([
        { name: "Phim lẻ", slug: "movie" },
        { name: "Phim bộ", slug: "series" },
        { name: "TV Show", slug: "tvshow" },
        { name: "Hoạt hình", slug: "animation" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới cập nhật", slug: "time" },
            { name: "Mới nhất", slug: "latest" }
        ],
        category: [],
        country: [],
        year: []
    });
}

// -----------------------------
// NHÓM 2: SINH URL
// -----------------------------

function getUrlList(slug, filtersJson) {
    var filters = safeParse(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    var url = AVDB_API_BASE + "?ac=detail&pg=" + page;

    // slug "latest" lấy danh sách mới nhất; slug khác được gửi làm tid nếu là mã số.
    if (slug && slug !== "latest" && slug !== "latest-detail") {
        if (/^\d+$/.test(String(slug))) {
            url += "&t=" + encodeURIComponent(slug);
        } else if (slug === "movie") {
            url += "&class=" + encodeURIComponent("Phim lẻ");
        } else if (slug === "series") {
            url += "&class=" + encodeURIComponent("Phim bộ");
        } else if (slug === "tvshow") {
            url += "&class=" + encodeURIComponent("TV Show");
        } else if (slug === "animation") {
            url += "&class=" + encodeURIComponent("Hoạt hình");
        }
    }

    if (filters.year) url += "&year=" + encodeURIComponent(filters.year);
    if (filters.country) url += "&area=" + encodeURIComponent(filters.country);
    if (filters.sort) url += "&by=" + encodeURIComponent(filters.sort);
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeParse(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    return AVDB_API_BASE + "?ac=detail&wd=" +
        encodeURIComponent(keyword || "") + "&pg=" + page;
}

function getUrlDetail(slug) {
    // Tập có thể là link stream trực tiếp hoặc URL trang embed.
    // Không bọc URL tập phim vào tham số ids của API.
    var value = String(slug || "").trim();
    if (/^https?:\/\//i.test(value)) return value;
    if (/^\/\//.test(value)) return "https:" + value;
    return AVDB_API_BASE + "?ac=detail&ids=" + encodeURIComponent(value);
}

function getUrlCategories() {
    return AVDB_API_BASE + "?ac=list";
}

function getUrlCountries() {
    return "";
}

function getUrlYears() {
    return "";
}

// -----------------------------
// NHÓM 3: PARSER
// -----------------------------

function parseListResponse(raw) {
    try {
        var data = safeParse(raw, {});
        var list = data.list || data.data || data.items || [];
        var items = [];

        for (var i = 0; i < list.length; i++) {
            var movie = list[i] || {};
            var id = firstValue(movie.vod_id, movie.id, movie.vod_en, movie.vod_name);
            var title = firstValue(movie.vod_name, movie.title, movie.name);
            if (!id || !title) continue;

            items.push({
                id: String(id),
                title: String(title),
                posterUrl: normalizeMediaUrl(firstValue(movie.vod_pic, movie.vod_pic_thumb, movie.pic, movie.poster, movie.cover, movie.thumb, movie.image, "")),
                description: firstValue(movie.vod_content, movie.vod_blurb, movie.description, ""),
                year: firstValue(movie.vod_year, movie.year, ""),
                category: firstValue(movie.type_name, movie.category, ""),
                status: firstValue(movie.vod_remarks, movie.status, ""),
                duration: firstValue(movie.vod_duration, movie.duration, "")
            });
        }

        var page = parseInt(data.page, 10) || 1;
        var pageCount = parseInt(data.pagecount, 10) || parseInt(data.total_pages, 10) || 1;
        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: page,
                totalPages: pageCount
            }
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(raw) {
    return parseListResponse(raw);
}

function parseMovieDetail(raw) {
    try {
        var data = safeParse(raw, {});
        var movie = data.list && data.list.length ? data.list[0] :
                    (data.data && data.data.length ? data.data[0] :
                    (data.movie || data));

        var servers = parsePlaySources(movie);
        return JSON.stringify({
            id: String(firstValue(movie.vod_id, movie.id, "")),
            title: firstValue(movie.vod_name, movie.title, movie.name, ""),
            posterUrl: normalizeMediaUrl(firstValue(movie.vod_pic, movie.vod_pic_thumb, movie.pic, movie.poster, movie.cover, movie.thumb, movie.image, "")),
            backdropUrl: normalizeMediaUrl(firstValue(movie.vod_pic_slide, movie.vod_pic, movie.pic, movie.poster, "")),
            description: stripHtml(firstValue(movie.vod_content, movie.vod_blurb, movie.description, "")),
            servers: servers,
            quality: firstValue(movie.vod_version, movie.quality, "HD"),
            year: parseInt(firstValue(movie.vod_year, movie.year, 0), 10) || 0,
            rating: parseFloat(firstValue(movie.vod_score, movie.rating, 0)) || 0,
            status: firstValue(movie.vod_remarks, movie.vod_state, movie.status, ""),
            duration: firstValue(movie.vod_duration, movie.duration, ""),
            casts: firstValue(movie.vod_actor, movie.casts, ""),
            director: firstValue(movie.vod_director, movie.director, ""),
            category: firstValue(movie.type_name, movie.category, "")
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: [],
            quality: "",
            year: 0,
            rating: 0,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    }
}

// Chuyển cấu trúc vod_play_from / vod_play_url của MacCMS thành servers.
function parsePlaySources(movie) {
    var servers = [];
    var from = String(movie.vod_play_from || "");
    var play = String(movie.vod_play_url || "");
    if (!play) return servers;

    var names = from.split("$$$");
    var groups = play.split("$$$");

    for (var i = 0; i < groups.length; i++) {
        var serverName = names[i] || ("Server " + (i + 1));
        var episodeParts = groups[i].split("#");
        var episodes = [];

        for (var j = 0; j < episodeParts.length; j++) {
            var part = episodeParts[j];
            if (!part) continue;

            var splitAt = part.indexOf("$");
            var episodeName = splitAt >= 0 ? part.substring(0, splitAt) : ("Tập " + (j + 1));
            var episodeUrl = splitAt >= 0 ? part.substring(splitAt + 1) : part;
            episodeUrl = decodeMaybeBase64(episodeUrl);

            if (!episodeUrl) continue;
            episodes.push({
                id: episodeUrl,
                name: episodeName || ("Tập " + (j + 1)),
                slug: episodeName || String(j + 1)
            });
        }

        if (episodes.length) {
            servers.push({ name: serverName, episodes: episodes });
        }
    }
    return servers;
}

// Parse link phát cuối cùng.
// URL trực tiếp được trả về cho player; URL trang trung gian được trả dạng embed.
function parseDetailResponse(raw) {
    try {
        var text = String(raw || "").trim();
        var data = safeParse(text, null);
        var url = "";

        if (data) {
            url = firstValue(data.url, data.play_url, data.src, data.file, "");
            if (!url && data.data) {
                url = firstValue(data.data.url, data.data.play_url, data.data.src, data.data.file, "");
            }
            if (!url && data.data && data.data.list && data.data.list.length) {
                var nested = data.data.list[0];
                url = firstValue(nested.url, nested.play_url, nested.src, nested.file, "");
            }
            if (!url && data.list && data.list.length) {
                var item = data.list[0];
                url = firstValue(item.url, item.play_url, item.src, item.file, "");
            }
        }

        if (url) {
            url = decodeMaybeBase64(String(url).replace(/\\\//g, "/"));
            return JSON.stringify({
                url: url,
                isEmbed: !isDirectVideoUrl(url),
                headers: {},
                subtitles: [],
                mimeType: getVideoMimeType(url)
            });
        }

        if (/^https?:\/\//i.test(text) || /^\/\//.test(text)) {
            text = text.replace(/^\/\//, "https://");
            return JSON.stringify({
                url: text,
                isEmbed: !isDirectVideoUrl(text),
                headers: {},
                subtitles: [],
                mimeType: getVideoMimeType(text)
            });
        }

        var iframe = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframe && iframe[1]) {
            return JSON.stringify({
                url: absoluteUrl(decodeHtmlEntities(iframe[1]), AVDB_API_BASE),
                isEmbed: true,
                headers: { "Referer": AVDB_API_BASE },
                subtitles: []
            });
        }

        var stream = extractVideoUrl(text);
        if (stream) {
            return JSON.stringify({
                url: stream,
                isEmbed: false,
                headers: { "Referer": AVDB_API_BASE },
                subtitles: [],
                mimeType: getVideoMimeType(stream)
            });
        }
    } catch (e) {}
    return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
}

// Xử lý một bước embed phổ biến: JSON có trường url hoặc trang có iframe.
function parseEmbedResponse(raw, sourceUrl) {
    try {
        var text = String(raw || "").trim();
        var data = safeParse(text, null);

        if (data) {
            var jsonUrl = firstValue(data.url, data.src, data.play, data.play_url, data.file, "");
            if (!jsonUrl && data.data) {
                jsonUrl = firstValue(data.data.url, data.data.src, data.data.play_url, data.data.file, "");
            }
            if (jsonUrl) {
                jsonUrl = decodeMaybeBase64(String(jsonUrl).replace(/\\\//g, "/"));
                return JSON.stringify({
                    url: jsonUrl,
                    isEmbed: !isDirectVideoUrl(jsonUrl),
                    headers: sourceUrl ? { "Referer": sourceUrl } : {},
                    mimeType: getVideoMimeType(jsonUrl),
                    subtitles: []
                });
            }
        }

        var iframe = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframe && iframe[1]) {
            return JSON.stringify({
                url: absoluteUrl(decodeHtmlEntities(iframe[1]), sourceUrl),
                isEmbed: true,
                headers: sourceUrl ? { "Referer": sourceUrl } : {}
            });
        }

        var stream = extractVideoUrl(text);
        if (stream) {
            return JSON.stringify({
                url: stream,
                isEmbed: false,
                headers: sourceUrl ? { "Referer": sourceUrl } : {},
                mimeType: getVideoMimeType(stream),
                subtitles: []
            });
        }
    } catch (e) {}
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(raw) {
    try {
        var data = safeParse(raw, {});
        var list = data.class || data.list || data.data || [];
        var result = [];
        for (var i = 0; i < list.length; i++) {
            var item = list[i] || {};
            var name = firstValue(item.type_name, item.name, item.title, "");
            var id = firstValue(item.type_id, item.id, item.slug, "");
            if (name && id !== "") result.push({ name: String(name), slug: String(id) });
        }
        return JSON.stringify(result);
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(raw) {
    try {
        var data = safeParse(raw, {});
        var list = data.list || data.data || [];
        var result = [];
        for (var i = 0; i < list.length; i++) {
            var item = list[i] || {};
            var name = firstValue(item.area, item.name, item.title, "");
            if (name) result.push({ name: String(name), slug: String(name) });
        }
        return JSON.stringify(result);
    } catch (e) {
        return "[]";
    }
}

function parseYearsResponse(raw) {
    try {
        var data = safeParse(raw, {});
        var list = data.list || data.data || [];
        var result = [];
        for (var i = 0; i < list.length; i++) {
            var value = firstValue(list[i].year, list[i].name, list[i].title, "");
            if (value) result.push({ name: String(value), slug: String(value) });
        }
        return JSON.stringify(result);
    } catch (e) {
        return "[]";
    }
}

// -----------------------------
// HÀM TIỆN ÍCH (ES5, tương thích môi trường plugin)
// -----------------------------

function normalizeMediaUrl(value) {
    var url = String(value || "").trim();
    if (!url) return "";
    url = decodeHtmlEntities(url).replace(/\\\//g, "/");
    if (/^https?:\/\//i.test(url)) return url;
    if (/^\/\//.test(url)) return "https:" + url;
    if (/^data:image\//i.test(url)) return url;
    if (url.charAt(0) === "/") return "https://avdbapi.com" + url;
    return url;
}

function isDirectVideoUrl(url) {
    return /\.(m3u8|mp4|mpd|flv|ts)(\?|#|$)/i.test(String(url || "")) ||
           /[?&](?:type|format)=(?:m3u8|mp4)/i.test(String(url || ""));
}

function getVideoMimeType(url) {
    var value = String(url || "");
    if (/\.m3u8(\?|#|$)/i.test(value) || /[?&]type=m3u8/i.test(value)) return "application/x-mpegURL";
    if (/\.mp4(\?|#|$)/i.test(value)) return "video/mp4";
    if (/\.mpd(\?|#|$)/i.test(value)) return "application/dash+xml";
    return "";
}

function extractVideoUrl(html) {
    var text = String(html || "").replace(/\\\//g, "/").replace(/\\u0026/gi, "&");
    var patterns = [
        /<source[^>]+src=["']([^"']+)["']/i,
        /<video[^>]+src=["']([^"']+)["']/i,
        /["'](?:file|url|src|contentUrl)["']\s*:\s*["']([^"']+)["']/i,
        /(https?:\/\/[^"'\s<>]+\.(?:m3u8|mp4|mpd)(?:\?[^"'\s<>]*)?)/i
    ];
    for (var i = 0; i < patterns.length; i++) {
        var match = text.match(patterns[i]);
        if (match && match[1]) return decodeHtmlEntities(match[1]).replace(/\\u0026/gi, "&");
    }
    return "";
}

function decodeHtmlEntities(value) {
    return String(value || "")
        .replace(/&amp;/gi, "&")
        .replace(/&#38;/gi, "&")
        .replace(/&#x2f;/gi, "/")
        .replace(/&#47;/gi, "/")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'");
}

function safeParse(value, fallback) {
    if (value && typeof value === "object") return value;
    try {
        return JSON.parse(value || "{}");
    } catch (e) {
        return fallback;
    }
}

function firstValue() {
    for (var i = 0; i < arguments.length; i++) {
        if (arguments[i] !== undefined && arguments[i] !== null && arguments[i] !== "") {
            return arguments[i];
        }
    }
    return "";
}

function stripHtml(value) {
    return String(value || "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, " ")
        .trim();
}

function decodeMaybeBase64(value) {
    var text = String(value || "").trim();
    if (!text) return "";
    // Không giải mã URL thông thường; chỉ thử với chuỗi base64 có hình dạng hợp lệ.
    if (/^https?:\/\//i.test(text) || /^\/\//.test(text)) return text;
    if (!/^[A-Za-z0-9+/_=-]+$/.test(text) || text.length < 12) return text;
    try {
        if (typeof atob === "function") {
            var decoded = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
            if (/^(https?:|\/\/)/i.test(decoded)) return decoded;
        }
    } catch (e) {}
    return text;
}

function absoluteUrl(url, base) {
    url = String(url || "").trim();
    base = String(base || "").trim();
    if (/^https?:\/\//i.test(url)) return url;
    if (/^\/\//.test(url)) return "https:" + url;
    var match = base.match(/^(https?:\/\/[^/]+)/i);
    if (!match) return url;
    if (url.charAt(0) === "/") return match[1] + url;
    var basePath = base.replace(/[?#].*$/, "");
    return basePath.substring(0, basePath.lastIndexOf("/") + 1) + url;
}
