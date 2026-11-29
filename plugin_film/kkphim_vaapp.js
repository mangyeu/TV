// =============================================================================
// VAAPP Plugin - KKPhim
// API chính thức được tài liệu hóa tại https://kkphim.com/api-document
// API base: https://phimapi.com
// =============================================================================

var KK_API = "https://phimapi.com";
var KK_SITE = "https://kkphim.com";

function getManifest() {
    return JSON.stringify({
        id: "kkphim_vaapp",
        name: "KKPhim",
        version: "1.0.0",
        baseUrl: KK_API,
        iconUrl: "https://kkphim.com/favicon.ico",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi", title: "Phim Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "" },
        { slug: "hoat-hinh", title: "Hoạt Hình", type: "Horizontal", path: "" },
        { slug: "tv-shows", title: "TV Shows", type: "Horizontal", path: "" },
        { slug: "phim-chieu-rap", title: "Phim Chiếu Rạp", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Hài Hước", slug: "hai-huoc" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Viễn Tưởng", slug: "vien-tuong" },
        { name: "Hoạt Hình", slug: "hoat-hinh" },
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Phiêu Lưu", slug: "phieu-luu" },
        { name: "Tâm Lý", slug: "tam-ly" },
        { name: "Võ Thuật", slug: "vo-thuat" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới cập nhật", value: "modified.time-desc" },
            { name: "Năm mới nhất", value: "year-desc" },
            { name: "Năm cũ nhất", value: "year-asc" }
        ],
        category: [],
        country: [],
        year: []
    });
}

// Helpers ---------------------------------------------------------------------

function kkParseJson(value) {
    if (value && typeof value === "object") return value;
    try { return JSON.parse(value || "{}"); } catch (e) { return {}; }
}

function kkEncode(value) {
    return encodeURIComponent(value == null ? "" : String(value));
}

function kkQuery(filters) {
    var parts = [];
    var keys = ["page", "limit", "category", "country", "year", "sort_field", "sort_type", "sort_lang"];
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (filters[key] !== undefined && filters[key] !== null && filters[key] !== "") {
            parts.push(encodeURIComponent(key) + "=" + kkEncode(filters[key]));
        }
    }

    // VAAPP có thể truyền sort dưới dạng "field-type".
    if (filters.sort && !filters.sort_field) {
        var sortParts = String(filters.sort).split("-");
        if (sortParts.length > 1) {
            parts.push("sort_field=" + kkEncode(sortParts.slice(0, -1).join("-")));
            parts.push("sort_type=" + kkEncode(sortParts[sortParts.length - 1]));
        }
    }
    return parts.length ? "?" + parts.join("&") : "";
}

function kkItems(data) {
    if (!data) return [];
    if (data.data && data.data.items) return data.data.items;
    if (data.items) return data.items;
    if (data.data && data.data.data && data.data.data.items) return data.data.data.items;
    return [];
}

function kkPagination(data) {
    var p = {};
    if (data && data.data && data.data.params && data.data.params.pagination) {
        p = data.data.params.pagination;
    } else if (data && data.pagination) {
        p = data.pagination;
    }
    return {
        currentPage: Number(p.currentPage || p.current_page || 1),
        totalPages: Number(p.totalPages || p.total_pages || p.pageRanges || 1)
    };
}

