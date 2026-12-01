// =============================================================================
// VAAPP Plugin - Motphim (Phim Hot dạng GRID)
// Nguồn: https://ww4.motphimy.com
// =============================================================================

var BASE_URL = "https://ww4.motphimy.com";

function absoluteUrl(url) {
    if (!url) return "";
    url = String(url).replace(/&amp;/g, "&").trim();
    if (/^(data:|javascript:)/i.test(url)) return "";
    if (/^https?:\/\//i.test(url)) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.charAt(0) === "/") return BASE_URL + url;
    return BASE_URL + "/" + url;
}

function decodeHtml(text) {
    if (!text) return "";
    return String(text)
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&#(\d+);/g, function (_, n) {
            return String.fromCharCode(parseInt(n, 10));
        })
        .replace(/&#x([0-9a-f]+);/gi, function (_, n) {
            return String.fromCharCode(parseInt(n, 16));
        })
        .replace(/\s+/g, " ")
        .trim();
}

function getAttr(tag, name) {
    var re = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i");
    var m = re.exec(tag || "");
    return m ? (m[1] || m[2] || m[3] || "") : "";
}

function stripTags(html) {
    return decodeHtml(String(html || "")
        .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " "));
}

function getManifest() {
    return JSON.stringify({
        id: "motphim_ww4",
        name: "Motphim - Phim Hot",
        version: "1.0.4",
        baseUrl: BASE_URL,
        iconUrl: "",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "auto"
    });
}

