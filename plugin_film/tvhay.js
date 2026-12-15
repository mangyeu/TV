// =============================================================================
// VAAPP Plugin - TVHAY (ES5 - Complete)
// =============================================================================

var TVHAY_BASE_URL = "https://tvhay.buzz";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "tvhay_plugin",
        "name": "TVHAY",
        "version": "1.2.0",
        "baseUrl": TVHAY_BASE_URL,
        "iconUrl": TVHAY_BASE_URL + "/favicon.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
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
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Hài Hước", slug: "hai-huoc" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Hoạt Hình", slug: "hoat-hinh" },
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Tâm Lý", slug: "tam-ly" },
        { name: "Viễn Tưởng", slug: "vien-tuong" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới nhất", slug: "phim-moi" },
            { name: "Phim bộ", slug: "phim-bo" },
            { name: "Phim lẻ", slug: "phim-le" },
            { name: "Short Drama", slug: "short-drama" }
        ],
        category: [
            { name: "Tất cả thể loại", slug: "" },
            { name: "Bí Ẩn", slug: "bi-an" },
            { name: "Chiến Tranh", slug: "chien-tranh" },
            { name: "Chính Kịch", slug: "chinh-kich" },
            { name: "Cổ Trang", slug: "co-trang" },
            { name: "Gia Đình", slug: "gia-dinh" },
            { name: "Hài Hước", slug: "hai-huoc" },
            { name: "Hành Động", slug: "hanh-dong" },
            { name: "Hình Sự", slug: "hinh-su" },
            { name: "Hoạt Hình", slug: "hoat-hinh" },
            { name: "Học Đường", slug: "hoc-duong" },
            { name: "Khoa Học", slug: "khoa-hoc" },
            { name: "Kinh Dị", slug: "kinh-di" },
            { name: "Kinh Điển", slug: "kinh-dien" },
            { name: "Lịch Sử", slug: "lich-su" },
            { name: "Miền Tây", slug: "mien-tay" },
            { name: "Phim 18+", slug: "phim-18" },
            { name: "Phim Ngắn", slug: "phim-ngan" },
            { name: "Phiêu Lưu", slug: "phieu-luu" },
            { name: "Thần Thoại", slug: "than-thoai" },
            { name: "Thể Thao", slug: "the-thao" },
            { name: "Trẻ Em", slug: "tre-em" },
            { name: "Tài Liệu", slug: "tai-lieu" },
            { name: "Tâm Lý", slug: "tam-ly" },
            { name: "Tình Cảm", slug: "tinh-cam" },
            { name: "Viễn Tưởng", slug: "vien-tuong" },
            { name: "Võ Thuật", slug: "vo-thuat" },
            { name: "Âm Nhạc", slug: "am-nhac" }
        ],
        country: [
            { name: "Tất cả quốc gia", slug: "" },
            { name: "Âu Mỹ", slug: "au-my" },
            { name: "Hàn Quốc", slug: "han-quoc" },
            { name: "Trung Quốc", slug: "trung-quoc" },
            { name: "Nhật Bản", slug: "nhat-ban" },
            { name: "Việt Nam", slug: "viet-nam" },
            { name: "Thái Lan", slug: "thai-lan" },
            { name: "Hồng Kông", slug: "hong-kong" },
            { name: "Đài Loan", slug: "dai-loan" },
            { name: "Anh", slug: "anh" },
            { name: "Pháp", slug: "phap" },
            { name: "Ấn Độ", slug: "an-do" },
            { name: "Canada", slug: "canada" },
            { name: "Úc", slug: "uc" },
            { name: "Đức", slug: "duc" },
            { name: "Nga", slug: "nga" },
            { name: "Tây Ban Nha", slug: "tay-ban-nha" },
            { name: "Indonesia", slug: "indonesia" },
            { name: "Philippines", slug: "philippines" },
            { name: "Quốc Gia Khác", slug: "quoc-gia-khac" }
        ],
        year: [
            { name: "Tất cả năm", slug: "" },
            { name: "2026", slug: "2026" },
            { name: "2025", slug: "2025" },
            { name: "2024", slug: "2024" },
            { name: "2023", slug: "2023" },
            { name: "2022", slug: "2022" },
            { name: "2021", slug: "2021" },
            { name: "2020", slug: "2020" },
            { name: "2019", slug: "2019" }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function _parseFilters(filtersJson) {
    try {
        return JSON.parse(filtersJson || "{}");
    } catch (e) {
        return {};
    }
}

function _appendPageParam(url, page) {
    var p = parseInt(page, 10) || 1;
    if (p <= 1) {
        return url;
    }
    return url + (url.indexOf("?") === -1 ? "?" : "&") + "page=" + p;
}

function getUrlList(slug, filtersJson) {
    var filters = _parseFilters(filtersJson);
    var page = filters.page || 1;
    var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "");

    var category = String(filters.category || "").replace(/^\/+|\/+$/g, "");
    var country = String(filters.country || "").replace(/^\/+|\/+$/g, "");
    var year = String(filters.year || "").replace(/^\/+|\/+$/g, "");
    var sort = String(filters.sort || "").replace(/^\/+|\/+$/g, "");

    var targetPath = "";

    if (year) {
        targetPath = "/nam/" + year;
    } else if (country) {
        targetPath = "/quoc-gia/" + country;
    } else if (category) {
        targetPath = "/the-loai/" + category;
    } else if (sort) {
        targetPath = "/" + sort;
    } else if (cleanSlug.indexOf("the-loai/") === 0 || cleanSlug.indexOf("quoc-gia/") === 0 || cleanSlug.indexOf("nam/") === 0) {
        targetPath = "/" + cleanSlug;
    } else if (cleanSlug === "phim-moi" || cleanSlug === "phim-bo" || cleanSlug === "phim-le" || cleanSlug === "short-drama") {
        targetPath = "/" + cleanSlug;
    } else if (cleanSlug) {
        targetPath = "/the-loai/" + cleanSlug;
    } else {
        targetPath = "/phim-moi";
    }

    return _appendPageParam(TVHAY_BASE_URL + targetPath, page);
}

