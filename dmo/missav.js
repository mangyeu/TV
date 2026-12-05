// =============================================================================
// VAAPP Plugin: Stripchat Global (vi.stripchat.global) - Test Build
// =============================================================================

var BASE_URL = "https://vi.stripchat.global";
var API_BASE = "https://vi.stripchat.global/api/front";

// Nếu ứng dụng của bạn có cơ chế inject hoặc lưu cookie phiên/chống bot,
// có thể gán chuỗi "k1=v1; k2=v2" vào biến này khi test.
var SESSION_COOKIE = "";

function getDefaultHeaders() {
    var headers = {
        "User-Agent": "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
        "Referer": BASE_URL + "/",
        "Origin": BASE_URL,
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7"
    };
    if (SESSION_COOKIE) {
        headers["Cookie"] = SESSION_COOKIE;
    }
    return headers;
}

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "stripchat_global",
        "name": "Stripchat Global (Live Cam)",
        "version": "1.0.2-test",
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
        { slug: 'girls/vietnamese', title: 'Người Mẫu Việt Nam', type: 'Horizontal', path: '' },
        { slug: 'girls/asian', title: 'Châu Á Hot', type: 'Horizontal', path: '' },
        { slug: 'couples', title: 'Cặp Đôi Live', type: 'Horizontal', path: '' },
        { slug: 'girls', title: 'Nữ Đang Live', type: 'Grid', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Nữ (Girls)', slug: 'girls' },
        { name: 'Cặp Đôi (Couples)', slug: 'couples' },
        { name: 'Nam (Men)', slug: 'men' },
        { name: 'Chuyển Giới (Trans)', slug: 'trans' },
        { name: 'Người Việt', slug: 'girls/vietnamese' },
        { name: 'Châu Á', slug: 'girls/asian' },
        { name: 'Người Mới', slug: 'girls/new' },
        { name: 'VR Cam', slug: 'girls/vr' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Phổ biến nhất', value: 'stripRanking' },
            { name: 'Nhiều người xem', value: 'viewersCount' },
            { name: 'Mới tham gia', value: 'new' }
        ],
        category: [
            { name: 'Gái Trẻ 18+', value: 'ageTeen' },
            { name: 'Trẻ 22+', value: 'ageYoung' },
            { name: 'MILF', value: 'ageMilf' },
            { name: 'Ngực Khủng', value: 'specificsBigTits' },
            { name: 'Mông To', value: 'specificsBigAss' },
            { name: 'Đồ Chơi Tương Tác', value: 'autoTagInteractiveToy' },
            { name: 'HD', value: 'autoTagHd' }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10);
    if (isNaN(page) || page < 1) page = 1;

    var limit = 40;
    var offset = (page - 1) * limit;
    var sortBy = filters.sort || "stripRanking";

    var parts = String(slug || "girls").split("/");
    var primaryTag = parts[0] || "girls";
    var subTagSlug = parts[1] || "";

    var tagMap = {
        "vietnamese": "tagLanguageVietnamese",
        "asian": "ethnicityAsian",
        "new": "autoTagNew",
        "vr": "autoTagVr",
        "bdsm": "subcultureBdsm",
        "teens": "ageTeen",
        "milfs": "ageMilf"
    };

    var filterTags = [];
    if (subTagSlug && tagMap[subTagSlug]) {
        filterTags.push(tagMap[subTagSlug]);
    } else if (subTagSlug) {
        filterTags.push(subTagSlug);
    }

    if (filters.category) {
        filterTags.push(filters.category);
    }

    var url = API_BASE + "/models?limit=" + limit +
              "&offset=" + offset +
              "&primaryTag=" + encodeURIComponent(primaryTag) +
              "&sortBy=" + encodeURIComponent(sortBy) +
              "&rcmGrp=A&uniq=" + Date.now();

    if (filterTags.length > 0) {
        url += "&filterGroupTags=" + encodeURIComponent(JSON.stringify([filterTags]));
    }

    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var page = parseInt(JSON.parse(filtersJson || "{}").page || 1, 10);
    if (isNaN(page) || page < 1) page = 1;

    var limit = 40;
    var offset = (page - 1) * limit;

    return API_BASE + "/v4/models/search/group/all?query=" + encodeURIComponent(keyword) +
           "&limit=" + limit +
           "&offset=" + offset +
           "&primaryTag=girls&uniq=" + Date.now();
}