function kkAbsoluteImage(url, pathImage) {
    if (!url) return "";
    url = String(url);
    if (/^https?:\/\//i.test(url)) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    var base = pathImage || "https://phimimg.com/";
    if (base.charAt(base.length - 1) !== "/") base += "/";
    return base + url.replace(/^\/+/, "");
}

function kkMovieItem(item, pathImage) {
    return {
        id: item.slug || item._id || item.id || "",
        title: item.name || item.title || item.origin_name || "Chưa có tên",
        posterUrl: kkAbsoluteImage(item.thumb_url || item.poster_url || item.poster, pathImage),
        backdropUrl: kkAbsoluteImage(item.poster_url || item.thumb_url, pathImage),
        description: item.content || item.description || "",
        year: item.year || "",
        quality: item.quality || "",
        status: item.episode_current || item.status || "",
        rating: item.tmdb && item.tmdb.vote_average ? Number(item.tmdb.vote_average) : 0,
        duration: item.time || "",
        category: item.category && item.category.length ? item.category[0].name : ""
    };
}

// URL builders ----------------------------------------------------------------

function getUrlList(slug, filtersJson) {
    var filters = kkParseJson(filtersJson);
    var page = Number(filters.page || 1);
    filters.page = page;

    var routes = {
        "": "/v1/api/home",
        "home": "/v1/api/home",
        "phim-moi": "/danh-sach/phim-moi-cap-nhat",
        "phim-bo": "/danh-sach/phim-bo",
        "phim-le": "/danh-sach/phim-le",
        "hoat-hinh": "/danh-sach/hoat-hinh",
        "tv-shows": "/danh-sach/tv-shows",
        "phim-chieu-rap": "/danh-sach/phim-chieu-rap"
    };

    var route = routes[slug];
    if (!route && slug) {
        if (slug.indexOf("the-loai-") === 0) {
            route = "/v1/api/the-loai/" + kkEncode(slug.substring(10));
        } else if (slug.indexOf("quoc-gia-") === 0) {
            route = "/v1/api/quoc-gia/" + kkEncode(slug.substring(9));
        } else if (slug.indexOf("nam-") === 0) {
            route = "/v1/api/nam/" + kkEncode(slug.substring(4));
        } else {
            route = "/v1/api/danh-sach/" + kkEncode(slug);
        }
    }
    if (!route) route = "/v1/api/home";
    return KK_API + route + kkQuery(filters);
}

function getUrlSearch(keyword, filtersJson) {
    var filters = kkParseJson(filtersJson);
    filters.page = Number(filters.page || 1);
    filters.limit = Number(filters.limit || 24);
    return KK_API + "/v1/api/tim-kiem?keyword=" + kkEncode(keyword) + kkQuery(filters);
}

function getUrlDetail(slug) {
    // API chi tiết trả về movie và danh sách episodes trong cùng response.
    return KK_API + "/phim/" + kkEncode(slug);
}

function getUrlCategories() {
    return KK_API + "/the-loai";
}

function getUrlCountries() {
    return KK_API + "/quoc-gia";
}

function getUrlYears() {
    return KK_API + "/nam";
}

// List/search parsers ----------------------------------------------------------

function parseListResponse(raw) {
    try {
        var data = kkParseJson(raw);
        var items = kkItems(data);
        var pathImage = data.pathImage || (data.data && data.data.pathImage) || "";
        var result = [];
        for (var i = 0; i < items.length; i++) {
            result.push(kkMovieItem(items[i], pathImage));
        }
        return JSON.stringify({ items: result, pagination: kkPagination(data) });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(raw) {
    return parseListResponse(raw);
}

// Movie detail parser ----------------------------------------------------------

function parseMovieDetail(raw) {
    try {
        var data = kkParseJson(raw);
        var movie = data.movie || (data.data && data.data.item) || data.item || {};
        var episodeGroups = data.episodes || (data.data && data.data.item && data.data.item.episodes) || [];
        var servers = [];

        for (var s = 0; s < episodeGroups.length; s++) {
            var group = episodeGroups[s] || {};
            var sourceEpisodes = group.server_data || group.episodes || [];
            var episodes = [];

            for (var e = 0; e < sourceEpisodes.length; e++) {
                var ep = sourceEpisodes[e] || {};
                var playUrl = ep.link_m3u8 || ep.link_embed || ep.url || ep.file || "";
                episodes.push({
                    id: playUrl || ep.slug || "",
                    name: ep.name || ("Tập " + (e + 1)),
                    slug: ep.slug || "",
                    headers: { "Referer": KK_SITE + "/" }
                });
            }

            if (episodes.length) {
                servers.push({
                    name: group.server_name || group.name || ("Server " + (s + 1)),
                    episodes: episodes
                });
            }
        }

        var cats = [];
        if (movie.category && movie.category.length) {
            for (var c = 0; c < movie.category.length; c++) cats.push(movie.category[c].name);
        }

        var actors = movie.actor || movie.actors || [];
        var directors = movie.director || movie.directors || [];

        return JSON.stringify({
            id: movie.slug || movie._id || "",
            title: movie.name || movie.origin_name || "Chưa có tên",
            posterUrl: kkAbsoluteImage(movie.poster_url || movie.thumb_url),
            backdropUrl: kkAbsoluteImage(movie.thumb_url || movie.poster_url),
            description: movie.content || movie.description || "",
            servers: servers,
            quality: movie.quality || "",
            year: movie.year || "",
            rating: movie.tmdb && movie.tmdb.vote_average ? Number(movie.tmdb.vote_average) : 0,
            status: movie.episode_current || movie.status || "",
            duration: movie.time || "",
            casts: actors.join ? actors.join(", ") : String(actors || ""),
            director: directors.join ? directors.join(", ") : String(directors || ""),
            category: cats.join(", ")
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "Không thể tải thông tin phim",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: [],
            quality: "",
            year: "",
            rating: 0,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    }
}

// Resolve direct stream / embed ------------------------------------------------

function parseDetailResponse(raw) {
    try {
        var data = kkParseJson(raw);
        if (data.url) {
            return JSON.stringify({
                url: data.url,
                headers: data.headers || { "Referer": KK_SITE + "/" },
                subtitles: data.subtitles || [],
                isEmbed: !!data.isEmbed,
                mimeType: data.mimeType || ""
            });
        }

        var groups = data.episodes || [];
        for (var i = 0; i < groups.length; i++) {
            var eps = groups[i].server_data || [];
            if (eps.length) {
                var url = eps[0].link_m3u8 || eps[0].link_embed || "";
                if (url) {
                    return JSON.stringify({
                        url: url,
                        headers: { "Referer": KK_SITE + "/" },
                        subtitles: [],
                        mimeType: url.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : ""
                    });
                }
            }
        }
    } catch (e) {}

    var text = String(raw || "");
    var m3u8 = text.match(/https?:\\?\/\\?\/[^"'\\\s<>]+?\.m3u8[^"'\\\s<>]*/i);
    if (m3u8) {
        return JSON.stringify({
            url: m3u8[0].replace(/\\\//g, "/").replace(/\\u0026/g, "&"),
            headers: { "Referer": KK_SITE + "/" },
            subtitles: [],
            mimeType: "application/x-mpegURL"
        });
    }

    var iframe = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframe) {
        return JSON.stringify({
            url: iframe[1],
            headers: { "Referer": KK_SITE + "/" },
            subtitles: [],
            isEmbed: true
        });
    }

    return JSON.stringify({ url: "", headers: {}, subtitles: [] });
}

function parseEmbedResponse(raw, sourceUrl) {
    var text = String(raw || "");
    try {
        var data = kkParseJson(raw);
        var direct = data.url || data.file || data.link || data.link_m3u8 || data.stream;
        if (direct) {
            var isHls = String(direct).indexOf(".m3u8") !== -1;
            return JSON.stringify({
                url: direct,
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "",
                headers: { "Referer": sourceUrl || KK_SITE + "/" }
            });
        }
    } catch (e) {}

    var m3u8 = text.match(/https?:\\?\/\\?\/[^"'\\\s<>]+?\.m3u8[^"'\\\s<>]*/i);
    if (m3u8) {
        return JSON.stringify({
            url: m3u8[0].replace(/\\\//g, "/").replace(/\\u0026/g, "&"),
            isEmbed: false,
            mimeType: "application/x-mpegURL",
            headers: { "Referer": sourceUrl || KK_SITE + "/" }
        });
    }

    var mp4 = text.match(/https?:\\?\/\\?\/[^"'\\\s<>]+?\.mp4[^"'\\\s<>]*/i);
    if (mp4) {
        return JSON.stringify({
            url: mp4[0].replace(/\\\//g, "/").replace(/\\u0026/g, "&"),
            isEmbed: false,
            mimeType: "video/mp4",
            headers: { "Referer": sourceUrl || KK_SITE + "/" }
        });
    }

    var iframe = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframe) {
        return JSON.stringify({
            url: iframe[1],
            isEmbed: true,
            headers: { "Referer": sourceUrl || KK_SITE + "/" }
        });
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

// Taxonomy parsers -------------------------------------------------------------

function parseCategoriesResponse(raw) {
    try {
        var data = kkParseJson(raw);
        var items = kkItems(data);
        if (!items.length && data.data && data.data.items) items = data.data.items;
        var result = [];
        for (var i = 0; i < items.length; i++) {
            result.push({ name: items[i].name || "", slug: items[i].slug || "" });
        }
        return JSON.stringify(result);
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(raw) {
    return parseCategoriesResponse(raw);
}

function parseYearsResponse(raw) {
    try {
        var data = kkParseJson(raw);
        var items = kkItems(data);
        if (!items.length && data.data && data.data.items) items = data.data.items;
        var result = [];
        for (var i = 0; i < items.length; i++) {
            var year = typeof items[i] === "object" ? (items[i].year || items[i].name || items[i].slug) : items[i];
            if (year) result.push({ name: String(year), slug: String(year) });
        }
        return JSON.stringify(result);
    } catch (e) {
        return "[]";
    }
}