function getUrlSearch(keyword, filtersJson) {
    var filters = _parseFilters(filtersJson);
    var page = filters.page || 1;
    var url = TVHAY_BASE_URL + "/?view=tim-kiem&keyword=" + encodeURIComponent(keyword || "");
    return _appendPageParam(url, page);
}

function getUrlDetail(slug) {
    var clean = String(slug || "").replace(/^\/+/, "");
    if (!clean) {
        return TVHAY_BASE_URL + "/";
    }
    if (clean.indexOf("http://") === 0 || clean.indexOf("https://") === 0) {
        return clean;
    }
    if (clean.indexOf("xem/") === 0 || clean.indexOf("phim/") === 0) {
        return TVHAY_BASE_URL + "/" + clean;
    }
    return TVHAY_BASE_URL + "/phim/" + clean;
}

function getUrlCategories() { return TVHAY_BASE_URL + "/"; }
function getUrlCountries() { return TVHAY_BASE_URL + "/"; }
function getUrlYears() { return TVHAY_BASE_URL + "/"; }

// =============================================================================
// HÀM HỖ TRỢ NỘI BỘ (ES5)
// =============================================================================

function _trim(str) {
    return String(str || "").replace(/^\s+|\s+$/g, "");
}

function _decodeHtml(str) {
    return _trim(str)
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
}

function _stripTags(html) {
    return _decodeHtml(String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " "));
}

