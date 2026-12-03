// =============================================================================
// VAAPP Plugin: NguồnC Phim (phim.nguonc.com)
// =============================================================================

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_phim",
        "name": "NguồnC Phim",
        "version": "1.0.0",
        "baseUrl": "https://phim.nguonc.com",
        "iconUrl": "https://phim.nguonc.com/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi-cap-nhat", title: "Phim Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Phim Bộ", slug: "phim-bo" },
        { name: "Phim Lẻ", slug: "phim-le" },
        { name: "TV Shows", slug: "tv-shows" },
        { name: "Hoạt Hình", slug: "hoat-hinh" }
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
    if (slug === "phim-moi-cap-nhat") {
        return "https://phim.nguonc.com/api/films/phim-moi-cap-nhat?page=" + page;
    }
    return "https://phim.nguonc.com/api/films/danh-sach/" + slug + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return "https://phim.nguonc.com/api/films/search?keyword=" + encodeURIComponent(keyword) + "&page=" + page;
}

function getUrlDetail(slug) {
    // Nếu slug đã là link embed đầy đủ (truyền từ episode.id) thì trả về chính nó
    if (slug && slug.indexOf("http") === 0) {
        return slug;
    }
    return "https://phim.nguonc.com/api/film/" + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

function parseListResponse(rawJson) {
    try {
        var data = JSON.parse(rawJson);
        var rawItems = data.items || [];
        var items = rawItems.map(function(item) {
            return {
                id: item.slug,
                title: item.name || item.original_name || "",
                posterUrl: item.poster_url || item.thumb_url || "",
                quality: item.quality || "",
                episodeText: item.current_episode || ""
            };
        });

        var paginate = data.paginate || {};
        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: paginate.current_page || 1,
                totalPages: paginate.total_page || 1
            }
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(rawJson) {
    return parseListResponse(rawJson);
}

function parseMovieDetail(rawJson) {
    try {
        var data = JSON.parse(rawJson);
        var movie = data.movie || data;

        // Gom tên thể loại từ object category của NguồnC
        var categories = [];
        if (movie.category && typeof movie.category === "object") {
            Object.keys(movie.category).forEach(function(key) {
                var group = movie.category[key];
                if (group && Array.isArray(group.list)) {
                    group.list.forEach(function(c) {
                        if (c && c.name) categories.push(c.name);
                    });
                }
            });
        }

        // Bóc tách danh sách server và từng tập (132 tập với phim Tế Công)
        var servers = (movie.episodes || []).map(function(srv, sIdx) {
            var episodes = (srv.items || []).map(function(ep, eIdx) {
                return {
                    id: ep.embed || "",
                    name: ep.name ? ("Tập " + ep.name) : ("Tập " + (eIdx + 1)),
                    slug: ep.slug || ("tap-" + (eIdx + 1))
                };
            }).filter(function(ep) {
                return ep.id !== "";
            });

            return {
                name: srv.server_name || ("Server " + (sIdx + 1)),
                episodes: episodes
            };
        });

        return JSON.stringify({
            id: movie.slug || "",
            title: movie.name || "",
            posterUrl: movie.poster_url || movie.thumb_url || "",
            backdropUrl: movie.thumb_url || movie.poster_url || "",
            description: movie.description || "",
            servers: servers,
            quality: movie.quality || "HD",
            year: movie.year || 0,
            rating: 0,
            status: movie.current_episode || "",
            duration: movie.time || "",
            casts: movie.casts || "",
            director: movie.director || "",
            category: categories.join(", ")
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "",
            servers: []
        });
    }
}

function parseDetailResponse(input) {
    var raw = (input || "").trim();

    // Nếu App truyền thẳng URL embed (từ episode.id) hoặc HTML chứa iframe streamc
    var url = "";
    if (/^https?:\/\//i.test(raw)) {
        url = raw;
    } else {
        var match = raw.match(/(https?:\/\/[^"'\s<>]+streamc\.xyz\/embed\.php\?hash=[a-zA-Z0-9]+)/i);
        if (match) url = match[1];
    }

    return JSON.stringify({
        url: url,
        headers: {
            "Referer": "https://phim.nguonc.com/",
            "User-Agent": "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
        },
        subtitles: []
    });
}

function parseEmbedResponse(html, sourceUrl) {
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
