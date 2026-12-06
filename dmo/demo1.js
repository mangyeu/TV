// =============================================================================
// VAAPP Plugin - Nguonc (Cập nhật theo JSON chi tiết phim + episodes.embed)
// =============================================================================

var BASE_URL = "https://phim.nguonc.com";

// =============================================================================
// NHÓM 1: CẤU HÌNH
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_phim",
        "name": "Phim Nguonc",
        "version": "1.1.0",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi-cap-nhat", title: "Phim Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hài", slug: "hai" },
        { name: "Chính kịch", slug: "chinh-kich" },
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Hành Động", slug: "hanh-dong" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function normalizeUrl(url) {
    if (!url) return "";
    url = String(url).trim();
    if (url.indexOf("http://") === 0 || url.indexOf("https://") === 0) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.charAt(0) === "/") return BASE_URL + url;
    return BASE_URL + "/" + url;
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) { filters = {}; }
    var page = filters.page || 1;
    var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "");
    return BASE_URL + (cleanSlug ? ("/" + cleanSlug) : "") + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) { filters = {}; }
    var page = filters.page || 1;
    return BASE_URL + "/tim-kiem?load=1&keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    var clean = String(slug || "").trim();
    if (!clean) return "";
    if (clean.indexOf("http://") === 0 || clean.indexOf("https://") === 0) {
        return clean;
    }
    clean = clean.replace(/^\/?phim\//, "");
    return BASE_URL + "/phim/" + clean;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function extractCategoriesText(categoryObj) {
    if (!categoryObj || typeof categoryObj !== "object") return "";
    var names = [];
    for (var key in categoryObj) {
        if (!Object.prototype.hasOwnProperty.call(categoryObj, key)) continue;
        var grp = categoryObj[key];
        if (grp && Array.isArray(grp.list)) {
            for (var i = 0; i < grp.list.length; i++) {
                if (grp.list[i] && grp.list[i].name) {
                    names.push(grp.list[i].name);
                }
            }
        }
    }
    return names.join(", ");
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var cardRegex = /<a[^>]*href=["']([^"']*\/phim\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = cardRegex.exec(html)) !== null) {
            var href = match[1];
            var inner = match[2];
            var slugMatch = href.match(/\/phim\/([^/?#]+)/);
            var slug = slugMatch ? slugMatch[1] : href;
            if (!slug || seen[slug]) continue;

            var imgMatch = inner.match(/<img[^>]+(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i);
            var posterUrl = imgMatch ? normalizeUrl(imgMatch[1]) : "";

            var titleMatch =
                inner.match(/<(?:h2|h3|h4|div|p|span)[^>]*class=["'][^"']*(?:title|name)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h2|h3|h4|div|p|span)>/i) ||
                inner.match(/<img[^>]+alt=["']([^"']+)["']/i);

            var title = titleMatch
                ? titleMatch[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
                : "";

            if (title) {
                seen[slug] = true;
                items.push({
                    id: slug,
                    title: title,
                    posterUrl: posterUrl
                });
            }
        }

        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 1 }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

/**
 * Parse chi tiết phim từ JSON payload (hoặc fallback nếu truyền vào là HTML).
 * Mỗi episode.id được gán trực tiếp URL embed để app xử lý phát/nhúng.
 */
function parseMovieDetail(raw) {
    try {
        var trimmed = String(raw || "").trim();
        if (trimmed.charAt(0) === "{") {
            var data = JSON.parse(trimmed);
            var movie = data.movie || data;

            var servers = [];
            var rawServers = Array.isArray(movie.episodes) ? movie.episodes : [];
            for (var s = 0; s < rawServers.length; s++) {
                var srv = rawServers[s] || {};
                var epItems = Array.isArray(srv.items) ? srv.items : [];
                var mappedEpisodes = [];

                for (var e = 0; e < epItems.length; e++) {
                    var ep = epItems[e] || {};
                    var playTarget = ep.embed || ep.m3u8 || ep.slug || "";
                    if (!playTarget) continue;

                    mappedEpisodes.push({
                        id: normalizeUrl(playTarget),
                        name: ep.name ? ("Tập " + ep.name) : ("Tập " + (e + 1)),
                        slug: ep.slug || ("tap-" + (e + 1))
                    });
                }

                servers.push({
                    name: srv.server_name || ("Server " + (s + 1)),
                    episodes: mappedEpisodes
                });
            }

            var poster = movie.poster_url || movie.thumb_url || movie.poster_url_webp || movie.thumb_url_webp || "";
            var backdrop = movie.thumb_url || movie.poster_url || "";

            return JSON.stringify({
                id: movie.slug || movie.id || "",
                title: movie.name || movie.original_name || "",
                posterUrl: poster,
                backdropUrl: backdrop,
                description: movie.description || "",
                servers: servers,
                quality: movie.quality || "",
                year: movie.year || "",
                rating: 0,
                status: movie.current_episode || "",
                duration: movie.time || "",
                casts: movie.casts || "",
                director: movie.director || "",
                category: extractCategoriesText(movie.category)
            });
        }

        return JSON.stringify({
            id: "",
            title: "",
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
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "",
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

/**
 * Khi episode.id là URL embed (ví dụ https://embed17.streamc.xyz/embed.php?hash=...),
 * trả về URL embed cùng Referer hợp lệ để app mở bằng WebView/embed player.
 */
function parseDetailResponse(html) {
    try {
        var trimmed = String(html || "").trim();

        // Nếu đầu vào đã là một URL embed (trường hợp app gọi thẳng parseDetailResponse với URL)
        if (/^https?:\/\//i.test(trimmed) && trimmed.indexOf("<") !== 0 && trimmed.indexOf("{") !== 0) {
            return JSON.stringify({
                url: trimmed,
                isEmbed: false,
                headers: {
                    "Referer": BASE_URL + "/"
                },
                subtitles: []
            });
        }

        var iframeMatch = trimmed.match(/<iframe[^>]+(?:data-src|src)=["']([^"']+)["']/i);
        if (iframeMatch) {
            return JSON.stringify({
                url: normalizeUrl(iframeMatch[1]),
                isEmbed: false,
                headers: {
                    "Referer": BASE_URL + "/"
                },
                subtitles: []
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    return JSON.stringify({
        url: sourceUrl || "",
        isEmbed: false,
        headers: {
            "Referer": BASE_URL + "/"
        },
        subtitles: []
    });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
