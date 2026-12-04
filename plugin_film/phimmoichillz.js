// =============================================================================
// VAAPP Plugin - TVHAY (tvhay.buzz)
// Đầy đủ: Danh mục, Poster, Tìm kiếm, Danh sách tập & Bóc link HLS (.m3u8)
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
        "version": "1.0.2",
        "baseUrl": BASE_URL,
        "iconUrl": "https://tvhay.buzz/favicon.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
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
    var cleanSlug = slug.replace(/^\/+/, "");
    return BASE_URL + "/" + cleanSlug + (page > 1 ? "?page=" + page : "");
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    return BASE_URL + "/index.php?view=ajax-search&keyword=" + encodeURIComponent(keyword) + "&page=" + page;
}

function getUrlDetail(slug) {
    var clean = String(slug || "").trim();
    if (clean.indexOf("http") === 0) return clean;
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
// NHÓM 3: PARSER
// =============================================================================

function decodeHtml(str) {
    if (!str) return "";
    return str
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&#39;/g, "'")
        .trim();
}

function getOriginFromUrl(url) {
    var m = String(url || "").match(/^(https?:\/\/[^\/]+)/i);
    return m ? m[1] : "https://v15.streamvsmov.com";
}

function parseListResponse(html) {
    try {
        var items = [];
        var blocks = html.split('<div class="movie-item">');

        for (var i = 1; i < blocks.length; i++) {
            var block = blocks[i];

            var linkMatch = block.match(/href="\/phim\/([^"]+)"/);
            if (!linkMatch) continue;
            var id = linkMatch[1].trim();

            var imgMatch = block.match(/<img[^>]+src="([^"]+)"/);
            var posterUrl = imgMatch ? imgMatch[1].trim() : "";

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
        var trimmed = responseStr.trim();
        if (trimmed.charAt(0) === "[") {
            var jsonData = JSON.parse(trimmed);
            var items = jsonData.map(function(movie) {
                return {
                    id: movie.slug,
                    title: decodeHtml(movie.name),
                    posterUrl: movie.thumb || "",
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
        var titleMatch = html.match(/<title>([^<]+)<\/title>/);
        var title = titleMatch ? decodeHtml(titleMatch[1].split("-")[0]) : "";

        var servers = [];
        var sourceBlocks = html.split('<div class="source-container">');

        for (var i = 1; i < sourceBlocks.length; i++) {
            var sBlock = sourceBlocks[i];

            var sTitleMatch = sBlock.match(/<div class="source-title">[\s\S]*?<\/i>\s*([^<]+)<\/div>/);
            var serverName = sTitleMatch ? decodeHtml(sTitleMatch[1]) : ("Server #" + i);

            var episodes = [];
            var epRegex = /<a[^>]*href="([^"]*\/xem\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
            var epMatch;
            var idx = 1;

            while ((epMatch = epRegex.exec(sBlock)) !== null) {
                var epHref = epMatch[1].trim().replace(/^\/+/, "");
                var epLabel = decodeHtml(epMatch[2].replace(/<[^>]+>/g, ""));
                var epName = epLabel ? ("Tập " + epLabel) : ("Tập " + idx);

                episodes.push({
                    id: epHref,
                    name: epName,
                    slug: epHref
                });
                idx++;
            }

            if (episodes.length > 0) {
                servers.push({
                    name: serverName,
                    episodes: episodes
                });
            }
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: "",
            backdropUrl: "",
            description: "",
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
 * Bước 1: Lấy URL iframe từ trang xem phim (/xem/...)
 */
function parseDetailResponse(html) {
    try {
        var iframeMatch =
            html.match(/<iframe[^>]*id="movie-iframe"[^>]*src="([^"]+)"/i) ||
            html.match(/<iframe[^>]*src="([^"]+)"[^>]*id="movie-iframe"/i) ||
            html.match(/<div class="player-frame">[\s\S]*?<iframe[^>]*src="([^"]+)"/i);

        var embedUrl = iframeMatch ? decodeHtml(iframeMatch[1].trim()) : "";
        if (!embedUrl) {
            return JSON.stringify({
                url: "",
                headers: { "Referer": BASE_URL + "/", "User-Agent": DEFAULT_UA },
                subtitles: []
            });
        }

        // Báo App fetch tiếp trang embed streamvsmov.com để lấy link master.m3u8
        var isVsmov = embedUrl.indexOf("streamvsmov.com") !== -1;

        return JSON.stringify({
            url: embedUrl,
            isEmbed: isVsmov,
            headers: {
                "Referer": BASE_URL + "/",
                "Origin": BASE_URL,
                "User-Agent": DEFAULT_UA
            },
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            headers: { "Referer": BASE_URL + "/", "User-Agent": DEFAULT_UA },
            subtitles: []
        });
    }
}

/**
 * Bước 2: Bóc link HLS (/stream/<uuid>/master.m3u8) từ trang embed streamvsmov.com
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        var text = String(html || "").trim();
        var embedOrigin = getOriginFromUrl(sourceUrl);
        var streamHeaders = {
            "Referer": embedOrigin + "/",
            "Origin": embedOrigin,
            "User-Agent": DEFAULT_UA
        };

        if (!text) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        // 1. Tìm trực tiếp đường dẫn /stream/<uuid>/master.m3u8 hoặc bất kỳ URL .m3u8 nào
        var m3u8Match =
            text.match(/(https?:\/\/[^"'\\\s<>]+\/stream\/[a-zA-Z0-9-]+\/master\.m3u8(?:\?[^"'\\\s<>]*)?)/i) ||
            text.match(/(https?:\/\/[^"'\\\s<>]+\.m3u8(?:\?[^"'\\\s<>]*)?)/i);

        if (m3u8Match) {
            var hlsUrl = m3u8Match[1].replace(/\\\//g, "/");
            return JSON.stringify({
                url: hlsUrl,
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: streamHeaders
            });
        }

        // 2. Trường hợp đường dẫn tương đối "/stream/<uuid>/master.m3u8" trong script của player
        var relStreamMatch = text.match(/["'](\/stream\/[a-zA-Z0-9-]+\/master\.m3u8(?:\?[^"']*)?)["']/i);
        if (relStreamMatch) {
            return JSON.stringify({
                url: embedOrigin + relStreamMatch[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: streamHeaders
            });
        }

        // 3. Nếu trả về JSON có chứa URL stream
        if (text.charAt(0) === "{") {
            var data = JSON.parse(text);
            var candidate = data.url || data.file || data.link || data.stream || "";
            if (candidate) {
                return JSON.stringify({
                    url: String(candidate).trim(),
                    isEmbed: false,
                    mimeType: String(candidate).indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "",
                    headers: streamHeaders
                });
            }
        }

        // 4. Fallback: nếu không bóc được m3u8 từ HTML, trả lại chính link embed để WebView player phát
        if (sourceUrl && sourceUrl.indexOf("streamvsmov.com/video/") !== -1) {
            return JSON.stringify({
                url: sourceUrl,
                isEmbed: false,
                headers: {
                    "Referer": BASE_URL + "/",
                    "User-Agent": DEFAULT_UA
                }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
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
