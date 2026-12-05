// =============================================================================
// VAAPP Plugin: StripLive (https://vi.stripchat.global)
// Hỗ trợ đa chất lượng (1080p, 720p, 480p, 240p) + CookieJar + Fallback
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var API_V1 = "https://vi.stripchat.global/api/front";
var API_V2 = "https://vi.stripchat.global/api/front/v2";

function generateUniq() {
    var chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    var res = "";
    for (var i = 0; i < 16; i++) {
        res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return res;
}

function defaultHeaders(refererUrl) {
    return {
        "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        "Referer": refererUrl || (BASE_URL + "/"),
        "Origin": BASE_URL
    };
}

/**
 * Sinh các mức chất lượng (1080p, 720p, 480p, 240p) từ URL variant .m3u8
 * và loại bỏ _HLS_msn / _HLS_part cũ để player bám theo phân đoạn mới nhất.
 */
function buildQualityVariants(sampleM3u8Url, headers) {
    var qualities = ["1080p", "720p", "480p", "240p"];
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
// NHÓM 1: CẤU HÌNH
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "striplive",
        "name": "StripLive",
        "version": "1.1.0",
        "baseUrl": BASE_URL,
        "iconUrl": "https://assets.chapturist.com/assets/icons/appicon_stripchat.global.png?v=2609fcdf",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "exoplayer"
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
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10);
    var limit = 36;
    var offset = (page - 1) * limit;
    var tag = slug || "girls";
    var sortBy = filters.sort || "stripRanking";

    return API_V1 + "/models"
        + "?limit=" + limit
        + "&offset=" + offset
        + "&primaryTag=" + encodeURIComponent(tag)
        + "&filterGroupTags=%5B%5B%5D%5D"
        + "&sortBy=" + encodeURIComponent(sortBy)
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
        + "&primaryTag=girls"
        + "&filterGroupTags=%5B%5B%5D%5D"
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
// NHÓM 3: PARSER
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

function parseMovieDetail(html) {
    var trimmed = (html || "").trim();
    var titleMatch = trimmed.match(/<title>([^<]+)<\/title>/i);
    var ogTitleMatch = trimmed.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var descMatch = trimmed.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    var iconMatch = trimmed.match(/APP_ICON_URL\s*=\s*["']([^"']+)["']/i);

    var rawTitle = (ogTitleMatch && ogTitleMatch[1]) || (titleMatch && titleMatch[1]) || "StripLive Cam";
    var username = rawTitle.replace(/\s*Chương trình Webcam.*$/i, "").trim();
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

function parseDetailResponse(input) {
    var trimmed = (input || "").trim();
    var headers = defaultHeaders(BASE_URL + "/");

    // 1. Nếu đầu vào đã là URL .m3u8 trực tiếp
    if (trimmed.indexOf("http") === 0 && trimmed.indexOf(".m3u8") !== -1) {
        var variants = buildQualityVariants(trimmed, headers);
        return JSON.stringify({
            url: variants[0].url,
            streams: variants,
            headers: headers,
            subtitles: [],
            isEmbed: false,
            mimeType: "application/x-mpegURL"
        });
    }

    // 2. Nếu đầu vào là JSON từ API /cam
    if (trimmed.indexOf("{") === 0) {
        return buildStreamFromCamJson(trimmed);
    }

    // 3. Nếu đầu vào là HTML trang kênh -> lấy cookie phiên rồi gọi API /cam qua isEmbed
    var ogTitleMatch = trimmed.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var titleMatch = trimmed.match(/<title>([^<]+)<\/title>/i);
    var jwtMatch = trimmed.match(/DOMAIN_JWT\s*=\s*["']([^"']+)["']/i);

    var rawTitle = (ogTitleMatch && ogTitleMatch[1]) || (titleMatch && titleMatch[1]) || "";
    var username = rawTitle.replace(/\s*Chương trình Webcam.*$/i, "").trim();

    if (!username) {
        return JSON.stringify({ url: "", streams: [], headers: {}, subtitles: [] });
    }

    var pageRef = BASE_URL + "/" + encodeURIComponent(username);
    var reqHeaders = defaultHeaders(pageRef);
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

        if (!cam.isCamAvailable || !cam.streamName) {
            return JSON.stringify({ url: "", streams: [], headers: {}, subtitles: [] });
        }

        var streamName = cam.streamName;
        var viewServers = cam.viewServers || {};
        var hlsHost = viewServers["flashphoner-hls"]
            || viewServers["hls-edge"]
            || "media-hls.doppiocdn.org";

        var headers = defaultHeaders(BASE_URL + "/");
        var baseSampleUrl = "https://" + hlsHost + "/b-hls-24/" + streamName + "/" + streamName + "_480p.m3u8?playlistType=lowLatency&preferredVideoCodec=h264";
        var variants = buildQualityVariants(baseSampleUrl, headers);

        return JSON.stringify({
            url: variants[0].url,
            streams: variants,
            headers: headers,
            subtitles: [],
            isEmbed: false,
            mimeType: "application/x-mpegURL"
        });
    } catch (e) {
        return JSON.stringify({ url: "", streams: [], headers: {}, subtitles: [] });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
