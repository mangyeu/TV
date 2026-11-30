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
        version: "1.0.0",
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
    // AVDB/MacCMS API nhận ID phim qua tham số ids.
    return AVDB_API_BASE + "?ac=detail&ids=" + encodeURIComponent(slug || "");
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
                posterUrl: firstValue(movie.vod_pic, movie.pic, movie.poster, ""),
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
            posterUrl: firstValue(movie.vod_pic, movie.pic, movie.poster, ""),
            backdropUrl: firstValue(movie.vod_pic_slide, movie.vod_pic, movie.pic, ""),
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
        var data = safeParse(raw, {});
        var url = firstValue(data.url, data.play_url, data.src, "");
        if (!url && data.data) {
            url = firstValue(data.data.url, data.data.play_url, data.data.src, "");
        }
        if (!url && typeof raw === "string") {
            url = raw.trim();
        }

        url = decodeMaybeBase64(url);
        if (!url) return JSON.stringify({ url: "", isEmbed: false });

        var isDirect = /\.(m3u8|mp4|mpd)(\?|$)/i.test(url);
        return JSON.stringify({
            url: url,
            isEmbed: !isDirect,
            headers: {},
            subtitles: [],
            mimeType: /\.m3u8(\?|$)/i.test(url) ? "application/x-mpegURL" :
                      (/\.mp4(\?|$)/i.test(url) ? "video/mp4" : "")
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

// Xử lý một bước embed phổ biến: JSON có trường url hoặc trang có iframe.
function parseEmbedResponse(raw, sourceUrl) {
    try {
        var data = safeParse(raw, null);
        if (data) {
            var jsonUrl = firstValue(data.url, data.src, data.play, data.play_url, "");
            if (jsonUrl) {
                jsonUrl = decodeMaybeBase64(jsonUrl);
                var direct = /\.(m3u8|mp4|mpd)(\?|$)/i.test(jsonUrl);
                return JSON.stringify({
                    url: jsonUrl,
                    isEmbed: !direct,
                    headers: {},
                    mimeType: /\.m3u8(\?|$)/i.test(jsonUrl) ? "application/x-mpegURL" : ""
                });
            }
        }

        var iframe = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframe && iframe[1]) {
            return JSON.stringify({
                url: absoluteUrl(iframe[1], sourceUrl),
                isEmbed: true,
                headers: {}
            });
        }

        var file = raw.match(/["'](?:file|url|src)["']\s*:\s*["']([^"']+)["']/i);
        if (file && file[1]) {
            var stream = file[1].replace(/\\\//g, "/").replace(/\\u0026/g, "&");
            return JSON.stringify({
                url: stream,
                isEmbed: false,
                headers: {},
                mimeType: /\.m3u8(\?|$)/i.test(stream) ? "application/x-mpegURL" : ""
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
    if (/^https?:\/\//i.test(url)) return url;
    if (/^\/\//.test(url)) return "https:" + url;
    var match = String(base || "").match(/^(https?:\/\/[^/]+)/i);
    if (!match) return url;
    if (url.charAt(0) === "/") return match[1] + url;
    return String(base).replace(/\/[^/]*$/, "/") + url;
}
