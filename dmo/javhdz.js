// =============================================================================
// VAAPP Plugin Complete: JAVHDZ (https://javhdz.today) - Fixed Menu & AdBlock
// =============================================================================

var BASE_URL = "https://javhdz.today";

var AD_PATTERNS = [
    /doubleclick\.net/i,
    /googlesyndication\.com/i,
    /googletagmanager\.com/i,
    /exoclick\.com/i,
    /juicyads\.com/i,
    /trafficjunky\./i,
    /adsterra/i,
    /propellerads/i,
    /popads/i,
    /popcash/i,
    /hilltopads/i,
    /clickadu/i,
    /plugrush/i,
    /tsyndicate/i,
    /ero-advertising/i,
    /stripchat/i,
    /chaturbate/i,
    /bongacams/i,
    /livejasmin/i,
    /cam4\./i,
    /myfreecams/i,
    /1xbet|bet365|fun88|w88|fb88|kubet|go88|sunwin|b29|789bet|hi88|new88|shbet/i,
    /(?:^|\/)(?:ads?|adserver|banner|sponsor|promo|out|go|click|redirect|aff)(?:\/|$|\?)/i
];

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhdz_today",
        "name": "JAVHDZ",
        "version": "1.0.4",
        "baseUrl": BASE_URL,
        "iconUrl": "https://static-images.javhdz.today/apple-icon-180x180.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'recent', title: 'Jav Uploaded Today', type: 'Horizontal', path: '' },
        { slug: 'jav-sub', title: 'Jav English Sub', type: 'Horizontal', path: '' },
        { slug: 'top-most-searched-jav-movies-on-the-internet', title: 'Top Most Searched', type: 'Horizontal', path: '' },
        { slug: 'uncensored-jav', title: 'Uncensored Leak', type: 'Horizontal', path: '' },
        { slug: 'reducing-mosaic', title: 'Reducing Mosaic', type: 'Horizontal', path: '' },
        { slug: 'beautiful-girl', title: 'Beautiful Girl', type: 'Horizontal', path: '' },
        { slug: 'big-tits', title: 'Big Tits Jav', type: 'Horizontal', path: '' },
        { slug: 'creampie', title: 'Creampie Jav', type: 'Horizontal', path: '' },
        { slug: 'debut-production', title: 'Debut Production', type: 'Horizontal', path: '' },
        { slug: 'amateur', title: 'Amateur Jav', type: 'Horizontal', path: '' },
        { slug: 'releaseday', title: 'New Release Day', type: 'Horizontal', path: '' },
        { slug: 'popular/today', title: 'Most View Today', type: 'Horizontal', path: '' },
        { slug: 'pornstar', title: 'Idols AV (Danh sách diễn viên)', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: '★ All Idols AV', slug: 'pornstar' },
        { name: 'Idol: Yua Mikami', slug: 'pornstar/yua-mikami' },
        { name: 'Idol: Eimi Fukada', slug: 'pornstar/eimi-fukada' },
        { name: 'Idol: Hatano Yui', slug: 'pornstar/hatano-yui' },
        { name: 'Idol: Matsumoto Ichika', slug: 'pornstar/matsumoto-ichika' },
        { name: 'Idol: Hasumi Kurea', slug: 'pornstar/hasumi-kurea' },
        { name: 'Idol: Shinoda Yuu', slug: 'pornstar/shinoda-yuu' },
        { name: 'Idol: Mitani Akari', slug: 'pornstar/mitani-akari' },
        { name: 'Idol: Kimijima Mio', slug: 'pornstar/kimijima-mio' },
        { name: 'Idol: Ai Uehara', slug: 'pornstar/uehara-ai' },
        { name: 'Idol: Hitomi Tanaka', slug: 'pornstar/hitomi-tanaka' },

        { name: 'Latest Updates', slug: 'recent' },
        { name: 'Release Date', slug: 'releaseday' },
        { name: 'Jav English Sub', slug: 'jav-sub' },
        { name: 'Chinese Subtitle', slug: 'chinese-subtitle' },
        { name: 'Uncensored', slug: 'uncensored-jav' },
        { name: 'Reducing Mosaic', slug: 'reducing-mosaic' },
        { name: 'Amateur', slug: 'amateur' },
        { name: 'Creampie', slug: 'creampie' },
        { name: 'Big Tits', slug: 'big-tits' },
        { name: 'Beautiful Girl', slug: 'beautiful-girl' },
        { name: 'Married Woman', slug: 'married-woman' },
        { name: 'Mature Woman', slug: 'mature-woman' },
        { name: 'Cuckold', slug: 'cuckold' },
        { name: 'Squirting', slug: 'squirting' },
        { name: 'Cosplay', slug: 'cosplay' },
        { name: 'Debut Production', slug: 'debut-production' },
        { name: 'Solowork', slug: 'solowork' },
        { name: 'FC2PPV', slug: 'channel/fc2ppv' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới cập nhật (Recent)', value: 'recent' },
            { name: 'Xem nhiều nhất (Popular)', value: 'popular' },
            { name: 'Ngày phát hành (Release Date)', value: 'releaseday' },
            { name: 'Đánh giá cao (Rated)', value: 'rated' },
            { name: 'Xem nhiều hôm nay', value: 'popular/today' },
            { name: 'Xem nhiều tuần này', value: 'popular/week' }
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
    var targetSlug = (filters.sort && !slug) ? filters.sort : (slug || "recent");
    var cleanSlug = String(targetSlug).replace(/^\/+|\/+$/g, "");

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
        return isAdContent(slug) ? BASE_URL : slug;
    }
    var cleanSlug = String(slug).replace(/^\/+|\/+$/g, "");
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlCategories() {
    return BASE_URL + "/categories/";
}

