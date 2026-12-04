// =============================================================================
// VAAPP Plugin - TVHAY (tvhay.buzz)
// Hoàn chỉnh & tối ưu logic bóc link phát video (đã lọc toàn bộ quảng cáo)
// =============================================================================

var BASE_URL = "https://tvhay.buzz";
var DEFAULT_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.4370.33";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "tvhay_buzz",
        "name": "TVHAY",
        "version": "1.1.0",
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
        { slug: 'phim-moi', title: 'Mới Cập Nhật', type: 'Horizontal', path: '' },
        { slug: 'phim-bo', title: 'Phim Bộ Mới', type: 'Horizontal', path: '' },
        { slug: 'phim-le', title: 'Phim Lẻ Mới', type: 'Horizontal', path: '' },
        { slug: 'short-drama', title: 'Short Drama', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Hành Động', slug: 'the-loai/hanh-dong' },
        { name: 'Tình Cảm', slug: 'the-loai/tinh-cam' },
        { name: 'Cổ Trang', slug: 'the-loai/co-trang' },
        { name: 'Hài Hước', slug: 'the-loai/hai-huoc' },
        { name: 'Kinh Dị', slug: 'the-loai/kinh-di' },
        { name: 'Viễn Tưởng', slug: 'the-loai/vien-tuong' },
        { name: 'Tâm Lý', slug: 'the-loai/tam-ly' },
        { name: 'Hình Sự', slug: 'the-loai/hinh-su' },
        { name: 'Võ Thuật', slug: 'the-loai/vo-thuat' },
        { name: 'Phiêu Lưu', slug: 'the-loai/phieu-luu' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [],
        category: [
            { name: 'Bí Ẩn', slug: 'the-loai/bi-an' },
            { name: 'Chiến Tranh', slug: 'the-loai/chien-tranh' },
            { name: 'Chính Kịch', slug: 'the-loai/chinh-kich' },
            { name: 'Cổ Trang', slug: 'the-loai/co-trang' },
            { name: 'Gia Đình', slug: 'the-loai/gia-dinh' },
            { name: 'Hài Hước', slug: 'the-loai/hai-huoc' },
            { name: 'Hành Động', slug: 'the-loai/hanh-dong' },
            { name: 'Hình Sự', slug: 'the-loai/hinh-su' },
            { name: 'Học Đường', slug: 'the-loai/hoc-duong' },
            { name: 'Khoa Học', slug: 'the-loai/khoa-hoc' },
            { name: 'Kinh Dị', slug: 'the-loai/kinh-di' },
            { name: 'Kinh Điển', slug: 'the-loai/kinh-dien' },
            { name: 'Lịch Sử', slug: 'the-loai/lich-su' },
            { name: 'Miền Tây', slug: 'the-loai/mien-tay' },
            { name: 'Phiêu Lưu', slug: 'the-loai/phieu-luu' },
            { name: 'Thần Thoại', slug: 'the-loai/than-thoai' },
            { name: 'Thể Thao', slug: 'the-loai/the-thao' },
            { name: 'Tâm Lý', slug: 'the-loai/tam-ly' },
            { name: 'Tình Cảm', slug: 'the-loai/tinh-cam' },
            { name: 'Viễn Tưởng', slug: 'the-loai/vien-tuong' },
            { name: 'Võ Thuật', slug: 'the-loai/vo-thuat' },
            { name: 'Âm Nhạc', slug: 'the-loai/am-nhac' }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var cleanSlug = String(slug || "").replace(/^\/+/, "");
    return BASE_URL + "/" + cleanSlug + (page > 1 ? "?page=" + page : "");
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    return BASE_URL + "/index.php?view=ajax-search&keyword=" + encodeURIComponent(keyword) + "&page=" + page;
}

function getUrlDetail(slug) {
    var clean = String(slug || "").trim();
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

// =============================================================================
// NHÓM 3: PARSER & BÓC LINK PHÁT VIDEO
// =============================================================================

function decodeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&#39;/g, "'")
        .trim();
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

/**
 * Thử giải mã chuỗi Base64 nếu nội dung trả về là Base64 chứa URL/JSON/HTML
 */
function tryDecodeBase64Text(str) {
    var cleaned = String(str || "").replace(/\s+/g, "");
    if (cleaned.length < 24 || cleaned.length % 4 !== 0) return "";
    if (!/^[A-Za-z0-9+/=]+$/.test(cleaned)) return "";
    try {
        if (typeof atob === "function") {
            return atob(cleaned);
        }
    } catch (e) {}
    return "";
}

/**
 * Tìm link stream (.m3u8 / .mp4) trong chuỗi bất kỳ (HTML, JS, JSON, text/plain)
 */
function extractDirectMediaUrl(text, baseOrigin) {
    if (!text) return "";
    var normalized = String(text).replace(/\\\//g, "/");

    // 1. Ưu tiên link HLS /stream/<id>/master.m3u8 hoặc bất kỳ URL .m3u8 nào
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

    // 2. Thử decode base64 nếu có
    var decoded = tryDecodeBase64Text(text);
    if (decoded) {
        var decNorm = decoded.replace(/\\\//g, "/");
        var dm = decNorm.match(/(https?:\/\/[^"'\\\s<>]+\.(?:m3u8|mp4)(?:\?[^"'\\\s<>]*)?)/i);
        if (dm && dm[1]) {
            return resolveUrl(dm[1], baseOrigin);
        }
    }

    return "";
}

/**
 * Trích xuất ứng viên URL từ object JSON
 */
function pickUrlFromJson(obj) {
    if (!obj || typeof obj !== "object") return "";
    var keys = ["url", "file", "link", "stream", "src", "hls", "master", "playlist", "videoUrl", "video_url"];
    for (var i = 0; i < keys.length; i++) {
        var val = obj[keys[i]];
        if (typeof val === "string" && /^https?:\/\//i.test(val.trim())) {
            return val.trim();
        }
    }
    var nestedKeys = ["data", "result", "source", "sources", "player"];
    for (var j = 0; j < nestedKeys.length; j++) {
        var sub = obj[nestedKeys[j]];
        if (Array.isArray(sub) && sub.length > 0) {
            var fromArr = pickUrlFromJson(sub[0]);
            if (fromArr) return fromArr;
        } else if (sub && typeof sub === "object") {
            var fromObj = pickUrlFromJson(sub);
            if (fromObj) return fromObj;
        }
    }
    return "";
}

function buildStreamResult(url, refererUrl, isEmbedFlag) {
    var finalUrl = String(url || "").trim();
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
            var id = linkMatch[1].trim();

            var imgMatch = block.match(/<img[^>]+src="([^"]+)"/);
            var posterUrl = imgMatch ? resolveUrl(imgMatch[1].trim(), BASE_URL) : "";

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

        var currentMatch = html.match(/<div class="pagination">[\s\S]*?<span class="current">(\d+)<\/span>/);
        if (currentMatch) {
            currentPage = parseInt(currentMatch[1], 10);
        }

        var pageMatches = html.match(/<div class="pagination">[\s\S]*?<\/div>/);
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
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages
            }
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(responseStr) {
    try {
        var trimmed = String(responseStr || "").trim();
        if (trimmed.charAt(0) === "[") {
            var jsonData = JSON.parse(trimmed);
            var items = jsonData.map(function(movie) {
                return {
                    id: movie.slug,
                    title: decodeHtml(movie.name),
                    posterUrl: resolveUrl(movie.thumb || "", BASE_URL),
                    quality: movie.lang || "",
                    year: movie.year ? parseInt(movie.year, 10) : 0
                };
            });

            return JSON.stringify({
                items: items,
                pagination: { currentPage: 1, totalPages: 1 }
            });
        }

        return parseListResponse(responseStr);
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseMovieDetail(html) {
    try {
        var src = String(html || "");
        var titleMatch =
            src.match(/<h1[^>]*>([^<]+)<\/h1>/i) ||
            src.match(/<title>([^<]+)<\/title>/i);
        var title = titleMatch ? decodeHtml(titleMatch[1].split("-")[0]) : "";

        var posterMatch =
            src.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i) ||
            src.match(/<img[^>]*class="[^"]*(?:poster|thumb|cover)[^"]*"[^>]*src="([^"]+)"/i);
        var posterUrl = posterMatch ? resolveUrl(posterMatch[1].trim(), BASE_URL) : "";

        var descMatch =
            src.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i) ||
            src.match(/<div[^>]*class="[^"]*(?:desc|description|content|plot)[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        var description = descMatch ? decodeHtml(descMatch[1].replace(/<[^>]+>/g, "")) : "";

        var episodes = [];
        var seenEp = {};
        var epRegex = /<a[^>]*href="([^"]*\/xem\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var epMatch;
        var idx = 1;

        while ((epMatch = epRegex.exec(src)) !== null) {
            var href = decodeHtml(epMatch[1].trim()).replace(/^\/+/, "");
            if (!href || seenEp[href]) continue;
            seenEp[href] = true;

            var label = decodeHtml(epMatch[2].replace(/<[^>]+>/g, ""));
            var epName = /^\d+$/.test(label)
                ? ("Tập " + label)
                : (label.indexOf("Tập") === 0 ? label : "Tập " + idx);

            episodes.push({
                id: href,
                name: epName,
                slug: href
            });
            idx++;
        }

        if (episodes.length === 0) {
            var slugMatch = src.match(/\/(?:phim|xem)\/([^"'/?#]+)/i);
            var movieSlug = slugMatch ? slugMatch[1] : "";
            if (movieSlug) {
                var defaultEp = "xem/" + movieSlug + "/tap-1?sv=0";
                episodes.push({
                    id: defaultEp,
                    name: "Tập 1",
                    slug: defaultEp
                });
            }
        }

        var servers = [];
        var modeRegex = /<button[^>]*class="[^"]*btn-player-mode[^"]*"[^>]*onclick="changePlayerMode\('([^']+)'\)"[^>]*>([^<]+)<\/button>/gi;
        var modeMatch;

        while ((modeMatch = modeRegex.exec(src)) !== null) {
            var modeVal = decodeHtml(modeMatch[1].trim());
            var modeName = decodeHtml(modeMatch[2].trim());
            var modeEps = episodes.map(function(ep) {
                var sep = ep.id.indexOf("?") !== -1 ? "&" : "?";
                var fullId = ep.id + sep + "mode=" + encodeURIComponent(modeVal);
                return {
                    id: fullId,
                    name: ep.name,
                    slug: fullId
                };
            });
            servers.push({
                name: modeName,
                episodes: modeEps
            });
        }

        if (servers.length === 0 && episodes.length > 0) {
            servers.push({
                name: "H.PRO",
                episodes: episodes
            });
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
            id: "",
            title: "",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: []
        });
    }
}

/**
 * Bước 1: Bóc link phát từ HTML trang xem (/xem/...)
 * - Nếu có sẵn link .m3u8/.mp4 trực tiếp trong trang -> trả về phát luôn
 * - Nếu có iframe#movie-iframe (ví dụ streamvsmov.com/video/...) -> chuyển qua parseEmbedResponse để bóc .m3u8
 */
function parseDetailResponse(html) {
    try {
        var src = String(html || "");

        // 1. Kiểm tra nếu trang xem đã nhúng sẵn link media trực tiếp
        var directMedia = extractDirectMediaUrl(src, BASE_URL);
        if (directMedia) {
            return buildStreamResult(directMedia, BASE_URL + "/", false);
        }

        // 2. Lấy src của iframe#movie-iframe hoặc iframe trong .player-frame
        var iframeMatch =
            src.match(/<iframe[^>]*id="movie-iframe"[^>]*src="([^"]+)"/i) ||
            src.match(/<iframe[^>]*src="([^"]+)"[^>]*id="movie-iframe"/i) ||
            src.match(/<div class="player-frame">[\s\S]*?<iframe[^>]*src="([^"]+)"/i);

        if (!iframeMatch || !iframeMatch[1]) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        var embedUrl = resolveUrl(iframeMatch[1].trim(), "https://v15.streamvsmov.com");
        var isEmbedStep = embedUrl.indexOf("streamvsmov.com") !== -1 || embedUrl.indexOf("embed") !== -1;

        return buildStreamResult(embedUrl, BASE_URL + "/", isEmbedStep);
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

/**
 * Bước 2: Tối ưu bóc link stream từ response của trang embed / API trung gian
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        var text = String(html || "").trim();
        var origin = getOrigin(sourceUrl, "https://v15.streamvsmov.com");
        var referer = sourceUrl || (origin + "/");

        if (!text) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        // 1. Bóc trực tiếp URL .m3u8 / .mp4 (bao gồm /stream/<uuid>/master.m3u8)
        var directUrl = extractDirectMediaUrl(text, origin);
        if (directUrl) {
            return buildStreamResult(directUrl, referer, false);
        }

        // 2. Nếu response là JSON (kể cả khi content-type là text/plain)
        if (text.charAt(0) === "{" || text.charAt(0) === "[") {
            var parsed = JSON.parse(text);
            var jsonUrl = pickUrlFromJson(Array.isArray(parsed) ? parsed[0] : parsed);
            if (jsonUrl) {
                var resolvedJsonUrl = resolveUrl(jsonUrl, origin);
                var needNext = resolvedJsonUrl.indexOf(".m3u8") === -1 &&
                               resolvedJsonUrl.indexOf(".mp4") === -1 &&
                               (resolvedJsonUrl.indexOf("/video/") !== -1 || resolvedJsonUrl.indexOf("embed") !== -1);
                return buildStreamResult(resolvedJsonUrl, referer, needNext);
            }
        }

        // 3. Nếu trong HTML/JS có tham số mu=... chứa URL master.m3u8 (như log JWPlayer)
        var muMatch = text.match(/[?&]mu=(https?%3A%2F%2F[^&"'\s]+)/i);
        if (muMatch && muMatch[1]) {
            return buildStreamResult(decodeURIComponent(muMatch[1]), referer, false);
        }

        // 4. Nếu có iframe lồng bên trong trang embed
        var subIframe = text.match(/<iframe[^>]+src="([^"]+)"/i);
        if (subIframe && subIframe[1]) {
            var nextEmbed = resolveUrl(subIframe[1].trim(), origin);
            if (nextEmbed !== sourceUrl) {
                return buildStreamResult(nextEmbed, referer, true);
            }
        }

        // 5. Fallback an toàn cho trang embed streamvsmov.com nếu stream được render bằng JS động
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
    while ((match = regex.exec(html)) !== null) {
        list.push({ slug: match[1], name: decodeHtml(match[2]) });
    }
    return JSON.stringify(list);
}

function parseCountriesResponse(html) {
    var list = [];
    var regex = /href="\/(quoc-gia\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var match;
    while ((match = regex.exec(html)) !== null) {
        list.push({ slug: match[1], name: decodeHtml(match[2]) });
    }
    return JSON.stringify(list);
}

function parseYearsResponse(html) {
    var list = [];
    var regex = /href="\/(nam\/[^"]+)"[^>]*>([^<]+)<\/a>/g;
    var match;
    while ((match = regex.exec(html)) !== null) {
        list.push({ slug: match[1], name: decodeHtml(match[2]) });
    }
    return JSON.stringify(list);
}

