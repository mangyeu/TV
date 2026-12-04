// =============================================================================
// VAAPP PLUGIN TEMPLATE (ES5 / QuickJS)
// =============================================================================

var BASE_URL = "https://javhdz.today";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function getManifest() {
    return JSON.stringify({
        id: "javhd",
        name: "JavHD",
        version: "1.0.7",
        baseUrl: BASE_URL,
        iconUrl: BASE_URL + "/favicon.ico",
        isEnabled: true,
        isAdult: true,
        type: "VIDEO",
        playerType: "exoplay"
    });
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page, 10) || 1;
    var path = (slug || "recent").replace(/^\/+|\/+$/g, "");
    var url = BASE_URL + "/" + path + "/?ajax=1";
    if (page > 1) url += "&page=" + page;
    return url;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (slug.indexOf("http") === 0) return slug;
    return BASE_URL + "/" + slug.replace(/^\/+/, "");
}

function pickDirectStream(text) {
    if (!text) return null;
    var urls = [];
    var re = /(https?:\/\/[^\s"'<>\\]+(?:\.m3u8|\.mp4)[^\s"'<>\\]*)/gi;
    var m;
    while ((m = re.exec(text)) !== null) {
        var u = m[1].replace(/\\\//g, "/");
        if (urls.indexOf(u) === -1) urls.push(u);
    }
    if (!urls.length) return null;

    var rank = ["master.m3u8", "1080", "720", ".m3u8", ".mp4"];
    for (var r = 0; r < rank.length; r++) {
        for (var i = 0; i < urls.length; i++) {
            if (urls[i].toLowerCase().indexOf(rank[r]) !== -1) {
                return { url: urls[i], list: urls };
            }
        }
    }
    return { url: urls[0], list: urls };
}

function parseListResponse(html) {
    var items = [];
    var parts = (html || "").split(/<li[^>]*id=["']video-[^"']*["'][^>]*>/);
    for (var i = 1; i < parts.length; i++) {
        var block = parts[i];
        var linkM = block.match(/href=["']([^"']+)["'][^>]*title=["']([^"']*)["']/);
        var imgM = block.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/);
        if (linkM) {
            var id = linkM[1].replace(/^\/+/, "");
            items.push({
                id: id,
                title: (linkM[2] || "No Title").trim(),
                posterUrl: imgM ? imgM[1] : "",
                backdropUrl: imgM ? imgM[1] : "",
                quality: "HD",
                lang: "Vietsub"
            });
        }
    }
    return JSON.stringify({
        items: items,
        pagination: { currentPage: 1, totalPages: 1, totalItems: items.length, itemsPerPage: 20 }
    });
}

function parseMovieDetail(html) {
    var src = html || "";
    var titleM = src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    var thumbM = src.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/);
    var embedM = src.match(/<iframe[^>]*src=["']([^"']+)["']/i);
    return JSON.stringify({
        id: "",
        title: titleM ? titleM[1].replace(/<[^>]+>/g, "").trim() : "",
        posterUrl: thumbM ? thumbM[1] : "",
        backdropUrl: thumbM ? thumbM[1] : "",
        description: "",
        servers: [{
            name: "Main",
            episodes: [{ id: embedM ? embedM[1] : "", name: "Full", slug: "full" }]
        }]
    });
}

function parseDetailResponse(html, fallbackUrl) {
    var direct = pickDirectStream(html || "");
    return JSON.stringify({
        url: direct ? direct.url : (fallbackUrl || ""),
        headers: { "User-Agent": UA, "Referer": BASE_URL + "/" },
        subtitles: [],
        isEmbed: false,
        candidates: direct ? direct.list : []
    });
}

function parseEmbedResponse(html, fallbackUrl) {
    return parseDetailResponse(html, fallbackUrl);
}
