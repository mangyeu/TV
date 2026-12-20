// =============================================================================
// VAAPP Plugin: AVDB JAV (ES5 - Embed/WebView First + Dynamic Referer/Origin)
// =============================================================================

var BASE_API = "https://avdbapi.com/api.php/provide/vod";
var AVDB_ORIGIN = "https://avdbapi.com";
var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "avdbapi",
        "name": "AVDB JAV",
        "version": "1.0.4",
        "baseUrl": BASE_API,
        "iconUrl": "https://avdbapi.com/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "layoutType": "HORIZONTAL",
        "playerType": "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "1", title: "Censored", type: "Horizontal", path: "category" },
        { slug: "2", title: "Uncensored", type: "Horizontal", path: "category" },
        { slug: "3", title: "Uncensored Leaked", type: "Horizontal", path: "category" },
        { slug: "4", title: "Amateur", type: "Horizontal", path: "category" },
        { slug: "5", title: "Chinese AV", type: "Horizontal", path: "category" },
        { slug: "6", title: "Western", type: "Horizontal", path: "category" },
        { slug: "latest", title: "Mới Cập Nhật", type: "Grid", path: "latest" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Censored", slug: "1" },
        { name: "Uncensored", slug: "2" },
        { name: "Uncensored Leaked", slug: "3" },
        { name: "Amateur", slug: "4" },
        { name: "Chinese AV", slug: "5" },
        { name: "Western", slug: "6" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới nhất", value: "desc" },
            { name: "Cũ nhất", value: "asc" }
        ]
    });
}

// =============================================================================
// URL & HEADER HELPERS
// =============================================================================

function safeParseJson(raw, fallback) {
    if (raw === null || raw === undefined || raw === "") {
        return fallback;
    }
    if (typeof raw === "object") {
        return raw;
    }
    try {
        return JSON.parse(String(raw));
    } catch (e) {
        return fallback;
    }
}