function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: HÀM HỖ TRỢ, LỌC QUẢNG CÁO & PARSER
// =============================================================================

function isAdContent(str) {
    if (!str) return false;
    var s = String(str);
    for (var i = 0; i < AD_PATTERNS.length; i++) {
        if (AD_PATTERNS[i].test(s)) {
            return true;
        }
    }
    return false;
}

function cleanHtmlText(str) {
    if (!str) return "";
    return str
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]*>/g, " ")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&nbsp;/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function normalizeUrl(url) {
    if (!url) return "";
    url = String(url).trim().replace(/\\\//g, "/");
    if (!url || url.indexOf("javascript:") === 0 || url.indexOf("data:") === 0 || url === "#") {
        return "";
    }
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("/") === 0) return BASE_URL + url;
    return url;
}

function isLikelyPlayerUrl(url) {
    if (!url || isAdContent(url)) return false;
    return /\/embed\/|player|\.m3u8|\.mp4|stream|vidoza|dood|streamtape|voe|filemoon|luluvdo|javhdz/i.test(url);
}

function extractPlayerUrl(html) {
    var wrapMatch = html.match(/<(?:div|section)[^>]*(?:id|class)="[^"]*(?:player|video-frame|embed-responsive)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|section)>/i);
    var scope = wrapMatch ? wrapMatch[1] : html;

    var iframeRegex = /<iframe[^>]+(?:src|data-src)="([^"]+)"[^>]*>/gi;
    var ifMatch;
    var fallbackIframe = "";
    while ((ifMatch = iframeRegex.exec(scope)) !== null) {
        var candidate = normalizeUrl(ifMatch[1]);
        if (!candidate || isAdContent(candidate)) continue;
        if (isLikelyPlayerUrl(candidate)) {
            return candidate;
        }
        if (!fallbackIframe) {
            fallbackIframe = candidate;
        }
    }

    var dataRegex = /<(?:a|button|li|div|source)[^>]+(?:data-embed|data-url|data-src|src)="([^"]+)"[^>]*>/gi;
    var dMatch;
    while ((dMatch = dataRegex.exec(scope)) !== null) {
        var dUrl = normalizeUrl(dMatch[1]);
        if (!dUrl || isAdContent(dUrl)) continue;
        if (isLikelyPlayerUrl(dUrl)) {
            return dUrl;
        }
    }

    return fallbackIframe;
}