// type: "Grid" là kiểu hiển thị lưới của từng mục trên trang chủ.
// layoutType trong manifest vẫn để VERTICAL theo cấu trúc mẫu VAAPP.
function getHomeSections() {
    return JSON.stringify([
        {
            slug: "phim-hot",
            title: "Phim Hot",
            type: "Grid",
            path: "/"
        }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Hài Hước", slug: "hai-huoc" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Hoạt Hình", slug: "hoat-hinh" },
        { name: "Viễn Tưởng", slug: "vien-tuong" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page || 1, 10);
    if (!page || page < 1) page = 1;

    // Mục Phim Hot lấy từ trang chủ. Các slug danh mục dùng URL theo slug.
    if (!slug || slug === "phim-hot" || slug === "home") {
        return BASE_URL + (page > 1 ? "/?page=" + page : "/");
    }

    var path = String(slug).replace(/^\/+|\/+$/g, "");
    return BASE_URL + "/" + path + (page > 1 ? "/page/" + page : "");
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page || 1, 10);
    if (!page || page < 1) page = 1;
    return BASE_URL + "/?s=" + encodeURIComponent(keyword || "") + (page > 1 ? "&paged=" + page : "");
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (/^https?:\/\//i.test(slug)) return slug;
    return absoluteUrl(slug);
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSER DANH SÁCH
// Bắt các thẻ <a> có ảnh poster; hỗ trợ src, data-src, data-lazy-src,
// data-original và các thuộc tính title/alt.
// =============================================================================

function parseListResponse(html) {
    try {
        html = String(html || "");
        // HTML nguồn: section#updates > div#gridUpdates > article.grid-item
        var section = /<section\b(?=[^>]*\bid=["']updates["'])[^>]*>[\s\S]*?<\/section>/i.exec(html);
        var scope = section ? section[0] : html;
        var grid = /<div\b(?=[^>]*\bid=["']gridUpdates["'])[^>]*>[\s\S]*?<\/div>\s*<\/section>/i.exec(scope);
        if (grid) scope = grid[0];

        function attr(tag, name) {
            var re = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i");
            var m = re.exec(tag || "");
            return m ? (m[1] || m[2] || m[3] || "") : "";
        }
        function clean(value) {
            return String(value || "").replace(/<[^>]*>/g, " ")
                .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
                .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
                .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
                .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 10)); })
                .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
                .replace(/\s+/g, " ").trim();
        }
        function absolute(url) {
            if (!url) return "";
            url = url.replace(/&amp;/g, "&").trim();
            if (/^https?:\/\//i.test(url)) return url;
            if (url.indexOf("//") === 0) return "https:" + url;
            if (url.charAt(0) === "/") return BASE_URL + url;
            return BASE_URL + "/" + url;
        }

        var items = [], seen = {};
        var reArticle = /<article\b(?=[^>]*\bclass=["'][^"']*\bgrid-item\b[^"']*["'])[^>]*>[\s\S]*?<\/article>/gi;
        var match;
        while ((match = reArticle.exec(scope)) !== null) {
            var block = match[0];
            var a = /<a\b(?=[^>]*\bclass=["'][^"']*\bposter\b[^"']*["'])[^>]*>/i.exec(block);
            var im = /<img\b[^>]*>/i.exec(block);
            if (!a || !im) continue;

            var href = attr(a[0], "href");
            var poster = attr(im[0], "data-src") || attr(im[0], "data-lazy-src") ||
                         attr(im[0], "data-original") || attr(im[0], "src");
            var title = attr(a[0], "data-title") ||
                        attr(a[0], "aria-label").replace(/^Xem\s+/i, "") ||
                        attr(im[0], "alt").replace(/^Poster\s+/i, "");
            if (!href || !poster || !title) continue;

            var detailUrl = absolute(href);
            if (seen[detailUrl]) continue;
            seen[detailUrl] = true;

            var english = /<p\b[^>]*class=["'][^"']*\bcard-en\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(block);
            var sub = /<p\b[^>]*class=["'][^"']*\bcard-sub\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(block);
            var ep = /<span\b[^>]*class=["'][^"']*\bep-tag\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(block);
            var epb = ep ? /<b\b[^>]*>([\s\S]*?)<\/b>/i.exec(ep[1]) : null;
            var epe = ep ? /<em\b[^>]*>([\s\S]*?)<\/em>/i.exec(ep[1]) : null;
            var subText = sub ? clean(sub[1]) : "";
            var year = parseInt(attr(a[0], "data-year") || "0", 10) || 0;
            if (!year) {
                var ym = /\b(19\d{2}|20\d{2})\b/.exec(subText);
                if (ym) year = parseInt(ym[1], 10);
            }

            items.push({
                id: detailUrl,
                title: clean(title),
                posterUrl: absolute(poster),
                detailUrl: detailUrl,
                originalTitle: english ? clean(english[1]) : "",
                quality: epb ? clean(epb[1]) : "",
                language: epe ? clean(epe[1]) : "",
                status: ep ? clean(ep[1]) : "",
                category: attr(a[0], "data-genres"),
                year: year,
                rating: parseFloat(attr(a[0], "data-rate") || "0") || 0,
                description: clean(attr(a[0], "data-desc"))
            });
        }

        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 1 }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}
function parseSearchResponse(html) {
    return parseListResponse(html);
}

// =============================================================================
// PARSER CHI TIẾT PHIM
// =============================================================================

function parseMovieDetail(html) {
    try {
        html = String(html || "");

        function attr(tag, name) {
            var re = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i");
            var m = re.exec(tag || "");
            return m ? (m[1] || m[2] || m[3] || "") : "";
        }
        function textOf(value) {
            return stripTags(value || "").replace(/\s+/g, " ").trim();
        }

        var title = "";
        var h1 = /<h1\b[^>]*id=["']vp-title["'][^>]*>([\s\S]*?)<\/h1>/i.exec(html);
        var ogTitle = /<meta\b[^>]*property=["']og:title["'][^>]*content=["']([^"']+)/i.exec(html);
        title = h1 ? textOf(h1[1]) : (ogTitle ? decodeHtml(ogTitle[1]).replace(/^Xem\s+/i, "").replace(/\s+(?:Lồng Tiếng|Vietsub).*$/i, "") : "");

        var poster = "";
        var ogImage = /<meta\b[^>]*property=["']og:image["'][^>]*content=["']([^"']+)/i.exec(html);
        if (ogImage) poster = absoluteUrl(ogImage[1]);

        var description = "";
        var desc = /<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']+)/i.exec(html);
        if (desc) description = decodeHtml(desc[1]);

        // Mỗi .vp-src là một server/ngôn ngữ riêng. Không giả định các thẻ
        // đóng nằm liền nhau vì trang có nút "Xem tất cả" sau danh sách tập.
        var servers = [];
        var serverOpenRe = /<div\b(?=[^>]*\bclass=["'][^"']*\bvp-src\b[^"']*["'])[^>]*>/gi;
        var serverOpens = [];
        var som;
        while ((som = serverOpenRe.exec(html)) !== null) {
            serverOpens.push({ index: som.index, tag: som[0] });
        }

        for (var si = 0; si < serverOpens.length; si++) {
            var blockStart = serverOpens[si].index;
            var blockEnd = si + 1 < serverOpens.length ? serverOpens[si + 1].index : html.length;
            var serverBlock = html.substring(blockStart, blockEnd);
            var serverKey = attr(serverOpens[si].tag, "data-server") || "";
            var serverLabel = serverKey === "dub" ? "Lồng tiếng" :
                              serverKey === "sub" ? "Vietsub" :
                              (serverKey || "Server");
            var episodes = [];
            var epRegex = /<a\b[^>]*\bvp-ep\b[^>]*>([\s\S]*?)<\/a>/gi;
            var em;
            while ((em = epRegex.exec(serverBlock)) !== null) {
                var epHref = attr(em[0], "href");
                var epUrl = absoluteUrl(epHref);
                var epName = textOf(em[1]);
                if (!epUrl || !epName) continue;
                var epPath = epUrl.replace(/^https?:\/\/[^/]+/i, "") || "/";
                episodes.push({ id: epPath, name: /^\d+$/.test(epName) ? "Tập " + parseInt(epName, 10) : epName, slug: epPath });
            }
            if (episodes.length) servers.push({ name: serverLabel, episodes: episodes });
        }

        // Dự phòng khi HTML không có wrapper .vp-src nhưng vẫn có link tập.
        if (!servers.length) {
            var fallbackEpisodes = [];
            var epFallback = /<a\b[^>]*\bvp-ep\b[^>]*>([\s\S]*?)<\/a>/gi;
            var fm;
            while ((fm = epFallback.exec(html)) !== null) {
                var furl = absoluteUrl(attr(fm[0], "href"));
                var fname = textOf(fm[1]);
                if (furl && fname) {
                    var fpath = furl.replace(/^https?:\/\/[^/]+/i, "") || "/";
                    fallbackEpisodes.push({ id: fpath, name: /^\d+$/.test(fname) ? "Tập " + parseInt(fname, 10) : fname, slug: fpath });
                }
            }
            if (fallbackEpisodes.length) servers.push({ name: "Server", episodes: fallbackEpisodes });
        }

        var canonical = /<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i.exec(html);
        var pageUrl = canonical ? absoluteUrl(canonical[1]) : "";

        return JSON.stringify({
            id: pageUrl,
            title: title,
            posterUrl: poster,
            backdropUrl: poster,
            description: description,
            servers: servers,
            quality: "HD",
            year: (/\b(19\d{2}|20\d{2})\b/.exec(description) || [])[1] || 0,
            rating: 0,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    } catch (e) {
        return JSON.stringify({ id: "", title: "", posterUrl: "", backdropUrl: "", description: "", servers: [] });
    }
}

// =============================================================================
// PARSER LINK PHÁT
// Motphim nhúng JWPlayer trong HTML trang tập. Ưu tiên nguồn trực tiếp
// trong sources[].file (MP4/HLS); không tự dựng URL video từ slug/tập.
// =============================================================================

function parseDetailResponse(html) {
    try {
        html = String(html || "");

        // JWPlayer có thể viết file: "..." (không có dấu nháy quanh key)
        // hoặc "file": "..."; hỗ trợ cả hai dạng và URL đã escape.
        var sourceBlock = /sources\s*:\s*\[([\s\S]*?)\]/i.exec(html);
        var sourceText = (sourceBlock ? sourceBlock[1] : html).replace(/<!--[\s\S]*?-->/g, " ").replace(/\/\/\s*\{file\s*:\s*["\'][^"\']+["\'][^}]*\}/gi, " ");
        var sourceRegex = /(?:["']?file["']?)\s*:\s*["']([^"']+)["']/gi;
        var candidates = [];
        var m;
        while ((m = sourceRegex.exec(sourceText)) !== null) {
            var u = m[1].replace(/\\\//g, "/").replace(/\\/g, "").replace(/&amp;/g, "&");
            if (/^\/\//.test(u)) u = "https:" + u;
            if (/^https?:\/\//i.test(u)) candidates.push(u);
        }

        // Ưu tiên HLS nếu có, sau đó MP4; giữ nguyên thứ tự nếu chỉ có một nguồn.
        var streamUrl = "";
        for (var i = 0; i < candidates.length; i++) {
            if (/\.m3u8(?:$|[?#])/i.test(candidates[i])) { streamUrl = candidates[i]; break; }
        }
        if (!streamUrl && candidates.length) streamUrl = candidates[0];

        if (streamUrl) {
            return JSON.stringify({
                url: streamUrl,
                headers: { "Referer": BASE_URL + "/" },
                subtitles: [],
                mimeType: /\.mp4(?:$|[?#])/i.test(streamUrl) ? "video/mp4" :
                          "application/x-mpegURL"
            });
        }

        // Nếu trang chỉ cung cấp iframe tĩnh thì trả dạng embed.
        var iframe = /<iframe\b[^>]*src=["']([^"']+)["']/i.exec(html);
        if (iframe) {
            return JSON.stringify({
                url: absoluteUrl(iframe[1]),
                headers: { "Referer": BASE_URL + "/" },
                subtitles: []
            });
        }
    } catch (e) {}

    return JSON.stringify({ url: "", headers: {}, subtitles: [] });
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        html = String(html || "");
        var file = /(?:["']?file["']?)\s*:\s*["']([^"']+)["']/i.exec(html);
        if (file) {
            var streamUrl = file[1].replace(/\\\//g, "/").replace(/\\/g, "").replace(/&amp;/g, "&");
            if (/^\/\//.test(streamUrl)) streamUrl = "https:" + streamUrl;
            return JSON.stringify({
                url: streamUrl,
                isEmbed: false,
                mimeType: /\.mp4(?:$|[?#])/i.test(streamUrl) ? "video/mp4" : "application/x-mpegURL",
                headers: { "Referer": sourceUrl || BASE_URL + "/" }
            });
        }

        var iframe = /<iframe\b[^>]*src=["']([^"']+)["']/i.exec(html);
        if (iframe) {
            return JSON.stringify({
                url: absoluteUrl(iframe[1]),
                isEmbed: true,
                headers: { "Referer": sourceUrl || BASE_URL + "/" }
            });
        }
    } catch (e) {}

    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
