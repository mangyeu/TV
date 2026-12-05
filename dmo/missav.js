// =============================================================================
// VAAPP Plugin: MissAV (missav.media) — Đầy đủ Video + Nữ Diễn Viên
// =============================================================================

var BASE_URL = "https://missav.media";
var LANG_PREFIX = "/vi";
var SUPPORTED_LANGS_REGEX = /^\/(vi|cn|en|ja|ko|ms|th|de|fr|id|fil|pt)(\/|$)/i;

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "missav_media",
        "name": "MissAV",
        "version": "1.0.1",
        "baseUrl": BASE_URL,
        "iconUrl": "https://missav.media/img/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'new', title: 'Mới Cập Nhật', type: 'Horizontal', path: '' },
        { slug: 'release', title: 'Phát Hành Mới', type: 'Horizontal', path: '' },
        { slug: 'actresses', title: 'Nữ Diễn Viên', type: 'Horizontal', path: '' },
        { slug: 'uncensored-leak', title: 'Uncensored Leak', type: 'Horizontal', path: '' },
        { slug: 'monthly-hot', title: 'Xem Nhiều Tháng', type: 'Horizontal', path: '' },
        { slug: 'weekly-hot', title: 'Xem Nhiều Tuần', type: 'Horizontal', path: '' },
        { slug: 'today-hot', title: 'Xem Nhiều Hôm Nay', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Nữ Diễn Viên', slug: 'actresses' },
        { name: 'Mới Cập Nhật', slug: 'new' },
        { name: 'Phát Hành Mới', slug: 'release' },
        { name: 'Uncensored Leak', slug: 'uncensored-leak' },
        { name: 'Xem Nhiều Tuần', slug: 'weekly-hot' },
        { name: 'Xem Nhiều Tháng', slug: 'monthly-hot' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới cập nhật', slug: 'published_at' },
            { name: 'Ngày phát hành', slug: 'released_at' },
            { name: 'Diễn viên: Nhiều video', slug: 'videos' },
            { name: 'Diễn viên: Mới ra mắt', slug: 'debut' },
            { name: 'Lượt xem hôm nay', slug: 'today_views' },
            { name: 'Lượt xem tuần', slug: 'weekly_views' },
            { name: 'Lượt xem tháng', slug: 'monthly_views' },
            { name: 'Tổng lượt xem', slug: 'views' }
        ],
        category: [
            { name: 'Tất cả', slug: '' },
            { name: 'Nữ diễn viên', slug: 'actresses' },
            { name: 'Bảng xếp hạng diễn viên', slug: 'actresses/ranking' }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {}

    var page = parseInt(filters.page, 10) || 1;
    var sort = filters.sort || "";
    var targetSlug = filters.category || slug || "new";
    targetSlug = String(targetSlug).replace(/^\/+/, "").replace(SUPPORTED_LANGS_REGEX, "/").replace(/^\/+/, "");

    var url = BASE_URL + LANG_PREFIX + "/" + targetSlug;
    var params = [];

    if (sort) {
        params.push("sort=" + encodeURIComponent(sort));
    }

    // Hỗ trợ thêm các bộ lọc diễn viên nếu App truyền vào filtersJson
    var actressFilterKeys = ["height", "cup", "age", "debut"];
    for (var i = 0; i < actressFilterKeys.length; i++) {
        var k = actressFilterKeys[i];
        if (filters[k]) {
            params.push(k + "=" + encodeURIComponent(filters[k]));
        }
    }

    if (page > 1) {
        params.push("page=" + page);
    }

    if (params.length > 0) {
        url += "?" + params.join("&");
    }
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {}

    var page = parseInt(filters.page, 10) || 1;
    var url = BASE_URL + LANG_PREFIX + "/search/" + encodeURIComponent(String(keyword || "").trim());
    if (page > 1) {
        url += "?page=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf("http://") === 0 || slug.indexOf("https://") === 0) {
        return slug;
    }
    var clean = String(slug).replace(/^\/+/, "").replace(SUPPORTED_LANGS_REGEX, "/").replace(/^\/+/, "");
    return BASE_URL + LANG_PREFIX + "/" + clean;
}

function getUrlCategories() {
    return BASE_URL + LANG_PREFIX + "/actresses";
}

function getUrlCountries() {
    return BASE_URL + LANG_PREFIX + "/makers";
}

function getUrlYears() {
    return BASE_URL + LANG_PREFIX + "/actresses/ranking";
}

// =============================================================================
// HÀM HỖ TRỢ NỘI BỘ (Helpers)
// =============================================================================

function decodeHtmlEntities(str) {
    if (!str) return "";
    return str
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#x([0-9a-fA-F]+);/g, function(_, hex) {
            return String.fromCharCode(parseInt(hex, 16));
        })
        .replace(/&#(\d+);/g, function(_, dec) {
            return String.fromCharCode(parseInt(dec, 10));
        });
}

