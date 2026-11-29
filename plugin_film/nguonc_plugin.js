// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================
function getManifest() {
    return JSON.stringify({
        id: "phim_nguonc",
        name: "Nguồn C",
        version: "1.0.0",
        baseUrl: "https://phim.nguonc.com",
        iconUrl: "https://phim.nguonc.com/favicon.ico",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "embed"   // embed.streamc.xyz cần WebView
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi-cap-nhat", title: "Phim Mới Cập Nhật", type: "Horizontal", path: "films/phim-moi-cap-nhat" },
        { slug: "tv-shows",          title: "TV Shows",          type: "Horizontal", path: "films/danh-sach/tv-shows" },
        { slug: "phim-le",           title: "Phim Lẻ",           type: "Horizontal", path: "films/danh-sach/phim-le" },
        { slug: "phim-bo",           title: "Phim Bộ",           type: "Horizontal", path: "films/danh-sach/phim-bo" },
        { slug: "phim-vietsub",      title: "Phim Vietsub",      type: "Horizontal", path: "films/ngon-ngu/vietsub" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hành Động",      slug: "hanh-dong" },
        { name: "Tình Cảm",       slug: "tinh-cam" },
        { name: "Hài Hước",       slug: "hai-huoc" },
        { name: "Kinh Dị",        slug: "kinh-di" },
        { name: "Viễn Tưởng",     slug: "vien-tuong" },
        { name: "Phiêu Lưu",      slug: "phieu-luu" },
        { name: "Hoạt Hình",      slug: "hoat-hinh" },
        { name: "Võ Thuật",       slug: "vo-thuat" },
        { name: "Cổ Trang",       slug: "co-trang" },
        { name: "Hình Sự",        slug: "hinh-su" },
        { name: "Tâm Lý",         slug: "tam-ly" },
        { name: "Thần Thoại",     slug: "than-thoai" },
        { name: "Chính Kịch",     slug: "chinh-kich" },
        { name: "Gia Đình",       slug: "gia-dinh" },
        { name: "Chính Kịch",     slug: "chinh-kich" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [],
        category: [
            { name: "Hành Động",  slug: "hanh-dong" },
            { name: "Tình Cảm",   slug: "tinh-cam" },
            { name: "Hài Hước",   slug: "hai-huoc" },
            { name: "Kinh Dị",    slug: "kinh-di" },
            { name: "Viễn Tưởng", slug: "vien-tuong" },
            { name: "Hoạt Hình",  slug: "hoat-hinh" },
            { name: "Cổ Trang",   slug: "co-trang" }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================
var BASE = "https://phim.nguonc.com/api";

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;

    // Slug đặc biệt cho các section home
    if (slug === "phim-moi-cap-nhat") {
        return BASE + "/films/phim-moi-cap-nhat?page=" + page;
    }
    if (slug === "phim-vietsub") {
        return BASE + "/films/ngon-ngu/vietsub?page=" + page;
    }
    if (slug === "phim-le" || slug === "phim-bo" || slug === "tv-shows") {
        return BASE + "/films/danh-sach/" + slug + "?page=" + page;
    }
    // Mặc định: coi slug là thể loại
    return BASE + "/films/the-loai/" + slug + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return BASE + "/films/search?keyword=" + encodeURIComponent(keyword) + "&page=" + page;
}

function getUrlDetail(slug) {
    return BASE + "/film/" + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries()  { return ""; }
function getUrlYears()      { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

/**
 * Parse danh sách phim (JSON từ API)
 */
function parseListResponse(html) {
    try {
        var data = JSON.parse(html);
        if (data.status !== "success" || !data.items) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }
        var items = [];
        for (var i = 0; i < data.items.length; i++) {
            var it = data.items[i];
            items.push({
                id:          it.slug,
                title:       it.name || "",
                originalTitle: it.original_name || "",
                posterUrl:   it.thumb_url || it.poster_url || "",
                backdropUrl: it.poster_url || "",
                year:        parseInt(it.year) || 0,
                description: (it.description || "").replace(/<[^>]+>/g, ""),
                quality:     it.quality || "",
                episode:     it.current_episode || "",
                language:    it.language || ""
            });
        }
        var p = data.paginate || {};
        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: p.current_page || 1,
                totalPages:  p.total_page || 1
            }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

/**
 * Parse chi tiết phim
 */
function parseMovieDetail(html) {
    try {
        var data = JSON.parse(html);
        if (data.status !== "success" || !data.movie) {
            return JSON.stringify({});
        }
        var m = data.movie;

        // Build servers
        var servers = [];
        var eps = m.episodes || [];
        for (var s = 0; s < eps.length; s++) {
            var server = eps[s];
            var epList = [];
            var items = server.items || [];
            for (var i = 0; i < items.length; i++) {
                var ep = items[i];
                epList.push({
                    id:   ep.embed,   // Dùng embed URL làm id → parseDetailResponse trả về luôn
                    name: "Tập " + ep.name,
                    slug: ep.slug
                });
            }
            servers.push({
                name: server.server_name || ("Server " + (s + 1)),
                episodes: epList
            });
        }

        // Category text
        var catText = "";
        if (m.category) {
            for (var key in m.category) {
                var list = m.category[key].list || [];
                for (var k = 0; k < list.length; k++) {
                    if (catText) catText += ", ";
                    catText += list[k].name;
                }
            }
        }

        var result = {
            id:          m.slug,
            title:       m.name || "",
            originalTitle: m.original_name || "",
            posterUrl:   m.thumb_url || m.poster_url || "",
            backdropUrl: m.poster_url || "",
            description: (m.description || "").replace(/<[^>]+>/g, ""),
            servers:     servers,
            quality:     m.quality || "HD",
            year:        parseInt(m.year) || 0,
            rating:      0,
            status:      m.current_episode || "",
            duration:    m.time || "",
            casts:       m.casts || "",
            director:    m.director || "",
            category:    catText,
            language:    m.language || ""
        };
        return JSON.stringify(result);
    } catch (e) {
        return JSON.stringify({});
    }
}

/**
 * Parse link video cuối cùng.
 * Vì episode.id = embed URL (https://embed.streamc.xyz/embed.php?hash=...),
 * ta trả về luôn dưới dạng embed để player WebView load.
 */
function parseDetailResponse(html) {
    // html ở đây chính là embed URL (do episode.id truyền vào)
    var url = (html || "").trim();
    if (!url) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
    return JSON.stringify({
        url: url,
        isEmbed: true,
        headers: {
            "Referer": "https://phim.nguonc.com/"
        }
    });
}

/**
 * Xử lý embed nhiều bước (nếu embed.streamc.xyz redirect qua iframe khác)
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        // Tìm iframe src
        var iframeMatch = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            var nextUrl = iframeMatch[1];
            if (nextUrl.indexOf("http") !== 0) {
                // Relative URL
                var base = sourceUrl.match(/^https?:\/\/[^\/]+/);
                nextUrl = (base ? base[0] : "https://embed.streamc.xyz") + nextUrl;
            }
            return JSON.stringify({ url: nextUrl, isEmbed: true });
        }

        // Tìm file HLS/MP4 trực tiếp
        var fileMatch = html.match(/["']file["']\s*:\s*["'](https?:[^"']+)["']/) ||
                        html.match(/source\s+src=["'](https?:[^"']+)["']/);
        if (fileMatch && fileMatch[1]) {
            var videoUrl = fileMatch[1].replace(/\\\//g, "/");
            var mime = "video/mp4";
            if (videoUrl.indexOf(".m3u8") !== -1) mime = "application/x-mpegURL";
            return JSON.stringify({
                url: videoUrl,
                isEmbed: false,
                mimeType: mime,
                headers: { "Referer": "https://embed.streamc.xyz/" }
            });
        }
    } catch (e) {}

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html)  { return "[]"; }
function parseYearsResponse(html)      { return "[]"; }
