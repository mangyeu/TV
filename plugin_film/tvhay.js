var BASE_URL = "https://tvhay.buzz";

function toAbsUrl(rawUrl, baseUrl) {
    if (!rawUrl) return "";
    var u = String(rawUrl)
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&")
        .trim();
    if (!u) return "";
    if (/^\/\//.test(u)) return "https:" + u;
    if (/^https?:\/\//i.test(u)) return u;

    var base = baseUrl || BASE_URL;
    try {
        var m = base.match(/^(https?:\/\/[^\/]+)(\/[^?#]*)?/i);
        if (!m) return u;
        if (u.charAt(0) === "/") return m[1] + u;
        var dir = (m[2] || "/").replace(/[^\/]*$/, "");
        return m[1] + dir + u;
    } catch (e) {
        return u;
    }
}

function stripTags(str) {
    if (!str) return "";
    return String(str)
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#039;|&#x27;/gi, "'")
        .replace(/\s+/g, " ")
        .trim();
}

function buildHeaders(refUrl) {
    var ref = refUrl || (BASE_URL + "/");
    var originMatch = ref.match(/^(https?:\/\/[^\/]+)/i);
    var h = { "Referer": ref };
    if (originMatch) h["Origin"] = originMatch[1];
    return h;
}

function detectMime(url) {
    var clean = String(url || "").split("?")[0].toLowerCase();
    if (clean.indexOf(".m3u8") !== -1) return "application/x-mpegURL";
    if (clean.indexOf(".mpd") !== -1) return "application/dash+xml";
    if (clean.indexOf(".mp4") !== -1) return "video/mp4";
    return "";
}

function extractStreamFromText(text, refUrl) {
    if (!text) return null;
    var patterns = [
        /"(?:file|hls|m3u8|stream|source|src|url)"\s*:\s*"([^"]*(?:\.m3u8|\.mpd|\.mp4)[^"]*)"/i,
        /(?:file|hls|src|source)\s*[:=]\s*["']([^"']*(?:\.m3u8|\.mpd|\.mp4)[^"']*)["']/i,
        /(https?:\/\/[^"'\\\s<>]+\.(?:m3u8|mpd|mp4)(?:\?[^"'\\\s<>]*)?)/i
    ];
    for (var i = 0; i < patterns.length; i++) {
        var m = text.match(patterns[i]);
        if (m && m[1]) {
            var u = toAbsUrl(m[1], refUrl);
            return {
                url: u,
                isEmbed: false,
                mimeType: detectMime(u) || "application/x-mpegURL",
                headers: buildHeaders(refUrl)
            };
        }
    }
    return null;
}

function getManifest() {
    return JSON.stringify({
        id: "tvhay_buzz",
        name: "TVHay",
        version: "1.0.1",
        baseUrl: BASE_URL,
        iconUrl: BASE_URL + "/favicon.png",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi", title: "Phim Mới", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "" },
        { slug: "short-drama", title: "Short Drama", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Chính Kịch", slug: "chinh-kich" },
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Kinh Dị", slug: "kinh-di" }
    ]);
}

function getFilterConfig() { return JSON.stringify({ sort: [], category: [] }); }

function getUrlList(slug, filtersJson) {
    var page = (JSON.parse(filtersJson || "{}")).page || 1;
    return BASE_URL + "/" + String(slug || "").replace(/^\/+/, "") + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = (JSON.parse(filtersJson || "{}")).page || 1;
    return BASE_URL + "/index.php?view=tim-kiem&keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (/^https?:\/\//i.test(slug)) return slug;
    var clean = String(slug).replace(/^\/+/, "");
    if (clean.indexOf("phim/") === 0 || clean.indexOf("xem/") === 0 || clean.indexOf("index.php") === 0) {
        return BASE_URL + "/" + clean;
    }
    return BASE_URL + "/phim/" + clean;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

function parseListResponse(html) {
    var body = html || "";
    var items = [];
    var seen = {};

    // Bắt mọi thẻ movie-item hoặc <a> trỏ tới /phim/
    var cardRegex = /<div[^>]*class=["'][^"']*movie-item[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
    var cm;
    while ((cm = cardRegex.exec(body)) !== null) {
        var block = cm[1];
        var hrefM = block.match(/href=["'](?:https?:\/\/[^"']+)?\/phim\/([^"'?#]+)["']/i);
        if (!hrefM) continue;
        var slug = hrefM[1].replace(/\/+$/, "");
        if (!slug || seen[slug]) continue;
        seen[slug] = true;

        var imgM = block.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i);
        var titleM = block.match(/class=["'][^"']*movie-title[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)
            || block.match(/title=["']([^"']+)["']/i)
            || block.match(/alt=["']([^"']+)["']/i);

        items.push({
            id: slug,
            title: titleM ? stripTags(titleM[1]) : slug,
            posterUrl: imgM ? toAbsUrl(imgM[1], BASE_URL) : ""
        });
    }

    // Fallback nếu không có .movie-item
    if (items.length === 0) {
        var aRegex = /<a[^>]+href=["'](?:https?:\/\/[^"']+)?\/phim\/([^"'?#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var am;
        while ((am = aRegex.exec(body)) !== null) {
            var s = am[1].replace(/\/+$/, "");
            if (!s || seen[s]) continue;
            var img = am[2].match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i);
            if (!img) continue;
            seen[s] = true;
            var t = am[2].match(/alt=["']([^"']+)["']|title=["']([^"']+)["']/i);
            items.push({
                id: s,
                title: t ? stripTags(t[1] || t[2]) : s,
                posterUrl: toAbsUrl(img[1], BASE_URL)
            });
        }
    }

    return JSON.stringify({ items: items, pagination: { currentPage: 1, totalPages: 1 } });
}

function parseSearchResponse(html) { return parseListResponse(html); }

function parseMovieDetail(html) {
    var body = html || "";
    var titleM = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
        || body.match(/property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
    var posterM = body.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    var descM = body.match(/<div[^>]*class=["'][^"']*movie-desc[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);

    var rawTitle = titleM ? stripTags(titleM[1]) : "TVHay";
    var cleanTitle = rawTitle.replace(/\s*TẬP\s*\d+.*$/i, "").trim() || rawTitle;

    // Gom tập theo ?sv=0, ?sv=1... (ổn định hơn regex đóng thẻ .source-container)
    var serverMap = {};
    var serverOrder = [];
    var epRegex = /<a[^>]+href=["']([^"']*\/xem\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var em;
    while ((em = epRegex.exec(body)) !== null) {
        var epUrl = toAbsUrl(em[1], BASE_URL);
        var label = stripTags(em[2]);
        if (!epUrl || !label) continue;

        var svMatch = epUrl.match(/[?&]sv=(\d+)/i);
        var svKey = svMatch ? svMatch[1] : "0";
        var svName = "Thuyết Minh #" + (parseInt(svKey, 10) + 1);

        if (!serverMap[svKey]) {
            serverMap[svKey] = { name: svName, episodes: [], seen: {} };
            serverOrder.push(svKey);
        }
        if (!serverMap[svKey].seen[epUrl]) {
            serverMap[svKey].seen[epUrl] = true;
            serverMap[svKey].episodes.push({
                id: epUrl,
                name: /^tập/i.test(label) ? label : ("Tập " + label),
                slug: label
            });
        }
    }

    var servers = [];
    for (var i = 0; i < serverOrder.length; i++) {
        var g = serverMap[serverOrder[i]];
        servers.push({ name: g.name, episodes: g.episodes });
    }

    return JSON.stringify({
        id: cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        title: cleanTitle,
        posterUrl: posterM ? toAbsUrl(posterM[1], BASE_URL) : "",
        backdropUrl: posterM ? toAbsUrl(posterM[1], BASE_URL) : "",
        description: descM ? stripTags(descM[1]) : "",
        servers: servers,
        quality: "HD",
        year: 2026,
        rating: 0,
        status: "",
        duration: "",
        casts: "",
        director: "",
        category: ""
    });
}

function parseDetailResponse(html) {
    var body = html || "";
    var ref = BASE_URL + "/";

    var stream = extractStreamFromText(body, ref);
    if (stream) {
        return JSON.stringify(stream);
    }

    var iframeM = body.match(/<iframe[^>]+id=["']movie-iframe["'][^>]+src=["']([^"']+)["']/i)
        || body.match(/var\s+linkHPro\s*=\s*["']([^"']+)["']/i)
        || body.match(/<iframe[^>]+src=["']([^"']*embed[^"']*)["']/i);

    if (iframeM && iframeM[1]) {
        var embedUrl = toAbsUrl(iframeM[1], ref);
        return JSON.stringify({
            url: embedUrl,
            isEmbed: true,
            headers: buildHeaders(ref),
            subtitles: []
        });
    }

    return JSON.stringify({ url: "", isEmbed: false, headers: buildHeaders(ref), subtitles: [] });
}

function parseEmbedResponse(html, sourceUrl) {
    var body = (html || "").trim();
    var srcUrl = sourceUrl || (BASE_URL + "/");

    var stream = extractStreamFromText(body, srcUrl);
    if (stream) {
        return JSON.stringify(stream);
    }

    // Nếu response từ embed.php không có .m3u8 thô, trả về chính embedUrl để WebView phát
    if (/https?:\/\//i.test(srcUrl)) {
        return JSON.stringify({
            url: srcUrl,
            isEmbed: false,
            headers: buildHeaders(BASE_URL + "/")
        });
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
