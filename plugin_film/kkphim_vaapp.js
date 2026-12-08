// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

var IMAGE_CDN_BASE = "https://phimimg.com/";
var API_BASE = "https://phimapi.com";

function getManifest() {
    return JSON.stringify({
        "id": "kkphim",
        "name": "KKPhim",
        "version": "1.0.2",
        "baseUrl": API_BASE,
        "iconUrl": "https://raw.githubusercontent.com/youngbi/repo/main/plugins/kkphim.png",
        "isEnabled": true,
        "type": "MOVIE"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'phim-chieu-rap', title: 'Phim Chiếu Rạp', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'phim-bo', title: 'Phim Bộ', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'phim-le', title: 'Phim Lẻ', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'hoat-hinh', title: 'Hoạt Hình', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'tv-shows', title: 'TV Shows', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'subteam', title: 'Subteam', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'phim-thuyet-minh', title: 'Phim Thuyết Minh', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'phim-long-tieng', title: 'Phim Lồng Tiếng', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'phim-moi-cap-nhat-v3', title: 'Phim Mới Cập Nhật', type: 'Grid', path: 'danh-sach' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Phim mới', slug: 'phim-moi-cap-nhat-v3' },
        { name: 'Phim bộ', slug: 'phim-bo' },
        { name: 'Phim lẻ', slug: 'phim-le' },
        { name: 'TV shows', slug: 'tv-shows' },
        { name: 'Hoạt hình', slug: 'hoat-hinh' },
        { name: 'Phim vietsub', slug: 'phim-vietsub' },
        { name: 'Phim thuyết minh', slug: 'phim-thuyet-minh' },
        { name: 'Phim lồng tiếng', slug: 'phim-long-tieng' },
        { name: 'Subteam', slug: 'subteam' },
        { name: 'Phim chiếu rạp', slug: 'phim-chieu-rap' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Thời gian cập nhật', value: 'modified.time' },
            { name: 'Năm phát hành', value: 'year' },
            { name: 'Theo ID', value: '_id' }
        ]
    });
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    try {
        var filters = JSON.parse(filtersJson || "{}");
        var page = filters.page || 1;
        var limit = filters.limit || 24;

        var listSlugs = [
            'phim-vietsub', 'subteam', 'phim-thuyet-minh', 'phim-long-tieng',
            'phim-bo', 'phim-le', 'hoat-hinh', 'tv-shows', 'phim-chieu-rap',
            'phim-moi-cap-nhat', 'phim-moi-cap-nhat-v3'
        ];

        var typeList = (slug === 'phim-moi') ? 'phim-moi-cap-nhat-v3' : slug;

        if (typeList === 'phim-moi-cap-nhat-v3') {
            return API_BASE + "/danh-sach/phim-moi-cap-nhat-v3?page=" + page + "&limit=" + limit;
        }

        var basePath = listSlugs.indexOf(typeList) !== -1 ? "danh-sach" : "the-loai";
        var url = API_BASE + "/v1/api/" + basePath + "/" + typeList + "?page=" + page + "&limit=" + limit;

        if (filters.country) url += "&country=" + encodeURIComponent(filters.country);
        if (filters.year) url += "&year=" + encodeURIComponent(filters.year);
        if (filters.category) url += "&category=" + encodeURIComponent(filters.category);
        if (filters.sort) url += "&sort_field=" + encodeURIComponent(filters.sort);

        return url;
    } catch (e) {
        return API_BASE + "/v1/api/danh-sach/" + slug;
    }
}

function getUrlSearch(keyword, filtersJson) {
    try {
        var filters = JSON.parse(filtersJson || "{}");
        var limit = filters.limit || 24;
        var page = filters.page || 1;
        return API_BASE + "/v1/api/tim-kiem?keyword=" + encodeURIComponent(keyword || "") + "&page=" + page + "&limit=" + limit;
    } catch (e) {
        return API_BASE + "/v1/api/tim-kiem?keyword=" + encodeURIComponent(keyword || "");
    }
}

function getUrlDetail(slug) {
    return API_BASE + "/phim/" + encodeURIComponent(slug || "");
}

