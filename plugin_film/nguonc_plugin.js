// =============================================================================
// Plugin: NguonC (phim.nguonc.com)
// Dựa trên mẫu VAAPP Plugin Template
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_plugin",
        "name": "NguonC",
        "version": "1.0.0",
        "baseUrl": "https://phim.nguonc.com",
        "iconUrl": "https://img.nguonc.com/images/img-09db3eee40f54cb2460578bf4de12a59a794f0bed8f461d9442b4073c20bed2d.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed" // Quan trọng: API trả về liên kết embed, cần WebView để phát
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
// NHÓM 2: SINH URL (Trỏ đến API của NguonC)
// =============================================================================

// NguonC API: /api/films/danh-sach/{slug}?page={page}
function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    // Nếu slug là 'phim-moi-cap-nhat' thì dùng endpoint khác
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
// NHÓM 3: PARSER (Xử lý JSON từ API)
// =============================================================================

/**
 * Phân tích cú pháp JSON danh sách phim.
 * API trả về: { status: "success", items: [...], paginate: {...} }
 */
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

/**
 * Phân tích cú pháp chi tiết phim.
 * API trả về: { status: "success", movie: {...}, episodes: [{ server_name: "...", items: [{ name, slug, embed, ... }] }] }
 */
function parseMovieDetail(jsonStr) {
    try {
        var data = JSON.parse(jsonStr);
        if (data.status !== "success" || !data.movie) {
            return JSON.stringify({ servers: [] });
        }

        var movie = data.movie;
        var servers = [];

        // API thường trả về episodes dưới dạng mảng các server
        if (data.episodes && Array.isArray(data.episodes)) {
            data.episodes.forEach(function(server) {
                var episodes = [];
                if (server.items && Array.isArray(server.items)) {
                    server.items.forEach(function(ep) {
                        episodes.push({
                            // ID ở đây là liên kết embed, App sẽ dùng trực tiếp để phát
                            id: ep.embed || ep.link || "",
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
 * Vì các liên kết trong episodes đã là embed URL (ví dụ player.nguonc.com/...),
 * nên trả về trực tiếp để App phát bằng WebView.
 */
function parseDetailResponse(jsonStr) {
    // jsonStr ở đây thực tế là id của tập (liên kết embed) từ parseMovieDetail
    // Trong mẫu, nếu id là URL, App sẽ gọi hàm này, nhưng chúng ta có thể trả về trực tiếp
    return JSON.stringify({
        url: jsonStr, // Giả sử App truyền thẳng liên kết embed vào đây
        headers: {
            "Referer": "https://phim.nguonc.com"
        },
        isEmbed: true
    });
}

function parseEmbedResponse(html, sourceUrl) {
    // Nếu embed page chứa liên kết phát trực tiếp (m3u8), có thể thử phân tích cú pháp tại đây
    // Nhưng NguonC thường phát trực tiếp trong iframe của bên thứ ba, nên trả về rỗng
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