function extractDirectStream(html) {
    var unescaped = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");

    var hlsRegex = /(https?:\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\]*)/gi;
    var hMatch;
    while ((hMatch = hlsRegex.exec(unescaped)) !== null) {
        if (!isAdContent(hMatch[1])) {
            return {
                url: hMatch[1],
                mimeType: "application/x-mpegURL"
            };
        }
    }

    var mp4Regex = /(https?:\/\/[^\s"'<>\\]+\.mp4[^\s"'<>\\]*)/gi;
    var mMatch;
    while ((mMatch = mp4Regex.exec(unescaped)) !== null) {
        if (!isAdContent(mMatch[1])) {
            return {
                url: mMatch[1],
                mimeType: "video/mp4"
            };
        }
    }

    return null;
}

/**
 * Parse danh sách Video HOẶC danh sách Idol AV (/pornstar/)
 */
function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};

        var hasVideoLinks = /href="(?:https?:\/\/[^\/]+)?\/\d+\/[^"\/]+\/?"/i.test(html);
        var isPornstarPage = !hasVideoLinks &&
            (/class="[^"]*pornstar/i.test(html) || /\/pornstar\/[^"\/]+\/"/i.test(html));

        if (isPornstarPage) {
            var idolRegex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/pornstar\/([^"\/?#]+)\/?"[^>]*>([\s\S]*?)<\/a>/gi;
            var iMatch;
            while ((iMatch = idolRegex.exec(html)) !== null) {
                var idolSlug = iMatch[1];
                var inner = iMatch[2];
                if (!idolSlug || seen[idolSlug] || isAdContent(idolSlug) || isAdContent(inner)) continue;

                var imgMatch = inner.match(/<img[^>]+(?:data-src|data-original|src)="([^"]+)"/i);
                var titleMatch = inner.match(/title="([^"]+)"/i) ||
                    inner.match(/<div[^>]*class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                var name = titleMatch ? cleanHtmlText(titleMatch[1]) : cleanHtmlText(inner);

                if (name && !isAdContent(name)) {
                    seen[idolSlug] = true;
                    items.push({
                        id: "pornstar/" + idolSlug,
                        title: "★ " + name,
                        posterUrl: imgMatch ? normalizeUrl(imgMatch[1]) : "",
                        quality: "IDOL"
                    });
                }
            }
        }

        if (items.length === 0) {
            var videoBlockRegex = /<div[^>]*class="[^"]*\b(?:video|thumb-block|item-video)\b[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*\b(?:video|thumb-block|item-video)\b[^"]*"|<\/ul>|<div[^>]*class="[^"]*pagination)/gi;
            var blockMatch;

            while ((blockMatch = videoBlockRegex.exec(html)) !== null) {
                var block = blockMatch[1];
                if (isAdContent(block)) continue;

                var linkMatch = block.match(/<a[^>]*href="(?:https?:\/\/[^\/]+)?\/(\d+\/[^"\/?#]+)\/?"/i);
                if (!linkMatch) continue;

                var id = linkMatch[1];
                if (seen[id] || isAdContent(id)) continue;

                var title = "";
                var tMatch = block.match(/<span[^>]*class="[^"]*video-title[^"]*"[^>]*>([\s\S]*?)<\/span>/i) ||
                    block.match(/<a[^>]*title="([^"]+)"/i) ||
                    block.match(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/i);
                if (tMatch) title = cleanHtmlText(tMatch[1]);

                if (!title || isAdContent(title)) continue;

                var posterUrl = "";
                var imgMatch = block.match(/<img[^>]+(?:data-src|data-original|src)="([^"]+)"/i);
                if (imgMatch && !isAdContent(imgMatch[1])) {
                    posterUrl = normalizeUrl(imgMatch[1]);
                }

                var duration = "";
                var durMatch = block.match(/<div[^>]*class="[^"]*duration[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                if (durMatch) duration = cleanHtmlText(durMatch[1]);

                var quality = (block.indexOf("hd-text-icon") !== -1 || block.indexOf(">HD<") !== -1) ? "HD" : "";

                seen[id] = true;
                items.push({
                    id: id,
                    title: title,
                    posterUrl: posterUrl,
                    duration: duration,
                    quality: quality
                });
            }
        }

        if (items.length === 0) {
            var fallbackRegex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/(\d+\/[^"\/?#]+)\/?"[^>]*title="([^"]+)"[^>]*>[\s\S]*?<img[^>]+(?:data-src|data-original|src)="([^"]+)"/gi;
            var fMatch;
            while ((fMatch = fallbackRegex.exec(html)) !== null) {
                var fId = fMatch[1];
                var fTitle = cleanHtmlText(fMatch[2]);
                var fImg = normalizeUrl(fMatch[3]);
                if (!seen[fId] && fTitle && !isAdContent(fId) && !isAdContent(fTitle) && !isAdContent(fImg)) {
                    seen[fId] = true;
                    items.push({
                        id: fId,
                        title: fTitle,
                        posterUrl: fImg,
                        quality: "HD"
                    });
                }
            }
        }

        var currentPage = 1;
        var totalPages = 1;
        var activePageMatch = html.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<a[^>]*>(\d+)<\/a>/i);
        if (activePageMatch) currentPage = parseInt(activePageMatch[1], 10);

        var pageNumRegex = /\/(\d+)\/"[^>]*>\d+<\/a>/g;
        var pMatch;
        while ((pMatch = pageNumRegex.exec(html)) !== null) {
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

/**
 * Parse chi tiết phim, danh sách server/tập và thông tin Idol/Thể loại
 */
function parseMovieDetail(html) {
    try {
        var title = "";
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
            html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i);
        if (titleMatch) title = cleanHtmlText(titleMatch[1]);

        var posterUrl = "";
        var posterMatch = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i) ||
            html.match(/poster\s*:\s*["']([^"']+)["']/i);
        if (posterMatch && !isAdContent(posterMatch[1])) {
            posterUrl = normalizeUrl(posterMatch[1]);
        }

        var description = "";
        var descMatch = html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
        if (descMatch) description = cleanHtmlText(descMatch[1]);

        var casts = [];
        var castRegex = /href="(?:https?:\/\/[^\/]+)?\/pornstar\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi;
        var cMatch;
        while ((cMatch = castRegex.exec(html)) !== null) {
            var castName = cleanHtmlText(cMatch[1]);
            if (castName && !isAdContent(castName) && casts.indexOf(castName) === -1) {
                casts.push(castName);
            }
        }

        var categories = [];
        var catRegex = /href="(?:https?:\/\/[^\/]+)?\/(?:categories|category|tag)\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi;
        var catMatch;
        while ((catMatch = catRegex.exec(html)) !== null) {
            var catName = cleanHtmlText(catMatch[1]);
            if (catName && !isAdContent(catName) && categories.indexOf(catName) === -1) {
                categories.push(catName);
            }
        }

        var duration = "";
        var durMatch = html.match(/Duration:\s*<[^>]*>([^<]+)</i) || html.match(/(\d{2}:\d{2}:\d{2})/);
        if (durMatch) duration = cleanHtmlText(durMatch[1]);

        var episodes = [];
        var seenEp = {};
        var primaryPlayer = extractPlayerUrl(html);
        if (primaryPlayer && !isAdContent(primaryPlayer)) {
            seenEp[primaryPlayer] = true;
            episodes.push({
                id: primaryPlayer,
                name: "Server Chính (Default)",
                slug: "server-1"
            });
        }

        var serverBtnRegex = /<a[^>]+(?:data-embed|data-url|data-src|href)="(https?:\/\/[^"]+|\/embed\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var sMatch;
        var svIndex = episodes.length + 1;
        while ((sMatch = serverBtnRegex.exec(html)) !== null) {
            var svUrl = normalizeUrl(sMatch[1]);
            var svName = cleanHtmlText(sMatch[2]);
            if (svUrl && !seenEp[svUrl] && !isAdContent(svUrl) && !isAdContent(svName) &&
                (svUrl.indexOf("/embed/") !== -1 || svUrl.indexOf("player") !== -1)) {
                seenEp[svUrl