function stripTags(html) {
    if (!html) return "";
    return decodeHtmlEntities(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();
}

function extractSlugFromUrl(href) {
    if (!href) return "";
    var clean = href.split("?")[0].split("#")[0];
    clean = clean.replace(/^https?:\/\/[^\/]+/, "");
    clean = clean.replace(SUPPORTED_LANGS_REGEX, "/");
    clean = clean.replace(/^\/+|\/+$/g, "");
    return clean;
}

function safeDecodeURIComponent(str) {
    try {
        return decodeURIComponent(str);
    } catch (e) {
        return str;
    }
}

function extractPagination(html, itemCount) {
    var currentPage = 1;
    var totalPages = 1;

    var curInputMatch = html.match(/<input[^>]*name="page"[^>]*value="(\d+)"/i);
    var curAriaMatch = html.match(/aria-current="page"[^>]*>\s*(?:<[^>]+>\s*)*(\d+)/i);
    if (curAriaMatch) {
        currentPage = parseInt(curAriaMatch[1], 10) || 1;
    } else if (curInputMatch) {
        currentPage = parseInt(curInputMatch[1], 10) || 1;
    }

    var totalSlashMatch = html.match(/\/\s*(\d+)\s*<\/span>/i);
    var pageNums = [];
    if (totalSlashMatch) {
        pageNums.push(parseInt(totalSlashMatch[1], 10));
    }

    var pageRegex = /[?&]page=(\d+)/g;
    var pNumMatch;
    while ((pNumMatch = pageRegex.exec(html)) !== null) {
        pageNums.push(parseInt(pNumMatch[1], 10));
    }

    if (pageNums.length > 0) {
        totalPages = Math.max.apply(null, pageNums);
        if (currentPage > totalPages) totalPages = currentPage;
    } else if (itemCount > 0) {
        totalPages = currentPage + 1;
    }

    return {
        currentPage: currentPage,
        totalPages: totalPages
    };
}

/**
 * Parse danh sách nữ diễn viên từ HTML trang /vi/actresses
 */
function parseActressList(html) {
    var items = [];
    var seen = {};

    // Khớp từng <li> chứa link tới /actresses/<slug>
    var liRegex = /<li[^>]*>([\s\S]*?href="[^"]*\/actresses\/([^"?#\/]+)[^"]*"[\s\S]*?)<\/li>/gi;
    var match;

    while ((match = liRegex.exec(html)) !== null) {
        var liHtml = match[1];
        var rawActressSlug = match[2];
        if (!rawActressSlug || rawActressSlug.toLowerCase() === "ranking") continue;

        var id = "actresses/" + rawActressSlug;
        if (seen[id]) continue;

        var imgMatch = liHtml.match(/<img[^>]*(?:data-src|src)="([^"]+)"/i);
        var posterUrl = imgMatch ? decodeHtmlEntities(imgMatch[1]) : "";

        var h4Match = liHtml.match(/<h4[^>]*>([\s\S]*?)<\/h4>/i);
        var altMatch = liHtml.match(/<img[^>]*alt="([^"]*)"/i);
        var name = h4Match ? stripTags(h4Match[1]) : (altMatch ? decodeHtmlEntities(altMatch[1]).trim() : safeDecodeURIComponent(rawActressSlug));

        var debutMatch = liHtml.match(/(Ra mắt:\s*[^<\n]+)/i);
        var debutInfo = debutMatch ? stripTags(debutMatch[1]) : "";

        seen[id] = true;
        items.push({
            id: id,
            title: name,
            posterUrl: posterUrl,
            description: debutInfo,
            year: debutInfo,
            quality: "Actress"
        });
    }

    return items;
}

/**
 * Giải mã chuỗi JS đóng gói dạng eval(function(p,a,c,k,e,d)...)
 */
