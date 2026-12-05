// =============================================================================
// VAAPP Plugin: Stripchat Global - Stream Resolver
// Chuẩn hóa theo plugin_template.js cho https://vi.stripchat.global/
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var API_BASE = "https://vi.stripchat.global/api/front";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "vi_stripchat_global",
        "name": "Stripchat Global (VI)",
        "version": "1.0.0",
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

    return API_BASE + "/models?limit=" + limit + "&offset=" + offset + "&primaryTag=" + encodeURIComponent(tag);
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10);
    var limit = 36;
    var offset = (page - 1) * limit;

    return API_BASE + "/models?limit=" + limit + "&offset=" + offset + "&query=" + encodeURIComponent(keyword);
}

function getUrlDetail(slug) {
    var cleanSlug = (slug || "").trim();
    if (cleanSlug.indexOf("http") === 0) {
        var parts = cleanSlug.split("?")[0].replace(/\/+$/, "").split("/");
        cleanSlug = parts[parts.length - 1];
    }
    return API_BASE + "/v2/models/username/" + encodeURIComponent(cleanSlug) + "/cam";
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

/**
 * Hỗ trợ cả 2 đầu vào cho trang chi tiết:
 * 1) HTML shell của trang kênh (như <!doctype html>...<title>Bigassbee9x...</title>...)
 * 2) JSON từ API /api/front/v2/models/username/{slug}/cam
 */
function parseMovieDetail(html) {
    var trimmed = (html || "").trim();

    // Trường hợp đầu vào là JSON từ API /cam
    if (trimmed.indexOf("{") === 0) {
        try {
            var data = JSON.parse(trimmed);
            var user = (data.user && data.user.user) ? data.user.user : {};
            var cam = data.cam || {};
            var username = user.username || "Bigassbee9x";
            var isLive = !!(cam.isCamAvailable && cam.status === "public" && cam.streamName);

            var servers = [];
            if (isLive) {
                servers.push({
                    name: "Stripchat Global HLS",
                    episodes: [
                        { id: username, name: "Trực tiếp (Live)", slug: username }
                    ]
                });
            }

            return JSON.stringify({
                id: username,
                title: username,
                posterUrl: user.avatarUrl || "",
                backdropUrl: cam.snapshotUrl || user.avatarUrl || "",
                description: user.description || cam.topic || "Phát trực tiếp trên Stripchat Global",
                servers: servers,
                quality: "HD",
                year: 2026,
                rating: 9.0,
                status: isLive ? "Đang trực tiếp" : "Offline (" + (cam.status || "offline") + ")",
                duration: "LIVE",
                casts: username,
                director: "",
                category: (user.tags && user.tags.length > 0) ? user.tags.slice(0, 3).join(", ") : "Live"
            });
        } catch (e) {}
    }

    // Trường hợp đầu vào là HTML trang kênh
    var titleMatch = trimmed.match(/<title>([^<]+)<\/title>/i);
    var ogTitleMatch = trimmed.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var descMatch = trimmed.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    var iconMatch = trimmed.match(/APP_ICON_URL\s*=\s*["']([^"']+)["']/i);

    var rawTitle = (ogTitleMatch && ogTitleMatch[1]) || (titleMatch && titleMatch[1]) || "Bigassbee9x";
    var usernameFromTitle = rawTitle.replace(/\s*Chương trình Webcam.*$/i, "").trim() || "Bigassbee9x";
    var description = (descMatch && descMatch[1]) ? descMatch[1].trim() : "";
    var iconUrl = (iconMatch && iconMatch[1]) ? iconMatch[1].trim() : "";

    return JSON.stringify({
        id: usernameFromTitle,
        title: rawTitle.trim(),
        posterUrl: iconUrl,
        backdropUrl: iconUrl,
        description: description,
        servers: [
            {
                name: "Stripchat Global HLS",
                episodes: [
                    {
                        id: usernameFromTitle,
                        name: "Xem Trực Tiếp (Live)",
                        slug: usernameFromTitle
                    }
                ]
            }
        ],
        quality: "HD",
        year: 2026,
        rating: 9.0,
        status: "Đang kiểm tra luồng",
        duration: "LIVE",
        casts: usernameFromTitle,
        director: "",
        category: "Webcam"
    });
}

/**
 * Nhận JSON từ endpoint getUrlDetail(episode.id) -> dựng URL .m3u8 cho ExoPlayer
 */
function parseDetailResponse(html) {
    try {
        var data = JSON.parse(html);
        var cam = data.cam || {};

        if (!cam.isCamAvailable || !cam.streamName) {
            return JSON.stringify({
                url: "",
                headers: {},
                subtitles: []
            });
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
                "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
            },
            subtitles: [],
            isEmbed: false,
            mimeType: "application/x-mpegURL"
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            headers: {},
            subtitles: []
        });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
