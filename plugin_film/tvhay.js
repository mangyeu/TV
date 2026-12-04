// =============================================================================
// VAAPP Plugin - TVHAY (tvhay.buzz)
// Sắp xếp tập tăng dần (1 -> N) & tối ưu xử lý link phát tránh màn hình đen
// =============================================================================

var BASE_URL = "https://tvhay.buzz";
var DEFAULT_UA = "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";

function getManifest() {
    return JSON.stringify({
        id: "tvhay_buzz",
        name: "TVHAY",
        version: "1.5.0",
        baseUrl: BASE_URL,
        iconUrl: "https://tvhay.buzz/favicon.png",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "embedtoexoplay"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-bo", title: "Phim Bộ Mới", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ Mới", type: "Horizontal", path: "" },
        { slug: "short-drama", title: "Short Drama", type: "Horizontal", path: "" },
        { slug: "phim-moi", title: "Mới Cập Nhật", type: "Gird", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hành Động", slug: "the-loai/hanh-dong" },
        { name: "Tình Cảm", slug: "the-loai/tinh-cam" },
        { name: "Cổ Trang", slug: "the-loai/co-trang" },
        { name: "Hài Hước", slug: "the-loai/hai-huoc" },
        { name: "Kinh Dị", slug: "the-loai/kinh-di" },
        { name: "Viễn Tưởng", slug: "the-loai/vien-tuong" },
        { name: "Tâm Lý", slug: "the-loai/tam-ly" },
        { name: "Hình Sự", slug: "the-loai/hinh-su" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [],
        category: [
            { name: "Hành Động", slug: "the-loai/hanh-dong" },
            { name: "Tình Cảm", slug: "the-loai/tinh-cam" },
            { name: "Cổ Trang", slug: "the-loai/co-trang" },
            { name: "Hài Hước", slug: "the-loai/hai-huoc" },
            { name: "Kinh Dị", slug: "the-loai/kinh-di" },
            { name: "Viễn Tưởng", slug: "the-loai/vien-tuong" },
            { name: "Tâm Lý", slug: "the-loai/tam-ly" },
            { name: "Hình Sự", slug: "the-loai/hinh-su" },
            { name: "Võ Thuật", slug: "the-loai/vo-thuat" },
            { name: "Phiêu Lưu", slug: "the-loai/phieu-luu" }
        ]
    });
}

function getUrlList(slug, filtersJson) {
    var page = 1;
    try {
        var f = JSON.parse(filtersJson || "{}");
        if (f && f.page) page = Number(f.page) || 1;
    } catch (e) {}
    var clean = String(slug || "").replace(/^\/+/, "");
    return BASE_URL + "/" + clean + (page > 1 ? "?page=" + page : "");
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try {
        var f = JSON.parse(filtersJson || "{}");
        if (f && f.page) page = Number(f.page) || 1;
    } catch (e) {}
    return BASE_URL + "/index.php?view=ajax-search&keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slugOrPath) {
    var s = String(slugOrPath || "").replace(/^\s+|\s+$/g, "");
    if (!s) return BASE_URL;
    if (/^https?:\/\//i.test(s)) return s;
    s = s.replace(/^\/+/, "");
    if (s.indexOf("xem/") === 0 || s.indexOf("phim/") === 0) {
        return BASE_URL + "/" + s;
    }
    return BASE_URL + "/phim/" + s;
}

function getUrlCategories() { return BASE_URL; }
function getUrlCountries() { return BASE_URL; }
function getUrlYears() { return BASE_URL; }

function cleanText(str) {
    if (!str) return "";
    return String(str)
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .replace(/^\s+|\s+$/g, "");
}

function getOrigin(url, fallback) {
    var m = String(url || "").match(/^(https?:\/\/[^\/]+)/i);
    return m ? m[1] : (fallback || "https://v15.streamvsmov.com");
}

function absUrl(url, origin) {
    var u = cleanText(url).replace(/\\\//g, "/");
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    var base = origin || BASE_URL;
    return u.charAt(0) === "/" ? (base + u) : (base + "/" + u);
}

/**
 * Rút trích số thứ tự tập để sắp xếp 1 -> N
 */
function extractEpisodeNumber(label, href, fallbackIndex) {
    var mLabel = String(label || "").match(/(\d+)/);
    if (mLabel && mLabel[1]) {
        return parseInt(mLabel[1], 10);
    }
    var mHref = String(href || "").match(/tap[-_]?(\d+)/i);
    if (mHref && mHref[1]) {
        return parseInt(mHref[1], 10);
    }
    return fallbackIndex;
}

/**
 * Sắp xếp mảng tập theo thứ tự từ nhỏ đến lớn
 */
function sortEpisodesAscending(episodes) {
    var list = episodes.slice(0);
    list.sort(function(a, b) {
        var na = (typeof a._epNum === "number") ? a._epNum : 999999;
        var nb = (typeof b._epNum === "number") ? b._epNum : 999999;
        if (na !== nb) return na - nb;
        return (a._order || 0) - (b._order || 0);
    });
    var cleaned = [];
    for (var i = 0; i < list.length; i++) {
        cleaned.push({
            id: list[i].id,
            name: list[i].name,
            slug: list[i].slug
        });
    }
    return cleaned;
}

function findStreamUrl(text, origin) {
    if (!text) return "";
    var s = String(text).replace(/\\\//g, "/");
    var regs = [
        /(https?:\/\/[^"'\\\s<>]+\/stream\/[a-zA-Z0-9_-]+\/master\.m3u8(?:\?[^"'\\\s<>]*)?)/i,
        /(https?:\/\/[^"'\\\s<>]+\.m3u8(?:\?[^"'\\\s<>]*)?)/i,
        /(https?:\/\/[^"'\\\s<>]+\.mp4(?:\?[^"'\\\s<>]*)?)/i,
        /["'](\/stream\/[a-zA-Z0-9_-]+\/master\.m3u8(?:\?[^"']*)?)["']/i,
        /["'](\/[^"'\s<>]+\.(?:m3u8|mp4)(?:\?[^"'\s<>]*)?)["']/i
    ];
    for (var i = 0; i < regs.length; i++) {
        var m = s.match(regs[i]);
        if (m && m[1]) {
            return absUrl(m[1], origin);
        }
    }
    return "";
}

function makePlayerPayload(url, referer, isEmbed) {
    var finalUrl = String(url || "").replace(/^\s+|\s+$/g, "");
    if (!finalUrl) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
    var origin = getOrigin(referer, "https://v15.streamvsmov.com");
    var lower = finalUrl.toLowerCase();
    var mime = "";
    if (!isEmbed) {
        if (lower.indexOf(".m3u8") !== -1) mime = "application/x-mpegURL";
        else if (lower.indexOf(".mp4") !== -1) mime = "video/mp4";
    }
    return JSON.stringify({
        url: finalUrl,
        isEmbed: !!isEmbed,
        mimeType: mime,
        headers: {
            "Referer": referer || (origin + "/"),
            "Origin": origin,
            "User-Agent": DEFAULT_UA
        },
        subtitles: []
    });
}

function parseListResponse(html) {
    try {
        var items = [];
        var parts = String(html || "").split('<div class="movie-item">');
        for (var i = 1; i < parts.length; i++) {
            var block = parts[i];
            var hrefMatch = block.match(/href="\/phim\/([^"]+)"/);
            if (!hrefMatch) continue;

            var id = cleanText(hrefMatch[1]);
            var imgMatch = block.match(/<img[^>]+src="([^"]+)"/);
            var posterUrl = imgMatch ? absUrl(imgMatch[1], BASE_URL) : "";

            var titleMatch = block.match(/<div class="movie-title">([^<]+)<\/div>/) || block.match(/title="([^"]+)"/);
            var title = titleMatch ? cleanText(titleMatch[1]) : "";

            var labelMatch = block.match(/<span class="movie-label">([^<]+)<\/span>/);
            var quality = labelMatch ? cleanText(labelMatch[1]) : "";

            var epMatch = block.match(/<span class="movie-ep-status">([^<]+)<\/span>/);
            var episodeText = epMatch ? cleanText(epMatch[1]) : "";

            var yearMatch = block.match(/<div class="movie-meta-short"[\s\S]*?<span[^>]*>(\d{4})<\/span>/);
            var year = yearMatch ? (parseInt(yearMatch[1], 10) || 0) : 0;

            items.push({
                id: id,
                title: title,
                posterUrl: posterUrl,
                quality: quality,
                episodeText: episodeText,
                year: year
            });
        }

        var currentPage = 1;
        var totalPages = 1;
        var curMatch = String(html || "").match(/<div class="pagination">[\s\S]*?<span class="current">(\d+)<\/span>/);
        if (curMatch) currentPage = parseInt(curMatch[1], 10) || 1;

        var pagBlock = String(html || "").match(/<div class="pagination">[\s\S]*?<\/div>/);
        if (pagBlock) {
            var nums = pagBlock[0].match(/>(\d+)</g);
            if (nums) {
                for (var j = 0; j < nums.length; j++) {
                    var n = parseInt(nums[j].replace(/[><]/g, ""), 10) || 1;
                    if (n > totalPages) totalPages = n;
                }
            }
        }
        if (currentPage > totalPages) totalPages = currentPage;

        return JSON.stringify({
            items: items,
            pagination: { currentPage: currentPage, totalPages: totalPages }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(raw) {
    try {
        var text = String(raw || "").replace(/^\s+|\s+$/g, "");
        if (text.charAt(0) === "[") {
            var arr = JSON.parse(text);
            var items = [];
            for (var i = 0; i < arr.length; i++) {
                var m = arr[i];
                items.push({
                    id: cleanText(m.slug),
                    title: cleanText(m.name),
                    posterUrl: absUrl(m.thumb || "", BASE_URL),
                    quality: cleanText(m.lang || ""),
                    year: m.year ? (parseInt(m.year, 10) || 0) : 0
                });
            }
            return JSON.stringify({
                items: items,
                pagination: { currentPage: 1, totalPages: 1 }
            });
        }
        return parseListResponse(text);
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseMovieDetail(html) {
    try {
        var src = String(html || "");

        var h1Match =
            src.match(/<h1[^>]*class="[^"]*movie-h1[^"]*"[^>]*>([\s\S]*?)<\/h1>/i) ||
            src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
            src.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        var title = h1Match ? cleanText(h1Match[1].replace(/<[^>]+>/g, "").split("-")[0]) : "";

        var h2Match = src.match(/<h2[^>]*class="[^"]*movie-h2[^"]*"[^>]*>([\s\S]*?)<\/h2>/i);
        var h2Text = h2Match ? cleanText(h2Match[1].replace(/<[^>]+>/g, "")) : "";
        var yearMatch = h2Text.match(/\((\d{4})\)/) || src.match(/\b(20\d{2}|19\d{2})\b/);
        var year = yearMatch ? (parseInt(yearMatch[1], 10) || 0) : 0;

        var descMatch =
            src.match(/<div[^>]*class="[^"]*movie-desc[^"]*"[^>]*>([\s\S]*?)<\/div>/i) ||
            src.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
        var description = descMatch ? cleanText(descMatch[1].replace(/<[^>]+>/g, "")) : "";

        var posterMatch = src.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i);
        var posterUrl = posterMatch ? absUrl(posterMatch[1], BASE_URL) : "";

        var mainPart = src;
        var relIdx = src.indexOf('class="related-block"');
        if (relIdx !== -1) {
            mainPart = src.substring(0, relIdx);
        }

        var rawEpisodes = [];
        var seenEp = {};
        var epGridMatch = mainPart.match(/<div[^>]*class="[^"]*ep-grid[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        var epSourceHtml = epGridMatch ? epGridMatch[1] : mainPart;

        var epRe = /<a[^>]*href="([^"]*\/xem\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var em;
        var order = 0;

        while ((em = epRe.exec(epSourceHtml)) !== null) {
            var href = cleanText(em[1]).replace(/^\/+/, "");
            if (!href || seenEp[href]) continue;
            seenEp[href] = true;
            order++;

            var numOrText = cleanText(em[2].replace(/<[^>]+>/g, ""));
            var epNum = extractEpisodeNumber(numOrText, href, order);
            var epName = /^\d+$/.test(numOrText)
                ? ("Tập " + numOrText)
                : (numOrText.indexOf("Tập") === 0 ? numOrText : ("Tập " + epNum));

            rawEpisodes.push({
                id: href,
                name: epName,
                slug: href,
                _epNum: epNum,
                _order: order
            });
        }

        var episodes = sortEpisodesAscending(rawEpisodes);

        var sourceTitleMatch = mainPart.match(/<div[^>]*class="[^"]*source-title[^"]*"[^>]*>[\s\S]*?<\/i>\s*([^<]+)<\/div>/i);
        var baseSourceName = sourceTitleMatch ? cleanText(sourceTitleMatch[1]) : "Server Chính";

        var servers = [];
        if (episodes.length > 0) {
            var modeRe = /<button[^>]*class="[^"]*btn-player-mode[^"]*"[^>]*onclick="changePlayerMode\('([^']+)'\)"[^>]*>([^<]+)<\/button>/gi;
            var mm;
            while ((mm = modeRe.exec(mainPart)) !== null) {
                var modeLabel = cleanText(mm[2]);
                servers.push({
                    name: modeLabel + " - " + baseSourceName,
                    episodes: episodes
                });
            }

            if (servers.length === 0) {
                servers.push({
                    name: baseSourceName,
                    episodes: episodes
                });
            }
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            year: year,
            servers: servers
        });
    } catch (e) {
        return JSON.stringify({
            id: "", title: "", posterUrl: "", backdropUrl: "", description: "", year: 0, servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var src = String(html || "");

        // 1. Ưu tiên link .m3u8 / .mp4 nếu xuất hiện sẵn trong HTML trang xem
        var direct = findStreamUrl(src, BASE_URL);
        if (direct) {
            return makePlayerPayload(direct, BASE_URL + "/", false);
        }

        // 2. Lấy iframe#movie-iframe
        var iframeMatch =
            src.match(/<iframe[^>]*id="movie-iframe"[^>]*src="([^"]+)"/i) ||
            src.match(/<iframe[^>]*src="([^"]+)"[^>]*id="movie-iframe"/i) ||
            src.match(/<div class="player-frame">[\s\S]*?<iframe[^>]*src="([^"]+)"/i);

        if (!iframeMatch || !iframeMatch[1]) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        var embedUrl = absUrl(iframeMatch[1], "https://v15.streamvsmov.com");
        var isEmbed = embedUrl.indexOf("streamvsmov.com") !== -1 || embedUrl.indexOf("embed") !== -1;

        return makePlayerPayload(embedUrl, BASE_URL + "/", isEmbed);
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var text = String(html || "").replace(/^\s+|\s+$/g, "");
        var origin = getOrigin(sourceUrl, "https://v15.streamvsmov.com");
        var referer = sourceUrl || (origin + "/");

        // 1. Bóc trực tiếp .m3u8 hoặc .mp4 từ response embed
        var stream = findStreamUrl(text, origin);
        if (stream) {
            return makePlayerPayload(stream, referer, false);
        }

        // 2. Bóc từ tham số mu= nếu có
        var muMatch = text.match(/[?&]mu=(https?%3A%2F%2F[^&"'\s]+)/i);
        if (muMatch && muMatch[1]) {
            return makePlayerPayload(decodeURIComponent(muMatch[1]), referer, false);
        }

        // 3. Bóc từ JSON nếu có
        if (text && (text.charAt(0) === "{" || text.charAt(0) === "[")) {
            var data = JSON.parse(text);
            var obj = (typeof data.length === "number") ? data[0] : data;
            if (obj && typeof obj === "object") {
                var cand = obj.url || obj.file || obj.link || obj.stream || obj.src || "";
                if (cand) {
                    var resolved = absUrl(cand, origin);
                    var directFlag = /\.(m3u8|mp4)(\?|$)/i.test(resolved);
                    return makePlayerPayload(resolved, referer, !directFlag);
                }
            }
        }

        // 4. Nếu response embed không chứa sẵn .m3u8 tĩnh, trả về link embed với isEmbed: true
        // và Referer là trang chủ/trang phim để WebView/player thử tải
        if (sourceUrl) {
            return makePlayerPayload(sourceUrl, BASE_URL + "/", true);
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
        if (sourceUrl) {
            return makePlayerPayload(sourceUrl, BASE_URL + "/", true);
        }
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseCategoriesResponse(html) {
    var list = [];
    var re = /href="\/(the-loai\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var m;
    while ((m = re.exec(String(html || ""))) !== null) {
        list.push({ slug: m[1], name: cleanText(m[2]) });
    }
    return JSON.stringify(list);
}

function parseCountriesResponse(html) {
    var list = [];
    var re = /href="\/(quoc-gia\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var m;
    while ((m = re.exec(String(html || ""))) !== null) {
        list.push({ slug: m[1], name: cleanText(m[2]) });
    }
    return JSON.stringify(list);
}

function parseYearsResponse(html) {
    var list = [];
    var re = /href="\/(nam\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var m;
    while ((m = re.exec(String(html || ""))) !== null) {
        list.push({ slug: m[1], name: cleanText(m[2]) });
    }
    return JSON.stringify(list);
}
