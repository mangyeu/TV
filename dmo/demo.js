// =============================================================================
// VAAPP Plugin: xHamsterLive (Vietnamese) - public room directory
// Chỉ đọc thông tin phòng LIVE công khai; không trích xuất stream riêng tư,
// không vượt đăng nhập, paywall, token hoặc cơ chế bảo vệ của website.
// =============================================================================

var BASE_URL = "https://vi.xhamsterlive.com";

function getManifest() {
    return JSON.stringify({
        id: "xhamsterlive_vi",
        name: "xHamsterLive",
        version: "1.0.1",
        baseUrl: BASE_URL,
        iconUrl: "https://vi.xhamsterlive.com/favicon.ico",
        isEnabled: true,
        isAdult: true,
        // VAAPP template chỉ hỗ trợ MOVIE hoặc COMIC. Dùng MOVIE để hiển thị
        // danh sách phòng; nội dung chi tiết được mở bằng trang phòng (embed).
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "embed"
    });
}

function getHomeSections() {
    // Slug/path theo URL thực tế trên website:
    // /girls, /couples, /men, /trans, /girls/new, /girls/vietnamese, /girls/vr
    return JSON.stringify([
        { slug: "", title: "Trang chủ - LIVE", type: "Horizontal", path: "/" },
        { slug: "girls", title: "Nữ", type: "Horizontal", path: "/girls" },
        { slug: "couples", title: "Cặp đôi", type: "Horizontal", path: "/couples" },
        { slug: "men", title: "Nam", type: "Horizontal", path: "/men" },
        { slug: "trans", title: "Chuyển giới", type: "Horizontal", path: "/trans" },
        { slug: "girls/new", title: "Người mẫu mới", type: "Horizontal", path: "/girls/new" },
        { slug: "girls/vietnamese", title: "Người Việt", type: "Horizontal", path: "/girls/vietnamese" },
        { slug: "girls/vr", title: "VR Cam", type: "Horizontal", path: "/girls/vr" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Nữ", slug: "girls" },
        { name: "Cặp đôi", slug: "couples" },
        { name: "Nam", slug: "men" },
        { name: "Chuyển giới", slug: "trans" },
        { name: "Người mẫu mới", slug: "girls/new" },
        { name: "Người Việt", slug: "girls/vietnamese" },
        { name: "VR Cam", slug: "girls/vr" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Phổ biến", slug: "popular" },
            { name: "Mới", slug: "new" }
        ],
        category: [
            { name: "Nữ", slug: "girls" },
            { name: "Cặp đôi", slug: "couples" },
            { name: "Nam", slug: "men" },
            { name: "Chuyển giới", slug: "trans" }
        ]
    });
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = Math.max(1, parseInt(filters.page || 1, 10) || 1);
    var path = "/";
    if (slug) {
        path = String(slug).charAt(0) === "/" ? String(slug) : "/" + slug;
    }
    // Các trang danh mục cụ thể có thể thay đổi theo website.
    // Nếu slug là URL đầy đủ, chỉ chấp nhận URL cùng host.
    if (/^https:\/\/vi\.xhamsterlive\.com\//i.test(path)) return path;
    return BASE_URL + path + (path.indexOf("?") >= 0 ? "&" : "?") + "page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try {
        var f = JSON.parse(filtersJson || "{}");
        page = Math.max(1, parseInt(f.page || 1, 10) || 1);
    } catch (e) {}
    // Endpoint tìm kiếm công khai có thể thay đổi; dùng query URL thông thường.
    return BASE_URL + "/?q=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    var value = String(slug || "");
    if (/^https:\/\/vi\.xhamsterlive\.com\//i.test(value)) return value;
    value = value.replace(/^\/+/, "");
    return BASE_URL + "/" + value;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// ------------------------------ Parser helpers ------------------------------

function decodeHtml(s) {
    return String(s || "")
        .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
        .replace(/&#(\d+);/g, function(_, n) {
            return String.fromCharCode(parseInt(n, 10));
        });
}

function stripTags(s) {
    return decodeHtml(String(s || "").replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();
}

function absoluteUrl(url) {
    url = decodeHtml(url || "").trim();
    if (!url || /^javascript:/i.test(url) || /^data:/i.test(url)) return "";
    if (/^\/\//.test(url)) return "https:" + url;
    if (/^https?:\/\//i.test(url)) return url;
    if (url.charAt(0) === "/") return BASE_URL + url;
    return BASE_URL + "/" + url;
}

function isRoomUrl(url) {
    if (!url) return false;
    if (!/^https:\/\/vi\.xhamsterlive\.com\//i.test(url)) return false;
    if (/\/(terms|privacy|support|login|signup|categories|tags|search)(\/|$)/i.test(url)) return false;
    if (/\.(jpg|jpeg|png|webp|gif|css|js|svg)(\?|$)/i.test(url)) return false;
    return url.replace(/\/+$/, "") !== BASE_URL;
}

function extractRooms(html) {
    var found = {};
    var items = [];

    // Ưu tiên JSON-LD nếu trang cung cấp dữ liệu cấu trúc.
    var ld = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    var lm;
    while ((lm = ld.exec(html)) !== null) {
        try {
            var data = JSON.parse(lm[1]);
            var arr = Array.isArray(data) ? data : [data];
            for (var a = 0; a < arr.length; a++) {
                var obj = arr[a];
                if (obj && obj.url && (obj.name || obj.title)) {
                    var u = absoluteUrl(obj.url);
                    if (isRoomUrl(u) && !found[u]) {
                        found[u] = true;
                        items.push({
                            id: u, title: stripTags(obj.name || obj.title),
                            posterUrl: absoluteUrl(obj.image || obj.thumbnailUrl || "")
                        });
                    }
                }
            }
        } catch (e) {}
    }

    // Fallback: đọc thẻ liên kết có ảnh và tên hiển thị.
    var re = /<a\b([^>]*?)href\s*=\s*["']([^"']+)["']([^>]*)>([\s\S]*?)<\/a>/gi;
    var m;
    while ((m = re.exec(html)) !== null) {
        var url = absoluteUrl(m[2]);
        if (!isRoomUrl(url) || found[url]) continue;

        var inner = m[4] || "";
        var img = inner.match(/<img\b[^>]*>/i);
        var poster = "";
        if (img) {
            var src = img[0].match(/\b(?:src|data-src|data-original)\s*=\s*["']([^"']+)["']/i);
            if (src) poster = absoluteUrl(src[1]);
        }

        var title = "";
        var titleAttr = (m[1] + " " + m[3]).match(/\b(?:title|aria-label)\s*=\s*["']([^"']+)["']/i);
        if (titleAttr) title = stripTags(titleAttr[1]);
        if (!title) {
            var alt = inner.match(/\balt\s*=\s*["']([^"']+)["']/i);
            if (alt) title = stripTags(alt[1]);
        }
        if (!title) title = stripTags(inner);
        if (!title && poster) title = url.split("/").filter(Boolean).pop();
        if (!title) continue;

        found[url] = true;
        items.push({ id: url, title: title, posterUrl: poster });
    }

    return items;
}

function parseListResponse(html) {
    try {
        var items = extractRooms(String(html || ""));
        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 1 }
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

function parseMovieDetail(html) {
    try {
        var source = String(html || "");
        var title = "";
        var t = source.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (t) title = stripTags(t[1]).replace(/\s*[|–-]\s*xHamsterLive.*$/i, "");

        var canonical = source.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
        var roomUrl = canonical ? absoluteUrl(canonical[1]) : "";
        var poster = "";
        var og = source.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
        if (og) poster = absoluteUrl(og[1]);
        var desc = "";
        var dm = source.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        if (dm) desc = decodeHtml(dm[1]);

        return JSON.stringify({
            id: roomUrl || "live-room",
            title: title || "Phòng LIVE",
            posterUrl: poster,
            backdropUrl: poster,
            description: desc || "Mở trang phòng LIVE công khai trên website gốc.",
            servers: [{
                name: "Trang phòng chính thức",
                episodes: [{
                    id: roomUrl || BASE_URL,
                    name: "Mở phòng LIVE",
                    slug: roomUrl || BASE_URL
                }]
            }],
            quality: "LIVE",
            status: "Đang phát",
            category: "LIVE 18+"
        });
    } catch (e) {
        return JSON.stringify({
            id: "live-room",
            title: "Phòng LIVE",
            posterUrl: "",
            description: "Không đọc được thông tin phòng. Hãy mở website gốc.",
            servers: [{
                name: "Website gốc",
                episodes: [{ id: BASE_URL, name: "Mở xHamsterLive", slug: BASE_URL }]
            }],
            quality: "LIVE",
            status: "Không xác định"
        });
    }
}

function parseDetailResponse(html) {
    // Không bóc tách URL media/stream. Trả về trang phòng công khai để WebView
    // xử lý theo cơ chế chính thức của website.
    var url = BASE_URL;
    var s = String(html || "");
    var canonical = s.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    if (canonical) url = absoluteUrl(canonical[1]);
    return JSON.stringify({
        url: url,
        headers: { "Referer": BASE_URL + "/" }
    });
}

function parseEmbedResponse(html, sourceUrl) {
    // Không giải mã token, DRM, luồng trả phí hoặc endpoint riêng tư.
    return JSON.stringify({ url: sourceUrl || BASE_URL, isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
