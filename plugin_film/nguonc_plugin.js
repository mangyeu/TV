// =============================================================================
// NHÓM 1: CẤU HÌNH
// =============================================================================
function getManifest() {
    return JSON.stringify({
        id: "phim_nguonc",
        name: "Nguồn C",
        version: "1.0.1",            // ↑ bump version để app cập nhật
        baseUrl: "https://phim.nguonc.com",
        iconUrl: "https://phim.nguonc.com/favicon.ico",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "auto"           // ← ĐỔI: auto để ưu tiên ExoPlayer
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
        { name: "Hành Động",  slug: "hanh-dong" },
        { name: "Tình Cảm",   slug: "tinh-cam" },
        { name: "Hài Hước",   slug: "hai-huoc" },
        { name: "Kinh Dị",    slug: "kinh-di" },
        { name: "Viễn Tưởng", slug: "vien-tuong" },
        { name: "Phiêu Lưu",  slug: "phieu-luu" },
        { name: "Hoạt Hình",  slug: "hoat-hinh" },
        { name: "Võ Thuật",   slug: "vo-thuat" },
        { name: "Cổ Trang",   slug: "co-trang" },
        { name: "Hình Sự",    slug: "hinh-su" },
        { name: "Tâm Lý",     slug: "tam-ly" },
        { name: "Thần Thoại", slug: "than-thoai" },
        { name: "Chính Kịch", slug: "chinh-kich" },
        { name: "Gia Đình",   slug: "gia-dinh" }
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
    if (slug === "phim-moi-cap-nhat") return BASE + "/films/phim-moi-cap-nhat?page=" + page;
    if (slug === "phim-vietsub")      return BASE + "/films/ngon-ngu/vietsub?page=" + page;
    if (slug === "phim-le" || slug === "phim-bo" || slug === "tv-shows")
        return BASE + "/films/danh-sach/" + slug + "?page=" + page;
    return BASE + "/films/the-loai/" + slug + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return BASE + "/films/search?keyword=" + encodeURIComponent(keyword) + "&page=" + page;
}

function getUrlDetail(slug) { return BASE + "/film/" + slug; }
function getUrlCategories() { return ""; }
function getUrlCountries()  { return ""; }
function getUrlYears()      { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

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
                id:            it.slug,
                title:         it.name || "",
                originalTitle: it.original_name || "",
                posterUrl:     it.thumb_url || it.poster_url || "",
                backdropUrl:   it.poster_url || "",
                year:          parseInt(it.year) || 0,
                description:   (it.description || "").replace(/<[^>]+>/g, ""),
                quality:       it.quality || "",
                episode:       it.current_episode || "",
                language:      it.language || ""
            });
        }
        var p = data.paginate || {};
        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: p.current_page || 1,
                totalPages:  p.total_page  || 1
            }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) { return parseListResponse(html); }

function parseMovieDetail(html) {
    try {
        var data = JSON.parse(html);
        if (data.status !== "success" || !data.movie) return JSON.stringify({});
        var m = data.movie;

        var servers = [];
        var eps = m.episodes || [];
        for (var s = 0; s < eps.length; s++) {
            var server = eps[s];
            var epList = [];
            var items = server.items || [];
            for (var i = 0; i < items.length; i++) {
                var ep = items[i];
                // ★ Dùng embed URL làm id → parseDetailResponse sẽ fetch & parse ra link video
                epList.push({
                    id:   ep.embed,
                    name: "Tập " + ep.name,
                    slug: ep.slug
                });
            }
            servers.push({
                name: server.server_name || ("Server " + (s + 1)),
                episodes: epList
            });
        }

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

        return JSON.stringify({
            id:            m.slug,
            title:         m.name || "",
            originalTitle: m.original_name || "",
            posterUrl:     m.thumb_url || m.poster_url || "",
            backdropUrl:   m.poster_url || "",
            description:   (m.description || "").replace(/<[^>]+>/g, ""),
            servers:       servers,
            quality:       m.quality || "HD",
            year:          parseInt(m.year) || 0,
            rating:        0,
            status:        m.current_episode || "",
            duration:      m.time || "",
            casts:         m.casts || "",
            director:      m.director || "",
            category:      catText,
            language:      m.language || ""
        });
    } catch (e) {
        return JSON.stringify({});
    }
}

