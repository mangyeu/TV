// =============================================================================
// VAAPP Plugin: StripLive (https://vi.stripchat.global)
// Hoàn chỉnh: Danh sách, Tìm kiếm, Chi tiết, Vượt lỗi 400/406/418 & Đa chất lượng HLS
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var API_V1 = "https://vi.stripchat.global/api/front";
var API_V2 = "https://vi.stripchat.global/api/front/v2";

var UA_MOBILE = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

function generateUniq() {
    var chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    var res = "";
    for (var i = 0; i < 16; i++) {
        res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return res;
}

function htmlHeaders(refererUrl) {
    return {
        "User-Agent": UA_MOBILE,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8",
        "Referer": refererUrl || (BASE_URL + "/")
    };
}

function apiHeaders(refererUrl) {
    return {
        "User-Agent": UA_MOBILE,
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        "Referer": refererUrl || (BASE_URL + "/"),
        "Origin": BASE_URL
    };
}

/**
 * Tách username chuẩn xác từ thẻ meta/title HTML hoặc slug/URL truyền vào
 */
function extractUsername(html, fallbackSlug) {
    var trimmed = (html || "").trim();

    var ogTitle = trimmed.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var titleTag = trimmed.match(/<title>([^<]+)<\/title>/i);
    var rawTitle = (ogTitle && ogTitle[1]) || (titleTag && titleTag[1]) || "";

    if (rawTitle) {
        var cleaned = rawTitle
            .split("|")[0]
            .replace(/\s*Chương trình Webcam.*$/i, "")
            .replace(/\s*Webcam Show.*$/i, "")
            .trim();
        if (cleaned && cleaned.indexOf(" ") === -1) {
            return cleaned;
        }
    }

    var slug = (fallbackSlug || "").trim();
    if (slug.indexOf("http") === 0) {
        var parts = slug.split("?")[0].replace(/\/+$/, "").split("/");
        slug = parts[parts.length - 1] || "";
    }
    return slug;
}

/**
 * Sinh danh sách các mức chất lượng (1080p, 720p, 480p, 240p) từ URL variant .m3u8
 * và loại bỏ _HLS_msn / _HLS_part cũ để ExoPlayer bám theo phân đoạn mới nhất.
 */
function buildQualityVariants(sampleM3u8Url, headers) {
    var qualities = ["1080p", "960p", "720p", "480p", "240p"];
    var variants = [];

    var qIndex = sampleM3u8Url.indexOf("?");
    var basePath = qIndex !== -1 ? sampleM3u8Url.substring(0, qIndex) : sampleM3u8Url;
    var queryStr = qIndex !== -1 ? sampleM3u8Url.substring(qIndex + 1) : "";

    var cleanParams = queryStr
        .split("&")
        .filter(function(p) {
            return p && p.indexOf("_HLS_msn=") !== 0 && p.indexOf("_HLS_part=") !== 0;
        });

    var querySuffix = cleanParams.length > 0 ? ("?" + cleanParams.join("&")) : "";

    if (/_\d+p\.m3u8$/i.test(basePath)) {
        for (var i = 0; i < qualities.length; i++) {
            var q = qualities[i];
            var label = q === "1080p" ? "1080p (FHD)" : (q === "720p" ? "720p (HD)" : q);
            var qUrl = basePath.replace(/_\d+p\.m3u8$/i, "_" + q + ".m3u8") + querySuffix;
            variants.push({
                quality: label,
                url: qUrl,
                type: "application/x-mpegURL",
                headers: headers
            });
        }
    } else {
        variants.push({
            quality: "Auto (HLS)",
            url: sampleM3u8Url,
            type: "application/x-mpegURL",
            headers: headers
        });
    }

    return variants;
}

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "striplive",
        "name": "StripLive",
        "version": "1.2.0",
        "baseUrl": BASE_URL,
        "iconUrl": "https://assets.chapturist.com/assets/icons/appicon_stripchat.global.png?v=2609fcdf",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "exoplayer",
        "headers": htmlHeaders(BASE_URL + "/")
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "girls", title: "Nữ Đang Phát Trực Tiếp", type: "Horizontal", path: "" },
        { slug: "tagLanguageVietnamese", title: "Việt Nam", type: "Horizontal", path: "" },
        { slug: "tagLanguageAsian", title: "Châu Á", type: "Horizontal", path: "" },
        { slug: "couples", title: "Cặp Đôi", type: "Horizontal", path: "" },
        { slug: "men", title: "Nam", type: "Horizontal", path: "" },
        { slug: "trans", title: "Trans", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Nữ (Girls)", slug: "girls" },
        { name: "Việt Nam", slug: "tagLanguageVietnamese" },
        { name: "Châu Á", slug: "tagLanguageAsian" },
        { name: "Cặp Đôi", slug: "couples" },
        { name: "Nam", slug: "men" },
        { name: "Trans", slug: "trans" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Đề xuất", value: "stripRanking" },
            { name: "Nhiều người xem", value: "viewersCount" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10);
    var limit = 36;
    var offset = (page - 1) * limit;
    var tag = slug || "girls";

    return API_V1 + "/models"
        + "?limit=" + limit
        + "&offset=" + offset
        + "&primaryTag=" + encodeURIComponent(tag)
        + "&uniq=" + generateUniq();
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10);
    var limit = 36;
    var offset = (page - 1) * limit;

    return API_V1 + "/models"
        + "?limit=" + limit
        + "&offset=" + offset
        + "&query=" + encodeURIComponent(keyword)
        + "&uniq=" + generateUniq();
}

