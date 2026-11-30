// =============================================================================
// Plugin: NguonC (phim.nguonc.com) - Tích hợp proxy Cloudflare Worker
// =============================================================================

// ⚠️ THAY URL NÀY bằng URL Worker của bạn sau khi deploy
var PROXY_BASE = "https://nguonc-proxy.abc123.workers.dev/?url=";

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_plugin",
        "name": "NguonC",
        "version": "1.0.1",
        "baseUrl": "https://phim.nguonc.com",
        "iconUrl": "https://img.nguonc.com/images/img-09db3eee40f54cb2460578bf4de12a59a794f0bed8f461d9442b4073c20bed2d.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'phim-moi-cap-nhat', title: 'Phim Mới Cập Nhật', type: 'Horizontal', path: '' },
        { slug: 'phim-bo', title: 'Phim Bộ', type: 'Horizontal', path: '' },
        { slug: 'phim-le', title: 'Phim Lẻ', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Hành Động', slug: 'hanh-dong' },
        { name: 'Cổ Trang', slug: 'co-trang' },
        { name: 'Tình Cảm', slug: 'tinh-cam' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    if (slug === 'phim-moi-cap-nhat') {
        return "https://phim.nguonc.com/api/films/phim-moi-cap-nhat?page=" + page;
    }
    return "https://phim.nguonc.com/api/films/danh-sach/" + slug + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return "https://phim.nguonc.com/api/films/search?keyword=" + encodeURIComponent(keyword) + "&page=" + page;
}

function getUrlDetail(slug) {
    return "https://phim.nguonc.com/api/film/" + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function parseListResponse(jsonStr) {
    try {
        var data = JSON.parse(jsonStr);
        if (data.status !== "success" || !data.items) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }
        var items = data.items.map(function(item) {
            return {
                id: item.slug,
                title: item.name,
                posterUrl: item.poster_url || item.thumb_url || "",
                year: item.year || 0,
                quality: item.quality || "",
                status: item.current_episode || ""
            };
        });
        var pag = data.paginate || {};
        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: pag.current_page || 1,
                totalPages: pag.total_page || 1
            }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(jsonStr) {
    return parseListResponse(jsonStr);
}

function parseMovieDetail(jsonStr) {
    try {
        var data = JSON.parse(jsonStr);
        if (data.status !== "success" || !data.movie) {
            return JSON.stringify({ servers: [] });
        }
        var movie = data.movie;
        var servers = [];

        if (data.episodes && Array.isArray(data.episodes)) {
            data.episodes.forEach(function(server) {
                var episodes = [];
                if (server.items && Array.isArray(server.items)) {
                    server.items.forEach(function(ep) {
                        var embedUrl = ep.embed || ep.link || "";
                        // Ghép domain nếu là đường dẫn tương đối
                        if (embedUrl && embedUrl.indexOf('http') !== 0) {
                            embedUrl = 'https://player.nguonc.com/' + embedUrl.replace(/^\//, '');
                        }
                        episodes.push({
                            // ID là URL embed GỐC (chưa proxy) - sẽ được bọc proxy khi phát
                            id: embedUrl,
                            name: ep.name || "Tập ?",
                            slug: ep.slug || ""
                        });
                    });
                }
                if (episodes.length > 0) {
                    servers.push({
                        name: server.server_name || "Server",
                        episodes: episodes
                    });
                }
            });
        }

        return JSON.stringify({
            id: movie.slug,
            title: movie.name,
            posterUrl: movie.poster_url || "",
            backdropUrl: movie.thumb_url || "",
            description: movie.description || "",
            servers: servers,
            quality: movie.quality || "HD",
            year: movie.year || 0,
            rating: 0,
            status: movie.current_episode || "",
            duration: movie.time || "",
            casts: movie.casts || "",
            director: movie.director || "",
            category: movie.category ? Object.values(movie.category).flat().join(", ") : ""
        });
    } catch (e) {
        return JSON.stringify({ servers: [] });
    }
}

/**
 * Bọc URL embed qua proxy Cloudflare Worker.
 * VAXPlayer sẽ tải URL proxy → Worker thêm Referer → streamc.xyz trả video.
 */
function parseDetailResponse(jsonStr) {
    var originalUrl = jsonStr;
    // Nếu đã là URL proxy rồi thì không bọc lại
    if (originalUrl.indexOf(PROXY_BASE) !== 0) {
        originalUrl = PROXY_BASE + encodeURIComponent(originalUrl);
    }
    return JSON.stringify({
        url: originalUrl,
        headers: {
            "Referer": "https://phim.nguonc.com"
        },
        isEmbed: true
    });
}

/**
 * Nếu proxy trả về trang HTML có chứa m3u8/mp4 → trích xuất
 * Nếu không → trả về URL proxy để WebView tải
 */
function parseEmbedResponse(html, sourceUrl) {
    if (!html || typeof html !== 'string') {
        return JSON.stringify({ url: sourceUrl || "", isEmbed: true });
    }
    // Thử trích xuất m3u8 hoặc mp4
    var m = html.match(/(https?:\/\/[^"'\s\\]+?\.(m3u8|mp4)[^"'\s\\]*)/i);
    if (m) {
        return JSON.stringify({
            url: m[1],
            isEmbed: false,
            headers: { "Referer": "https://phim.nguonc.com" }
        });
    }
    // Không trích xuất được → để VAXPlayer dùng WebView tải URL proxy
    return JSON.stringify({
        url: sourceUrl || "",
        isEmbed: true
    });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