/**
 * ★ HÀM QUAN TRỌNG NHẤT: Fetch embed URL → bảo App fetch tiếp để parse ra link video
 * Trả về { url: embedUrl, isEmbed: true } → App sẽ GET url đó → gọi parseEmbedResponse()
 */
function parseDetailResponse(html) {
    var url = (html || "").trim();
    if (!url) return JSON.stringify({ url: "", isEmbed: false });
    return JSON.stringify({
        url: url,
        isEmbed: true,    // ← Bảo App fetch tiếp embed URL
        headers: {
            "Referer":    "https://phim.nguonc.com/",
            "Origin":     "https://phim.nguonc.com",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
    });
}

/**
 * ★ Parse HTML của embed.streamc.xyz để lấy link video trực tiếp
 * Xử lý nhiều trường hợp:
 *  - Link .m3u8 / .mp4 trong biến JS
 *  - Link trong sources:[{file:"..."}]
 *  - Redirect qua iframe khác
 */
function parseEmbedResponse(html, sourceUrl) {
    var commonHeaders = {
        "Referer":    "https://embed.streamc.xyz/",
        "Origin":     "https://embed.streamc.xyz",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    };

    try {
        // 1) Tìm link m3u8/mp4 trực tiếp trong JS
        //    Các pattern thường gặp: file:"...", sources:[{file:"..."}], src:"..."
        var patterns = [
            /["']?file["']?\s*[:=]\s*["'](https?:[^"'\s]+\.m3u8[^"'\s]*)/i,
            /["']?file["']?\s*[:=]\s*["'](https?:[^"'\s]+\.mp4[^"'\s]*)/i,
            /["']?source["']?\s*[:=]\s*["'](https?:[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*)/i,
            /["']?src["']?\s*[:=]\s*["'](https?:[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*)/i,
            /["']?url["']?\s*[:=]\s*["'](https?:[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*)/i,
            /(https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/i,
            /(https?:\/\/[^\s"'<>]+\.mp4[^\s"'<>]*)/i
        ];

        for (var i = 0; i < patterns.length; i++) {
            var m = html.match(patterns[i]);
            if (m && m[1]) {
                var videoUrl = m[1].replace(/\\\//g, "/").replace(/\\u0026/g, "&");
                var mime = videoUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4";
                return JSON.stringify({
                    url: videoUrl,
                    isEmbed: false,
                    mimeType: mime,
                    headers: commonHeaders
                });
            }
        }

        // 2) Tìm playlist JSON dạng [{file:"..."}]
        var playlistMatch = html.match(/\[\s*\{[^}]*["']?file["']?\s*:\s*["']([^"']+)["'][^}]*\}\s*\]/);
        if (playlistMatch && playlistMatch[1]) {
            var vUrl = playlistMatch[1].replace(/\\\//g, "/");
            return JSON.stringify({
                url: vUrl,
                isEmbed: false,
                mimeType: vUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: commonHeaders
            });
        }

        // 3) Tìm iframe con → fetch tiếp
        var iframeMatch = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            var nextUrl = iframeMatch[1];
            if (nextUrl.indexOf("http") !== 0) {
                var base = sourceUrl.match(/^https?:\/\/[^\/]+/);
                nextUrl = (base ? base[0] : "https://embed.streamc.xyz") + nextUrl;
            }
            // Tránh lặp vô hạn với chính nó
            if (nextUrl !== sourceUrl) {
                return JSON.stringify({ url: nextUrl, isEmbed: true, headers: commonHeaders });
            }
        }

        // 4) Tìm link redirect trong JS: window.location = "..."
        var redirMatch = html.match(/window\.location(?:\.href)?\s*=\s*["'](https?:[^"']+)["']/);
        if (redirMatch && redirMatch[1]) {
            return JSON.stringify({ url: redirMatch[1], isEmbed: true, headers: commonHeaders });
        }

    } catch (e) {
        // ignore
    }

    // Không tìm thấy → trả về rỗng, App sẽ fallback sang WebView nếu playerType="auto"
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html)  { return "[]"; }
function parseYearsResponse(html)      { return "[]"; }