function cleanUrl(rawUrl) {
    var u = String(rawUrl || "")
        .replace(/\\\//g, "/")
        .replace(/\\u0026/gi, "&")
        .replace(/&amp;/g, "&")
        .trim();

    if (!u) {
        return "";
    }

    try {
        if (/^https?%3A%2F%2F/i.test(u)) {
            u = decodeURIComponent(u);
        }
    } catch (e) {}

    return u;
}

function extractOrigin(urlStr) {
    var m = cleanUrl(urlStr).match(/^(https?:\/\/[^\/?#]+)/i);
    return m ? m[1] : "";
}

function deriveReferer(urlStr) {
    var origin = extractOrigin(urlStr);
    if (origin) {
        return origin + "/";
    }
    return AVDB_ORIGIN + "/";
}

function buildHeaders(targetUrl, sourceUrl) {
    var src = cleanUrl(sourceUrl);
    var dst = cleanUrl(targetUrl);
    var referer = src ? deriveReferer(src) : deriveReferer(dst);
    var origin = extractOrigin(src) || extractOrigin(dst) || AVDB_ORIGIN;

    return {
        "Referer": referer,
        "Origin": origin,
        "User-Agent": DEFAULT_UA
    };
}

function isDirectStreamUrl(urlStr) {
    var u = cleanUrl(urlStr);
    if (!u) {
        return false;
    }
    return /\.(?:m3u8|mpd|mp4)(?:[?#].*)?$/i.test(u) || /\/token_hash(?:[?#]|$)/i.test(u);
}

function isPlaylistContent(text) {
    var s = String(text || "");
    return s.indexOf("#EXTM3U") !== -1 || s.indexOf("#EXT-X-") !== -1;
}

function joinListField(val, filterUpdating) {
    if (Array.isArray(val)) {
        return val
            .map(function (item) { return String(item || "").trim(); })
            .filter(function (item) {
                if (!item) return false;
                if (filterUpdating && item === "Updating") return false;
                return true;
            })
            .join(", ");
    }
    if (typeof val === "string") {
        return val
            .split(/[,|\/]/)
            .map(function (item) { return item.trim(); })
            .filter(function (item) {
                if (!item) return false;
                if (filterUpdating && item === "Updating") return false;
                return true;
            })
            .join(", ");
    }
    return "";
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10);
    if (!page || page < 1) {
        page = 1;
    }

    var url = BASE_API + "?ac=detail&pg=" + page + "&pagesize=24";

    if (/^[1-6]$/.test(String(slug || ""))) {
        url += "&t=" + encodeURIComponent(String(slug));
    } else if (slug !== "latest" && filters.category) {
        url += "&t=" + encodeURIComponent(String(filters.category));
    }

    if (filters.year) {
        url += "&year=" + encodeURIComponent(String(filters.year));
    }
    if (filters.sort) {
        url += "&sort_direction=" + encodeURIComponent(String(filters.sort));
    }

    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10);
    if (!page || page < 1) {
        page = 1;
    }

    return BASE_API +
        "?ac=detail&wd=" + encodeURIComponent(String(keyword || "")) +
        "&pg=" + page +
        "&pagesize=24";
}

function getUrlDetail(episodeOrMovieId) {
    var val = cleanUrl(episodeOrMovieId);
    if (!val) {
        return "";
    }
    if (/^https?:\/\//i.test(val)) {
        return val;
    }
    if (/^\d+$/.test(val)) {
        return BASE_API + "?ac=detail&ids=" + val;
    }
    return BASE_API + "?ac=detail&code=" + encodeURIComponent(val) + "&pagesize=1";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(apiResponseJson) {
    var response = safeParseJson(apiResponseJson, null);
    if (!response || typeof response !== "object") {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1, totalItems: 0, itemsPerPage: 24 }
        });
    }

    var list = Array.isArray(response.list) ? response.list : [];
    var movies = list.map(function (item) {
        item = item || {};
        return {
            id: String(item.id || item.vod_id || ""),
            title: String(item.name || item.vod_name || ""),
            posterUrl: cleanUrl(item.poster_url || item.vod_pic || item.thumb_url || ""),
            backdropUrl: cleanUrl(item.thumb_url || item.poster_url || ""),
            year: parseInt(item.year, 10) || 0,
            quality: String(item.quality || item.vod_remarks || "HD"),
            episode_current: String(item.status || item.vod_remarks || ""),
            lang: String(item.movie_code || "")
        };
    });

    var currentPage = parseInt(response.page, 10) || 1;
    var totalItems = parseInt(response.total, 10) || movies.length;
    var itemsPerPage = parseInt(response.limit, 10) || 24;
    var totalPages = parseInt(response.pagecount, 10) || Math.ceil(totalItems / itemsPerPage) || 1;

    return JSON.stringify({
        items: movies,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages,
            totalItems: totalItems,
            itemsPerPage: itemsPerPage
        }
    });
}

function parseSearchResponse(apiResponseJson) {
    return parseListResponse(apiResponseJson);
}

function parseMovieDetail(apiResponseJson) {
    var response = safeParseJson(apiResponseJson, null);
    if (!response || typeof response !== "object") {
        return "null";
    }

    var list = Array.isArray(response.list) ? response.list : [];
    if (list.length === 0) {
        return "null";
    }

    var movie = list[0] || {};
    var servers = [];
    var eps = movie.episodes;

    if (eps) {
        var groups = Array.isArray(eps) ? eps : [eps];
        for (var g = 0; g < groups.length; g++) {
            var grp = groups[g] || {};
            var serverData = grp.server_data || {};
            var serverEpisodes = [];

            for (var epName in serverData) {
                if (Object.prototype.hasOwnProperty.call(serverData, epName)) {
                    var epInfo = serverData[epName] || {};
                    var streamUrl = cleanUrl(epInfo.link_m3u8 || "");
                    var embedUrl = cleanUrl(epInfo.link_embed || epInfo.url || "");
                    var chosenUrl = embedUrl || streamUrl;

                    if (chosenUrl) {
                        var isDirect = !embedUrl && isDirectStreamUrl(streamUrl);
                        serverEpisodes.push({
                            id: chosenUrl,
                            url: chosenUrl,
                            embedUrl: embedUrl,
                            streamUrl: streamUrl,
                            isEmbed: !isDirect,
                            name: String(epInfo.name || epName || "Full"),
                            slug: String(epInfo.slug || epName || "full").toLowerCase(),
                            headers: buildHeaders(chosenUrl, chosenUrl)
                        });
                    }
                }
            }

            if (serverEpisodes.length > 0) {
                servers.push({
                    name: String(grp.server_name || ("Server #" + (g + 1))),
                    episodes: serverEpisodes
                });
            }
        }
    }

    var firstEp = (servers[0] && servers[0].episodes[0]) ? servers[0].episodes[0] : null;
    var movieId = String(movie.id || movie.vod_id || movie.slug || movie.movie_code || "");

    return JSON.stringify({
        id: movieId,
        slug: String(movie.slug || movie.movie_code || movieId),
        movieCode: String(movie.movie_code || ""),
        title: String(movie.name || movie.vod_name || ""),
        originName: String(movie.origin_name || ""),
        posterUrl: cleanUrl(movie.poster_url || movie.thumb_url || ""),
        backdropUrl: cleanUrl(movie.thumb_url || movie.poster_url || ""),
        description: String(movie.description || movie.vod_content || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
        year: parseInt(movie.year, 10) || 0,
        rating: 0,
        quality: String(movie.quality || "HD"),
        duration: String(movie.time || ""),
        servers: servers,
        url: firstEp ? firstEp.url : "",
        embedUrl: firstEp ? firstEp.embedUrl : "",
        isEmbed: firstEp ? firstEp.isEmbed : true,
        episode_current: String(movie.status || ""),
        lang: "",
        category: joinListField(movie.category, false),
        country: joinListField(movie.country, false),
        director: joinListField(movie.director, true),
        casts: joinListField(movie.actor, true),
        status: String(movie.status || "")
    });
}

// =============================================================================
// STREAM RESOLUTION - ƯU TIÊN WEBVIEW CHO LINK EMBED & TỰ SUY RA REFERER
// =============================================================================

function resolvePlaybackPayload(content, pageUrl, preferWebView) {
    var text = String(content || "");
    var currentUrl = cleanUrl(pageUrl);

    // 1. Playlist HLS trực tiếp
    if (isPlaylistContent(text)) {
        return {
            url: currentUrl,
            isEmbed: false,
            headers: buildHeaders(currentUrl, currentUrl),
            subtitles: []
        };
    }

    // 2. Nếu có iframe lồng bên trong và ưu tiên WebView, chuyển tiếp sang iframe đó
    var iframeMatch = text.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframeMatch && iframeMatch[1]) {
        var nestedUrl = cleanUrl(iframeMatch[1]);
        return {
            url: nestedUrl,
            isEmbed: true,
            headers: buildHeaders(nestedUrl, currentUrl),
            subtitles: []
        };
    }

    // 3. Ưu tiên WebView cho link embed (kể cả khi HTML có JWPlayer / PLAYER_CONFIG / JS động)
    if (preferWebView && currentUrl && !isDirectStreamUrl(currentUrl)) {
        return {
            url: currentUrl,
            isEmbed: true,
            headers: buildHeaders(currentUrl, currentUrl),
            subtitles: []
        };
    }

    // 4. Nếu không dùng WebView (hoặc là endpoint m3u8/token_hash), thử tìm link m3u8/mp4 trực tiếp
    var mediaMatch = text.match(/["'](https?:\/\/[^"'\s<>]+\.(?:m3u8|mpd|mp4)(?:[?#][^"'\s<>]*)?)["']/i);
    if (mediaMatch && mediaMatch[1]) {
        var mediaUrl = cleanUrl(mediaMatch[1]);
        return {
            url: mediaUrl,
            isEmbed: false,
            headers: buildHeaders(mediaUrl, currentUrl),
            subtitles: []
        };
    }

    // 5. Fallback cuối: vẫn trả URL hiện tại để WebView mở nếu có
    return {
        url: currentUrl,
        isEmbed: Boolean(currentUrl),
        headers: buildHeaders(currentUrl, currentUrl),
        subtitles: []
    };
}

function parseDetailResponse(embedHtml, pageUrl) {
    try {
        var payload = resolvePlaybackPayload(embedHtml, pageUrl, true);
        return JSON.stringify(payload);
    } catch (error) {
        var fallbackUrl = cleanUrl(pageUrl);
        return JSON.stringify({
            url: fallbackUrl,
            isEmbed: Boolean(fallbackUrl),
            headers: buildHeaders(fallbackUrl, fallbackUrl),
            subtitles: []
        });
    }
}

function parseEmbedResponse(responseText, sourceUrl) {
    try {
        var url = cleanUrl(sourceUrl);
        var isTokenOrDirect = isDirectStreamUrl(url);
        var payload = resolvePlaybackPayload(responseText, url, !isTokenOrDirect);
        return JSON.stringify(payload);
    } catch (error) {
        var fallbackUrl = cleanUrl(sourceUrl);
        return JSON.stringify({
            url: fallbackUrl,
            isEmbed: Boolean(fallbackUrl),
            headers: buildHeaders(fallbackUrl, fallbackUrl),
            subtitles: []
        });
    }
}

// =============================================================================
// CATEGORIES / COUNTRIES / YEARS
// =============================================================================

function parseCategoriesResponse(apiResponseJson) {
    return JSON.stringify([
        { name: "Censored", slug: "1" },
        { name: "Uncensored", slug: "2" },
        { name: "Uncensored Leaked", slug: "3" },
        { name: "Amateur", slug: "4" },
        { name: "Chinese AV", slug: "5" },
        { name: "Western", slug: "6" }
    ]);
}

function parseCountriesResponse(apiResponseJson) {
    return JSON.stringify([
        { name: "Japan", value: "japan" },
        { name: "China", value: "china" },
        { name: "Western", value: "western" }
    ]);
}

function parseYearsResponse(apiResponseJson) {
    var years = [];
    for (var i = 2026; i >= 2010; i--) {
        years.push({ name: String(i), value: String(i) });
    }
    return JSON.stringify(years);
}