function unpackPacker(packedCode) {
    try {
        var match = packedCode.match(/eval\(function\(p,a,c,k,e,[rd]\)\{[\s\S]*?\}\('([\s\S]*?)',\s*(\d+),\s*(\d+),\s*'([\s\S]*?)'\.split\('\|'\)/);
        if (!match) return "";

        var p = match[1];
        var a = parseInt(match[2], 10);
        var c = parseInt(match[3], 10);
        var k = match[4].split("|");

        function baseN(num, radix) {
            var chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
            if (num < radix) return chars.charAt(num);
            return baseN(Math.floor(num / radix), radix) + chars.charAt(num % radix);
        }

        while (c--) {
            if (k[c]) {
                var token = baseN(c, a);
                var re = new RegExp("\\b" + token + "\\b", "g");
                p = p.replace(re, k[c]);
            }
        }
        return p;
    } catch (e) {
        return "";
    }
}

/**
 * Trích xuất link stream (.m3u8 / .mp4) từ HTML trang chi tiết video
 */
function extractStreamFromHtml(html) {
    if (!html) return { url: "", mimeType: "" };

    var directM3u8 = html.match(/https?:\/\/[^"'\s\\]+\.m3u8(?:\?[^"'\s\\]*)?/i);
    if (directM3u8) {
        return {
            url: directM3u8[0].replace(/\\\//g, "/"),
            mimeType: "application/x-mpegURL"
        };
    }

    var packerRegex = /eval\(function\(p,a,c,k,e,[rd]\)\{[\s\S]*?\.split\('\|'\)[^)]*\)\)/g;
    var pMatch;
    while ((pMatch = packerRegex.exec(html)) !== null) {
        var unpacked = unpackPacker(pMatch[0]);
        if (unpacked) {
            var m3u8InPack = unpacked.match(/https?:\/\/[^"'\s\\]+\.m3u8(?:\?[^"'\s\\]*)?/i);
            if (m3u8InPack) {
                return {
                    url: m3u8InPack[0].replace(/\\\//g, "/"),
                    mimeType: "application/x-mpegURL"
                };
            }

            var uuidMatch = unpacked.match(/uuid\s*=\s*['"]([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})['"]/i);
            if (uuidMatch) {
                return {
                    url: "https://surrit.com/" + uuidMatch[1] + "/playlist.m3u8",
                    mimeType: "application/x-mpegURL"
                };
            }

            var mp4InPack = unpacked.match(/https?:\/\/[^"'\s\\]+\.mp4(?:\?[^"'\s\\]*)?/i);
            if (mp4InPack) {
                return {
                    url: mp4InPack[0].replace(/\\\//g, "/"),
                    mimeType: "video/mp4"
                };
            }
        }
    }

    var rawUuid = html.match(/surrit\.com\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/playlist\.m3u8/i);
    if (rawUuid) {
        return {
            url: "https://surrit.com/" + rawUuid[1] + "/playlist.m3u8",
            mimeType: "application/x-mpegURL"
        };
    }

    return { url: "", mimeType: "" };
}

// =============================================================================
// NHÓM 3: PARSER (App fetch URL xong → ném HTML/JSON thô vào đây → bạn parse)
// =============================================================================

function parseListResponse(html) {
    try {
        // Nếu HTML là trang danh sách nữ diễn viên (/actresses)
        if (/\/actresses\/[^"'\s<>]+/i.test(html) && !/class="[^"]*thumbnail[^"]*"/i.test(html)) {
            var actressItems = parseActressList(html);
            return JSON.stringify({
                items: actressItems,
                pagination: extractPagination(html, actressItems.length)
            });
        }

        // Mặc định parse danh sách video (dùng cho trang chủ, mục video, tìm kiếm, và trang video của từng diễn viên)
        var items = [];
        var seen = {};

        var blockRegex = /<div[^>]*class="[^"]*thumbnail[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<div[^>]*class="[^"]*my-2[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
        var match;

        while ((match = blockRegex.exec(html)) !== null) {
            var thumbHtml = match[1];
            var metaHtml = match[2];

            var hrefMatch = thumbHtml.match(/<a[^>]*href="([^"]+)"/i);
            if (!hrefMatch) continue;

            var slug = extractSlugFromUrl(hrefMatch[1]);
            if (!slug || seen[slug] || slug.indexOf("/") !== -1) continue;

            var imgMatch = thumbHtml.match(/<img[^>]*data-src="([^"]+)"/i) ||
                           thumbHtml.match(/<img[^>]*src="([^"]+)"/i);
            var posterUrl = imgMatch ? decodeHtmlEntities(imgMatch[1]) : "";

            var titleMatch = metaHtml.match(/<a[^>]*>([\s\S]*?)<\/a>/i) ||
                             thumbHtml.match(/alt="([^"]+)"/i);
            var title = titleMatch ? stripTags(titleMatch[1]) : slug.toUpperCase();

            var durMatch = thumbHtml.match(/<span[^>]*class="[^"]*bottom-1[^"]*right-1[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
            var duration = durMatch ? stripTags(durMatch[1]) : "";

            seen[slug] = true;
            items.push({
                id: slug,
                title: title,
                posterUrl: posterUrl,
                duration: duration,
                quality: "HD"
            });
        }

        if (items.length === 0) {
            var fallbackRegex = /<a[^>]*href="(https?:\/\/missav\.media\/(?:[a-z]{2,3}\/)?([a-z0-9-]+)|\/(?:[a-z]{2,3}\/)?([a-z0-9-]+))"[^>]*>\s*<img[^>]*(?:data-src|src)="([^"]+)"[^>]*alt="([^"]*)"/gi;
            var fMatch;
            var ignoreSlugs = {
                "new": 1, "release": 1, "monthly-hot": 1, "weekly-hot": 1,
                "today-hot": 1, "uncensored-leak": 1, "chinese-subtitle": 1,
                "english-subtitle": 1, "actresses": 1, "genres": 1,
                "makers": 1, "search": 1, "login": 1, "vip": 1, "history": 1
            };
            while ((fMatch = fallbackRegex.exec(html)) !== null) {
                var fSlug = fMatch[2] || fMatch[3] || "";
                if (!fSlug || seen[fSlug] || ignoreSlugs[fSlug]) continue;
                seen[fSlug] = true;
                items.push({
                    id: fSlug,
                    title: decodeHtmlEntities(fMatch[5] || fSlug.toUpperCase()).trim(),
                    posterUrl: decodeHtmlEntities(fMatch[4]),
                    quality: "HD"
                });
            }
        }

        return JSON.stringify({
            items: items,
            pagination: extractPagination(html, items.length)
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
        var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
        var slug = canonicalMatch ? extractSlugFromUrl(canonicalMatch[1]) : "";

        var ogTitle = html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i);
        var h1Title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = ogTitle ? decodeHtmlEntities(ogTitle[1]) : (h1Title ? stripTags(h1Title[1]) : slug);
        title = title.replace(/\s*-\s*MissAV.*$/i, "").trim();

        var ogImage = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i);
        var posterUrl = ogImage ? decodeHtmlEntities(ogImage[1]) : "";

        var ogDesc = html.match(/<meta[^>]*property="og:description"[^>]*content="([^"]+)"/i);
        var description = ogDesc ? decodeHtmlEntities(ogDesc[1]).trim() : "";

        var year = new Date().getFullYear();
        var dateMatch = html.match(/(\d{4})-\d{2}-\d{2}/);
        if (dateMatch) {
            year = parseInt(dateMatch[1], 10);
        }

        var casts = [];
        var castRegex = /href="[^"]*\/actresses\/[^"]*"[^>]*>([^<]+)<\/a>/gi;
        var cMatch;
        while ((cMatch = castRegex.exec(html)) !== null) {
            var actor = stripTags(cMatch[1]);
            if (actor && casts.indexOf(actor) === -1) casts.push(actor);
        }

        var categories = [];
        var catRegex = /href="[^"]*\/genres\/[^"]*"[^>]*>([^<]+)<\/a>/gi;
        var gMatch;
        while ((gMatch = catRegex.exec(html)) !== null) {
            var cat = stripTags(gMatch[1]);
            if (cat && categories.indexOf(cat) === -1) categories.push(cat);
        }

        var makerMatch = html.match(/href="[^"]*\/makers\/[^"]*"[^>]*>([^<]+)<\/a>/i);
        var director = makerMatch ? stripTags(makerMatch[1]) : "";

        var streamInfo = extractStreamFromHtml(html);
        var episodeId = streamInfo.url ? streamInfo.url : slug;

        return JSON.stringify({
            id: slug || "video",
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "Server HLS",
                    episodes: [
                        {
                            id: episodeId,
                            name: "Full HD",
                            slug: slug || "full"
                        }
                    ]
                }
            ],
            quality: "HD",
            year: year,
            rating: 8.5,
            status: "Full",
            duration: "",
            casts: casts.join(", "),
            director: director,
            category: categories.join(", ")
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "",
            posterUrl: "",
            backdropUrl: "",
            description: "",
            servers: [],
            quality: "HD",
            year: 2026,
            rating: 0,
            status: "Full",
            duration: "",
            casts: "",
            director: "",
            category: ""
        });
    }
}

function parseDetailResponse(html) {
    try {
        var streamInfo = extractStreamFromHtml(html);
        var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
        var referer = canonicalMatch ? canonicalMatch[1] : (BASE_URL + LANG_PREFIX + "/");

        if (streamInfo.url) {
            return JSON.stringify({
                url: streamInfo.url,
                headers: {
                    "Referer": referer,
                    "Origin": BASE_URL
                },
                subtitles: [],
                isEmbed: false,
                mimeType: streamInfo.mimeType || "application/x-mpegURL"
            });
        }

        return JSON.stringify({
            url: referer,
            headers: {
                "Referer": BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: false
        });
    } catch (e) {
        return JSON.stringify({
            url: "",
            headers: {},
            subtitles: []
        });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    var streamInfo = extractStreamFromHtml(html);
    if (streamInfo.url) {
        return JSON.stringify({
            url: streamInfo.url,
            isEmbed: false,
            mimeType: streamInfo.mimeType || "application/x-mpegURL",
            headers: {
                "Referer": sourceUrl || BASE_URL,
                "Origin": BASE_URL
            }
        });
    }
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) {
    try {
        var items = parseActressList(html);
        return JSON.stringify(items.map(function(actress) {
            return {
                name: actress.title,
                slug: actress.id
            };
        }));
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
