// =============================================================================
// VAAPP Plugin - TVHAY (tvhay.buzz) - ES5 Compatible
// =============================================================================

var BASE_URL = "https://tvhay.buzz";
var DEFAULT_UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

function getManifest() {
    return JSON.stringify({
        "id": "tvhay_buzz",
        "name": "TVHAY",
        "version": "1.1.3",
        "baseUrl": BASE_URL,
        "iconUrl": "https://tvhay.buzz/favicon.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embedtoexoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi", title: "Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ Mới", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ Mới", type: "Horizontal", path: "" },
        { slug: "short-drama", title: "Short Drama", type: "Horizontal", path: "" }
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
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = filters.page || 1;
    var cleanSlug = String(slug || "").replace(/^\/+/, "");
    return BASE_URL + "/" + cleanSlug + (page > 1 ? "?page=" + page : "");
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = filters.page || 1;
    return BASE_URL + "/index.php?view=ajax-search&keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    var clean = String(slug || "").replace(/^\s+|\s+$/g, "");
    if (!clean) return BASE_URL;
    if (/^https?:\/\//i.test(clean)) return clean;
    clean = clean.replace(/^\/+/, "");
    if (clean.indexOf("xem/") === 0 || clean.indexOf("phim/") === 0) {
        return BASE_URL + "/" + clean;
    }
    return BASE_URL + "/phim/" + clean;
}

function getUrlCategories() { return BASE_URL; }
function getUrlCountries() { return BASE_URL; }
function getUrlYears() { return BASE_URL; }

function decodeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&#39;/g, "'")
        .replace(/^\s+|\s+$/g, "");
}

function getOrigin(url, fallback) {
    var m = String(url || "").match(/^(https?:\/\/[^\/]+)/i);
    return m ? m[1] : (fallback || "https://v15.streamvsmov.com");
}

function resolveUrl(rawUrl, baseOrigin) {
    var u = decodeHtml(String(rawUrl || "")).replace(/\\\//g, "/");
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    if (u.charAt(0) === "/") return (baseOrigin || BASE_URL) + u;
    return (baseOrigin || BASE_URL) + "/" + u;
}

function detectMimeType(url) {
    var lower = String(url || "").toLowerCase();
    if (lower.indexOf(".m3u8") !== -1) return "application/x-mpegURL";
    if (lower.indexOf(".mp4") !== -1) return "video/mp4";
    return "";
}

function extractDirectMediaUrl(text, baseOrigin) {
    if (!text) return "";
    var normalized = String(text).replace(/\\\//g, "/");
    var patterns = [
        /(https?:\/\/[^"'\\\s<>]+\/stream\/[a-zA-Z0-9_-]+\/master\.m3u8(?:\?[^"'\\\s<>]*)?)/i,
        /(https?:\/\/[^"'\\\s<>]+\.m3u8(?:\?[^"'\\\s<>]*)?)/i,
        /(https?:\/\/[^"'\\\s<>]+\.mp4(?:\?[^"'\\\s<>]*)?)/i,
        /["'](\/stream\/[a-zA-Z0-9_-]+\/master\.m3u8(?:\?[^"']*)?)["']/i,
        /["'](\/[^"'\s<>]+\.(?:m3u8|mp4)(?:\?[^"'\s<>]*)?)["']/i
    ];
    for (var i = 0; i < patterns.length; i++) {
        var m = normalized.match(patterns[i]);
        if (m && m[1]) {
            return resolveUrl(m[1], baseOrigin);
        }
    }
    return "";
}

function pickUrlFromJson(obj) {
    if (!obj || typeof obj !== "object") return "";
    var keys = ["url", "file", "link", "stream", "src", "hls", "master", "playlist", "videoUrl", "video_url"];
    for (var i = 0; i < keys.length; i++) {
        var val = obj[keys[i]];
        if (typeof val === "string" && /^https?:\/\//i.test(val.replace(/^\s+|\s+$/g, ""))) {
            return val.replace(/^\s+|\s+$/g, "");
        }
    }
    var nestedKeys = ["data", "result", "source", "sources", "player"];
    for (var j = 0; j < nestedKeys.length; j++) {
        var sub = obj[nestedKeys[j]];
        if (sub && typeof sub === "object") {
            if (typeof sub.length === "number" && sub.length > 0) {
                var fromArr = pickUrlFromJson(sub[0]);
                if (fromArr) return fromArr;
            } else {
                var fromObj = pickUrlFromJson(sub);
                if (fromObj) return fromObj;
            }
        }
    }
    return "";
}

function buildStreamResult(url, refererUrl, isEmbedFlag) {
    var finalUrl = String(url || "").replace(/^\s+|\s+$/g, "");
    if (!finalUrl) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
    var origin = getOrigin(refererUrl, "https://v15.streamvsmov.com");
    var mime = isEmbedFlag ? "" : detectMimeType(finalUrl);

    return JSON.stringify({
        url: finalUrl,
        isEmbed: !!isEmbedFlag,
        mimeType: mime,
        headers: {
            "Referer": refererUrl || (origin + "/"),
            "Origin": origin,
            "User-Agent": DEFAULT_UA
        },
        subtitles: []
    });
}

function parseListResponse(html) {
    try {
        var items = [];
        var blocks = String(html || "").split('<div class="movie-item">');

        for (var i = 1; i < blocks.length; i++) {
            var block = blocks[i];
            var linkMatch = block.match(/href="\/phim\/([^"]+)"/);
            if (!linkMatch) continue;
            var id = linkMatch[1].replace(/^\s+|\s+$/g, "");

            var imgMatch = block.match(/<img[^>]+src="([^"]+)"/);
            var posterUrl = imgMatch ? resolveUrl(imgMatch[1].replace(/^\s+|\s+$/g, ""), BASE_URL) : "";

            var titleMatch = block.match(/<div class="movie-title">([^<]+)<\/div>/);
            if (!titleMatch) {
                titleMatch = block.match(/title="([^"]+)"/);
            }
            var title = titleMatch ? decodeHtml(titleMatch[1]) : "";

            var labelMatch = block.match(/<span class="movie-label">([^<]+)<\/span>/);
            var quality = labelMatch ? decodeHtml(labelMatch[1]) : "";

            var epMatch = block.match(/<span class="movie-ep-status">([^<]+)<\/span>/);
            var episodeText = epMatch ? decodeHtml(epMatch[1]) : "";

            var yearMatch = block.match(/<div class="movie-meta-short"[\s\S]*?<span[^>]*>(\d{4})<\/span>/);
            var year = yearMatch ? parseInt(yearMatch[1], 10) : 0;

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
        var currentMatch = String(html || "").match(/<div class="pagination">[\s\S]*?<span class="current">(\d+)<\/span>/);
        if (currentMatch) {
            currentPage = parseInt(currentMatch[1], 10);
        }
        var pageMatches = String(html || "").match(/<div class="pagination">[\s\S]*?<\/div>/);
        if (pageMatches) {
            var nums = pageMatches[0].match(/>(\d+)</g);
            if (nums) {
                for (var j = 0; j < nums.length; j++) {
                    var p = parseInt(nums[j].replace(/[><]/g, ""), 10);
                    if (p > totalPages) totalPages = p;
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

function parseSearchResponse(responseStr) {
    try {
        var trimmed = String(responseStr || "").replace(/^\s+|\s+$/g, "");
        if (trimmed.charAt(0) === "[") {
            var jsonData = JSON.parse(trimmed);
            var items = [];
            for (var i = 0; i < jsonData.length; i++) {
                var movie = jsonData[i];
                items.push({
                    id: movie.slug,
                    title: decodeHtml(movie.name),
                    posterUrl: resolveUrl(movie.thumb || "", BASE_URL),
                    quality: movie.lang || "",
                    year: movie.year ? parseInt(movie.year, 10) : 0
                });
            }
            return JSON.stringify({
                items: items,
                pagination: { currentPage: 1, totalPages: 1 }
            });
        }
        return parseListResponse(responseStr);
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseMovieDetail(html) {
    try {
        var src = String(html || "");
        var titleMatch = src.match(/<h1[^>]*>([^<]+)<\/h1>/i) || src.match(/<title>([^<]+)<\/title>/i);
        var title = titleMatch ? decodeHtml(titleMatch[1].split("-")[0]) : "";

        var posterMatch = src.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i);
        var posterUrl = posterMatch ? resolveUrl(posterMatch[1].replace(/^\s+|\s+$/g, ""), BASE_URL) : "";

        var descMatch = src.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
        var description = descMatch ? decodeHtml(descMatch[1]) : "";

        var episodes = [];
        var seenEp = {};
        var epRegex = /<a[^>]*href="([^"]*\/xem\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var epMatch;
        var idx = 1;

        while ((epMatch = epRegex.exec(src)) !== null) {
            var href = decodeHtml(epMatch[1].replace(/^\s+|\s+$/g, "")).replace(/^\/+/, "");
            if (!href || seenEp[href]) continue;
            seenEp[href] = true;

            var label = decodeHtml(epMatch[2].replace(/<[^>]+>/g, ""));
            var epName = /^\d+$/.test(label) ? ("Tập " + label) : (label.indexOf("Tập") === 0 ? label : "Tập " + idx);

            episodes.push({ id: href, name: epName, slug: href });
            idx++;
        }

        if (episodes.length === 0) {
            var slugMatch = src.match(/\/(?:phim|xem)\/([^"'/?#]+)/i);
            var movieSlug = slugMatch ? slugMatch[1] : "";
            if (movieSlug) {
                var defaultEp = "xem/" + movieSlug + "/tap-1?sv=0";
                episodes.push({ id: defaultEp, name: "Tập 1", slug: defaultEp });
            }
        }

        var servers = [];
        var modeRegex = /<button[^>]*class="[^"]*btn-player-mode[^"]*"[^>]*onclick="changePlayerMode\('([^']+)'\)"[^>]*>([^<]+)<\/button>/gi;
        var modeMatch;

        while ((modeMatch = modeRegex.exec(src)) !== null) {
            var modeVal = decodeHtml(modeMatch[1].replace(/^\s+|\s+$/g, ""));
            var modeName = decodeHtml(modeMatch[2].replace(/^\s+|\s+$/g, ""));
            var modeEps = [];
            for (var k = 0; k < episodes.length; k++) {
                var ep = episodes[k];
                var sep = ep.id.indexOf("?") !== -1 ? "&" : "?";
                var fullId = ep.id + sep + "mode=" + encodeURIComponent(modeVal);
                modeEps.push({ id: fullId, name: ep.name, slug: fullId });
            }
            servers.push({ name: modeName, episodes: modeEps });
        }

        if (servers.length === 0 && episodes.length > 0) {
            servers.push({ name: "H.PRO", episodes: episodes });
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers
        });
    } catch (e) {
        return JSON.stringify({
            id: "", title: "", posterUrl: "", backdropUrl: "", description: "", servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var src = String(html || "");
        var directMedia = extractDirectMediaUrl(src, BASE_URL);
        if (directMedia) {
            return buildStreamResult(directMedia, BASE_URL + "/", false);
        }

        var iframeMatch =
            src.match(/<iframe[^>]*id="movie-iframe"[^>]*src="([^"]+)"/i) ||
            src.match(/<iframe[^>]*src="([^"]+)"[^>]*id="movie-iframe"/i) ||
            src.match(/<div class="player-frame">[\s\S]*?<iframe[^>]*src="([^"]+)"/i);

        if (!iframeMatch || !iframeMatch[1]) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        var embedUrl = resolveUrl(iframeMatch[1].replace(/^\s+|\s+$/g, ""), "https://v15.streamvsmov.com");
        var isEmbedStep = embedUrl.indexOf("streamvsmov.com") !== -1 || embedUrl.indexOf("embed") !== -1;

        return buildStreamResult(embedUrl, BASE_URL + "/", isEmbedStep);
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var text = String(html || "").replace(/^\s+|\s+$/g, "");
        var origin = getOrigin(sourceUrl, "https://v15.streamvsmov.com");
        var referer = sourceUrl || (origin + "/");

        if (!text) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        var directUrl = extractDirectMediaUrl(text, origin);
        if (directUrl) {
            return buildStreamResult(directUrl, referer, false);
        }

        if (text.charAt(0) === "{" || text.charAt(0) === "[") {
            var parsed = JSON.parse(text);
            var item = (typeof parsed.length === "number") ? parsed[0] : parsed;
            var jsonUrl = pickUrlFromJson(item);
            if (jsonUrl) {
                var resolvedJsonUrl = resolveUrl(jsonUrl, origin);
                var needNext = resolvedJsonUrl.indexOf(".m3u8") === -1 &&
                               resolvedJsonUrl.indexOf(".mp4") === -1 &&
                               (resolvedJsonUrl.indexOf("/video/") !== -1 || resolvedJsonUrl.indexOf("embed") !== -1);
                return buildStreamResult(resolvedJsonUrl, referer, needNext);
            }
        }

        var muMatch = text.match(/[?&]mu=(https?%3A%2F%2F[^&"'\s]+)/i);
        if (muMatch && muMatch[1]) {
            return buildStreamResult(decodeURIComponent(muMatch[1]), referer, false);
        }

        var subIframe = text.match(/<iframe[^>]+src="([^"]+)"/i);
        if (subIframe && subIframe[1]) {
            var nextEmbed = resolveUrl(subIframe[1].replace(/^\s+|\s+$/g, ""), origin);
            if (nextEmbed !== sourceUrl) {
                return buildStreamResult(nextEmbed, referer, true);
            }
        }

        if (sourceUrl && sourceUrl.indexOf("streamvsmov.com/video/") !== -1) {
            return buildStreamResult(sourceUrl, BASE_URL + "/", false);
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseCategoriesResponse(html) {
    var list = [];
    var regex = /href="\/(the-loai\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var match;
    while ((match = regex.exec(String(html || ""))) !== null) {
        list.push({ slug: match[1], name: decodeHtml(match[2]) });
    }
    return JSON.stringify(list);
}

function parseCountriesResponse(html) {
    var list = [];
    var regex = /href="\/(quoc-gia\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var match;
    while ((match = regex.exec(String(html || ""))) !== null) {
        list.push({ slug: match[1], name: decodeHtml(match[2]) });
    }
    return JSON.stringify(list);
}

function parseYearsResponse(html) {
    var list = [];
    var regex = /href="\/(nam\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var match;
    while ((match = regex.exec(String(html || ""))) !== null) {
        list.push({ slug: match[1], name: decodeHtml(match[2]) });
    }
    return JSON.stringify(list);
}