function getUrlDetail(slug) {
    var cleanSlug = (slug || "").trim();
    if (cleanSlug.indexOf("http") === 0) {
        if (cleanSlug.indexOf(".m3u8") !== -1) {
            return cleanSlug;
        }
        var parts = cleanSlug.split("?")[0].replace(/\/+$/, "").split("/");
        cleanSlug = parts[parts.length - 1];
    }
    return BASE_URL + "/" + encodeURIComponent(cleanSlug);
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → parse)
// =============================================================================

function parseListResponse(html) {
    try {
        var data = JSON.parse(html);
        var models = data.models || [];
        var items = [];

        for (var i = 0; i < models.length; i++) {
            var m = models[i];
            if (!m || !m.username) continue;

            items.push({
                id: m.username,
                title: m.username + (m.country ? " [" + m.country.toUpperCase() + "]" : ""),
                posterUrl: m.snapshotUrl || m.popularSnapshotUrl || m.avatarUrl || "",
                backdropUrl: m.previewUrl || m.snapshotUrl || "",
                quality: m.isHd ? "HD" : "SD",
                status: m.status === "public" ? "LIVE" : (m.status || "Offline")
            });
        }

        var totalCount = data.filteredCount || data.totalCount || 360;
        var totalPages = Math.max(1, Math.ceil(totalCount / 36));

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: 1,
                totalPages: totalPages
            }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html, sourceSlug) {
    var trimmed = (html || "").trim();

    // Hỗ trợ trường hợp nhận JSON trực tiếp từ API /cam
    if (trimmed.indexOf("{") === 0) {
        try {
            var data = JSON.parse(trimmed);
            var user = (data.user && data.user.user) ? data.user.user : {};
            var cam = data.cam || {};
            var uname = user.username || extractUsername("", sourceSlug) || "StripLive Cam";
            var isLive = !!(cam.isCamAvailable && cam.streamName);

            return JSON.stringify({
                id: uname,
                title: uname,
                posterUrl: user.avatarUrl || "",
                backdropUrl: cam.snapshotUrl || user.avatarUrl || "",
                description: user.description || cam.topic || "Phát trực tiếp trên StripLive",
                servers: isLive ? [{
                    name: "StripLive HLS",
                    episodes: [{ id: uname, name: "Xem Trực Tiếp (Live)", slug: uname }]
                }] : [],
                quality: "FHD",
                year: 2026,
                rating: 9.0,
                status: isLive ? "LIVE" : ("Offline (" + (cam.status || "offline") + ")"),
                duration: "LIVE",
                casts: uname,
                director: "",
                category: (user.tags && user.tags.length > 0) ? user.tags.slice(0, 3).join(", ") : "Live"
            });
        } catch (e) {}
    }

    // Trường hợp nhận HTML trang kênh
    var titleMatch = trimmed.match(/<title>([^<]+)<\/title>/i);
    var ogTitleMatch = trimmed.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var descMatch = trimmed.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    var iconMatch = trimmed.match(/APP_ICON_URL\s*=\s*["']([^"']+)["']/i);

    var rawTitle = (ogTitleMatch && ogTitleMatch[1]) || (titleMatch && titleMatch[1]) || "StripLive Cam";
    var username = extractUsername(trimmed, sourceSlug);
    var description = (descMatch && descMatch[1]) ? descMatch[1].trim() : "";
    var iconUrl = (iconMatch && iconMatch[1]) ? iconMatch[1].trim() : "";

    return JSON.stringify({
        id: username,
        title: rawTitle.trim(),
        posterUrl: iconUrl,
        backdropUrl: iconUrl,
        description: description,
        servers: [
            {
                name: "StripLive HLS",
                episodes: [
                    { id: username, name: "Xem Trực Tiếp (Live)", slug: username }
                ]
            }
        ],
        quality: "FHD",
        year: 2026,
        rating: 9.0,
        status: "LIVE",
        duration: "LIVE",
        casts: username,
        director: "",
        category: "Live"
    });
}

