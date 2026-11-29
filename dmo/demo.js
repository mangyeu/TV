// =============================================================================
// NHÓM 1: CẤU HÌNH
// =============================================================================
function getManifest() {
    return JSON.stringify({
        id: "avdb_vod",
        name: "AVDB VOD",
        version: "1.0.0",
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

function parseListResponse(html) {
    try {
        var data = JSON.parse(html);
        var list = data.list || [];
        var items = [];

        for (var i = 0; i < list.length; i++) {
            var it = list[i];
            items.push({
                id:            String(it.vod_id || ""),
                title:         it.vod_name || "",
                originalTitle: it.vod_en || it.vod_sub || "",
                posterUrl:     it.vod_pic || "",
                backdropUrl:   it.vod_pic || "",
                year:          parseInt(it.vod_year, 10) || 0,
                description:   stripHtml(it.vod_content || it.vod_blurb || ""),
                quality:       it.vod_remarks || "",
                episode:       it.vod_remarks || "",
                language:      it.vod_lang || ""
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
 * Tách vod_play_from và vod_play_url theo chuẩn VOD:
 * - Nhiều server cách nhau bởi "$$$"
 * - Nhiều tập cách nhau bởi "#"
 * - Tên tập và link cách nhau bởi "$" (VD: Full$https://.../index.m3u8)
 */
function buildServers(vodPlayFrom, vodPlayUrl) {
    var servers = [];
    if (!vodPlayUrl) return servers;

    var fromList = (vodPlayFrom || "Default").split("$$$");
    var urlGroups = String(vodPlayUrl).split("$$$");

    for (var s = 0; s < urlGroups.length; s++) {
        var groupStr = (urlGroups[s] || "").trim();
        if (!groupStr) continue;

        var epList = [];
        var rawEps = groupStr.split("#");

        for (var i = 0; i < rawEps.length; i++) {
            var part = (rawEps[i] || "").trim();
            if (!part) continue;

            var epName = "Tập " + (i + 1);
            var epUrl = part;
            var dollarIdx = part.indexOf("$");

            if (dollarIdx !== -1) {
                epName = part.substring(0, dollarIdx).trim() || epName;
                epUrl = part.substring(dollarIdx + 1).trim();
            }

            if (epUrl) {
                epList.push({
                    id:   epUrl,
                    name: epName,
                    slug: epName
                });
            }
        }

        if (epList.length > 0) {
            servers.push({
                name: (fromList[s] || ("Server " + (s + 1))).trim(),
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
        var servers = buildServers(m.vod_play_from, m.vod_play_url);

        return JSON.stringify({
            id:            String(m.vod_id || ""),
            title:         m.vod_name || "",
            originalTitle: m.vod_en || m.vod_sub || "",
            posterUrl:     m.vod_pic || "",
            backdropUrl:   m.vod_pic || "",
            description:   stripHtml(m.vod_content || m.vod_blurb || ""),
            servers:       servers,
            quality:       m.vod_remarks || "HD",
            year:          parseInt(m.vod_year, 10) || 0,
            rating:        parseFloat(m.vod_score) || 0,
            status:        m.vod_remarks || "",
            duration:      m.vod_duration || "",
            casts:         m.vod_actor || "",
            director:      m.vod_director || "",
            category:      m.type_name || "",
            language:      m.vod_lang || ""
        });
    } catch (e) {
        return JSON.stringify({});
    }
}

/**
 * Nếu epUrl là link stream trực tiếp (.m3u8 / .mp4) thì trả về phát thẳng.
 * Nếu là trang embed/HTML thì bật isEmbed = true để app fetch tiếp và gọi parseEmbedResponse.
 */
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
