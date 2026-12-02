// =============================================================================
// VAAPP Plugin - Phimbet.top
// =============================================================================

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "phimbet_top",
        "name": "Phimbet.top",
        "version": "1.0.3",
        "baseUrl": "https://phimbet.top",
        "iconUrl": "https://phimbet.top/Theme/images/logo.png?v=2",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'danh-sach/phim-moi.html', title: 'Phim Mới Nhất', type: 'Horizontal', path: '' },
        { slug: 'danh-sach/phim-bo.html', title: 'Phim Bộ Mới', type: 'Horizontal', path: '' },
        { slug: 'danh-sach/phim-le.html', title: 'Phim Lẻ Mới', type: 'Horizontal', path: '' },
        { slug: 'danh-sach/phim-thuyet-minh.html', title: 'Phim Thuyết Minh', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Hành Động', slug: 'the-loai/hanh-dong.html' },
        { name: 'Võ Thuật - Kiếm Hiệp', slug: 'the-loai/vo-thuat-kiem-hiep.html' },
        { name: 'Tâm Lý - Tình Cảm', slug: 'the-loai/tam-ly-tinh-cam.html' },
        { name: 'Hài Hước', slug: 'the-loai/hai-huoc.html' },
        { name: 'Hoạt Hình', slug: 'the-loai/hoat-hinh.html' },
        { name: 'Cổ Trang', slug: 'the-loai/co-trang.html' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function _withPage(url, page) {
    if (!page || page <= 1) return url;
    if (/trang-\d+\.html$/i.test(url)) {
        return url.replace(/trang-\d+\.html$/i, "trang-" + page + ".html");
    }
    if (/\.html$/i.test(url)) {
        return url.replace(/\.html$/i, "/trang-" + page + ".html");
    }
    var sep = url.indexOf("?") === -1 ? "?" : "&";
    return url + sep + "page=" + page;
}

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10) || 1;
    var cleanSlug = (slug || "").replace(/^\/+/, "");
    if (/^https?:\/\//i.test(cleanSlug)) {
        return _withPage(cleanSlug, page);
    }
    return _withPage("https://phimbet.top/" + cleanSlug, page);
}

function getUrlSearch(keyword, filtersJson) {
    var page = parseInt((JSON.parse(filtersJson || "{}")).page || 1, 10) || 1;
    var encoded = encodeURIComponent(keyword || "");
    return _withPage("https://phimbet.top/tim-kiem/" + encoded + ".html", page);
}

function getUrlDetail(slug) {
    var clean = (slug || "").trim();
    if (/^https?:\/\//i.test(clean)) return clean;
    clean = clean.replace(/^\/+/, "");
    if (/\.html$/i.test(clean)) {
        return "https://phimbet.top/" + clean;
    }
    return "https://phimbet.top/" + clean + ".html";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function _decodeHtml(str) {
    if (!str) return "";
    return str
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
}

function _absUrl(url) {
    if (!url) return "";
    url = url.trim();
    if (/^https?:\/\//i.test(url)) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    return "https://phimbet.top/" + url.replace(/^\/+/, "");
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var itemRegex = /<li[^>]*class="[^"]*film-item[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
        var match;

        while ((match = itemRegex.exec(html)) !== null) {
            var block = match[1];
            var hrefMatch = block.match(/href="([^"]+)"/i);
            if (!hrefMatch) continue;

            var fullUrl = _absUrl(hrefMatch[1]);
            var slug = fullUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "");
            if (seen[slug]) continue;
            seen[slug] = true;

            var imgMatch = block.match(/<img[^>]*\b(?:data-src|src)="([^"]+)"/i);
            var titleMatch = block.match(/<p[^>]*class="[^"]*name[^"]*"[^>]*>([\s\S]*?)<\/p>/i)
                || block.match(/title="([^"]+)"/i);
            var statusMatch = block.match(/<label[^>]*class="[^"]*current-status[^"]*"[^>]*>([\s\S]*?)<\/label>/i);

            var title = _decodeHtml((titleMatch ? titleMatch[1] : "").replace(/<[^>]+>/g, ""));
            if (!title) continue;

            items.push({
                id: slug,
                title: title,
                posterUrl: _absUrl(imgMatch ? imgMatch[1] : ""),
                status: _decodeHtml((statusMatch ? statusMatch[1] : "").replace(/<[^>]+>/g, ""))
            });
        }

        var currentPage = 1;
        var curMatch = html.match(/class="[^"]*(?:current|active)[^"]*"[^>]*>\s*(\d+)\s*</i);
        if (curMatch) currentPage = parseInt(curMatch[1], 10) || 1;

        var totalPages = currentPage;
        var pageRegex = /trang-(\d+)\.html/gi;
        var pMatch;
        while ((pMatch = pageRegex.exec(html)) !== null) {
            var pNum = parseInt(pMatch[1], 10);
            if (pNum > totalPages) totalPages = pNum;
        }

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

