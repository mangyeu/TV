// =============================================================================
// VAAPP Plugin - JavHDZ.today
// Tích hợp tìm kiếm: Videos, Photos, Pornstars, Users
// Theo cấu trúc plugin_template.js
// =============================================================================

var BASE_URL = "https://javhdz.today";
var AVDB_API = "https://avdbapi.com/api.php/provide/vod";
var SEARCH_TYPES = {
    videos: "video",
    photos: "photo",
    pornstars: "pornstar",
    users: "users"
};

function safeJson(value, fallback) {
    try { return JSON.parse(value || "{}"); } catch (e) { return fallback || {}; }
}

function absoluteUrl(url) {
    if (!url) return "";
    url = String(url).replace(/&amp;/g, "&").trim();
    if (/^https?:\/\//i.test(url)) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    return BASE_URL + (url.charAt(0) === "/" ? "" : "/") + url;
}

function cleanText(value) {
    return String(value || "")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#0?39;|&apos;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/\s+/g, " ")
        .trim();
}

function getAttr(tag, name) {
    var re = new RegExp(name + "\\s*=\\s*[\"\']([^\"\']*)[\"\']", "i");
    var m = String(tag || "").match(re);
    return m ? m[1] : "";
}

function getManifest() {
    return JSON.stringify({
        id: "javhdz_today",
        name: "JavHDZ.today",
        version: "1.3.0",
        baseUrl: BASE_URL,
        iconUrl: BASE_URL + "/favicon.ico",
        isEnabled: true,
        isAdult: true,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "", title: "Video mới cập nhật", type: "Horizontal", path: "/" },
        { slug: "search/video/", title: "Videos", type: "Horizontal", path: "/search/video/" },
        { slug: "search/pornstar/", title: "Pornstars", type: "Horizontal", path: "/search/pornstar/" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [],
        category: [],
        searchType: [
            { name: "Videos", value: "videos" },
            { name: "Photos", value: "photos" },
            { name: "Pornstars", value: "pornstars" },
            { name: "Users", value: "users" }
        ]
    });
}

// -----------------------------------------------------------------------------
// URL builders
// -----------------------------------------------------------------------------

function getUrlList(slug, filtersJson) {
    var filters = safeJson(filtersJson, {});
    var page = Math.max(1, parseInt(filters.page, 10) || 1);
    var path = String(slug || "").replace(/^\/+|\/+$/g, "");
    var url = BASE_URL + (path ? "/" + path + "/" : "/");
    if (page > 1) url += (url.indexOf("?") >= 0 ? "&" : "?") + "page=" + page;
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeJson(filtersJson, {});
    var type = String(filters.searchType || filters.type || "pornstars").toLowerCase();
    if (type === "pornstar") type = "pornstars";
    if (type === "video") type = "videos";
    if (type === "photo") type = "photos";
    if (type === "user") type = "users";
    if (!SEARCH_TYPES[type]) type = "pornstars";

    var page = Math.max(1, parseInt(filters.page, 10) || 1);
    var url = BASE_URL + "/search/" + SEARCH_TYPES[type] + "/?s=" +
        encodeURIComponent(String(keyword || "").trim());
    if (page > 1) url += "&page=" + page;
    return url;
}

function getUrlDetail(slug) {
    var value = String(slug || "").trim();
    // Numeric IDs are AVDB/MacCMS vod IDs; fetch the detail API, not the site page.
    if (/^\d+$/.test(value)) return AVDB_API + "?ac=detail&ids=" + encodeURIComponent(value);
    if (/^https?:\/\//i.test(value)) return value;
    if (value.charAt(0) === "/") return absoluteUrl(value);
    return absoluteUrl(value);
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// -----------------------------------------------------------------------------
// HTML helpers / list parser
// -----------------------------------------------------------------------------

function extractImage(block) {
    var m = block.match(/<(?:img|source)[^>]*(?:src|data-src|data-original|data-lazy-src)=["']([^"']+)["'][^>]*>/i);
    if (!m) return "";
    return absoluteUrl(m[1]);
}

function extractTitle(block, anchorTag) {
    var title = getAttr(anchorTag, "title") || getAttr(anchorTag, "aria-label");
    if (!title) {
        var m = block.match(/<(?:h[1-6]|strong|b)[^>]*>([\s\S]*?)<\/(?:h[1-6]|strong|b)>/i);
        if (m) title = cleanText(m[1]);
    }
    if (!title) {
        var img = block.match(/<img[^>]*alt=["']([^"']+)["']/i);
        if (img) title = img[1];
    }
    return cleanText(title);
}

function extractCards(html) {
    var source = String(html || "");
    var items = [];
    var seen = {};
    // Tolerant card scan: anchor containing an image, title, or a recognizable content URL.
    var anchorRe = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var m;
    while ((m = anchorRe.exec(source)) !== null) {
        var href = m[1];
        var inner = m[2] || "";
        var tagStart = m[0].substring(0, m[0].indexOf(">") + 1);
        var url = absoluteUrl(href);
        if (!/^https?:\/\/(www\.)?javhdz\.today\//i.test(url)) continue;
        if (/\/(search|category|tag|page|wp-content|wp-admin)\//i.test(url)) continue;
        var image = extractImage(inner);
        var title = extractTitle(inner, tagStart);
        if (!title && !image) continue;
        if (!title) title = cleanText(getAttr(tagStart, "title")) || "Untitled";
        if (seen[url]) continue;
        seen[url] = true;

        var duration = "";
        var dm = inner.match(/(?:duration|time)[^>]*>([\s\S]*?)<\//i);
        if (dm) duration = cleanText(dm[1]);
        var quality = "";
        var qm = inner.match(/\b(4K|1080P|720P|HD|SD)\b/i);
        if (qm) quality = qm[1].toUpperCase();

        items.push({
            id: url,
            title: title,
            posterUrl: image,
            backdropUrl: image,
            description: "",
            url: url,
            duration: duration,
            quality: quality
        });
    }
    return items;
}

function parsePagination(html) {
    var source = String(html || "");
    var current = 1, total = 1;
    var currentMatch = source.match(/(?:current|active)[^>]*>\s*(\d+)\s*</i);
    if (currentMatch) current = parseInt(currentMatch[1], 10) || 1;

    var pages = [], re = /[?&]page=(\d+)|\/page\/(\d+)/gi, m;
    while ((m = re.exec(source)) !== null) {
        var n = parseInt(m[1] || m[2], 10);
        if (n && pages.indexOf(n) < 0) pages.push(n);
    }
    if (pages.length) total = Math.max.apply(Math, pages.concat([current]));
    var last = source.match(/(?:last|page-numbers)[^>]*href=["'][^"']*(?:page=|\/page\/)(\d+)/i);
    if (last) total = Math.max(total, parseInt(last[1], 10) || 1);
    return { currentPage: current, totalPages: total };
}

function parseListResponse(html) {
    try {
        return JSON.stringify({
            items: extractCards(html),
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

// -----------------------------------------------------------------------------
// Movie detail and playback
// -----------------------------------------------------------------------------

function normalizePlayerUrl(value) {
    if (!value) return "";
    var url = String(value)
        .replace(/\\\//g, "/")
        .replace(/&amp;/gi, "&")
        .replace(/\\u0026/gi, "&")
        .replace(/\\x26/gi, "&")
        .replace(/^['"\s]+|['"\s]+$/g, "");
    if (/^(?:about:blank|javascript:|#)$/i.test(url)) return "";
    return absoluteUrl(url);
}

function findPageUrl(source) {
    var patterns = [
        /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i,
        /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i,
        /<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)/i,
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:url["']/i
    ];
    for (var i = 0; i < patterns.length; i++) {
        var m = source.match(patterns[i]);
        if (m) return normalizePlayerUrl(m[1]);
    }
    return "";
}

function findDirectMedia(source) {
    var text = String(source || "")
        .replace(/\\\//g, "/")
        .replace(/&amp;/gi, "&")
        .replace(/\\u0026/gi, "&");
    var patterns = [
        /["'](?:file|src|url|hls|mp4|source|contentUrl)["']\s*:\s*["']([^"'\\\s]+\.(?:m3u8|mp4|mpd|mp3)(?:\?[^"'\\\s]*)?)/i,
        /(?:file|src|url|hls|mp4|source|contentUrl)\s*[:=]\s*["']([^"'\s]+\.(?:m3u8|mp4|mpd)(?:\?[^"']*)?)/i,
        /<source\b[^>]*(?:src|data-src)=["']([^"']+\.(?:m3u8|mp4|mpd)(?:\?[^"']*)?)/i,
        /(?:https?:)?\/\/[^\s"'<>\\]+\.(?:m3u8|mp4|mpd)(?:\?[^\s"'<>\\]*)?/i
    ];
    for (var i = 0; i < patterns.length; i++) {
        var m = text.match(patterns[i]);
        if (m) {
            var candidate = m[1] || m[0];
            if (/^https?:/i.test(candidate) || candidate.indexOf("//") === 0 || candidate.charAt(0) === "/") {
                return normalizePlayerUrl(candidate);
            }
        }
    }
    return "";
}

function findEmbedUrl(source) {
    var text = String(source || "");
    var patterns = [
        /<(?:iframe|embed)\b[^>]*(?:src|data-src|data-lazy-src|data-embed|data-url)=["']([^"']+)["']/i,
        /<(?:iframe|embed)\b[^>]*(?:data-src|data-lazy-src|data-embed|data-url)=["']([^"']+)["'][^>]*>/i,
        /<(?:video|source)\b[^>]*(?:src|data-src)=["']([^"']+)["']/i,
        /["'](?:embed_url|embedUrl|iframe_url|iframeUrl|player_url|playerUrl|video_url|videoUrl)["']\s*:\s*["']([^"']+)["']/i,
        /(?:embed_url|embedUrl|iframe_url|iframeUrl|player_url|playerUrl)\s*[:=]\s*["']([^"']+)["']/i
    ];
    for (var i = 0; i < patterns.length; i++) {
        var m = text.match(patterns[i]);
        if (m && m[1]) {
            var url = normalizePlayerUrl(m[1]);
            if (url) return url;
        }
    }
    return "";
}

function parseAvdbJson(source) {
    try {
        var data = (typeof source === "string") ? JSON.parse(source) : source;
        if (data && data.list && data.list.length) return data.list[0];
        if (data && data.data && data.data.list && data.data.list.length) return data.data.list[0];
        if (data && data.vod_play_url) return data;
    } catch (e) {}
    return null;
}

function decodeApiText(value) {
    return String(value || "").replace(/\\\//g, "/").replace(/&amp;/gi, "&")
        .replace(/&#36;|&dollar;/gi, "$").trim();
}

// MacCMS/AVDB format: server1$$$server2; episodes: name$url#name$url
function parseVodPlayServers(vod) {
    var servers = [];
    var from = decodeApiText(vod.vod_play_from || "").split("$$$");
    var groups = decodeApiText(vod.vod_play_url || "").split("$$$");
    for (var i = 0; i < groups.length; i++) {
        var label = (from[i] || ("Server " + (i + 1))).replace(/\+/g, " ").trim();
        var episodes = [];
        var rows = groups[i].split("#");
        for (var j = 0; j < rows.length; j++) {
            var row = rows[j].trim();
            if (!row) continue;
            var splitAt = row.indexOf("$");
            var name = splitAt >= 0 ? row.substring(0, splitAt).trim() : ("Play " + (j + 1));
            var url = splitAt >= 0 ? row.substring(splitAt + 1).trim() : row;
            url = normalizePlayerUrl(url);
            if (!url) continue;
            episodes.push({ id: url, name: name || ("Play " + (j + 1)), slug: name || String(j + 1) });
        }
        if (episodes.length) servers.push({ name: label || ("Server " + (i + 1)), episodes: episodes });
    }
    return servers;
}

function findAvdbId(source) {
    var text = String(source || "");
    var patterns = [
        /[?&](?:ids?|vod_id)=(\d+)/i,
        /(?:data-vod-id|data-id|vod_id|vodId)=["']?(\d+)/i,
        /["'](?:vod_id|vodId|id)["']\s*:\s*["']?(\d+)/i,
        /\/(?:detail|video|vod)\/(\d+)(?:[-./?#]|$)/i
    ];
    for (var i = 0; i < patterns.length; i++) {
        var m = text.match(patterns[i]);
        if (m) return m[1];
    }
    return "";
}

function parseMovieDetail(html) {
    try {
        var source = String(html || "");
        // AVDBAPI/MacCMS detail JSON contains the actual playback URLs.
        var apiVod = parseAvdbJson(source);
        if (apiVod) {
            var apiServers = parseVodPlayServers(apiVod);
            var apiPoster = absoluteUrl(apiVod.vod_pic || apiVod.vod_pic_thumb || "");
            return JSON.stringify({
                id: String(apiVod.vod_id || apiVod.id || ""),
                title: cleanText(apiVod.vod_name || apiVod.title || "JavHDZ Video"),
                posterUrl: apiPoster,
                backdropUrl: apiPoster,
                description: cleanText(apiVod.vod_content || apiVod.vod_blurb || apiVod.vod_desc || ""),
                servers: apiServers,
                quality: "", year: parseInt(apiVod.vod_year, 10) || 0,
                rating: parseFloat(apiVod.vod_score) || 0,
                status: cleanText(apiVod.vod_remarks || ""),
                duration: cleanText(apiVod.vod_duration || ""),
                casts: cleanText(apiVod.vod_actor || ""),
                director: cleanText(apiVod.vod_director || ""),
                category: cleanText(apiVod.type_name || "")
            });
        }
        var title = "";
        var titleMatch = source.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
                         source.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (titleMatch) title = cleanText(titleMatch[1]);

        var poster = "";
        var ogImage = source.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
        if (!ogImage) ogImage = source.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
        if (ogImage) poster = absoluteUrl(ogImage[1]);
        if (!poster) poster = extractImage(source);

        var description = "";
        var desc = source.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        if (desc) description = cleanText(desc[1]);

        // Nếu HTML trang phim có AVDB/MacCMS ID, chuyển sang API detail để lấy link phát.
        var apiId = findAvdbId(source);
        if (apiId) {
            return JSON.stringify({
                id: apiId,
                title: title || "JavHDZ Video",
                posterUrl: poster, backdropUrl: poster, description: description,
                servers: [{ name: "AVDB API", episodes: [{ id: apiId, name: "Play", slug: "play" }] }],
                quality: "", year: 0, rating: 0, status: "", duration: "",
                casts: "", director: "", category: ""
            });
        }

        // Ưu tiên URL player/embed; nếu chưa có thì dùng canonical page URL để App fetch tiếp.
        var playUrl = findEmbedUrl(source) || findPageUrl(source);
        var directUrl = findDirectMedia(source);
        if (directUrl) playUrl = directUrl;

        var episodes = [];
        if (playUrl) {
            episodes.push({ id: playUrl, name: "Play", slug: "play" });
        }

        return JSON.stringify({
            id: findPageUrl(source) || playUrl || "",
            title: title || "JavHDZ Video",
            posterUrl: poster,
            backdropUrl: poster,
            description: description,
            servers: [{ name: "Default", episodes: episodes }],
            quality: "",
            year: 0,
            rating: 0,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    } catch (e) {
        return JSON.stringify({
            id: "", title: "JavHDZ Video", posterUrl: "", backdropUrl: "",
            description: "", servers: [{ name: "Default", episodes: [] }]
        });
    }
}

function makePlaybackResult(url, sourceUrl, isEmbed) {
    var result = {
        url: url || "",
        isEmbed: !!isEmbed,
        headers: { Referer: sourceUrl || BASE_URL + "/" },
        subtitles: []
    };
    if (!isEmbed && url) {
        result.mimeType = /\.mp4(?:\?|$)/i.test(url) ? "video/mp4" :
                          /\.mpd(?:\?|$)/i.test(url) ? "application/dash+xml" :
                          "application/x-mpegURL";
    }
    return JSON.stringify(result);
}

function parseDetailResponse(html) {
    var source = String(html || "");
    var apiVod = parseAvdbJson(source);
    if (apiVod) {
        var apiServers = parseVodPlayServers(apiVod);
        if (apiServers.length && apiServers[0].episodes.length) {
            var firstUrl = apiServers[0].episodes[0].id;
            var directApiUrl = findDirectMedia(firstUrl);
            return makePlaybackResult(directApiUrl || firstUrl, AVDB_API, !directApiUrl);
        }
    }
    var direct = findDirectMedia(source);
    if (direct) return makePlaybackResult(direct, BASE_URL + "/", false);

    var embed = findEmbedUrl(source);
    if (embed) return makePlaybackResult(embed, BASE_URL + "/", true);

    // Một số player trả URL trong JSON được HTML-escape.
    var decoded = source.replace(/&quot;/gi, '"').replace(/&#34;/g, '"').replace(/\\\//g, "/");
    direct = findDirectMedia(decoded);
    if (direct) return makePlaybackResult(direct, BASE_URL + "/", false);
    embed = findEmbedUrl(decoded);
    if (embed) return makePlaybackResult(embed, BASE_URL + "/", true);

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseEmbedResponse(html, sourceUrl) {
    var source = String(html || "");
    var decoded = source
        .replace(/&quot;|&#34;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/\\\//g, "/")
        .replace(/\\u0026/gi, "&")
        .replace(/&amp;/gi, "&");

    var direct = findDirectMedia(decoded);
    if (direct) return makePlaybackResult(direct, sourceUrl || BASE_URL + "/", false);

    var embed = findEmbedUrl(decoded);
    if (embed && embed !== sourceUrl) {
        return makePlaybackResult(embed, sourceUrl || BASE_URL + "/", true);
    }

    // Nếu response chỉ là một URL thuần (AJAX trả text thay vì HTML).
    var plain = decoded.trim().replace(/^['"]|['"]$/g, "");
    if (/^(?:https?:)?\/\//i.test(plain)) {
        plain = normalizePlayerUrl(plain);
        if (/\.(?:m3u8|mp4|mpd)(?:\?|$)/i.test(plain)) {
            return makePlaybackResult(plain, sourceUrl || BASE_URL + "/", false);
        }
        return makePlaybackResult(plain, sourceUrl || BASE_URL + "/", true);
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
