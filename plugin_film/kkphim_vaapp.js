// =============================================================================
// VAAPP Plugin - KKPhim (phimapi.com / phimimg.com)
// =============================================================================

var API_BASE = "https://phimapi.com";
var IMG_CDN = "https://phimimg.com/";

// Hàm hỗ trợ chuẩn hóa URL ảnh từ phimimg.com
function normalizeImageUrl(url) {
    if (!url) return "";
    if (url.indexOf("http://") === 0 || url.indexOf("https://") === 0) {
        return url;
    }
    return IMG_CDN + url.replace(/^\/+/, "");
}

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "kkphim",
        "name": "KKPhim",
        "version": "1.0.3",
        "baseUrl": API_BASE,
        "iconUrl": "https://phimimg.com/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto" // Hỗ trợ cả phát trực tiếp HLS (.m3u8) và dự phòng embed
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'phim-moi-cap-nhat', title: 'Phim Mới Cập Nhật', type: 'Grid', path: '' },
        { slug: 'phim-le', title: 'Phim Lẻ Mới', type: 'Horizontal', path: '' },
        { slug: 'phim-bo', title: 'Phim Bộ Mới', type: 'Horizontal', path: '' },
        { slug: 'hoat-hinh', title: 'Hoạt Hình', type: 'Horizontal', path: '' },
        { slug: 'tv-shows', title: 'TV Shows', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Hành Động', slug: 'hanh-dong' },
        { name: 'Tình Cảm', slug: 'tinh-cam' },
        { name: 'Hài Hước', slug: 'hai-huoc' },
        { name: 'Cổ Trang', slug: 'co-trang' },
        { name: 'Tâm Lý', slug: 'tam-ly' },
        { name: 'Kinh Dị', slug: 'kinh-di' },
        { name: 'Viễn Tưởng', slug: 'vien-tuong' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới cập nhật', value: 'modified.time' },
            { name: 'Năm phát hành', value: 'year' },
            { name: 'Lượt xem', value: '_id' }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var limit = 24;

    // Endpoint riêng cho Phim Mới Cập Nhật
    if (slug === 'phim-moi-cap-nhat') {
        return API_BASE + "/danh-sach/phim-moi-cap-nhat?page=" + page;
    }

    // Các danh sách chuẩn của v1/api
    if (slug === 'phim-le' || slug === 'phim-bo' || slug === 'hoat-hinh' || slug === 'tv-shows') {
        return API_BASE + "/v1/api/danh-sach/" + slug + "?page=" + page + "&limit=" + limit;
    }

    // Mặc định lọc theo thể loại
    return API_BASE + "/v1/api/the-loai/" + slug + "?page=" + page + "&limit=" + limit;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return API_BASE + "/v1/api/tim-kiem?keyword=" + encodeURIComponent(keyword) + "&page=" + page + "&limit=24";
}

function getUrlDetail(slug) {
    // Nếu App truyền thẳng link stream hoặc embed để resolve
    if (slug.indexOf("http://") === 0 || slug.indexOf("https://") === 0) {
        return slug;
    }
    return API_BASE + "/phim/" + slug;
}

function getUrlCategories() { return API_BASE + "/the-loai"; }
function getUrlCountries() { return API_BASE + "/quoc-gia"; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném JSON thô vào đây)
// =============================================================================

function parseListResponse(html) {
    try {
        var json = JSON.parse(html);
        var rawItems = [];
        var currentPage = 1;
        var totalPages = 1;

        // Cấu trúc trả về của /danh-sach/phim-moi-cap-nhat
        if (json.items && Array.isArray(json.items)) {
            rawItems = json.items;
            if (json.pagination) {
                currentPage = json.pagination.currentPage || 1;
                totalPages = json.pagination.totalPages || 1;
            }
        }
        // Cấu trúc trả về của /v1/api/danh-sach/... và /v1/api/tim-kiem
        else if (json.data && Array.isArray(json.data.items)) {
            rawItems = json.data.items;
            if (json.data.params && json.data.params.pagination) {
                var p = json.data.params.pagination;
                currentPage = p.currentPage || 1;
                totalPages = Math.ceil((p.totalItems || 0) / (p.totalItemsPerPage || 24)) || 1;
            }
        }

        var items = rawItems.map(function (item) {
            return {
                id: item.slug || "",
                title: item.name || item.origin_name || "",
                posterUrl: normalizeImageUrl(item.poster_url || item.thumb_url),
                backdropUrl: normalizeImageUrl(item.thumb_url || item.poster_url),
                year: item.year || "",
                quality: item.quality || "",
                episodeCurrent: item.episode_current || ""
            };
        });

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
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
        var json = JSON.parse(html);
        var movie = json.movie || {};
        var episodesData = json.episodes || [];

        var servers = episodesData.map(function (sv) {
            var eps = (sv.server_data || []).map(function (ep) {
                // Ưu tiên link_m3u8 để phát trực tiếp qua ExoPlayer, nếu không có thì dùng link_embed
                var playUrl = ep.link_m3u8 || ep.link_embed || "";
                return {
                    id: playUrl,
                    name: ep.name || ("Tập " + ep.slug),
                    slug: ep.slug || ""
                };
            });
            return {
                name: sv.server_name || "Server",
                episodes: eps
            };
        });

        var cats = (movie.category || []).map(function (c) { return c.name; }).join(", ");
        var casts = Array.isArray(movie.actor) ? movie.actor.join(", ") : "";
        var director = Array.isArray(movie.director) ? movie.director.join(", ") : "";

        return JSON.stringify({
            id: movie.slug || "",
            title: movie.name || "",
            posterUrl: normalizeImageUrl(movie.poster_url),
            backdropUrl: normalizeImageUrl(movie.thumb_url),
            description: (movie.content || "").replace(/<[^>]+>/g, "").trim(),
            servers: servers,
            quality: movie.quality || "HD",
            year: movie.year || 2026,
            rating: (movie.tmdb && movie.tmdb.vote_average) ? movie.tmdb.vote_average : 0,
            status: movie.episode_current || movie.status || "",
            duration: movie.time || "",
            casts: casts,
            director: director,
            category: cats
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
    // Với KKPhim, episode.id đã là URL .m3u8 trực tiếp nên App phát thẳng.
    // Hàm này giữ lại để xử lý dự phòng trường hợp URL là embed.
    var streamMatch = html.match(/https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/i);
    if (streamMatch) {
        return JSON.stringify({
            url: streamMatch[0],
            headers: {
                "Referer": "https://phimapi.com/"
            },
            subtitles: [],
            mimeType: "application/x-mpegURL"
        });
    }

    return JSON.stringify({
        url: "",
        headers: {
            "Referer": "https://phimapi.com/"
        },
        subtitles: []
    });
}

function parseEmbedResponse(html, sourceUrl) {
    var streamMatch = html.match(/https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/i);
    if (streamMatch) {
        return JSON.stringify({
            url: streamMatch[0],
            isEmbed: false,
            mimeType: "application/x-mpegURL",
            headers: { "Referer": sourceUrl || "https://phimapi.com/" }
        });
    }
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) {
    try {
        var data = JSON.parse(html);
        var list = Array.isArray(data) ? data : (data.data && data.data.items ? data.data.items : []);
        return JSON.stringify(list.map(function (c) {
            return { name: c.name, slug: c.slug };
        }));
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(html) {
    return parseCategoriesResponse(html);
}

function parseYearsResponse(html) {
    return "[]";
}