function parseDetailResponse(input, sourceSlug) {
    var trimmed = (input || "").trim();

    // 1. Đã là URL .m3u8 trực tiếp
    if (trimmed.indexOf("http") === 0 && trimmed.indexOf(".m3u8") !== -1) {
        var directHeaders = apiHeaders(BASE_URL + "/");
        var directVariants = buildQualityVariants(trimmed, directHeaders);
        return JSON.stringify({
            url: directVariants[0].url,
            streams: directVariants,
            headers: directHeaders,
            subtitles: [],
            isEmbed: false,
            mimeType: "application/x-mpegURL"
        });
    }

    // 2. Đã là JSON từ API /cam
    if (trimmed.indexOf("{") === 0) {
        return buildStreamFromCamJson(trimmed);
    }

    // 3. Là HTML trang kênh -> chuyển sang gọi API /cam qua isEmbed: true (dùng chung CookieJar)
    var username = extractUsername(trimmed, sourceSlug);
    if (!username) {
        return JSON.stringify({
            url: "",
            streams: [],
            headers: {},
            subtitles: [],
            error: "Không tách được username từ trang kênh"
        });
    }

    var jwtMatch = trimmed.match(/DOMAIN_JWT\s*=\s*["']([^"']+)["']/i);
    var pageRef = BASE_URL + "/" + encodeURIComponent(username);
    var reqHeaders = apiHeaders(pageRef);
    reqHeaders["X-Requested-With"] = "XMLHttpRequest";
    if (jwtMatch && jwtMatch[1]) {
        reqHeaders["X-Domain-Jwt"] = jwtMatch[1];
    }

    var camApiUrl = API_V2 + "/models/username/" + encodeURIComponent(username) + "/cam?uniq=" + generateUniq();

    return JSON.stringify({
        url: camApiUrl,
        isEmbed: true,
        headers: reqHeaders,
        subtitles: []
    });
}

function parseEmbedResponse(html, sourceUrl) {
    return buildStreamFromCamJson(html);
}

function buildStreamFromCamJson(jsonStr) {
    try {
        var data = JSON.parse(jsonStr);
        var cam = data.cam || {};
        var userObj = (data.user && data.user.user) ? data.user.user : {};
        var status = cam.status || userObj.status || "unknown";
        var streamName = cam.streamName || "";

        if (!streamName) {
            return JSON.stringify({
                url: "",
                streams: [],
                headers: {},
                subtitles: [],
                error: "Kênh không có luồng phát công khai (Trạng thái: " + status + ")"
            });
        }

        var viewServers = cam.viewServers || {};
        var hlsHost = viewServers["flashphoner-hls"]
            || viewServers["hls-edge"]
            || viewServers["hls"]
            || "media-hls.doppiocdn.org";

        var headers = apiHeaders(BASE_URL + "/");
        var sampleUrl = "https://" + hlsHost + "/b-hls-24/" + streamName + "/" + streamName + "_480p.m3u8?playlistType=lowLatency&preferredVideoCodec=h264";
        var variants = buildQualityVariants(sampleUrl, headers);

        return JSON.stringify({
            url: variants[0].url,
            streams: variants,
            headers: headers,
            subtitles: [],
            isEmbed: false,
            mimeType: "application/x-mpegURL"
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            streams: [],
            headers: {},
            subtitles: [],
            error: "Lỗi phân tích dữ liệu luồng phát: " + e.toString()
        });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