function getUrlCategories() { return API_BASE + "/the-loai"; }
function getUrlCountries() { return API_BASE + "/quoc-gia"; }
function getUrlYears() { return ""; }

// =============================================================================
// STREAM & PARSERS
// =============================================================================

function normalizeStreamUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    var trimmed = rawUrl.trim();
    if (trimmed.indexOf("//") === 0) return "https:" + trimmed;
    return trimmed;
}

function detectStreamType(url) {
    if (!url) return "none";
    var lower = url.toLowerCase();
    if (lower.indexOf(".m3u8") !== -1) return "hls";
    if (lower.indexOf(".mp4") !== -1) return "mp4";
    return "embed";
}

function parseListResponse(apiResponseJson) {
    try {
        var response = JSON.parse(apiResponseJson || "{}");
        var data = response.data || {};
        var items = [];

        if (Array.isArray(data)) {
            items = data;
        } else if (Array.isArray(data.items)) {
            items = data.items;
        } else if (Array.isArray(response.items)) {
            items = response.items;
        }

        var params = data.params || {};
        var pagination = response.pagination || params.pagination || {};
        var totalItems = pagination.totalItems || items.length;
        var itemsPerPage = pagination.totalItemsPerPage || 24;

        var movies = items.map(function (item) {
            return {
                id: item.slug || "",
                title: item.name || "",
                posterUrl: getPosterUrl(item.poster_url),
                backdropUrl: getPosterUrl(item.thumb_url),
                year: item.year || 0,
                quality: item.quality || "",
                episode_current: item.episode_current || "",
                lang: item.lang || ""
            };
        });

        return JSON.stringify({
            items: movies,
            pagination: {
                currentPage: pagination.currentPage || 1,
                totalPages: Math.max(1, Math.ceil(totalItems / itemsPerPage)),
                totalItems: totalItems,
                itemsPerPage: itemsPerPage
            }
        });
    } catch (error) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(apiResponseJson) {
    return parseListResponse(apiResponseJson);
}

function parseMovieDetail(apiResponseJson) {
    try {
        var response = JSON.parse(apiResponseJson || "{}");
        var movie = response.movie || {};
        var episodes = Array.isArray(response.episodes) ? response.episodes : [];

        var servers = [];
        for (var s = 0; s < episodes.length; s++) {
            var server = episodes[s] || {};
            var serverEpisodes = [];
            var rawList = Array.isArray(server.server_data) ? server.server_data : [];

            for (var i = 0; i < rawList.length; i++) {
                var ep = rawList[i] || {};
                var m3u8Url = normalizeStreamUrl(ep.link_m3u8);
                var embedUrl = normalizeStreamUrl(ep.link_embed);
                var primaryUrl = m3u8Url || embedUrl;
                var fallbackUrl = m3u8Url ? embedUrl : "";

                if (primaryUrl) {
                    serverEpisodes.push({
                        id: primaryUrl,
                        streamUrl: primaryUrl,
                        m3u8Url: m3u8Url,
                        embedUrl: embedUrl,
                        fallbackUrl: fallbackUrl,
                        streamType: detectStreamType(primaryUrl),
                        name: ep.name || ("Tập " + (i + 1)),
                        slug: ep.slug || ""
                    });
                }
            }

            if (serverEpisodes.length > 0) {
                servers.push({
                    name: server.server_name || ("Server " + (s + 1)),
                    episodes: serverEpisodes
                });
            }
        }

        var categories = (Array.isArray(movie.category) ? movie.category : [])
            .map(function (c) { return c.name; }).filter(Boolean).join(", ");
        var countries = (Array.isArray(movie.country) ? movie.country : [])
            .map(function (c) { return c.name; }).filter(Boolean).join(", ");
        var directors = (Array.isArray(movie.director) ? movie.director : [])
            .filter(Boolean).join(", ");
        var actors = (Array.isArray(movie.actor) ? movie.actor : [])
            .filter(Boolean).join(", ");

        var ratingValue = 0;
        var tmdbId = "";
        var tmdbSeason = 0;
        var tmdbType = "";
        if (movie.tmdb) {
            if (movie.tmdb.vote_average) ratingValue = movie.tmdb.vote_average;
            if (movie.tmdb.id) tmdbId = String(movie.tmdb.id);
            if (movie.tmdb.season) tmdbSeason = parseInt(movie.tmdb.season, 10) || 0;
            if (movie.tmdb.type) tmdbType = String(movie.tmdb.type);
        }

        return JSON.stringify({
            id: movie.slug || "",
            title: movie.name || "",
            originName: movie.origin_name || "",
            posterUrl: getPosterUrl(movie.poster_url),
            backdropUrl: getPosterUrl(movie.thumb_url),
            description: (movie.content || "").replace(/<[^>]*>/g, ""),
            year: movie.year || 0,
            rating: ratingValue,
            quality: movie.quality || "",
            duration: movie.time || "",
            servers: servers,
            episode_current: movie.episode_current || "",
            lang: movie.lang || "",
            category: categories,
            country: countries,
            director: directors,
            casts: actors,
            status: movie.status || "",
            tmdbId: tmdbId,
            tmdbSeason: tmdbSeason,
            tmdbType: tmdbType
        });
    } catch (error) {
        return "null";
    }
}

/**
 * Hỗ trợ cả trường hợp đầu vào là JSON chi tiết phim hoặc chuỗi URL trực tiếp (m3u8 / embed).
 */
function parseDetailResponse(inputJsonOrUrl) {
    try {
        var raw = (inputJsonOrUrl || "").trim();
        var streamUrl = "";
        var fallbackUrl = "";

        if (raw.indexOf("{") === 0) {
            var parsed = JSON.parse(raw);
            if (parsed.movie || parsed.episodes) {
                var detail = JSON.parse(parseMovieDetail(raw) || "null");
                var firstEp = detail && detail.servers && detail.servers[0] && detail.servers[0].episodes
                    ? detail.servers[0].episodes[0]
                    : null;
                if (firstEp) {
                    streamUrl = firstEp.streamUrl || "";
                    fallbackUrl = firstEp.fallbackUrl || "";
                }
            } else {
                streamUrl = normalizeStreamUrl(parsed.url || parsed.streamUrl || parsed.link_m3u8 || parsed.link_embed || "");
                fallbackUrl = normalizeStreamUrl(parsed.fallbackUrl || parsed.link_embed || "");
            }
        } else {
            streamUrl = normalizeStreamUrl(raw);
        }

        var streamType = detectStreamType(streamUrl);
        return JSON.stringify({
            url: streamUrl,
            fallbackUrl: fallbackUrl,
            streamType: streamType,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Referer": API_BASE + "/"
            },
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            fallbackUrl: "",
            streamType: "none",
            headers: {
                "User-Agent": "Mozilla/5.0",
                "Referer": API_BASE + "/"
            },
            subtitles: []
        });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    try {
        var response = JSON.parse(apiResponseJson || "{}");
        var data = response.data || {};
        var items = Array.isArray(data.items) ? data.items : (Array.isArray(response.items) ? response.items : (Array.isArray(response) ? response : []));
        return JSON.stringify(items.map(function (i) {
            return { name: i.name, slug: i.slug };
        }));
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(apiResponseJson) {
    try {
        var response = JSON.parse(apiResponseJson || "{}");
        var data = response.data || {};
        var items = Array.isArray(data.items) ? data.items : (Array.isArray(response.items) ? response.items : (Array.isArray(response) ? response : []));
        return JSON.stringify(items.map(function (i) {
            return { name: i.name, value: i.slug };
        }));
    } catch (e) {
        return "[]";
    }
}

function parseYearsResponse(apiResponseJson) {
    return "[]";
}

function getPosterUrl(path) {
    if (!path) return "";
    var cleanPath = String(path).trim();
    if (cleanPath.indexOf("http://") === 0 || cleanPath.indexOf("https://") === 0) {
        return cleanPath;
    }
    cleanPath = cleanPath.replace(/^\/+/, "");
    return IMAGE_CDN_BASE + cleanPath;
}