function parseMovieDetail(html) {
    try {
        var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
        var pageUrl = canonicalMatch ? canonicalMatch[1].trim() : "";

        var slugMatch = html.match(/var\s+Slug\s*=\s*'([^']+)'/i);
        var movieId = slugMatch ? slugMatch[1].trim() : (pageUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "") || "phimbet-item");

        var nameVarMatch = html.match(/var\s+Name\s*=\s*'([^']+)'/i);
        var h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = _decodeHtml(nameVarMatch ? nameVarMatch[1] : (h1Match ? h1Match[1].replace(/<[^>]+>/g, "") : ""));

        var posterMatch = html.match(/property="og:image"[^>]*content="([^"]+)"/i)
            || html.match(/<div[^>]*id="player"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"/i);
        var posterUrl = _absUrl(posterMatch ? posterMatch[1] : "");

        var descMatch = html.match(/<p[^>]*id="detail-film-desc"[^>]*>([\s\S]*?)<\/p>/i)
            || html.match(/name="description"[^>]*content="([^"]+)"/i);
        var description = _decodeHtml((descMatch ? descMatch[1] : "").replace(/<[^>]+>/g, ""));

        var ratingMatch = html.match(/id="average"[^>]*>([\d.]+)</i)
            || html.match(/"ratingValue"\s*:\s*"([\d.]+)"/i);
        var rating = ratingMatch ? parseFloat(ratingMatch[1]) || 0 : 0;

        var yearMatch = title.match(/\((\d{4})\)/) || description.match(/\b(19\d{2}|20\d{2})\b/);
        var year = yearMatch ? parseInt(yearMatch[1], 10) : 0;

        // Parse danh sách tập trong #list_episodes
        var episodes = [];
        var epListMatch = html.match(/<ul[^>]*id="list_episodes"[^>]*>([\s\S]*?)<\/ul>/i);
        if (epListMatch) {
            var epRegex = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
            var epMatch;
            while ((epMatch = epRegex.exec(epListMatch[1])) !== null) {
                var epUrl = _absUrl(epMatch[1]);
                var epLabel = _decodeHtml(epMatch[2].replace(/<[^>]+>/g, ""));
                episodes.push({
                    id: epUrl,
                    name: epLabel ? ("Tập " + epLabel) : "Tập",
                    slug: epUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "")
                });
            }
        }

        // Nếu không có #list_episodes (phim lẻ hoặc trang tập đơn), thêm chính trang hiện tại
        if (episodes.length === 0 && pageUrl) {
            episodes.push({
                id: pageUrl,
                name: "Xem ngay",
                slug: pageUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "")
            });
        }

        // Parse thêm các server từ .choose-server nếu có
        var servers = [];
        var serverUlMatch = html.match(/<ul[^>]*class="[^"]*choose-server[^"]*"[^>]*>([\s\S]*?)<\/ul>/i);
        if (serverUlMatch && episodes.length > 0) {
            var srvRegex = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
            var srvMatch;
            while ((srvMatch = srvRegex.exec(serverUlMatch[1])) !== null) {
                var srvName = _decodeHtml(srvMatch[2].replace(/<[^>]+>/g, "")) || "Server";
                var srvUrl = _absUrl(srvMatch[1]);
                var srvEpisodes = episodes.slice();
                if (srvUrl && srvUrl !== pageUrl) {
                    srvEpisodes = [{
                        id: srvUrl,
                        name: srvName,
                        slug: srvUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "")
                    }].concat(episodes);
                }
                servers.push({
                    name: srvName,
                    episodes: srvEpisodes
                });
            }
        }

        if (servers.length === 0) {
            servers.push({
                name: "Server Chính",
                episodes: episodes
            });
        }

        return JSON.stringify({
            id: movieId,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers,
            quality: "HD",
            year: year,
            rating: rating,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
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
    try {
        // Ưu tiên tìm link trực tiếp (.m3u8 / .mp4) nếu có trong HTML
        var directMatch = html.match(/https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?/i);
        if (directMatch) {
            return JSON.stringify({
                url: directMatch[0],
                headers: { "Referer": "https://phimbet.top/" },
                subtitles: []
            });
        }

        // Tìm embedUrl trong JSON-LD (như VideoObject) hoặc iframe /embed/
        var embedMatch = html.match(/"embedUrl"\s*:\s*"([^"]+)"/i)
            || html.match(/src="(https?:\/\/[^"]*\/embed\/[^"]+)"/i)
            || html.match(/src="(\/embed\/[^"]+)"/i);

        if (embedMatch) {
            var embedUrl = _absUrl(embedMatch[1].replace(/\\\//g, "/"));
            return JSON.stringify({
                url: embedUrl,
                isEmbed: true,
                headers: { "Referer": "https://phimbet.top/" },
                subtitles: []
            });
        }

        return JSON.stringify({
            url: "",
            headers: { "Referer": "https://phimbet.top/" },
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({ url: "", subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var streamMatch = html.match(/https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?/i)
            || html.match(/"file"\s*:\s*"(https?:[^"]+)"/i);

        if (streamMatch) {
            var streamUrl = (streamMatch[1] || streamMatch[0]).replace(/\\\//g, "/");
            var isHls = /\.m3u8/i.test(streamUrl);
            return JSON.stringify({
                url: streamUrl,
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
                headers: {
                    "Referer": sourceUrl || "https://phimbet.top/"
                }
            });
        }

        var nextIframe = html.match(/<iframe[^>]*src="([^"]+)"/i);
        if (nextIframe) {
            return JSON.stringify({
                url: _absUrl(nextIframe[1]),
                isEmbed: true,
                headers: { "Referer": sourceUrl || "https://phimbet.top/" }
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