function getUrlDetail(slug) {
    var cleanSlug = String(slug || "").trim();
    return API_BASE + "/models/username/" + encodeURIComponent(cleanSlug) + "?uniq=" + Date.now();
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function normalizeUrl(url) {
    if (!url) return "";
    var s = String(url).trim();
    if (s.indexOf("//") === 0) return "https:" + s;
    return s;
}

function parseListResponse(responseStr) {
    try {
        var data = JSON.parse(responseStr);
        var rawModels = data.models || (data.blocks && data.blocks[0] && data.blocks[0].models) || [];
        var totalCount = data.filteredCount || data.totalCount || 2000;
        var limit = 40;

        var offset = typeof data.offset === "number" ? data.offset : 0;
        var currentPage = Math.floor(offset / limit) + 1;
        var totalPages = Math.max(1, Math.ceil(totalCount / limit));

        var items = rawModels.map(function(m) {
            var username = m.username || "";
            var status = m.status || "public";
            var viewers = m.viewersCount ? ("👁 " + m.viewersCount) : "LIVE";
            var isHd = m.isHd ? "HD" : "SD";

            var poster = normalizeUrl(
                m.previewUrlThumbBig || m.snapshotUrl || m.popularSnapshotUrl || m.avatarUrl || ""
            );

            return {
                id: username,
                title: username + " (" + viewers + ")",
                posterUrl: poster,
                backdropUrl: poster,
                quality: isHd,
                status: status === "public" ? "Public Live" : String(status).toUpperCase(),
                description: m.topic || ""
            };
        });

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages
            }
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(responseStr) {
    return parseListResponse(responseStr);
}

function parseMovieDetail(responseStr) {
    try {
        var data = JSON.parse(responseStr);
        var model = data.model || (data.user && data.user.user) || data.user || data || {};
        var cam = data.cam || model.cam || {};

        var username = model.username || cam.username || "unknown";
        var streamName = cam.streamName || model.streamName || "";
        var status = cam.status || model.status || "offline";
        var topic = cam.topic || model.topic || model.description || "Phòng Live trực tiếp";
        var hlsHost = cam.hlsStreamHost || model.hlsStreamHost || "doppiocdn.media";

        var poster = normalizeUrl(
            model.previewUrlThumbBig || model.previewUrl || model.snapshotUrl || model.avatarUrl || ""
        );

        var episodes = [];
        if (streamName) {
            var mainUrl = "https://edge-hls." + hlsHost + "/hls/" + streamName + "/master/" + streamName + "_auto.m3u8";
            var backupUrl = "https://edge-hls.doppiocdn.com/hls/" + streamName + "/master/" + streamName + "_auto.m3u8";

            episodes.push({
                id: mainUrl,
                name: "Live Auto (CDN Chính)",
                slug: "live-main"
            });
            episodes.push({
                id: backupUrl,
                name: "Live Dự Phòng (CDN 2)",
                slug: "live-backup"
            });
        } else {
            episodes.push({
                id: "",
                name: "Phòng đang " + String(status).toUpperCase() + " hoặc thiếu streamName",
                slug: "offline"
            });
        }

        var tags = Array.isArray(model.tags) ? model.tags.slice(0, 5).join(", ") : "";
        var country = model.country ? String(model.country).toUpperCase() : "Global";

        return JSON.stringify({
            id: username,
            title: username + (cam.viewersCount ? " - " + cam.viewersCount + " đang xem" : ""),
            posterUrl: poster,
            backdropUrl: poster,
            description: topic,
            servers: [
                {
                    name: "HLS Live Stream",
                    episodes: episodes
                }
            ],
            quality: cam.isHd ? "HD 1080p" : "SD",
            year: 2026,
            rating: 9.0,
            status: status === "public" ? "Đang Phát Trực Tiếp" : String(status),
            duration: "LIVE",
            casts: username,
            director: country,
            category: tags || "Live Cam"
        });
    } catch (e) {
        return JSON.stringify({
            id: "error",
            title: "Lỗi phân tích dữ liệu phòng Live",
            posterUrl: "",
            description: e.message,
            servers: []
        });
    }
}

function parseDetailResponse(htmlOrUrl) {
    var streamUrl = String(htmlOrUrl || "").trim();

    if (streamUrl.indexOf("http") === 0 && streamUrl.indexOf(".m3u8") !== -1) {
        return JSON.stringify({
            url: streamUrl,
            headers: getDefaultHeaders(),
            subtitles: [],
            isEmbed: false,
            mimeType: "application/x-mpegURL"
        });
    }

    try {
        var data = JSON.parse(streamUrl);
        var model = data.model || (data.user && data.user.user) || data.user || data || {};
        var cam = data.cam || model.cam || {};
        var streamName = cam.streamName || model.streamName || "";
        var hlsHost = cam.hlsStreamHost || model.hlsStreamHost || "doppiocdn.media";

        if (streamName) {
            return JSON.stringify({
                url: "https://edge-hls." + hlsHost + "/hls/" + streamName + "/master/" + streamName + "_auto.m3u8",
                headers: getDefaultHeaders(),
                subtitles: [],
                isEmbed: false,
                mimeType: "application/x-mpegURL"
            });
        }
    } catch (e) {}

    return JSON.stringify({
        url: "",
        headers: {},
        subtitles: [],
        isEmbed: false
    });
}

function parseEmbedResponse(html, sourceUrl) {
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
