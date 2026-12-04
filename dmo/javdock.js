// =============================================================================
// VAAPP Plugin - VLXXAI
// =============================================================================

var BASE_URL = "https://vlxxai.com";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "vlxxai_plugin",
        "name": "VLXXAI",
        "version": "1.0.1",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "exoplayer"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "moi-nhat", title: "Mới Nhất", type: "Horizontal", path: "" },
        { slug: "vietsub", title: "Vietsub", type: "Horizontal", path: "" },
        { slug: "khong-che", title: "Không Che", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Mới Nhất", slug: "moi-nhat" },
        { name: "Vietsub", slug: "vietsub" },
        { name: "Không Che", slug: "khong-che" },
        { name: "Vụng Trộm", slug: "vung-trom" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function normalizeUrl(url) {
    if (!url) return "";
    url = String(url).replace(/^\s+|\s+$/g, "");
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("http://") === 0 || url.indexOf("https://") === 0) return url;
    if (url.charAt(0) === "/") return BASE_URL + url;
    return BASE_URL + "/" + url;
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = filters.page || 1;
    if (page > 1) {
        return BASE_URL + "/" + slug + "?page=" + page;
    }
    return BASE_URL + "/" + slug;
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try {
        page = JSON.parse(filtersJson || "{}").page || 1;
    } catch (e) {
        page = 1;
    }
    var q = encodeURIComponent(keyword || "");
    if (page > 1) {
        return BASE_URL + "/?s=" + q + "&page=" + page;
    }
    return BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (slug.indexOf("http") === 0) return slug;
    if (slug.charAt(0) === "/") return BASE_URL + slug;
    return BASE_URL + "/" + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER (ES5)
// =============================================================================

function decodeHtmlEntities(str) {
    if (!str) return "";
    return String(str)
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/^\s+|\s+$/g, "");
}

function extractTotalPages(html, currentPage) {
    var maxPage = currentPage || 1;
    var pageRegex = /[?&]page=(\d+)|\/page\/(\d+)/g;
    var m;
    while ((m = pageRegex.exec(html)) !== null) {
        var p = parseInt(m[1] || m[2], 10);
        if (!isNaN(p) && p > maxPage) {
            maxPage = p;
        }
    }
    return maxPage;
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};

        // Khớp thẻ <a> chứa link video/bài viết, ảnh poster và tiêu đề
        var cardRegex = /<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        while ((match = cardRegex.exec(html)) !== null) {
            var rawHref = match[1];
            var innerHtml = match[2];

            if (!rawHref || rawHref === "#" || rawHref.indexOf("javascript:") === 0) continue;
            if (/\/(category|tag|page|tim-kiem|search)(\/|\?|$)/i.test(rawHref)) continue;

            var imgMatch = innerHtml.match(/<img[^>]+(?:data-src|data-lazy-src|src)=["']([^"']+)["'][^>]*>/i);
            var titleMatch = innerHtml.match(/(?:title|alt)=["']([^"']+)["']/i) ||
                             innerHtml.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);

            if (!imgMatch && !titleMatch) continue;

            var fullUrl = normalizeUrl(rawHref);
            var slug = fullUrl.replace(BASE_URL, "").replace(/^\/+|\/+$/g, "");
            if (!slug || seen[slug]) continue;
            seen[slug] = true;

            var posterUrl = imgMatch ? normalizeUrl(imgMatch[1]) : "";
            var rawTitle = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "") : slug;
            var title = decodeHtmlEntities(rawTitle);

            items.push({
                id: slug,
                title: title,
                posterUrl: posterUrl
            });
        }

        var currentPage = 1;
        var pageMatch = html.match(/(?:class=["'][^"']*current[^"']*["'][^>]*>|page[=\/])(\d+)/i);
        if (pageMatch) {
            var pNum = parseInt(pageMatch[1], 10);
            if (!isNaN(pNum) && pNum > 0) currentPage = pNum;
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: extractTotalPages(html, currentPage)
            }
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
        var h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
        var title = decodeHtmlEntities(
            (h1Match ? h1Match[1].replace(/<[^>]+>/g, "") : (ogTitleMatch ? ogTitleMatch[1] : "Video"))
        );

        var ogImgMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
        var posterUrl = ogImgMatch ? normalizeUrl(ogImgMatch[1]) : "";

        var descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        var description = descMatch ? decodeHtmlEntities(descMatch[1]) : "";

        // Tìm link stream trực tiếp (.m3u8 / .mp4) hoặc iframe/embed để truyền vào episode.id
        var directStream = html.match(/(https?:\/\/[^"'\s<>]+\.(?:m3u8|mp4)(?:\?[^"'\s<>]*)?)/i);
        var iframeMatch = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        var sourceMatch = html.match(/<source[^>]+src=["']([^"']+)["']/i);

        var episodeTarget = "";
        if (directStream) {
            episodeTarget = directStream[1];
        } else if (sourceMatch) {
            episodeTarget = normalizeUrl(sourceMatch[1]);
        } else if (iframeMatch) {
            episodeTarget = normalizeUrl(iframeMatch[1]);
        } else {
            episodeTarget = html;
        }

        return JSON.stringify({
            id: title,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "Server HD",
                    episodes: [
                        {
                            id: episodeTarget,
                            name: "Full",
                            slug: "full"
                        }
                    ]
                }
            ],
            quality: "HD",
            year: 2026,
            rating: 8.0,
            status: "Full",
            duration: "",
            casts: "",
            director: "",
            category: ""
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

function pickBestStreamUrl(text) {
    if (!text) return "";

    // Ưu tiên master.m3u8 hoặc 1080p / 720p nếu có nhiều lựa chọn
    var masterMatch = text.match(/(https?:\/\/[^"'\s<>\\]+master\.m3u8[^"'\s<>\\]*)/i);
    if (masterMatch) return masterMatch[1].replace(/\\\//g, "/");

    var hdMatch = text.match(/(https?:\/\/[^"'\s<>\\]+(?:1080|720)[^"'\s<>\\]*\.(?:m3u8|mp4)[^"'\s<>\\]*)/i);
    if (hdMatch) return hdMatch[1].replace(/\\\//g, "/");

    var anyStream = text.match(/(https?:\/\/[^"'\s<>\\]+\.(?:m3u8|mp4)[^"'\s<>\\]*)/i);
    if (anyStream) return anyStream[1].replace(/\\\//g, "/");

    return "";
}

function parseDetailResponse(html) {
    try {
        var unescaped = String(html).replace(/\\\//g, "/");
        var streamUrl = pickBestStreamUrl(unescaped);

        if (streamUrl) {
            var isHls = streamUrl.indexOf(".m3u8") !== -1;
            return JSON.stringify({
                url: streamUrl,
                headers: {
                    "Referer": BASE_URL + "/",
                    "Origin": BASE_URL
                },
                subtitles: [],
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
            });
        }

        // Nếu chưa có link trực tiếp, thử lấy iframe/embed để đi qua parseEmbedResponse
        var iframeMatch = unescaped.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            var embedUrl = normalizeUrl(iframeMatch[1]);
            return JSON.stringify({
                url: embedUrl,
                headers: {
                    "Referer": BASE_URL + "/"
                },
                subtitles: [],
                isEmbed: true
            });
        }

        return JSON.stringify({
            url: "",
            headers: {
                "Referer": BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: false
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var unescaped = String(html).replace(/\\\//g, "/");
        var streamUrl = pickBestStreamUrl(unescaped);

        if (streamUrl) {
            var isHls = streamUrl.indexOf(".m3u8") !== -1;
            return JSON.stringify({
                url: streamUrl,
                headers: {
                    "Referer": sourceUrl || (BASE_URL + "/")
                },
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
            });
        }

        var nextIframe = unescaped.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (nextIframe && nextIframe[1]) {
            return JSON.stringify({
                url: normalizeUrl(nextIframe[1]),
                headers: {
                    "Referer": sourceUrl || (BASE_URL + "/")
                },
                isEmbed: true
            });
        }

        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
