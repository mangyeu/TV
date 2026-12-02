// =============================================================================
// VAAPP Plugin — Phimbet.top
// =============================================================================

var BASE_URL = "https://phimbet.top";

// =============================================================================
// NHÓM 1: CẤU HÌNH
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "phimbet_top",
        "name": "Phimbet",
        "version": "1.0.0",
        "baseUrl": BASE_URL,
        "iconUrl": "https://phimbet.top/Theme/images/logo.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "exoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'phim-le', title: 'Phim Lẻ Mới', type: 'Horizontal', path: 'danh-sach/phim-le.html' },
        { slug: 'phim-bo', title: 'Phim Bộ Mới', type: 'Horizontal', path: 'danh-sach/phim-bo.html' },
        { slug: 'phim-chieu-rap', title: 'Phim Chiếu Rạp', type: 'Horizontal', path: 'danh-sach/phim-chieu-rap.html' },
        { slug: 'phim-thuyet-minh', title: 'Phim Thuyết Minh', type: 'Horizontal', path: 'danh-sach/phim-thuyet-minh.html' },
        { slug: 'phim-xem-nhieu', title: 'Phim Xem Nhiều', type: 'Horizontal', path: 'danh-sach/phim-xem-nhieu.html' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Hành Động', slug: 'hanh-dong' },
        { name: 'Võ Thuật - Kiếm Hiệp', slug: 'vo-thuat-kiem-hiep' },
        { name: 'Tâm Lý - Tình Cảm', slug: 'tam-ly-tinh-cam' },
        { name: 'Hài Hước', slug: 'hai-huoc' },
        { name: 'Kinh Dị', slug: 'kinh-di' },
        { name: 'Cổ Trang', slug: 'co-trang' },
        { name: 'Hình Sự', slug: 'hinh-su' },
        { name: 'Phiêu Lưu', slug: 'phieu-luu' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới nhất', value: 'new' },
            { name: 'Xem nhiều', value: 'view' }
        ],
        category: [],
        country: [
            { name: 'Trung Quốc', value: 'trung-quoc' },
            { name: 'Hàn Quốc', value: 'han-quoc' },
            { name: 'Hồng Kông', value: 'hong-kong' },
            { name: 'Đài Loan', value: 'dai-loan' },
            { name: 'Mỹ', value: 'my' },
            { name: 'Việt Nam', value: 'viet-nam' },
            { name: 'Thái Lan', value: 'thai-lan' },
            { name: 'Nhật Bản', value: 'nhat-ban' }
        ],
        year: [
            { name: '2026', value: '2026' },
            { name: '2025', value: '2025' },
            { name: '2024', value: '2024' },
            { name: '2023', value: '2023' }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    // Slug có thể là "phim-le" hoặc category như "hanh-dong"
    var path;
    if (slug === 'phim-le' || slug === 'phim-bo' || slug === 'phim-chieu-rap' || 
        slug === 'phim-thuyet-minh' || slug === 'phim-xem-nhieu') {
        path = "danh-sach/" + slug;
        if (page > 1) {
            path += "/trang-" + page;
        }
        path += ".html";
    } else {
        // Thể loại
        path = "the-loai/" + slug;
        if (page > 1) {
            path += "/trang-" + page;
        }
        path += ".html";
    }
    return BASE_URL + "/" + path;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    if (page > 1) {
        return BASE_URL + "/tim-kiem/" + encodeURIComponent(keyword) + "/trang-" + page + ".html";
    }
    return BASE_URL + "/tim-kiem/" + encodeURIComponent(keyword) + ".html";
}

function getUrlDetail(slug) {
    // slug có thể là movieId hoặc full path
    if (slug.indexOf('http') === 0) return slug;
    if (slug.indexOf('/') === -1) {
        // Chỉ là ID
        return BASE_URL + "/" + slug + ".html";
    }
    return BASE_URL + "/" + slug + ".html";
}

function getUrlCategories() { return BASE_URL + "/"; }
function getUrlCountries() { return BASE_URL + "/"; }
function getUrlYears() { return BASE_URL + "/"; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

/**
 * Parse danh sách phim từ HTML trang danh sách.
 * Cấu trúc: <li class="film-item"> ... <a href="url"><img src="poster"><div class="title"><p class="name">...</p>
 */
function parseListResponse(html) {
    try {
        var items = [];
        // Tìm tất cả film-item
        var itemRegex = /<li[^>]*class="[^"]*film-item[^"]*"[^>]*>([\s\S]*?)<\/li>/g;
        var m;
        while ((m = itemRegex.exec(html)) !== null) {
            var block = m[1];
            
            // Lấy href
            var hrefMatch = block.match(/<a[^>]*href="([^"]+)"[^>]*>/);
            if (!hrefMatch) continue;
            var url = hrefMatch[1];
            if (url.indexOf('http') !== 0) url = BASE_URL + url;
            
            // Lấy poster
            var posterMatch = block.match(/<img[^>]*src="([^"]+)"/);
            var poster = posterMatch ? posterMatch[1] : "";
            
            // Lấy tên phim (p.name)
            var nameMatch = block.match(/<p[^>]*class="name"[^>]*>([^<]+)<\/p>/);
            if (!nameMatch) {
                nameMatch = block.match(/title="([^"]+)"/);
            }
            var title = nameMatch ? nameMatch[1].trim() : "";
            if (!title) continue;
            
            // Lấy tên thật
            var realMatch = block.match(/<p[^>]*class="real-name"[^>]*>([^<]+)<\/p>/);
            var realName = realMatch ? realMatch[1].trim() : "";
            
            // Lấy status
            var statusMatch = block.match(/<label[^>]*class="[^"]*current-status[^"]*"[^>]*>([^<]+)<\/label>/);
            var status = statusMatch ? statusMatch[1].trim() : "";
            
            // Tách ID từ url: /te-cong-chau-minh-tang-11250.html → 11250 hoặc slug
            var idMatch = url.match(/\/([^\/]+?)(?:-(\d+))?\.html$/);
            var id = idMatch ? idMatch[1] : url;
            if (idMatch && idMatch[2]) id = idMatch[1] + "-" + idMatch[2];
            
            items.push({
                id: id,
                title: title,
                posterUrl: poster,
                backdropUrl: poster,
                quality: status || "HD",
                year: 0,
                rating: 0,
                description: realName,
                slug: id
            });
        }
        
        // Detect pagination
        var totalPages = 1;
        var pageMatches = html.match(/trang-(\d+)\.html/g);
        if (pageMatches) {
            for (var i = 0; i < pageMatches.length; i++) {
                var pn = parseInt(pageMatches[i].replace(/[^\d]/g, ''));
                if (pn > totalPages) totalPages = pn;
            }
        }
        var currentPage = 1;
        var curMatch = html.match(/<a[^>]*class="[^"]*current[^"]*"[^>]*>(\d+)<\/a>/);
        if (curMatch) currentPage = parseInt(curMatch[1]);
        
        return JSON.stringify({
            items: items,
            pagination: { currentPage: currentPage, totalPages: totalPages }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

/**
 * Parse chi tiết phim.
 * Lấy: title, description, poster, servers + episodes
 * Episode.id sẽ là URL của trang xem (để parseDetailResponse resolve)
 */
function parseMovieDetail(html) {
    try {
        // Title
        var h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/);
        var title = h1Match ? h1Match[1].trim() : "";
        
        // Real name
        var h2Match = html.match(/<h2[^>]*class="real-name"[^>]*>[\s\S]*?<i[^>]*><\/i>\s*([^<]+)<\/h2>/);
        var realName = h2Match ? h2Match[1].trim() : "";
        
        // Poster (og:image)
        var posterMatch = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/);
        var poster = posterMatch ? posterMatch[1] : "";
        
        // Description
        var descMatch = html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/);
        var description = descMatch ? descMatch[1] : "";
        
        // Year
        var yearMatch = html.match(/\((\d{4})\)/);
        var year = yearMatch ? parseInt(yearMatch[1]) : 0;
        
        // Rating
        var ratingMatch = html.match(/<span[^>]*class="average"[^>]*>([\d.]+)<\/span>/);
        var rating = ratingMatch ? parseFloat(ratingMatch[1]) : 0;
        
        // Status (từ meta description)
        var statusMatch = description.match(/(Full\s+\d+\/\d+[^.]*)/);
        var status = statusMatch ? statusMatch[1].trim() : "";
        
        // Movie ID từ URL (canonical)
        var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/);
        var canonical = canonicalMatch ? canonicalMatch[1] : "";
        var movieIdMatch = canonical.match(/-(\d+)\.html$/);
        var movieId = movieIdMatch ? movieIdMatch[1] : "";
        
        // Slug từ canonical: /te-cong-chau-minh-tang-11250.html → te-cong-chau-minh-tang
        var slugMatch = canonical.match(/\/([^\/]+?)-\d+\.html$/);
        var slug = slugMatch ? slugMatch[1] : "";
        
        // === EPISODES ===
        // Có 2 server (Lồng Tiếng, Lồng Tiếng #). Mỗi server có list episode.
        var servers = [];
        
        // Lấy list server buttons: <ul class="choose-server"><li><a href="..." data-id="1">
        var serverList = [];
        var serverRegex = /<ul[^>]*class="choose-server"[^>]*>([\s\S]*?)<\/ul>/;
        var serverBlock = html.match(serverRegex);
        if (serverBlock) {
            var sRegex = /<a[^>]*href="([^"]+)"[^>]*data-id="(\d+)"[^>]*>([\s\S]*?)<\/a>/g;
            var sm;
            while ((sm = sRegex.exec(serverBlock[1])) !== null) {
                var serverUrl = sm[1];
                if (serverUrl.indexOf('http') !== 0) serverUrl = BASE_URL + serverUrl;
                var serverName = sm[3].replace(/<[^>]+>/g, '').trim();
                serverList.push({ url: serverUrl, name: serverName || ("Server " + sm[2]) });
            }
        }
        
        // Lấy list episode chính: #list_episodes
        // Format: <a id="ep-184853" href="..." data-id="184853" title="..." class="current">1</a>
        var episodes = [];
        var epRegex = /<a[^>]*id="ep-(\d+)"[^>]*href="([^"]+)"[^>]*data-id="\1"[^>]*title="([^"]*)"[^>]*>([^<]+)<\/a>/g;
        var em;
        while ((em = epRegex.exec(html)) !== null) {
            var epUrl = em[2];
            if (epUrl.indexOf('http') !== 0) epUrl = BASE_URL + epUrl;
            episodes.push({
                id: epUrl,  // URL đầy đủ để fetch
                name: "Tập " + em[4].trim(),
                slug: em[1]  // episodeId
            });
        }
        
        // Nếu không tìm được episode, thử regex lỏng hơn
        if (episodes.length === 0) {
            var looseRegex = /<a[^>]*id="ep-(\d+)"[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g;
            var lm;
            while ((lm = looseRegex.exec(html)) !== null) {
                var epUrl2 = lm[2];
                if (epUrl2.indexOf('http') !== 0) epUrl2 = BASE_URL + epUrl2;
                episodes.push({
                    id: epUrl2,
                    name: "Tập " + lm[3].trim(),
                    slug: lm[1]
                });
            }
        }
        
        if (episodes.length > 0) {
            servers.push({
                name: serverList.length > 0 ? serverList[0].name : "Server HD",
                episodes: episodes
            });
        }
        
        // Nếu có nhiều server (Lồng Tiếng #), thêm server phụ
        // Nhưng server phụ cần fetch trang riêng → dùng parseDetailResponse
        // Tạm thời chỉ trả server chính
        
        return JSON.stringify({
            id: movieId ? slug + "-" + movieId : slug,
            title: title,
            posterUrl: poster,
            backdropUrl: poster,
            description: description,
            servers: servers,
            quality: "HD",
            year: year,
            rating: rating,
            status: status,
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    } catch (e) {
        return JSON.stringify({
            id: "", title: "", posterUrl: "", servers: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

/**
 * Parse trang xem phim để lấy link video.
 * 
 * Cấu trúc trang xem:
 * - Có <script>application/ld+json</script> chứa embedUrl base64
 * - embedUrl: https://phimbet.top/embed/{base64}
 * - Cần fetch embedUrl → trong HTML có "file": "..." hoặc sources
 * 
 * → Trả isEmbed: true để App fetch tiếp /embed/... rồi gọi parseEmbedResponse
 */
function parseDetailResponse(html) {
    try {
        // === CÁCH 1: Lấy từ JSON-LD ===
        var ldRegex = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
        var lm;
        while ((lm = ldRegex.exec(html)) !== null) {
            try {
                var data = JSON.parse(lm[1]);
                if (data.embedUrl) {
                    return JSON.stringify({
                        url: data.embedUrl,
                        isEmbed: true,
                        headers: {
                            "Referer": BASE_URL + "/",
                            "User-Agent": "Mozilla/5.0"
                        }
                    });
                }
            } catch (e) {}
        }
        
        // === CÁCH 2: Tìm embedUrl trong JS ===
        var embedMatch = html.match(/embedUrl["']?\s*:\s*["']([^"']+)["']/);
        if (embedMatch) {
            return JSON.stringify({
                url: embedMatch[1],
                isEmbed: true,
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        // === CÁCH 3: Tìm /embed/ trực tiếp ===
        var directMatch = html.match(/["'](https?:\/\/[^"']*\/embed\/[^"']+)["']/);
        if (directMatch) {
            return JSON.stringify({
                url: directMatch[1],
                isEmbed: true,
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        // === CÁCH 4: Tìm file m3u8/mp4 trực tiếp (nếu có) ===
        var fileMatch = html.match(/["']file["']\s*:\s*["']([^"']+\.(?:m3u8|mp4)[^"']*)["']/);
        if (fileMatch) {
            return JSON.stringify({
                url: fileMatch[1],
                isEmbed: false,
                mimeType: fileMatch[1].indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        // === CÁCH 5: Tìm trong jwplayer setup ===
        var sourcesMatch = html.match(/sources\s*:\s*\[\s*\{[^}]*file\s*:\s*["']([^"']+)["']/);
        if (sourcesMatch) {
            return JSON.stringify({
                url: sourcesMatch[1],
                isEmbed: false,
                mimeType: sourcesMatch[1].indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        // Không tìm được → trả rỗng
        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

/**
 * Xử lý embed: fetch /embed/{base64} → HTML chứa "file":"..." hoặc sources
 * 
 * Embed page thường có dạng:
 * <script>
 *   jwplayer('player').setup({
 *     sources: [{ file: "https://cdn.../playlist.m3u8" }],
 *     image: "..."
 *   });
 * </script>
 * Hoặc:
 *   var player = new Playerjs({ file: "https://..." });
 * Hoặc:
 *   "file":"https://..."
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        // === PATTERN 1: jwplayer sources ===
        var sourcesMatch = html.match(/sources\s*:\s*\[\s*\{[^}]*?file\s*:\s*["']([^"']+)["']/);
        if (sourcesMatch) {
            return JSON.stringify({
                url: sourcesMatch[1],
                isEmbed: false,
                mimeType: sourcesMatch[1].indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: {
                    "Referer": BASE_URL + "/",
                    "Origin": BASE_URL,
                    "User-Agent": "Mozilla/5.0"
                }
            });
        }
        
        // === PATTERN 2: "file":"..." trong JSON ===
        var fileJsonMatch = html.match(/["']file["']\s*:\s*["'](https?:[^"']+\.(?:m3u8|mp4)[^"']*)["']/);
        if (fileJsonMatch) {
            return JSON.stringify({
                url: fileJsonMatch[1],
                isEmbed: false,
                mimeType: fileJsonMatch[1].indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: { "Referer": BASE_URL + "/", "Origin": BASE_URL }
            });
        }
        
        // === PATTERN 3: Playerjs ===
        var playerjsMatch = html.match(/Playerjs\s*\(\s*\{[^}]*?file\s*:\s*["']([^"']+)["']/);
        if (playerjsMatch) {
            return JSON.stringify({
                url: playerjsMatch[1],
                isEmbed: false,
                mimeType: playerjsMatch[1].indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        // === PATTERN 4: var file = "..." ===
        var varFileMatch = html.match(/var\s+(?:file|videoUrl|link)\s*=\s*["']([^"']+\.(?:m3u8|mp4)[^"']*)["']/);
        if (varFileMatch) {
            return JSON.stringify({
                url: varFileMatch[1],
                isEmbed: false,
                mimeType: varFileMatch[1].indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : "video/mp4",
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        // === PATTERN 5: Tìm m3u8 trong HTML ===
        var m3u8Match = html.match(/(https?:\/\/[^"'\s]+\.m3u8[^"'\s]*)/);
        if (m3u8Match) {
            return JSON.stringify({
                url: m3u8Match[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        // === PATTERN 6: iframe lồng (recursive) ===
        var iframeMatch = html.match(/<iframe[^>]*src="([^"]+)"/);
        if (iframeMatch && iframeMatch[1].indexOf('http') === 0) {
            return JSON.stringify({
                url: iframeMatch[1],
                isEmbed: true,
                headers: { "Referer": sourceUrl || BASE_URL + "/" }
            });
        }
        
        // === PATTERN 7: Base64 encode tiếp ===
        var b64Match = html.match(/["'](https?:\/\/[^"']*\/embed\/[A-Za-z0-9+/=]+)["']/);
        if (b64Match) {
            return JSON.stringify({
                url: b64Match[1],
                isEmbed: true,
                headers: { "Referer": BASE_URL + "/" }
            });
        }
        
        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
