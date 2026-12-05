// =============================================================================
// VAAPP Plugin: Stripchat Global (Fix lỗi 400 & 418)
// Chuẩn hóa theo plugin_template.js
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var API_BASE = "https://stripchat.com/api/front";

function generateUniq() {
    var chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    var res = "";
    for (var i = 0; i < 16; i++) {
        res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return res;
}

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "vi_stripchat_global",
        "name": "Stripchat Global (VN)",
        "version": "1.0.1",
        "baseUrl": BASE_URL,
        "iconUrl": "https://assets.chapturist.com/assets/icons/appicon_stripchat.global.png?v=2609fcdf",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "exoplayer",
        "headers": {
            "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
            "Accept": "application/json, text/plain, */*",
            "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
            "Referer": BASE_URL + "/",
            "Origin": BASE_URL
        }
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "girls", title: "Nữ Đang Phát Trực Tiếp", type: "Horizontal", path: "" },
        { slug: "tagLanguageVietnamese", title: "Việt Nam", type: "Horizontal", path: "" },
        { slug: "couples", title: "Cặp Đôi", type: "Horizontal", path: "" },
        { slug: "men", title: "Nam", type: "Horizontal", path: "" },
        { slug: "trans", title: "Trans", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Nữ (Girls)", slug: "girls" },
        { name: "Việt Nam", slug: "tagLanguageVietnamese" },
        { name: "Cặp Đôi", slug: "couples" },
        { name: "Nam", slug: "men" },
        { name: "Trans", slug: "trans" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Phổ biến", value: "popular" },
            { name: "Mới lên sóng", value: "new" }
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

    // Bổ sung tham số uniq & parentTag để tránh lỗi 400 Bad Request
    return API_BASE + "/models?limit=" + limit
        + "&offset=" + offset
        + "&primaryTag=" + encodeURIComponent(tag)
        + "&uniq=" + generateUniq();
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10);
    var limit = 36;
    var offset = (page - 1) * limit;

    return API_BASE + "/models?limit=" + limit
        + "&offset=" + offset
        + "&query=" + encodeURIComponent(keyword)
        + "&primaryTag=girls"
        + "&uniq=" + generateUniq();
}

function getUrlDetail(slug) {
    var cleanSlug = (slug || "").trim();
    if (cleanSlug.indexOf("http") === 0) {
        var parts = cleanSlug.split("?")[0].replace(/\/+$/, "").split("/");
        cleanSlug = parts[parts.length - 1];
    }
    // Truy cập trang HTML phòng phát trước để nhận cookie/session hợp lệ, tránh lỗi 418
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

function parseMovieDetail(html) {
    var trimmed = (html || "").trim();

    var titleMatch = trimmed.match(/<title>([^<]+)<\/title>/i);
    var ogTitleMatch = trimmed.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var descMatch = trimmed.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    var iconMatch = trimmed.match(/APP_ICON_URL\s*=\s*["']([^"']+)["']/i);

    var rawTitle = (ogTitleMatch && ogTitleMatch[1]) || (titleMatch && titleMatch[1]) || "Live Cam";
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
                name: "Stripchat Global HLS",
                episodes: [
                    {
                        id: username,
                        name: "Xem Trực Tiếp (Live)",
                        slug: username
                    }
                ]
            }
        ],
        quality: "HD",
        year: 2026,
        rating: 9.0,
        status: "LIVE",
        duration: "LIVE",
        casts: username,
        director: "",
        category: "Webcam"
    });
}

/**
 * Bước 1 lấy stream: Nhận HTML trang kênh -> chuyển hướng sang API /cam kèm isEmbed: true
 * để App tự fetch API với cookie phiên vừa nhận từ trang HTML (vượt lỗi 418).
 */
function parseDetailResponse(html) {
    var trimmed = (html || "").trim();

    // Nếu App đã trả thẳng JSON API
    if (trimmed.indexOf("{") === 0) {
        return buildStreamFromCamJson(trimmed);
    }

    // Trích xuất username từ HTML trang kênh
    var ogTitleMatch = trimmed.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var titleMatch = trimmed.match(/<title>([^<]+)<\/title>/i);
    var rawTitle = (ogTitleMatch && ogTitleMatch[1]) || (titleMatch && titleMatch[1]) || "";
    var username = rawTitle.replace(/\s*Chương trình Webcam.*$/i, "").trim();

    if (!username) {
        return JSON.stringify({ url: "", headers: {}, subtitles: [] });
    }

    var camApiUrl = API_BASE + "/v2/models/username/" + encodeURIComponent(username) + "/cam?uniq=" + generateUniq();

    return JSON.stringify({
        url: camApiUrl,
        isEmbed: true, // Báo App fetch tiếp URL API này rồi gọi parseEmbedResponse()
        headers: {
            "Referer": BASE_URL + "/" + encodeURIComponent(username),
            "Origin": BASE_URL,
            "Accept": "application/json, text/plain, */*",
            "X-Requested-With": "XMLHttpRequest"
        },
        subtitles: []
    });
}

/**
 * Bước 2 lấy stream: Nhận JSON từ API /cam -> dựng URL .m3u8 cho ExoPlayer
 */
function parseEmbedResponse(html, sourceUrl) {
    var result = JSON.parse(buildStreamFromCamJson(html));
    return JSON.stringify({
        url: result.url || "",
        isEmbed: false,
        mimeType: "application/x-mpegURL",
        headers: result.headers || {}
    });
}

function buildStreamFromCamJson(jsonStr) {
    try {
        var data = JSON.parse(jsonStr);
        var cam = data.cam || {};

        if (!cam.isCamAvailable || !cam.streamName) {
            return JSON.stringify({ url: "", headers: {}, subtitles: [] });
        }

        var streamName = cam.streamName;
        var viewServers = cam.viewServers || {};
        var hlsHost = viewServers["flashphoner-hls"]
            || viewServers["hls-edge"]
            || "edge-hls.doppiocdn.com";

        var m3u8Url = "https://" + hlsHost + "/hls/" + streamName + "/master/" + streamName + "_auto.m3u8";

        return JSON.stringify({
            url: m3u8Url,
            headers: {
                "Referer": BASE_URL + "/",
                "Origin": BASE_URL,
                "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
            },
            subtitles: [],
            isEmbed: false,
            mimeType: "application/x-mpegURL"
        });
    } catch (e) {
        return JSON.stringify({ url: "", headers: {}, subtitles: [] });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
