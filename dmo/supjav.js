// =============================================================================

var SITE = "https://supjav.blog";
var PLAY_HOST = "https://upload18.org";
var UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

var PLAY_HEADERS = {
    "User-Agent": UA,
    "Referer": PLAY_HOST + "/"
};

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "supjav",
        "name": "SupJav",
        "version": "1.0.0",
        "baseUrl": SITE,
        "iconUrl": "https://supjav.blog/images/favicon21.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "exoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "latest", title: "Mới nhất", type: "Horizontal", path: "/" },
        { slug: "uncensored", title: "Uncensored", type: "Horizontal", path: "/uncensored" },
        { slug: "uncensored-leaked", title: "Uncensored Leaked", type: "Horizontal", path: "/uncensored-leaked" },
        { slug: "censored", title: "Censored", type: "Horizontal", path: "/censored" },
        { slug: "chinese", title: "Chinese Sub", type: "Horizontal", path: "/chinese" },
        { slug: "amateur", title: "Amateur", type: "Horizontal", path: "/amateur" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Mới nhất", slug: "latest" },
        { name: "Uncensored", slug: "uncensored" },
        { name: "Uncensored Leaked", slug: "uncensored-leaked" },
        { name: "Censored", slug: "censored" },
        { name: "Chinese Sub", slug: "chinese" },
        { name: "Amateur", slug: "amateur" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {}

    var page = parseInt(filters.page || 1, 10);
    if (isNaN(page) || page < 1) page = 1;

    var s = String(slug || "").trim().replace(/^\/+/, "");
    var base = "/";

    if (!s || s === "latest" || s === "home") {
        base = "/";
    } else if (
        s === "uncensored" ||
        s === "uncensored-leaked" ||
        s === "censored" ||
        s === "chinese" ||
        s === "amateur"
    ) {
        base = "/" + s;
    } else if (s.indexOf("category/") === 0) {
        base = "/" + s;
    } else {
        base = "/category/" + encodeURIComponent(s);
    }

    return SITE + base + (page > 1 ? (base.indexOf("?") >= 0 ? "&" : "?") + "page=" + page : "");
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {}

    var page = parseInt(filters.page || 1, 10);
    if (isNaN(page) || page < 1) page = 1;

    var kw = String(keyword || "").trim();
    return SITE + "/search?keyword=" + encodeURIComponent(kw) + (page > 1 ? "&page=" + page : "");
}

function getUrlDetail(slug) {
    var raw = String(slug || "").split("#")[0].trim();
    if (/^https?:\/\//i.test(raw)) return raw;

    var cleanSlug = slugFromHref(raw);
    if (!cleanSlug && /^[a-z0-9][a-z0-9-]*$/i.test(raw)) {
        cleanSlug = raw.toLowerCase();
    }
    if (cleanSlug) {
        return SITE + "/video/" + cleanSlug;
    }
    return SITE + "/" + raw.replace(/^\/+/, "");
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HÀM HỖ TRỢ (Helpers)
// =============================================================================

var NAMED_ENTITIES = {
    rsquo: "'",
    lsquo: "'",
    ldquo: '"',
    rdquo: '"',
    ndash: "–",
    mdash: "—",
    middot: "·",
    apos: "'",
    amp: "&",
    quot: '"',
    nbsp: " ",
    hellip: "…",
    lt: "<",
    gt: ">"
};

function decodeEntities(s) {
    return String(s == null ? "" : s)
        .replace(/&([a-zA-Z]+);/g, function (m, name) {
            var v = NAMED_ENTITIES[name.toLowerCase()];
            return v === undefined ? m : v;
        })
        .replace(/&#(\d+);/g, function (m, n) {
            return String.fromCharCode(parseInt(n, 10));
        });
}

function cleanText(s) {
    return decodeEntities(String(s || "").replace(/<[^>]+>/g, " "))
        .replace(/\s+/g, " ")
        .trim();
}

function listingHtml(html) {
    var h = String(html || "");
    var start = h.indexOf("box-item-list");
    if (start < 0) start = 0;
    var end = h.length;
    var marks = ['class="pagination', 'class="pagination ', "<!-- =====", 'id="footer'];
    for (var i = 0; i < marks.length; i++) {
        var j = h.indexOf(marks[i], start);
        if (j > 0 && j < end) end = j;
    }
    return h.slice(start, end);
}

function slugFromHref(href) {
    var v = String(href || "");
    var m =
        v.match(/[?&]slug=([a-z0-9-]+)/i) ||
        v.match(/\/video\/([a-z0-9-]+)/i) ||
        v.match(/^video\/([a-z0-9-]+)/i);
    return m ? m[1].toLowerCase() : "";
}

function fieldValue(html, label) {
    var re = new RegExp("<span>" + label + ":</span>\\s*<span>([\\s\\S]{0,200}?)</span>", "i");
    var m = String(html || "").match(re);
    return m ? cleanText(m[1]) : "";
}

function parsePagination(html) {
    var currentPage = 1;
    var totalPages = 1;
    var h = String(html || "");

    var activeMatch = h.match(/class="[^"]*active[^"]*"[^>]*>\s*(?:<a[^>]*>)?\s*(\d+)\s*(?:<\/a>)?/i);
    if (activeMatch) {
        currentPage = parseInt(activeMatch[1], 10) || 1;
    }

    var pageRe = /[?&]page=(\d+)/g;
    var pm;
    while ((pm = pageRe.exec(h)) !== null) {
        var num = parseInt(pm[1], 10);
        if (!isNaN(num) && num > totalPages) totalPages = num;
    }
    if (currentPage > totalPages) totalPages = currentPage;

    return { currentPage: currentPage, totalPages: totalPages };
}

function parsePlayerConfig(html) {
    var h = String(html || "");
    var i = h.indexOf("window.PLAYER_CONFIG");
    if (i < 0) return null;
    var s = h.indexOf("{", i);
    if (s < 0) return null;

    var depth = 0;
    var inStr = false;
    var esc = false;
    var end = -1;

    for (var k = s; k < h.length; k++) {
        var ch = h.charAt(k);
        if (inStr) {
            if (esc) esc = false;
            else if (ch === "\\") esc = true;
            else if (ch === '"') inStr = false;
            continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === "{") depth++;
        else if (ch === "}") {
            depth--;
            if (depth === 0) {
                end = k + 1;
                break;
            }
        }
    }

    if (end < 0) return null;
    var raw = h.slice(s, end).replace(/\\u0026/g, "&");
    try {
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

/**
 * Parse danh sách phim từ HTML trang danh sách.
 * App mong đợi: { items: [{id, title, posterUrl, ...}], pagination: {...} }
 */
function parseListResponse(html) {
    try {
        var h = listingHtml(html);
        var items = [];
        var seen = {};
        var re = /<div class=['"]box-item['"]>/g;
        var starts = [];
        var m;

        while ((m = re.exec(h)) !== null) {
            starts.push(m.index);
        }

        for (var i = 0; i < starts.length; i++) {
            var seg = h.slice(
                starts[i],
                i + 1 < starts.length ? starts[i + 1] : Math.min(starts[i] + 4000, h.length)
            );
            var a = seg.match(/<a[^>]+href=['"]([^'"]+)['"]/i);
            if (!a) continue;

            var slug = slugFromHref(a[1]);
            if (!slug || seen[slug]) continue;

            var img = seg.match(/<img[^>]+src=['"]([^'"]+)['"]/i);
            var alt = seg.match(/<img[^>]+alt=['"]([^'"]*)['"]/i);
            var title = cleanText(alt ? alt[1] : "");
            if (!title) title = cleanText(seg.replace(/<img[^>]*>/g, ""));
            if (!title) title = slug.toUpperCase();

            seen[slug] = 1;
            items.push({
                id: slug,
                title: title.slice(0, 200),
                posterUrl: img ? img[1] : "",
                backdropUrl: img ? img[1] : ""
            });
        }

        return JSON.stringify({
            items: items,
            pagination: parsePagination(html)
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

/**
 * Parse chi tiết phim: title, description, servers + episodes.
 * Do SupJav nhúng iframe upload18.org, ta truyền URL embed vào episode.id
 * để App gọi getUrlDetail(id) -> parseDetailResponse(html).
 */
function parseMovieDetail(html) {
    try {
        var h = String(html || "");
        var t = h.match(/<h1>([\s\S]{0,400}?)<\/h1>/i);
        var title = t ? cleanText(t[1]) : "";
        if (!title) {
            var og = h.match(/property=["']og:title["'][^>]*content=["']([^"']*)["']/i);
            title = og ? cleanText(og[1]).replace(/\s*JAV Video HD \| SupJav\s*$/i, "") : "";
        }

        var coverMatch = h.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var cover = coverMatch ? coverMatch[1] : "";

        var code = fieldValue(h, "Code");
        var runtime = fieldValue(h, "Runtime");
        var actresses = fieldValue(h, "Actresses");
        if (/^(unknown|updating|n\/a|-)?$/i.test(actresses)) actresses = "";
        if (/^(unknown|updating|n\/a|-)?$/i.test(runtime)) runtime = "";

        var genres = [];
        var gre = /<a class=["']tag["'] href=["'][^"']*\/category\/([a-z0-9-]+)["'][^>]*>([\s\S]{0,40}?)<\/a>/gi;
        var gm;
        while ((gm = gre.exec(h)) !== null) {
            var gName = cleanText(gm[2]);
            if (gName && genres.indexOf(gName) < 0) genres.push(gName);
        }

        var descMatch = h.match(/<div class=["']description["'][^>]*>([\s\S]{0,2000}?)<a href=["']javascript/i);
        var desc = descMatch ? cleanText(descMatch[1]) : "";

        var embedMatch = h.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        var embedUrl = embedMatch ? embedMatch[1] : "";

        var episodes = [];
        if (embedUrl) {
            episodes.push({
                id: embedUrl,
                name: "Full (HLS)",
                slug: "full"
            });
        }

        return JSON.stringify({
            id: code || "",
            title: title || code || "Không có tiêu đề",
            posterUrl: cover,
            backdropUrl: cover,
            description: [code, desc].filter(Boolean).join(" · "),
            servers: episodes.length
                ? [{ name: "Upload18 HLS", episodes: episodes }]
                : [],
            quality: "HD",
            year: 0,
            rating: 0,
            status: "Full",
            duration: runtime,
            casts: actresses,
            director: "",
            category: genres.join(", ")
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

/**
 * Parse link video cuối cùng từ trang embed (upload18.org) hoặc trang chi tiết SupJav.
 */
function parseDetailResponse(html) {
    try {
        var h = String(html || "");

        // Trường hợp 1: html đã là trang embed upload18.org (có window.PLAYER_CONFIG)
        var cfg = parsePlayerConfig(h);
        if (cfg) {
            var streamUrl = cfg.m3u8 ? String(cfg.m3u8) : (cfg.alternate720 ? String(cfg.alternate720) : "");
            if (streamUrl) {
                return JSON.stringify({
                    url: streamUrl,
                    headers: PLAY_HEADERS,
                    subtitles: [],
                    isEmbed: false,
                    mimeType: "application/x-mpegURL"
                });
            }
        }

        // Trường hợp 2: html vẫn là trang chi tiết SupJav -> trả iframe URL để App fetch tiếp
        var embedMatch = h.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (embedMatch && embedMatch[1]) {
            return JSON.stringify({
                url: embedMatch[1],
                headers: { "User-Agent": UA, "Referer": SITE + "/" },
                subtitles: [],
                isEmbed: true
            });
        }

        return JSON.stringify({ url: "", headers: PLAY_HEADERS, subtitles: [], isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", headers: PLAY_HEADERS, subtitles: [], isEmbed: false });
    }
}

/**
 * Xử lý embed nhiều bước (trang chi tiết -> upload18.org -> m3u8).
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        var h = String(html || "");
        var cfg = parsePlayerConfig(h);
        if (cfg) {
            var streamUrl = cfg.m3u8 ? String(cfg.m3u8) : (cfg.alternate720 ? String(cfg.alternate720) : "");
            if (streamUrl) {
                return JSON.stringify({
                    url: streamUrl,
                    isEmbed: false,
                    mimeType: "application/x-mpegURL",
                    headers: PLAY_HEADERS
                });
            }
        }

        var embedMatch = h.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (embedMatch && embedMatch[1] && embedMatch[1] !== sourceUrl) {
            return JSON.stringify({
                url: embedMatch[1],
                isEmbed: true,
                headers: { "User-Agent": UA, "Referer": SITE + "/" }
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
ify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
