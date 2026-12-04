// =============================================================================
// VAAPP Plugin - TVHAY (tvhay.buzz)
// Tối ưu cho QuickJS Engine + Repository (Kotlin)
// =============================================================================

var BASE_URL = "https://tvhay.buzz";
var DEFAULT_UA = "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";

// -----------------------------------------------------------------------------
// 1. CẤU HÌNH
// -----------------------------------------------------------------------------

function getManifest() {
    return JSON.stringify({
        id: "tvhay_buzz",
        name: "TVHAY",
        version: "1.2.0",
        baseUrl: BASE_URL,
        iconUrl: "https://tvhay.buzz/favicon.png",
        isEnabled: true,
        isAdult: false,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "embed"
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

// -----------------------------------------------------------------------------
// 2. SINH URL CHO REPOSITORY
// -----------------------------------------------------------------------------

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

function getUrlDetail(slugOrWatchPath) {
    var s = String(slugOrWatchPath || "").trim();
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

// -----------------------------------------------------------------------------
// 3. HÀM HỖ TRỢ PARSE & BÓC LINK
// -----------------------------------------------------------------------------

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
        .trim();
}

function absUrl(url, origin) {
    var u = cleanText(url).replace(/\\\//g, "/");
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    var base = origin || BASE_URL;
    return u.charAt(0) === "/" ? (base + u) : (base + "/" + u);
}

function getOrigin(url, fallback) {
    var m = String(url || "").match(/^(https?:\/\/[^\/]+)/i);
    return m ? m[1] : (fallback || "https://v15.streamvsmov.com");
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
        if (m && m[1]) return absUrl(m[1], origin);
    }
    return "";
}

function makePlayerPayload(url, referer, isEmbed) {
    var finalUrl = String(url || "").trim();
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

// -----------------------------------------------------------------------------
// 4. PARSER DANH SÁCH POSTER & TÌM KIẾM
// -----------------------------------------------------------------------------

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
        var text = String(raw || "").trim();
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

// -----------------------------------------------------------------------------
// 5. PARSER CHI TIẾT, SERVER, TẬP & LINK PHÁT
// -----------------------------------------------------------------------------

function parseMovieDetail(html) {
    try {
        var src = String(html || "");
        var titleMatch = src.match(/<h1[^>]*>([^<]+)<\/h1>/i) || src.match(/<title>([^<]+)<\/title>/i);
        var title = titleMatch ? cleanText(titleMatch[1].split("-")[0]) : "";

        var posterMatch = src.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i);
        var posterUrl = posterMatch ? absUrl(posterMatch[1], BASE_URL) : "";

        var descMatch = src.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
        var description = descMatch ? cleanText(descMatch[1]) : "";

        var episodes = [];
        var seen = {};
        var epRe = /<a[^>]*href="([^"]*\/xem\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var em;
        var idx = 1;

        while ((em = epRe.exec(src)) !== null) {
            var href = cleanText(em[1]).replace(/^\/+/, "");
            if (!href || seen[href]) continue;
            seen[href] = true;

            var label = cleanText(em[2].replace(/<[^>]+>/g, ""));
            var epName = /^\d+$/.test(label) ? ("Tập " + label) : (label.indexOf("Tập") === 0 ? label : "Tập " + idx);
            episodes.push({ id: href, name: epName, slug: href });
            idx++;
        }

        if (episodes.length === 0) {
            var slugMatch = src.match(/\/(?:phim|xem)\/([^"'/?#]+)/i);
            if (slugMatch && slugMatch[1]) {
                var defaultId = "xem/" + slugMatch[1] + "/tap-1?sv=0";
                episodes.push({ id: defaultId, name: "Tập 1", slug: defaultId });
            }
        }

        var servers = [];
        var modeRe = /<button[^>]*class="[^"]*btn-player-mode[^"]*"[^>]*onclick="changePlayerMode\('([^']+)'\)"[^>]*>([^<]+)<\/button>/gi;
        var mm;
        while ((mm = modeRe.exec(src)) !== null) {
            var modeCode = cleanText(mm[1]);
            var modeLabel = cleanText(mm[2]);
            var modeEps = [];
            for (var i = 0; i < episodes.length; i++) {
                var ep = episodes[i];
                var sep = ep.id.indexOf("?") !== -1 ? "&" : "?";
                var idWithMode = ep.id + sep + "mode=" + encodeURIComponent(modeCode);
                modeEps.push({ id: idWithMode, name: ep.name, slug: idWithMode });
            }
            servers.push({ name: modeLabel, episodes: modeEps });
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

        // 1. Có link stream trực tiếp trong trang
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
        var text = String(html || "").trim();
        var origin = getOrigin(sourceUrl, "https://v15.streamvsmov.com");
        var referer = sourceUrl || (origin + "/");

        if (!text) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        // 1. Bóc trực tiếp .m3u8 hoặc .mp4
        var stream = findStreamUrl(text, origin);
        if (stream) {
            return makePlayerPayload(stream, referer, false);
        }

        // 2. Tham số mu= trong chuỗi/JWPlayer
        var muMatch = text.match(/[?&]mu=(https?%3A%2F%2F[^&"'\s]+)/i);
        if (muMatch && muMatch[1]) {
            return makePlayerPayload(decodeURIComponent(muMatch[1]), referer, false);
        }

        // 3. JSON chứa link video
        if (text.charAt(0) === "{" || text.charAt(0) === "[") {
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

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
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
