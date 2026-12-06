// =============================================================================
// VAAPP Plugin - Phim Nguonc (Full Embed Integration)
// =============================================================================

var BASE_URL = "https://phim.nguonc.com";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_phim",
        "name": "Phim Nguonc",
        "version": "1.4.0",
        "baseUrl": BASE_URL,
        "iconUrl": "https://img.nguonc.com/images/img-4538e25f8aa51b2186fbb768a66222dbc74634956f6a6379cdb5b7521303ee25.jpg",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed" // Ưu tiên mở luồng phát qua trang nhúng (embed.php?hash=...)
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi-cap-nhat", title: "Phim Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "" },
        { slug: "hoat-hinh", title: "Hoạt Hình", type: "Horizontal", path: "" },
        { slug: "tv-shows", title: "TV Shows", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Hài", slug: "hai" },
        { name: "Chính Kịch", slug: "chinh-kich" },
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Viễn Tưởng", slug: "vien-tuong" },
        { name: "Tâm Lý", slug: "tam-ly" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { label: "Mới cập nhật", value: "update" },
            { label: "Năm sản xuất", value: "year" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: TIỆN ÍCH & SINH URL
// =============================================================================

function normalizeUrl(url) {
    if (!url) return "";
    var clean = String(url)
        .replace(/\\u0026/gi, "&")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&")
        .trim();
    if (!clean) return "";
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean.indexOf("//") === 0) return "https:" + clean;
    if (clean.charAt(0) === "/") return BASE_URL + clean;
    return BASE_URL + "/" + clean;
}

function getOriginHeader(targetUrl) {
    var match = String(targetUrl || "").match(/^(https?:\/\/[^/]+)/i);
    return match ? match[1] : BASE_URL;
}

function parseFilters(filtersJson) {
    if (!filtersJson) return {};
    if (typeof filtersJson === "object") return filtersJson;
    try {
        return JSON.parse(filtersJson);
    } catch (e) {
        return {};
    }
}

function getUrlList(slug, filtersJson) {
    var filters = parseFilters(filtersJson);
    var page = parseInt(filters.page || filters.p || 1, 10) || 1;
    var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "");

    if (!cleanSlug || cleanSlug === "home" || cleanSlug === "trang-chu") {
        return BASE_URL + "?page=" + page;
    }
    return BASE_URL + "/" + cleanSlug + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = parseFilters(filtersJson);
    var page = parseInt(filters.page || filters.p || 1, 10) || 1;
    return BASE_URL + "/tim-kiem?load=1&keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    var clean = String(slug || "").trim();
    if (!clean) return "";
    if (/^https?:\/\//i.test(clean)) return clean;
    clean = clean.replace(/^\/?phim\//, "");
    return BASE_URL + "/phim/" + clean;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER DANH SÁCH, TÌM KIẾM & PHÂN TRANG
// =============================================================================

function cleanText(str) {
    return String(str || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function extractPosterFromBlock(blockHtml) {
    if (!blockHtml) return "";

    var imgTagMatch = blockHtml.match(/<img\b[^>]*>/i);
    if (imgTagMatch) {
        var tag = imgTagMatch[0];
        var attrMatch =
            tag.match(/\bdata-src=["']([^"']+)["']/i) ||
            tag.match(/\bdata-lazy-src=["']([^"']+)["']/i) ||
            tag.match(/\bdata-original=["']([^"']+)["']/i) ||
            tag.match(/\bsrc=["']([^"']+)["']/i);

        if (attrMatch && attrMatch[1] && attrMatch[1].indexOf("data:image") !== 0) {
            return normalizeUrl(attrMatch[1]);
        }

        var srcsetMatch = tag.match(/\bsrcset=["']([^"']+)["']/i);
        if (srcsetMatch && srcsetMatch[1]) {
            var firstUrl = srcsetMatch[1].split(",")[0].trim().split(/\s+/)[0];
            if (firstUrl) return normalizeUrl(firstUrl);
        }
    }

    var bgMatch =
        blockHtml.match(/background-image\s*:\s*url\(["']?([^"')]+)["']?\)/i) ||
        blockHtml.match(/\bdata-(?:poster|thumb|image)=["']([^"']+)["']/i);

    return bgMatch && bgMatch[1] ? normalizeUrl(bgMatch[1]) : "";
}

function extractPagination(raw, fallbackCurrent) {
    var currentPage = parseInt(fallbackCurrent || 1, 10) || 1;
    var totalPages = currentPage;

    try {
        var trimmed = String(raw || "").trim();
        if (trimmed.charAt(0) === "{") {
            var obj = JSON.parse(trimmed);
            var pg = obj.pagination || obj.paginate || (obj.data && (obj.data.pagination || obj.data.paginate)) || null;
            if (pg) {
                var cur = parseInt(pg.current_page || pg.currentPage || pg.page || currentPage, 10);
                var tot = parseInt(pg.total_pages || pg.totalPages || pg.last_page || totalPages, 10);
                if (cur > 0) currentPage = cur;
                if (tot >= currentPage) totalPages = tot;
                return { currentPage: currentPage, totalPages: totalPages };
            }
        }
    } catch (e) {}

    var activeMatch = String(raw || "").match(/<li[^>]*class=["'][^"']*active[^"']*["'][^>]*>\s*(?:<a[^>]*>)?\s*(\d+)/i);
    if (activeMatch && activeMatch[1]) {
        currentPage = parseInt(activeMatch[1], 10) || currentPage;
    }

    var pageLinks = String(raw || "").match(/(?:[?&]page=|\/page\/)(\d+)/gi) || [];
    for (var i = 0; i < pageLinks.length; i++) {
        var m = pageLinks[i].match(/(\d+)/);
        if (m) {
            var p = parseInt(m[1], 10);
            if (p > totalPages && p < 10000) totalPages = p;
        }
    }

    if (totalPages < currentPage) totalPages = currentPage;
    return { currentPage: currentPage, totalPages: totalPages };
}

function parseListResponse(raw) {
    try {
        var text = String(raw || "").trim();
        if (!text) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        // 1. Hỗ trợ phản hồi dạng JSON
        if (text.charAt(0) === "{" || text.charAt(0) === "[") {
            var json = JSON.parse(text);
            var list = Array.isArray(json)
                ? json
                : (json.items || json.movies || (json.data && (json.data.items || json.data.movies)) || []);

            var jsonItems = [];
            for (var j = 0; j < list.length; j++) {
                var row = list[j] || {};
                var slug = row.slug || row.id || "";
                var title = row.name || row.title || row.original_name || "";
                var poster = normalizeUrl(
                    row.poster_url || row.thumb_url || row.poster_url_webp || row.thumb_url_webp || row.posterUrl || row.thumb || row.poster || ""
                );
                if (slug && title) {
                    jsonItems.push({
                        id: String(slug),
                        title: cleanText(title),
                        posterUrl: poster
                    });
                }
            }

            return JSON.stringify({
                items: jsonItems,
                pagination: extractPagination(text, 1)
            });
        }

        // 2. Hỗ trợ phản hồi dạng HTML
        var items = [];
        var seen = {};
        var linkRegex = /<a\b[^>]*href=["']([^"']*\/phim\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = linkRegex.exec(text)) !== null) {
            var href = match[1];
            var inner = match[2];
            var slugMatch = href.match(/\/phim\/([^/?#]+)/i);
            var slug = slugMatch ? slugMatch[1] : "";
            if (!slug || seen[slug]) continue;

            var startCtx = Math.max(0, match.index - 400);
            var endCtx = Math.min(text.length, linkRegex.lastIndex + 400);
            var contextHtml = text.slice(startCtx, endCtx);

            var posterUrl = extractPosterFromBlock(inner) || extractPosterFromBlock(contextHtml);

            var titleMatch =
                inner.match(/<(?:h1|h2|h3|h4|div|p|span)[^>]*class=["'][^"']*(?:title|name|film-title|movie-title)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h1|h2|h3|h4|div|p|span)>/i) ||
                inner.match(/\btitle=["']([^"']+)["']/i) ||
                inner.match(/<img\b[^>]*\balt=["']([^"']+)["']/i) ||
                contextHtml.match(/<img\b[^>]*\balt=["']([^"']+)["']/i);

            var title = cleanText(titleMatch ? titleMatch[1] : inner);
            if (title && slug) {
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
            pagination: extractPagination(text, 1)
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(raw) {
    return parseListResponse(raw);
}

// =============================================================================
// NHÓM 4: PARSER CHI TIẾT PHIM & LUỒNG PHÁT NHÚNG (EMBED)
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

function extractEmbedCandidate(text) {
    if (!text) return "";
    var normalized = String(text)
        .replace(/\\u0026/gi, "&")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&");

    // 1. Khớp trực tiếp URL embed.php?hash=... hoặc đường dẫn embed/player
    var directEmbed = normalized.match(
        /(https?:\/\/[^"'\s<>]+(?:\/embed(?:\.php)?\?[^"'\s<>]+|\/(?:embed|player)\/[^"'\s<>]+))/i
    );
    if (directEmbed && directEmbed[1]) {
        return normalizeUrl(directEmbed[1]);
    }

    // 2. Khớp thẻ iframe hoặc key embed_url / iframe_url / player_url / embed trong JSON/script
    var attrMatch =
        normalized.match(/<iframe\b[^>]*\b(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i) ||
        normalized.match(/["']?(?:embed_url|iframe_url|player_url|embed)["']?\s*[:=]\s*["']([^"']+)["']/i);

    return attrMatch && attrMatch[1] ? normalizeUrl(attrMatch[1]) : "";
}

/**
 * Parse chi tiết phim từ JSON API của Nguonc (kèm fallback HTML).
 * Mỗi episode.id được gán thẳng link embed (vd: https://embed17.streamc.xyz/embed.php?hash=...)
 */
function parseMovieDetail(raw) {
    try {
        var text = String(raw || "").trim();
        if (text.charAt(0) === "{") {
            var data = JSON.parse(text);
            var movie = data.movie || data;

            var servers = [];
            var rawServers = Array.isArray(movie.episodes) ? movie.episodes : [];
            for (var s = 0; s < rawServers.length; s++) {
                var srv = rawServers[s] || {};
                var epItems = Array.isArray(srv.items) ? srv.items : [];
                var mappedEpisodes = [];

                for (var e = 0; e < epItems.length; e++) {
                    var ep = epItems[e] || {};
                    var embedUrl = normalizeUrl(ep.embed || ep.url || ep.slug || "");
                    if (!embedUrl) continue;

                    mappedEpisodes.push({
                        id: embedUrl,
                        name: ep.name ? ("Tập " + ep.name) : ("Tập " + (e + 1)),
                        slug: ep.slug || ("tap-" + (e + 1))
                    });
                }

                if (mappedEpisodes.length > 0) {
                    servers.push({
                        name: srv.server_name || ("Server " + (s + 1)),
                        episodes: mappedEpisodes
                    });
                }
            }

            var poster = normalizeUrl(
                movie.poster_url || movie.thumb_url || movie.poster_url_webp || movie.thumb_url_webp || ""
            );
            var backdrop = normalizeUrl(
                movie.thumb_url || movie.poster_url || movie.thumb_url_webp || movie.poster_url_webp || ""
            );

            return JSON.stringify({
                id: movie.slug || movie.id || "",
                title: movie.name || movie.original_name || "",
                posterUrl: poster,
                backdropUrl: backdrop,
                description: cleanText(movie.description || ""),
                servers: servers,
                quality: movie.quality || "HD",
                year: movie.year || "",
                rating: 0,
                status: movie.current_episode || "",
                duration: movie.time || "",
                casts: movie.casts || "",
                director: movie.director || "",
                category: extractCategoriesText(movie.category)
            });
        }

        // Fallback nếu trang chi tiết trả về HTML thay vì JSON
        var titleMatch = text.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var posterMatch = text.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var fallbackEmbed = extractEmbedCandidate(text);

        return JSON.stringify({
            id: "",
            title: cleanText(titleMatch ? titleMatch[1] : ""),
            posterUrl: posterMatch ? normalizeUrl(posterMatch[1]) : "",
            backdropUrl: posterMatch ? normalizeUrl(posterMatch[1]) : "",
            description: "",
            servers: fallbackEmbed
                ? [{ name: "Server Chính", episodes: [{ id: fallbackEmbed, name: "Full", slug: "full" }] }]
                : [],
            quality: "HD",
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
 * Xử lý phát video theo hướng nhúng (embed):
 * - Nếu đầu vào đã là URL embed (https://embedXX.streamc.xyz/embed.php?hash=...),
 *   trả về ngay với isEmbed: false và Referer chuẩn để WebView/Embed Player tải.
 * - Nếu đầu vào là HTML/JSON chứa iframe hoặc embed_url, trả về isEmbed: true
 *   để App đi tiếp sang parseEmbedResponse().
 */
function parseDetailResponse(raw) {
    try {
        var text = String(raw || "").trim();
        if (!text) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        // Trường hợp 1: App truyền trực tiếp URL embed của tập phim
        if (/^https?:\/\//i.test(text) && text.indexOf("<") !== 0 && text.indexOf("{") !== 0) {
            var cleanEmbed = normalizeUrl(text);
            return JSON.stringify({
                url: cleanEmbed,
                isEmbed: false,
                headers: {
                    "Referer": BASE_URL + "/",
                    "Origin": BASE_URL
                },
                subtitles: []
            });
        }

        // Trường hợp 2: HTML hoặc JSON có chứa URL nhúng / iframe trung gian
        var nextEmbed = extractEmbedCandidate(text);
        if (nextEmbed) {
            return JSON.stringify({
                url: nextEmbed,
                isEmbed: true,
                headers: {
                    "Referer": BASE_URL + "/",
                    "Origin": BASE_URL
                },
                subtitles: []
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

/**
 * Xử lý vòng lặp embed nhiều bước (tối đa 3 lần theo chuẩn template).
 * Nếu bên trong trang nhúng còn iframe con khác thì đi tiếp;
 * nếu không còn thì trả về chính trang nhúng hiện tại để mở bằng Embed Player.
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        var currentUrl = normalizeUrl(sourceUrl || "");
        var referer = currentUrl || (BASE_URL + "/");
        var text = String(html || "").trim();

        var childEmbed = extractEmbedCandidate(text);
        if (childEmbed && childEmbed !== currentUrl) {
            return JSON.stringify({
                url: childEmbed,
                isEmbed: true,
                headers: {
                    "Referer": referer,
                    "Origin": getOriginHeader(referer)
                },
                subtitles: []
            });
        }

        if (currentUrl) {
            return JSON.stringify({
                url: currentUrl,
                isEmbed: false,
                headers: {
                    "Referer": BASE_URL + "/",
                    "Origin": BASE_URL
                },
                subtitles: []
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
