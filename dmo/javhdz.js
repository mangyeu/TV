// =============================================================================
// VAAPP Plugin Complete: JAVHDZ (https://javhdz.today) - AdBlock & Stream Pro
// =============================================================================

var BASE_URL = "https://javhdz.today";

var DEFAULT_HEADERS = {
    "Referer": BASE_URL + "/",
    "Origin": BASE_URL,
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
};

// Danh sách từ khóa / domain quảng cáo, tracking, pop-under, banner phổ biến
var AD_PATTERNS = [
    /doubleclick\.net/i,
    /googlesyndication\.com/i,
    /googletagmanager\.com/i,
    /exoclick\.com/i,
    /juicyads\.com/i,
    /trafficjunky\.com/i,
    /popads\.net/i,
    /popcash\.net/i,
    /propellerads\.com/i,
    /adsterra\.com/i,
    /hilltopads\.net/i,
    /clickadu\.com/i,
    /tsyndicate\.com/i,
    /plugrush\.com/i,
    /adtng\.com/i,
    /realsrv\.com/i,
    /histats\.com/i,
    /shinystat\.com/i,
    /yandex\.ru\/metrika/i,
    /\/ads(\/|_|-|\.)/i,
    /\/banner/i,
    /popunder/i,
    /popup/i,
    /sponsor/i,
    /affiliates?/i,
    /redirect\?/i,
    /out\.php/i,
    /go\.php/i
];

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhdz_today",
        "name": "JAVHDZ",
        "version": "1.1.0",
        "baseUrl": BASE_URL,
        "iconUrl": "https://static-images.javhdz.today/apple-icon-180x180.png",
        "isEnabled": true,
        "isAdult": true,
        "adBlock": true,
        "blockAds": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "recent", title: "Jav Uploaded Today", type: "Horizontal", path: "" },
        { slug: "jav-sub", title: "Jav English Sub", type: "Horizontal", path: "" },
        { slug: "top-most-searched-jav-movies-on-the-internet", title: "Top Most Searched", type: "Horizontal", path: "" },
        { slug: "uncensored-jav", title: "Uncensored Leak", type: "Horizontal", path: "" },
        { slug: "reducing-mosaic", title: "Reducing Mosaic", type: "Horizontal", path: "" },
        { slug: "beautiful-girl", title: "Beautiful Girl", type: "Horizontal", path: "" },
        { slug: "big-tits", title: "Big Tits Jav", type: "Horizontal", path: "" },
        { slug: "creampie", title: "Creampie Jav", type: "Horizontal", path: "" },
        { slug: "debut-production", title: "Debut Production", type: "Horizontal", path: "" },
        { slug: "amateur", title: "Amateur Jav", type: "Horizontal", path: "" },
        { slug: "releaseday", title: "New Release Day", type: "Horizontal", path: "" },
        { slug: "popular/today", title: "Most View Today", type: "Horizontal", path: "" },
        { slug: "pornstar", title: "Idols AV (Danh sách diễn viên)", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "★ All Idols AV", slug: "pornstar" },
        { name: "Idol: Yua Mikami", slug: "pornstar/yua-mikami" },
        { name: "Idol: Eimi Fukada", slug: "pornstar/eimi-fukada" },
        { name: "Idol: Hatano Yui", slug: "pornstar/hatano-yui" },
        { name: "Idol: Matsumoto Ichika", slug: "pornstar/matsumoto-ichika" },
        { name: "Idol: Hasumi Kurea", slug: "pornstar/hasumi-kurea" },
        { name: "Idol: Shinoda Yuu", slug: "pornstar/shinoda-yuu" },
        { name: "Idol: Mitani Akari", slug: "pornstar/mitani-akari" },
        { name: "Idol: Kimijima Mio", slug: "pornstar/kimijima-mio" },
        { name: "Idol: Ai Uehara", slug: "pornstar/uehara-ai" },
        { name: "Idol: Hitomi Tanaka", slug: "pornstar/hitomi-tanaka" },
        { name: "Latest Updates", slug: "recent" },
        { name: "Release Date", slug: "releaseday" },
        { name: "Jav English Sub", slug: "jav-sub" },
        { name: "Chinese Subtitle", slug: "chinese-subtitle" },
        { name: "Uncensored", slug: "uncensored-jav" },
        { name: "Reducing Mosaic", slug: "reducing-mosaic" },
        { name: "Amateur", slug: "amateur" },
        { name: "Creampie", slug: "creampie" },
        { name: "Big Tits", slug: "big-tits" },
        { name: "Beautiful Girl", slug: "beautiful-girl" },
        { name: "Married Woman", slug: "married-woman" },
        { name: "Mature Woman", slug: "mature-woman" },
        { name: "Cuckold", slug: "cuckold" },
        { name: "Squirting", slug: "squirting" },
        { name: "Cosplay", slug: "cosplay" },
        { name: "Debut Production", slug: "debut-production" },
        { name: "Solowork", slug: "solowork" },
        { name: "FC2PPV", slug: "channel/fc2ppv" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới cập nhật (Recent)", value: "recent" },
            { name: "Xem nhiều nhất (Popular)", value: "popular" },
            { name: "Ngày phát hành (Release Date)", value: "releaseday" },
            { name: "Đánh giá cao (Rated)", value: "rated" },
            { name: "Xem nhiều hôm nay", value: "popular/today" },
            { name: "Xem nhiều tuần này", value: "popular/week" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = parseInt(filters.page, 10) || 1;
    var cleanSlug = (slug || filters.sort || "recent").replace(/^\/+|\/+$/g, "");

    if (page > 1) {
        return BASE_URL + "/" + cleanSlug + "/" + page + "/";
    }
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = parseInt(filters.page, 10) || 1;
    var query = encodeURIComponent((keyword || "").trim());

    if (page > 1) {
        return BASE_URL + "/search/video/" + page + "/?s=" + query;
    }
    return BASE_URL + "/search/video/?s=" + query;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (slug.indexOf("http") === 0) {
        return slug;
    }
    var cleanSlug = slug.replace(/^\/+|\/+$/g, "");
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlCategories() {
    return BASE_URL + "/categories/";
}

function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: CHẶN QUẢNG CÁO & HÀM HỖ TRỢ
// =============================================================================

function isAdUrl(url) {
    if (!url) return true;
    var u = url.trim();
    if (!u || u === "about:blank" || u.indexOf("javascript:") === 0) return true;

    for (var i = 0; i < AD_PATTERNS.length; i++) {
        if (AD_PATTERNS[i].test(u)) {
            return true;
        }
    }
    return false;
}

function isVideoStreamUrl(url) {
    if (!url || isAdUrl(url)) return false;
    return /\.(m3u8|mp4|webm|mkv)(\?.*)?$/i.test(url) ||
           /master\.m3u8|playlist\.m3u8|index\.m3u8/i.test(url);
}

/**
 * Loại bỏ các thẻ/khối quảng cáo, script popup/tracking khỏi HTML trước khi parse
 */
function stripAdsHtml(html) {
    if (!html) return "";
    var cleaned = html;

    // Gỡ script chứa popunder, ad, analytics
    cleaned = cleaned.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, function (fullMatch, body) {
        if (/popunder|window\.open|onclick\s*=|adserver|banner|histats|adsbygoogle|gtag\(|fbq\(/i.test(body)) {
            return "";
        }
        return fullMatch;
    });

    // Gỡ script có src thuộc domain quảng cáo
    cleaned = cleaned.replace(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/gi, function (fullMatch, src) {
        return isAdUrl(src) ? "" : fullMatch;
    });

    // Gỡ iframe quảng cáo
    cleaned = cleaned.replace(/<iframe\b[^>]*\b(?:src|data-src)=["']([^"']+)["'][^>]*>[\s\S]*?<\/iframe>/gi, function (fullMatch, src) {
        return isAdUrl(src) ? "" : fullMatch;
    });

    // Gỡ các khối div/ins/aside mang class/id quảng cáo hoặc banner nổi
    cleaned = cleaned.replace(/<(?:div|ins|aside|section)\b[^>]*(?:id|class)=["'][^"']*(?:\bads?\b|\badvert|\bbanner|\bpopunder|\bpopup|\bsponsor|\bpromo)[^"']*["'][^>]*>[\s\S]*?<\/(?:div|ins|aside|section)>/gi, "");

    return cleaned;
}

function cleanHtmlText(str) {
    if (!str) return "";
    return str
        .replace(/<[^>]*>/g, "")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\s+/g, " ")
        .trim();
}

function normalizeUrl(url) {
    if (!url) return "";
    url = url.trim().replace(/\\\//g, "/").replace(/\\u0026/g, "&");
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("/") === 0) return BASE_URL + url;
    return url;
}

function detectMimeType(url) {
    if (/\.m3u8(\?|$)/i.test(url)) return "application/x-mpegURL";
    if (/\.webm(\?|$)/i.test(url)) return "video/webm";
    return "video/mp4";
}

// =============================================================================
// NHÓM 4: BÓC TÁCH LUỒNG PHÁT VIDEO (STREAM & EMBED EXTRACTOR)
// =============================================================================

/**
 * Tìm URL player / embed sạch (bỏ qua iframe/link quảng cáo)
 */
function extractPlayerUrl(html) {
    var cleanHtml = stripAdsHtml(html);
    var wrapMatch = cleanHtml.match(/<(?:div|section)[^>]*(?:id|class)=["'][^"']*player[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|section)>/i);
    var scope = wrapMatch ? wrapMatch[1] : cleanHtml;

    var iframeRegex = /<iframe[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/gi;
    var iMatch;
    while ((iMatch = iframeRegex.exec(scope)) !== null) {
        var candidate = normalizeUrl(iMatch[1]);
        if (candidate && !isAdUrl(candidate)) {
            return candidate;
        }
    }

    var dataRegex = /<(?:a|button|li|div|source|video)[^>]+(?:data-embed|data-url|data-src|data-video)=["']([^"']+)["'][^>]*>/gi;
    var dMatch;
    while ((dMatch = dataRegex.exec(scope)) !== null) {
        var dCandidate = normalizeUrl(dMatch[1]);
        if (dCandidate && !isAdUrl(dCandidate)) {
            return dCandidate;
        }
    }

    // Tìm link embed hoặc link chứa token/stream trong script
    var embedScriptMatch = cleanHtml.match(/["'](https?:\/\/[^"']*(?:\/embed\/|\/e\/|player\.|stream)[^"']*)["']/i);
    if (embedScriptMatch && embedScriptMatch[1]) {
        var sCandidate = normalizeUrl(embedScriptMatch[1]);
        if (!isAdUrl(sCandidate)) {
            return sCandidate;
        }
    }

    return "";
}

/**
 * Tìm luồng phát trực tiếp (.m3u8 / .mp4) từ HTML hoặc JS config
 */
function extractDirectStream(html) {
    if (!html) return null;
    var unescaped = html
        .replace(/\\\//g, "/")
        .replace(/\\u0026/g, "&")
        .replace(/&amp;/g, "&");

    // 1. Ưu tiên tìm các biến cấu hình player phổ biến (file, src, url, hls, source)
    var propRegex = /(?:file|src|url|hls|video_url|stream_url)\s*[:=]\s*["']([^"']+\.(?:m3u8|mp4|webm)[^"']*)["']/gi;
    var pMatch;
    var candidates = [];

    while ((pMatch = propRegex.exec(unescaped)) !== null) {
        var u1 = normalizeUrl(pMatch[1]);
        if (isVideoStreamUrl(u1) && candidates.indexOf(u1) === -1) {
            candidates.push(u1);
        }
    }

    // 2. Quét toàn bộ URL .m3u8 và .mp4
    var streamRegex = /(https?:\/\/[^\s"'<>\\)]+\.(?:m3u8|mp4|webm)(?:[^\s"'<>\\)]*)?)/gi;
    var sMatch;
    while ((sMatch = streamRegex.exec(unescaped)) !== null) {
        var u2 = normalizeUrl(sMatch[1]);
        if (isVideoStreamUrl(u2) && candidates.indexOf(u2) === -1) {
            candidates.push(u2);
        }
    }

    if (candidates.length === 0) {
        return null;
    }

    // Ưu tiên HLS (.m3u8) hoặc link chứa chất lượng cao (1080 / 720 / hd / master)
    candidates.sort(function (a, b) {
        var scoreA = (/\.m3u8/i.test(a) ? 10 : 5) + (/1080|720|hd|master/i.test(a) ? 3 : 0);
        var scoreB = (/\.m3u8/i.test(b) ? 10 : 5) + (/1080|720|hd|master/i.test(b) ? 3 : 0);
        return scoreB - scoreA;
    });

    var bestUrl = candidates[0];
    return {
        url: bestUrl,
        mimeType: detectMimeType(bestUrl)
    };
}

// =============================================================================
// NHÓM 5: PARSER DANH SÁCH, CHI TIẾT & PHÁT VIDEO
// =============================================================================

function parseListResponse(html) {
    try {
        var cleanHtml = stripAdsHtml(html);
        var items = [];
        var seen = {};

        var isPornstarPage = (cleanHtml.indexOf('class="pornstar') !== -1 || cleanHtml.indexOf("/pornstar/") !== -1) &&
                             cleanHtml.indexOf("video-thumb") === -1;

        if (isPornstarPage) {
            var idolRegex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/pornstar\/([^"\/]+)\/?"[^>]*>([\s\S]*?)<\/a>/gi;
            var iMatch;
            while ((iMatch = idolRegex.exec(cleanHtml)) !== null) {
                var idolSlug = iMatch[1];
                var inner = iMatch[2];
                if (!idolSlug || seen[idolSlug]) continue;

                var imgMatch = inner.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i);
                var titleMatch = inner.match(/title=["']([^"']+)["']/i) ||
                                 inner.match(/<div[^>]*class=["'][^"']*title[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
                var name = titleMatch ? cleanHtmlText(titleMatch[1]) : cleanHtmlText(inner);

                if (name && imgMatch && !isAdUrl(imgMatch[1])) {
                    seen[idolSlug] = true;
                    items.push({
                        id: "pornstar/" + idolSlug,
                        title: "★ " + name,
                        posterUrl: normalizeUrl(imgMatch[1]),
                        quality: "IDOL"
                    });
                }
            }
        }

        if (items.length === 0) {
            var videoBlockRegex = /<div[^>]*class=["'][^"']*\bvideo\b[^"']*["'][^>]*>([\s\S]*?)(?=<div[^>]*class=["'][^"']*\bvideo\b[^"']*["']|<\/ul>|<div[^>]*class=["'][^"']*pagination)/gi;
            var blockMatch;

            while ((blockMatch = videoBlockRegex.exec(cleanHtml)) !== null) {
                var block = blockMatch[1];
                if (/sponsor|advertisement|banner-ad/i.test(block)) continue;

                var linkMatch = block.match(/<a[^>]*href="(?:https?:\/\/[^\/]+)?\/(\d+\/[^"\/]+)\/?"/i);
                if (!linkMatch) continue;

                var id = linkMatch[1];
                if (seen[id]) continue;
                seen[id] = true;

                var title = "";
                var tMatch = block.match(/<span[^>]*class=["'][^"']*video-title[^"']*["'][^>]*>([\s\S]*?)<\/span>/i) ||
                             block.match(/<a[^>]*title=["']([^"']+)["']/i) ||
                             block.match(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/i);
                if (tMatch) title = cleanHtmlText(tMatch[1]);

                var posterUrl = "";
                var imgMatch = block.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i);
                if (imgMatch && !isAdUrl(imgMatch[1])) {
                    posterUrl = normalizeUrl(imgMatch[1]);
                }

                var duration = "";
                var durMatch = block.match(/<div[^>]*class=["'][^"']*duration[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
                if (durMatch) duration = cleanHtmlText(durMatch[1]);

                var quality = (block.indexOf("hd-text-icon") !== -1 || block.indexOf(">HD<") !== -1) ? "HD" : "";

                if (title) {
                    items.push({
                        id: id,
                        title: title,
                        posterUrl: posterUrl,
                        duration: duration,
                        quality: quality
                    });
                }
            }
        }

        if (items.length === 0) {
            var fallbackRegex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/(\d+\/[^"\/]+)\/?"[^>]*title=["']([^"']+)["'][^>]*>[\s\S]*?<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/gi;
            var fMatch;
            while ((fMatch = fallbackRegex.exec(cleanHtml)) !== null) {
                if (!seen[fMatch[1]] && !isAdUrl(fMatch[3])) {
                    seen[fMatch[1]] = true;
                    items.push({
                        id: fMatch[1],
                        title: cleanHtmlText(fMatch[2]),
                        posterUrl: normalizeUrl(fMatch[3]),
                        quality: "HD"
                    });
                }
            }
        }

        var currentPage = 1;
        var totalPages = 1;
        var activePageMatch = cleanHtml.match(/<li[^>]*class=["'][^"']*active[^"']*["'][^>]*>\s*<a[^>]*>(\d+)<\/a>/i);
        if (activePageMatch) currentPage = parseInt(activePageMatch[1], 10);

        var pageNumRegex = /\/(\d+)\/["'][^>]*>\d+<\/a>/g;
        var pMatch;
        while ((pMatch = pageNumRegex.exec(cleanHtml)) !== null) {
            var pNum = parseInt(pMatch[1], 10);
            if (pNum > totalPages) totalPages = pNum;
        }
        if (totalPages < currentPage) totalPages = currentPage;

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages
            }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var cleanHtml = stripAdsHtml(html);

        var title = "";
        var titleMatch = cleanHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
                         cleanHtml.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
        if (titleMatch) title = cleanHtmlText(titleMatch[1]);

        var posterUrl = "";
        var posterMatch = cleanHtml.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
                          cleanHtml.match(/poster\s*[:=]\s*["']([^"']+)["']/i);
        if (posterMatch && !isAdUrl(posterMatch[1])) {
            posterUrl = normalizeUrl(posterMatch[1]);
        }

        var description = "";
        var descMatch = cleanHtml.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
        if (descMatch) description = cleanHtmlText(descMatch[1]);

        var casts = [];
        var castRegex = /href="(?:https?:\/\/[^\/]+)?\/pornstar\/[^"']+"[^>]*>([\s\S]*?)<\/a>/gi;
        var cMatch;
        while ((cMatch = castRegex.exec(cleanHtml)) !== null) {
            var castName = cleanHtmlText(cMatch[1]);
            if (castName && casts.indexOf(castName) === -1) {
                casts.push(castName);
            }
        }

        var categories = [];
        var catRegex = /href="(?:https?:\/\/[^\/]+)?\/(?:categories|tag)\/[^"']+"[^>]*>([\s\S]*?)<\/a>/gi;
        var catMatch;
        while ((catMatch = catRegex.exec(cleanHtml)) !== null) {
            var catName = cleanHtmlText(catMatch[1]);
            if (catName && categories.indexOf(catName) === -1) {
                categories.push(catName);
            }
        }

        var duration = "";
        var durMatch = cleanHtml.match(/Duration:\s*<[^>]*>([^<]+)</i) || cleanHtml.match(/(\d{2}:\d{2}:\d{2})/);
        if (durMatch) duration = cleanHtmlText(durMatch[1]);

        var episodes = [];
        var seenEp = {};

        // Ưu tiên luồng trực tiếp nếu có ngay trên trang chi tiết
        var direct = extractDirectStream(cleanHtml);
        if (direct && direct.url) {
            seenEp[direct.url] = true;
            episodes.push({
                id: direct.url,
                name: "Direct Stream (" + (direct.mimeType === "application/x-mpegURL" ? "HLS" : "MP4") + ")",
                slug: "direct-1"
            });
        }

        var primaryPlayer = extractPlayerUrl(cleanHtml);
        if (primaryPlayer && !seenEp[primaryPlayer]) {
            seenEp[primaryPlayer] = true;
            episodes.push({
                id: primaryPlayer,
                name: "Server Chính (Default)",
                slug: "server-1"
            });
        }

        var serverBtnRegex = /<(?:a|button|li)[^>]+(?:data-embed|data-url|data-src|data-video|href)=["'](https?:\/\/[^"']+|\/embed\/[^"']+)["'][^>]*>([\s\S]*?)<\/(?:a|button|li)>/gi;
        var sMatch;
        var svIndex = episodes.length + 1;
        while ((sMatch = serverBtnRegex.exec(cleanHtml)) !== null) {
            var svUrl = normalizeUrl(sMatch[1]);
            var svName = cleanHtmlText(sMatch[2]);
            if (svUrl && !isAdUrl(svUrl) && !seenEp[svUrl] &&
                (svUrl.indexOf("/embed/") !== -1 || svUrl.indexOf("player") !== -1 || isVideoStreamUrl(svUrl))) {
                seenEp[svUrl] = true;
                episodes.push({
                    id: svUrl,
                    name: svName || ("Server " + svIndex),
                    slug: "server-" + svIndex
                });
                svIndex++;
            }
        }

        if (episodes.length === 0) {
            var canonicalMatch = cleanHtml.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
            episodes.push({
                id: canonicalMatch ? canonicalMatch[1] : BASE_URL,
                name: "Full HD",
                slug: "full"
            });
        }

        return JSON.stringify({
            id: title,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "Danh sách Server",
                    episodes: episodes
                }
            ],
            quality: "HD",
            year: 2026,
            rating: 9.0,
            status: "Full",
            duration: duration,
            casts: casts.join(", "),
            director: "",
            category: categories.join(", ")
        });
    } catch (e) {
        return JSON.stringify({ title: "Lỗi tải dữ liệu", servers: [] });
    }
}

function parseDetailResponse(html) {
    try {
        var cleanHtml = stripAdsHtml(html);

        var direct = extractDirectStream(cleanHtml);
        if (direct && direct.url) {
            return JSON.stringify({
                url: direct.url,
                isEmbed: false,
                mimeType: direct.mimeType,
                headers: DEFAULT_HEADERS
            });
        }

        var embedUrl = extractPlayerUrl(cleanHtml);
        if (embedUrl) {
            return JSON.stringify({
                url: embedUrl,
                isEmbed: true,
                headers: DEFAULT_HEADERS
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var cleanHtml = stripAdsHtml(html);
        var ref = (sourceUrl && !isAdUrl(sourceUrl)) ? sourceUrl : (BASE_URL + "/");
        var headers = {
            "Referer": ref,
            "Origin": BASE_URL,
            "User-Agent": DEFAULT_HEADERS["User-Agent"]
        };

        var direct = extractDirectStream(cleanHtml);
        if (direct && direct.url) {
            return JSON.stringify({
                url: direct.url,
                isEmbed: false,
                mimeType: direct.mimeType,
                headers: headers
            });
        }

        var nestedIframeRegex = /<iframe[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/gi;
        var nMatch;
        while ((nMatch = nestedIframeRegex.exec(cleanHtml)) !== null) {
            var nestedUrl = normalizeUrl(nMatch[1]);
            if (nestedUrl && !isAdUrl(nestedUrl)) {
                return JSON.stringify({
                    url: nestedUrl,
                    isEmbed: !isVideoStreamUrl(nestedUrl),
                    mimeType: isVideoStreamUrl(nestedUrl) ? detectMimeType(nestedUrl) : undefined,
                    headers: headers
                });
            }
        }

        if (sourceUrl && !isAdUrl(sourceUrl)) {
            return JSON.stringify({
                url: sourceUrl,
                isEmbed: !isVideoStreamUrl(sourceUrl),
                mimeType: isVideoStreamUrl(sourceUrl) ? detectMimeType(sourceUrl) : undefined,
                headers: headers
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

function parseCategoriesResponse(html) {
    try {
        var cleanHtml = stripAdsHtml(html);
        var list = [];
        var seen = {};
        var regex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/([a-z0-9-]+)\/"[^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        var ignore = ["recent", "popular", "releaseday", "rated", "categories", "pornstar", "channels", "calendar", "news", "photo"];

        while ((match = regex.exec(cleanHtml)) !== null) {
            var slug = match[1];
            var name = cleanHtmlText(match[2]);
            if (slug && name && name.length < 40 && !seen[slug] && ignore.indexOf(slug) === -1) {
                seen[slug] = true;
                list.push({ name: name, slug: slug });
            }
        }
        return JSON.stringify(list);
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