function _normalizeUrl(rawUrl, baseUrl) {
    var url = _trim(rawUrl).replace(/\\\//g, "/");
    var base = _trim(baseUrl || TVHAY_BASE_URL).replace(/\/+$/, "");
    if (!url) {
        return "";
    }
    if (url.indexOf("http://") === 0 || url.indexOf("https://") === 0) {
        return url;
    }
    if (url.indexOf("//") === 0) {
        return "https:" + url;
    }
    if (url.charAt(0) === "/") {
        return base + url;
    }
    return base + "/" + url;
}

function _parsePagination(html) {
    var currentPage = 1;
    var totalPages = 1;

    var pagBlockMatch = String(html || "").match(/<div[^>]*class=["'][^"']*pagination[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    if (!pagBlockMatch) {
        return { currentPage: 1, totalPages: 1 };
    }

    var pagHtml = pagBlockMatch[1];

    var currMatch = pagHtml.match(/class=["'][^"']*current[^"']*["'][^>]*>\s*(\d+)\s*</i);
    if (currMatch && currMatch[1]) {
        currentPage = parseInt(currMatch[1], 10) || 1;
    }
    totalPages = currentPage;

    var pageParamRegex = /[?&]page=(\d+)/gi;
    var pMatch;
    while ((pMatch = pageParamRegex.exec(pagHtml)) !== null) {
        var pNum = parseInt(pMatch[1], 10);
        if (!isNaN(pNum) && pNum > totalPages) {
            totalPages = pNum;
        }
    }

    var textNumRegex = /<a[^>]*>\s*(\d+)\s*<\/a>/gi;
    var tMatch;
    while ((tMatch = textNumRegex.exec(pagHtml)) !== null) {
        var tNum = parseInt(tMatch[1], 10);
        if (!isNaN(tNum) && tNum > totalPages) {
            totalPages = tNum;
        }
    }

    return {
        currentPage: currentPage,
        totalPages: totalPages
    };
}

function _extractDirectStreamUrl(content) {
    var normalized = String(content || "").replace(/\\\//g, "/");
    var streamMatch = normalized.match(/https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?/i);
    if (streamMatch && streamMatch[0]) {
        return streamMatch[0];
    }
    var keyMatch = normalized.match(/["']?(?:file|url|src|hls|stream)["']?\s*[:=]\s*["'](https?:\/\/[^"'\s\\]+(?:\.(?:m3u8|mp4)|[^"'\s\\]*m3u8[^"'\s\\]*))["']/i);
    if (keyMatch && keyMatch[1]) {
        return keyMatch[1];
    }
    return "";
}

function _extractEmbedUrl(content, baseUrl) {
    var normalized = String(content || "").replace(/\\\//g, "/");
    var specificMatch = normalized.match(/<iframe[^>]+id=["']movie-iframe["'][^>]*src=["']([^"']+)["']/i);
    if (specificMatch && specificMatch[1]) {
        return _normalizeUrl(specificMatch[1], baseUrl);
    }
    var iframeMatch = normalized.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframeMatch && iframeMatch[1]) {
        return _normalizeUrl(iframeMatch[1], baseUrl);
    }
    var jsEmbedMatch = normalized.match(/https?:\/\/[^\s"'<>\\]*(?:embed|player)[^\s"'<>\\]*/i);
    if (jsEmbedMatch && jsEmbedMatch[0]) {
        return _normalizeUrl(jsEmbedMatch[0], baseUrl);
    }
    return "";
}

function _buildFallbackServers(html, fallbackSlugOrUrl) {
    var servers = [];
    var episodes = [];
    var seenUrls = {};

    // 1. Tìm biến JS chứa link phát (vd: linkHPro, linkSPro)
    var jsMatches = String(html || "").match(/(?:linkHPro|linkSPro|embedUrl|streamUrl)\s*=\s*["']([^"']+)["']/gi);
    if (jsMatches) {
        var i;
        for (i = 0; i < jsMatches.length; i++) {
            var valMatch = jsMatches[i].match(/=\s*["']([^"']+)["']/);
            if (valMatch && valMatch[1]) {
                var normJsUrl = _normalizeUrl(valMatch[1], TVHAY_BASE_URL);
                if (normJsUrl && !seenUrls[normJsUrl]) {
                    seenUrls[normJsUrl] = true;
                    episodes.push({
                        id: normJsUrl,
                        name: "Server " + (episodes.length + 1),
                        slug: "server-" + (episodes.length + 1)
                    });
                }
            }
        }
    }

    // 2. Tìm thẻ iframe / embed nếu chưa có
    if (episodes.length === 0) {
        var iframeSrc = _extractEmbedUrl(html, TVHAY_BASE_URL);
        if (iframeSrc) {
            episodes.push({
                id: iframeSrc,
                name: "FULL",
                slug: "full"
            });
        }
    }

    // 3. Nếu trang chi tiết chưa render player, tạo tập trỏ về chính trang/slug để App gọi parseDetailResponse()
    if (episodes.length === 0 && fallbackSlugOrUrl) {
        episodes.push({
            id: getUrlDetail(fallbackSlugOrUrl),
            name: "FULL",
            slug: "full"
        });
    }

    if (episodes.length > 0) {
        servers.push({
            name: "Mặc định",
            episodes: episodes
        });
    }

    return servers;
}

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var cardRegex = /<div[^>]*class=["'][^"']*movie-item[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
        var cardMatch;

        while ((cardMatch = cardRegex.exec(html)) !== null) {
            var block = cardMatch[1];
            var hrefMatch = block.match(/href=["'](?:https?:\/\/[^"']+)?\/(?:phim|xem)\/([^"'/?#]+)/i);
            var slug = hrefMatch ? hrefMatch[1] : "";
            if (!slug || seen[slug]) {
                continue;
            }
            seen[slug] = true;

            var imgMatch = block.match(/<img[^>]+src=["']([^"']+)["']/i);
            var titleMatch =
                block.match(/class=["'][^"']*movie-title[^"']*["'][^>]*>([\s\S]*?)<\//i) ||
                block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) ||
                block.match(/alt=["']([^"']+)["']/i);
            var statusMatch = block.match(/class=["'][^"']*movie-ep-status[^"']*["'][^>]*>([\s\S]*?)<\//i);

            items.push({
                id: slug,
                title: titleMatch ? _stripTags(titleMatch[1]) : slug,
                posterUrl: imgMatch ? _normalizeUrl(imgMatch[1], TVHAY_BASE_URL) : "",
                status: statusMatch ? _stripTags(statusMatch[1]) : ""
            });
        }

        if (items.length === 0) {
            var fallbackRegex = /<a[^>]*href=["'](?:https?:\/\/[^"']+)?\/phim\/([^"'/?#]+)["'][^>]*>[\s\S]*?<img[^>]*src=["']([^"']+)["'][\s\S]*?(?:<h3[^>]*>([^<]+)|alt=["']([^"']+))/gi;
            var fbMatch;
            while ((fbMatch = fallbackRegex.exec(html)) !== null) {
                if (!seen[fbMatch[1]]) {
                    seen[fbMatch[1]] = true;
                    items.push({
                        id: fbMatch[1],
                        title: _decodeHtml(fbMatch[3] || fbMatch[4] || fbMatch[1]),
                        posterUrl: _normalizeUrl(fbMatch[2], TVHAY_BASE_URL)
                    });
                }
            }
        }

        return JSON.stringify({
            items: items,
            pagination: _parsePagination(html)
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

function parseMovieDetail(html) {
    try {
        var safeHtml = String(html || "");
        var h1Match = safeHtml.match(/<h1[^>]*class=["'][^"']*movie-h1[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i) ||
                      safeHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var h2Match = safeHtml.match(/<h2[^>]*class=["'][^"']*movie-h2[^"']*["'][^>]*>([\s\S]*?)<\/h2>/i);
        var descMatch = safeHtml.match(/<div[^>]*class=["'][^"']*movie-desc[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
        var ogImgMatch = safeHtml.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var canonicalMatch = safeHtml.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);

        var title = h1Match ? _stripTags(h1Match[1]) : "Đang cập nhật";
        var subTitle = h2Match ? _stripTags(h2Match[1]) : "";
        var description = descMatch ? _stripTags(descMatch[1]) : "";
        var posterUrl = ogImgMatch ? _normalizeUrl(ogImgMatch[1], TVHAY_BASE_URL) : "";

        var year = 0;
        var yearMatch = subTitle.match(/\b(19\d{2}|20\d{2})\b/);
        if (yearMatch && yearMatch[1]) {
            year = parseInt(yearMatch[1], 10);
        }

        var idFromCanonical = "";
        if (canonicalMatch && canonicalMatch[1]) {
            var slugPart = canonicalMatch[1].match(/\/(?:xem|phim)\/([^/?#]+)/i);
            if (slugPart && slugPart[1]) {
                idFromCanonical = slugPart[1];
            }
        }

        var servers = [];
        var sourceRegex = /<div[^>]*class=["'][^"']*source-container[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
        var srcMatch;

        while ((srcMatch = sourceRegex.exec(safeHtml)) !== null) {
            var srcBlock = srcMatch[1];
            var srcTitleMatch = srcBlock.match(/<div[^>]*class=["'][^"']*source-title[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
            var serverName = srcTitleMatch ? _stripTags(srcTitleMatch[1]) : "Server";

            var episodes = [];
            var epRegex = /<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
            var epMatch;
            while ((epMatch = epRegex.exec(srcBlock)) !== null) {
                var epHref = _trim(epMatch[1]);
                var epName = _stripTags(epMatch[2]);
                if (epHref && epName) {
                    episodes.push({
                        id: _normalizeUrl(epHref, TVHAY_BASE_URL),
                        name: epName,
                        slug: epName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
                    });
                }
            }

            if (episodes.length > 0) {
                servers.push({
                    name: serverName,
                    episodes: episodes
                });
            }
        }

        // Luôn tạo fallback server/episode nếu HTML chưa có danh sách tập rõ ràng
        if (servers.length === 0) {
            servers = _buildFallbackServers(safeHtml, idFromCanonical);
        }

        return JSON.stringify({
            id: idFromCanonical || "slug-phim",
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description || subTitle,
            servers: servers,
            quality: "HD",
            year: year,
            rating: 0,
            status: servers.length > 0 ? "Full" : "Đang cập nhật",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    } catch (e) {
        return JSON.stringify({
            id: "slug-phim",
            title: "Lỗi phân tích chi tiết",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: [],
            quality: "HD",
            year: 0,
            rating: 0,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    }
}

function parseDetailResponse(html) {
    var directUrl = _extractDirectStreamUrl(html);
    if (directUrl) {
        var isHls = /\.m3u8(\?|$)/i.test(directUrl);
        return JSON.stringify({
            url: directUrl,
            headers: {
                "Referer": TVHAY_BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: false,
            mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
        });
    }

    var embedUrl = _extractEmbedUrl(html, TVHAY_BASE_URL);
    if (embedUrl) {
        return JSON.stringify({
            url: embedUrl,
            headers: {
                "Referer": TVHAY_BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: true
        });
    }

    return JSON.stringify({
        url: "",
        headers: {},
        subtitles: [],
        isEmbed: false
    });
}

function parseEmbedResponse(html, sourceUrl) {
    var refererUrl = sourceUrl || (TVHAY_BASE_URL + "/");
    var directUrl = _extractDirectStreamUrl(html);

    if (directUrl) {
        var isHls = /\.m3u8(\?|$)/i.test(directUrl);
        return JSON.stringify({
            url: directUrl,
            headers: {
                "Referer": refererUrl
            },
            subtitles: [],
            isEmbed: false,
            mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
        });
    }

    try {
        var trimmed = _trim(html);
        if (trimmed.charAt(0) === "{") {
            var data = JSON.parse(trimmed);
            var candidate = data.url || data.link || data.player || data.iframe || "";
            var nestedEmbed = _extractEmbedUrl(candidate, refererUrl) || _normalizeUrl(candidate, refererUrl);
            if (nestedEmbed) {
                return JSON.stringify({
                    url: nestedEmbed,
                    headers: {
                        "Referer": refererUrl
                    },
                    subtitles: [],
                    isEmbed: true
                });
            }
        }
    } catch (e) {
        // Bỏ qua nếu không phải JSON
    }

    var nextIframe = _extractEmbedUrl(html, refererUrl);
    if (nextIframe && nextIframe !== sourceUrl) {
        return JSON.stringify({
            url: nextIframe,
            headers: {
                "Referer": refererUrl
            },
            subtitles: [],
            isEmbed: true
        });
    }

    if (sourceUrl) {
        return JSON.stringify({
            url: sourceUrl,
            headers: {
                "Referer": TVHAY_BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: false
        });
    }

    return JSON.stringify({ url: "", isEmbed: false });
}

// =============================================================================
// PARSER BỘ LỌC ĐỘNG (Thể loại, Quốc gia, Năm)
// =============================================================================

function _parseTaxonomies(html, prefix) {
    var results = [];
    var seen = {};
    var regex = new RegExp("<a[^>]*href=[\"'](?:https?:\\/\\/[^\"']+)?\\/" + prefix + "\\/([^\"'/?#]+)[\"'][^>]*>([\\s\\S]*?)<\\/a>", "gi");
    var match;

    while ((match = regex.exec(html || "")) !== null) {
        var slug = _trim(match[1]);
        var name = _stripTags(match[2]);
        if (slug && name && !seen[slug]) {
            seen[slug] = true;
            results.push({ name: name, slug: slug });
        }
    }
    return JSON.stringify(results);
}

function parseCategoriesResponse(html) {
    return _parseTaxonomies(html, "the-loai");
}

function parseCountriesResponse(html) {
    return _parseTaxonomies(html, "quoc-gia");
}

function parseYearsResponse(html) {
    return _parseTaxonomies(html, "nam");
}
