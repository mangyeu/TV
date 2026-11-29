// =============================================================================
// VAAPP Plugin - avdbapi.com/api.php/provide/vod
// =============================================================================

// =============================================================================
// NHÓM 1: CẤU HÌNH
// =============================================================================
function getManifest() {
    return JSON.stringify({
        id: "avdb_vod",
        name: "AVDB VOD",
        version: "1.0.2",
        baseUrl: "https://avdbapi.com/api.php/provide/vod",
        iconUrl: "https://avdbapi.com/favicon.ico",
        isEnabled: true,
        isAdult: true,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "moi-cap-nhat", title: "Mới Cập Nhật", type: "Horizontal", path: "?ac=videolist" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Tất Cả", slug: "" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================
var BASE = "https://avdbapi.com/api.php/provide/vod";

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var typeId = filters.category || (slug && slug !== "moi-cap-nhat" ? slug : "");
    var url = BASE + "?ac=videolist&pg=" + page;
    if (typeId) {
        url += "&t=" + encodeURIComponent(typeId);
    }
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return BASE + "?ac=videolist&wd=" + encodeURIComponent(keyword) + "&pg=" + page;
}

function getUrlDetail(id) {
    return BASE + "?ac=detail&ids=" + encodeURIComponent(id);
}

function getUrlCategories() { return BASE + "?ac=list"; }
function getUrlCountries()  { return ""; }
function getUrlYears()      { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function stripHtml(text) {
    return (text || "").replace(/<[^>]+>/g, "").trim();
}

function joinArrayOrText(val) {
    if (!val) return "";
    if (Array.isArray(val)) return val.join(", ");
    return String(val);
}

function parseListResponse(html) {
    try {
        var data = JSON.parse(html);
        var list = data.list || [];
        if (data.code !== 1 && !Array.isArray(list)) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        var items = [];
        for (var i = 0; i < list.length; i++) {
            var it = list[i];
            items.push({
                id:            String(it.id || it.slug || ""),
                title:         it.name || "",
                originalTitle: it.origin_name || it.movie_code || "",
                posterUrl:     it.poster_url || it.thumb_url || "",
                backdropUrl:   it.thumb_url || it.poster_url || "",
                year:          parseInt(it.year, 10) || 0,
                description:   stripHtml(it.description || ""),
                quality:       it.quality || "",
                episode:       it.status || "",
                language:      joinArrayOrText(it.country)
            });
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: parseInt(data.page, 10) || 1,
                totalPages:  parseInt(data.pagecount, 10) || 1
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
 * Hỗ trợ episodes dạng Object ({ "VIP #1": { server_name, server_data: { "Full": { link_embed, link_m3u8 } } } })
 * hoặc dạng Array.
 */
function buildServers(episodes) {
    var servers = [];
    if (!episodes) return servers;

    var serverEntries = [];
    if (Array.isArray(episodes)) {
        for (var a = 0; a < episodes.length; a++) {
            serverEntries.push(episodes[a]);
        }
    } else if (typeof episodes === "object") {
        for (var sKey in episodes) {
            if (episodes.hasOwnProperty(sKey)) {
                var srvObj = episodes[sKey];
                if (srvObj && !srvObj.server_name) {
                    srvObj.server_name = sKey;
                }
                serverEntries.push(srvObj);
            }
        }
    }

    for (var s = 0; s < serverEntries.length; s++) {
        var srv = serverEntries[s];
        if (!srv) continue;

        var epList = [];
        var sData = srv.server_data;

        if (Array.isArray(sData)) {
            for (var i = 0; i < sData.length; i++) {
                var epItem = sData[i] || {};
                var playUrl = epItem.link_m3u8 || epItem.link_embed || epItem.url || "";
                if (playUrl) {
                    epList.push({
                        id:   playUrl,
                        name: epItem.name || ("Tập " + (i + 1)),
                        slug: epItem.slug || ("tap-" + (i + 1))
                    });
                }
            }
        } else if (sData && typeof sData === "object") {
            var idx = 0;
            for (var eKey in sData) {
                if (sData.hasOwnProperty(eKey)) {
                    idx++;
                    var epObj = sData[eKey] || {};
                    var streamUrl = epObj.link_m3u8 || epObj.link_embed || epObj.url || "";
                    if (streamUrl) {
                        epList.push({
                            id:   streamUrl,
                            name: epObj.name || eKey || ("Tập " + idx),
                            slug: epObj.slug || eKey || ("tap-" + idx)
                        });
                    }
                }
            }
        }

        if (epList.length > 0) {
            servers.push({
                name: srv.server_name || ("Server " + (s + 1)),
                episodes: epList
            });
        }
    }

    return servers;
}

function parseMovieDetail(html) {
    try {
        var data = JSON.parse(html);
        var list = data.list || [];
        if (!list.length) return JSON.stringify({});

        var m = list[0];
        var servers = buildServers(m.episodes);

        return JSON.stringify({
            id:            String(m.id || m.slug || ""),
            title:         m.name || "",
            originalTitle: m.origin_name || m.movie_code || "",
            posterUrl:     m.poster_url || m.thumb_url || "",
            backdropUrl:   m.thumb_url || m.poster_url || "",
            description:   stripHtml(m.description || ""),
            servers:       servers,
            quality:       m.quality || "HD",
            year:          parseInt(m.year, 10) || 0,
            rating:        0,
            status:        m.status || "",
            duration:      m.time || "",
            casts:         joinArrayOrText(m.actor),
            director:      joinArrayOrText(m.director),
            category:      joinArrayOrText(m.category) || m.type_name || "",
            language:      joinArrayOrText(m.country)
        });
    } catch (e) {
        return JSON.stringify({});
    }
}

function parseDetailResponse(html) {
    var url = (html || "").trim();
    if (!url) return JSON.stringify({ url: "", isEmbed: false });

    var isDirectStream = /\.(m3u8|mp4)(\?.*)?$/i.test(url);
    var mime = url.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4";

    var headers = {
        "Referer":    "https://avdbapi.com/",
        "Origin":     "https://avdbapi.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    };

    if (isDirectStream) {
        return JSON.stringify({
            url: url,
            isEmbed: false,
            mimeType: mime,
            headers: headers
        });
    }

    return JSON.stringify({
        url: url,
        isEmbed: true,
        headers: headers
    });
}

function parseEmbedResponse(html, sourceUrl) {
    var commonHeaders = {
        "Referer":    sourceUrl || "https://avdbapi.com/",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    };

    try {
        var patterns = [
            /["']?file["']?\s*[:=]\s*["'](https?:[^"'\s]+\.m3u8[^"'\s]*)/i,
            /["']?file["']?\s*[:=]\s*["'](https?:[^"'\s]+\.mp4[^"'\s]*)/i,
            /["']?source["']?\s*[:=]\s*["'](https?:[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*)/i,
            /["']?src["']?\s*[:=]\s*["'](https?:[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*)/i,
            /["']?url["']?\s*[:=]\s*["'](https?:[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*)/i,
            /(https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/i,
            /(https?:\/\/[^\s"'<>]+\.mp4[^\s"'<>]*)/i
        ];

        for (var i = 0; i < patterns.length; i++) {
            var m = (html || "").match(patterns[i]);
            if (m && m[1]) {
                var videoUrl = m[1].replace(/\\\//g, "/").replace(/\\u0026/g, "&");
                var mime = videoUrl.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4";
                return JSON.stringify({
                    url: videoUrl,
                    isEmbed: false,
                    mimeType: mime,
                    headers: commonHeaders
                });
            }
        }

        var iframeMatch = (html || "").match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            var nextUrl = iframeMatch[1];
            if (nextUrl.indexOf("http") !== 0 && sourceUrl) {
                var baseMatch = sourceUrl.match(/^https?:\/\/[^\/]+/);
                if (baseMatch) nextUrl = baseMatch[0] + (nextUrl.indexOf("/") === 0 ? "" : "/") + nextUrl;
            }
            if (nextUrl !== sourceUrl) {
                return JSON.stringify({ url: nextUrl, isEmbed: true, headers: commonHeaders });
            }
        }
    } catch (e) {
        // ignore
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) {
    try {
        var data = JSON.parse(html);
        var classes = data.class || [];
        var result = [];
        for (var i = 0; i < classes.length; i++) {
            result.push({
                id:   String(classes[i].type_id || ""),
                name: classes[i].type_name || "",
                slug: String(classes[i].type_id || "")
            });
        }
        return JSON.stringify(result);
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html)     { return "[]"; }
