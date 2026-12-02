// =============================================================================
// VAAPP Plugin Complete: JAVHDZ (https://javhdz.today) - Menu & Stream Synced
// =============================================================================

var BASE_URL = "https://javhdz.today";

// =============================================================================
// NHÓM 1: CẤU HÌNH & ĐỒNG BỘ MENU (Menu Safe & Full Schema)
// =============================================================================

var DEFAULT_CATEGORIES = [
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
];

var DEFAULT_HOME_SECTIONS = [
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
];

function buildCategoryMenuList(list) {
    var source = (list && list.length > 0) ? list : DEFAULT_CATEGORIES;
    var result = [];
    var seen = {};
    for (var i = 0; i < source.length; i++) {
        var item = source[i];
        if (!item) continue;
        var slug = String(item.slug || item.id || item.value || "")
            .replace(/^https?:\/\/[^\/]+/i, "")
            .replace(/^\/+|\/+$/g, "");
        var name = String(item.name || item.title || "").trim();
        if (!slug || !name || seen[slug]) continue;
        seen[slug] = true;
        result.push({
            id: slug,
            name: name,
            title: name,
            slug: slug,
            value: slug,
            path: "/" + slug + "/",
            url: BASE_URL + "/" + slug + "/"
        });
    }
    return result;
}

function getManifest() {
    return JSON.stringify({
        "id": "javhdz_today",
        "name": "JAVHDZ",
        "version": "1.2.1",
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
    var sections = [];
    for (var i = 0; i < DEFAULT_HOME_SECTIONS.length; i++) {
        var s = DEFAULT_HOME_SECTIONS[i];
        var cleanSlug = String(s.slug || "").replace(/^\/+|\/+$/g, "");
        sections.push({
            id: cleanSlug,
            slug: cleanSlug,
            name: s.title,
            title: s.title,
            type: s.type || "Horizontal",
            path: s.path || ("/" + cleanSlug + "/")
        });
    }
    return JSON.stringify(sections);
}

function getPrimaryCategories() {
    return JSON.stringify(buildCategoryMenuList(DEFAULT_CATEGORIES));
}

function getCategories() {
    return getPrimaryCategories();
}

function getCategoryList() {
    return getPrimaryCategories();
}

function getMenu() {
    return getPrimaryCategories();
}

function getMenuList() {
    return getPrimaryCategories();
}

function getNavigation() {
    return getPrimaryCategories();
}

function getSections() {
    return getHomeSections();
}

function getFilterConfig() {
    var catItems = buildCategoryMenuList(DEFAULT_CATEGORIES);
    var sortItems = [
        { name: "Mới cập nhật (Recent)", value: "recent", slug: "recent" },
        { name: "Xem nhiều nhất (Popular)", value: "popular", slug: "popular" },
        { name: "Ngày phát hành (Release Date)", value: "releaseday", slug: "releaseday" },
        { name: "Đánh giá cao (Rated)", value: "rated", slug: "rated" },
        { name: "Xem nhiều hôm nay", value: "popular/today", slug: "popular/today" },
        { name: "Xem nhiều tuần này", value: "popular/week", slug: "popular/week" }
    ];
    return JSON.stringify({
        sort: sortItems,
        sorts: sortItems,
        categories: catItems,
        filters: [
            {
                key: "category",
                name: "Chuyên mục",
                options: catItems
            },
            {
                key: "sort",
                name: "Sắp xếp",
                options: sortItems
            }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL (Đảm bảo luôn trả về URL hợp lệ để không kẹt request menu)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        if (typeof filtersJson === "string" && filtersJson.trim()) {
            filters = JSON.parse(filtersJson);
        } else if (filtersJson && typeof filtersJson === "object") {
            filters = filtersJson;
        }
    } catch (e) {
        filters = {};
    }
    var page = parseInt(filters.page, 10);
    if (!page || page < 1) page = 1;

    var rawSlug = filters.category || filters.slug || slug || filters.sort || "recent";
    if (typeof rawSlug === "object" && rawSlug !== null) {
        rawSlug = rawSlug.slug || rawSlug.value || rawSlug.id || "recent";
    }
    var cleanSlug = String(rawSlug || "recent")
        .replace(/^https?:\/\/[^\/]+/i, "")
        .replace(/^\/+|\/+$/g, "");
    if (!cleanSlug) cleanSlug = "recent";

    if (page > 1) {
        return BASE_URL + "/" + cleanSlug + "/" + page + "/";
    }
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        if (typeof filtersJson === "string" && filtersJson.trim()) {
            filters = JSON.parse(filtersJson);
        } else if (filtersJson && typeof filtersJson === "object") {
            filters = filtersJson;
        }
    } catch (e) {
        filters = {};
    }
    var page = parseInt(filters.page, 10);
    if (!page || page < 1) page = 1;
    var query = encodeURIComponent(String(keyword || "").trim());

    if (page > 1) {
        return BASE_URL + "/search/video/" + page + "/?s=" + query;
    }
    return BASE_URL + "/search/video/?s=" + query;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (String(slug).indexOf("http") === 0) {
        return slug;
    }
    var cleanSlug = String(slug).replace(/^\/+|\/+$/g, "");
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlCategories() {
    return BASE_URL + "/categories/";
}

function getUrlCountries() {
    return BASE_URL + "/categories/";
}

function getUrlYears() {
    return BASE_URL + "/releaseday/";
}

// =============================================================================
// NHÓM 3: HỖ TRỢ, CHẶN QUẢNG CÁO & TRÍCH XUẤT LUỒNG / SERVER
// =============================================================================

var AD_URL_REGEX = /(googlesyndication|doubleclick|adservice|adserver|exoclick|juicyads|popads|popcash|propellerads|clickadu|hilltopads|trafficjunky|ero-advertising|realsrv|histats|cnzz|google-analytics|googletagmanager|facebook\.net|data-cl-spot|spot=|banner|sponsor|promo)/i;

function isAdUrl(url) {
    if (!url) return true;
    return AD_URL_REGEX.test(url);
}

function stripAdsHtml(html) {
    if (!html) return "";
    return html
        .replace(/<div[^>]*class=["'][^"']*\bads?\b[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "")
        .replace(/<div[^>]*data-cl-spot=["'][^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "")
        .replace(/<ins[^>]*class=["'][^"']*adsbygoogle[^"']*["'][^>]*>[\s\S]*?<\/ins>/gi, "")
        .replace(/<script[^>]*(?:ad|pop|cl-spot|analytics|histats|exoclick|juicyads|popads)[^>]*>[\s\S]*?<\/script>/gi, "");
}

function cleanHtmlText(str) {
    if (!str) return "";
    return str
        .replace(/<[^>]*>/g, "")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\s+/g, " ")
        .trim();
}

function normalizeUrl(url) {
    if (!url) return "";
    url = String(url).trim().replace(/\\\//g, "/").replace(/&amp;/g, "&");
    if (!url || url.indexOf("javascript:") === 0 || url === "#") return "";
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("/") === 0) return BASE_URL + url;
    if (isAdUrl(url)) return "";
    return url;
}

function isDirectMediaUrl(url) {
    return /\.(m3u8|mp4|webm|m4v)(\?|$)/i.test(url || "");
}

function guessMimeType(url) {
    if (/\.m3u8(\?|$)/i.test(url || "")) return "application/x-mpegURL";
    if (/\.webm(\?|$)/i.test(url || "")) return "video/webm";
    return "video/mp4";
}

function extractAllDirectStreams(html) {
    var cleanHtml = stripAdsHtml(html);
    var results = [];
    var seen = {};
    var unescaped = cleanHtml.replace(/\\\//g, "/").replace(/\\u0026/g, "&").replace(/&amp;/g, "&");

    function pushStream(rawUrl, label) {
        var u = normalizeUrl(rawUrl);
        if (!u || !isDirectMediaUrl(u) || isAdUrl(u) || seen[u]) return;
        seen[u] = true;
        results.push({
            url: u,
            label: label || "Direct Stream",
            mimeType: guessMimeType(u)
        });
    }

    var sourceRegex = /<source[^>]+src=["']([^"']+)["'][^>]*>/gi;
    var sMatch;
    var sIdx = 1;
    while ((sMatch = sourceRegex.exec(unescaped)) !== null) {
        var tag = sMatch[0];
        var lblMatch = tag.match(/label=["']([^"']+)["']/i);
        var resMatch = tag.match(/res=["']([^"']+)["']/i);
        var lbl = lblMatch ? lblMatch[1] : ("Stream " + sIdx);
        if (resMatch && resMatch[1]) lbl += " (" + resMatch[1] + ")";
        pushStream(sMatch[1], lbl);
        sIdx++;
    }

    var videoSrcRegex = /<video[^>]+src=["']([^"']+)["'][^>]*>/gi;
    var vMatch;
    while ((vMatch = videoSrcRegex.exec(unescaped)) !== null) {
        pushStream(vMatch[1], "Video Source");
    }

    var hlsRegex = /(https?:\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\]*)/gi;
    var hMatch;
    var hIdx = 1;
    while ((hMatch = hlsRegex.exec(unescaped)) !== null) {
        pushStream(hMatch[1], "HLS Server " + hIdx);
        hIdx++;
    }

    var mp4Regex = /(https?:\/\/[^\s"'<>\\]+\.(?:mp4|webm|m4v)[^\s"'<>\\]*)/gi;
    var mMatch;
    var mIdx = 1;
    while ((mMatch = mp4Regex.exec(unescaped)) !== null) {
        pushStream(mMatch[1], "MP4 Server " + mIdx);
        mIdx++;
    }

    return results;
}

function extractDirectStream(html) {
    var list = extractAllDirectStreams(html);
    if (list.length > 0) {
        return {
            url: list[0].url,
            mimeType: list[0].mimeType,
            streams: list
        };
    }
    return null;
}

function extractAllPlayerSources(html) {
    var content = stripAdsHtml(html);
    var sources = [];
    var seen = {};

    function addSource(rawUrl, rawName, kind) {
        var u = normalizeUrl(rawUrl);
        if (!u || isAdUrl(u) || seen[u]) return;
        seen[u] = true;
        var name = cleanHtmlText(rawName || "");
        if (!name) {
            try {
                var hostMatch = u.match(/^https?:\/\/(?:www\.)?([^\/]+)/i);
                name = hostMatch ? hostMatch[1] : "Server";
            } catch (e) {
                name = "Server";
            }
        }
        sources.push({
            url: u,
            name: name,
            kind: kind || (isDirectMediaUrl(u) ? "direct" : "embed")
        });
    }

    var directs = extractAllDirectStreams(content);
    for (var d = 0; d < directs.length; d++) {
        addSource(directs[d].url, directs[d].label, "direct");
    }

    var iframeRegex = /<iframe[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/gi;
    var ifMatch;
    var ifIdx = 1;
    while ((ifMatch = iframeRegex.exec(content)) !== null) {
        addSource(ifMatch[1], "Embed Player " + ifIdx, "embed");
        ifIdx++;
    }

    var attrRegex = /<(?:a|button|li|div|span)[^>]+(?:data-embed|data-url|data-video|data-src)=["']([^"']+)["'][^>]*>([\s\S]*?)<\/(?:a|button|li|div|span)>/gi;
    var aMatch;
    var aIdx = 1;
    while ((aMatch = attrRegex.exec(content)) !== null) {
        addSource(aMatch[1], cleanHtmlText(aMatch[2]) || ("Server " + aIdx), "embed");
        aIdx++;
    }

    var dlWrap = content.match(/<div[^>]*id=["']download-container["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
    var dlScope = dlWrap ? dlWrap[1] : content;
    var linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var lMatch;
    var lIdx = 1;
    while ((lMatch = linkRegex.exec(dlScope)) !== null) {
        var href = lMatch[1];
        if (href.indexOf("http") !== 0 && href.indexOf("//") !== 0 && href.indexOf("/embed/") !== 0) continue;
        if (isAdUrl(href)) continue;
        var rawTitle = cleanHtmlText(lMatch[2]).replace(/^Open download page on\s+/i, "").trim();
        addSource(href, rawTitle || ("Server " + lIdx), isDirectMediaUrl(href) ? "direct" : "mirror");
        lIdx++;
    }

    return sources;
}

function extractPlayerUrl(html) {
    var sources = extractAllPlayerSources(html);
    for (var i = 0; i < sources.length; i++) {
        if (sources[i].kind === "embed" || sources[i].kind === "direct") {
            return sources[i].url;
        }
    }
    return sources.length > 0 ? sources[0].url : "";
}

// =============================================================================
// NHÓM 4: PARSER DANH SÁCH, CHI TIẾT, LUỒNG PHÁT & CHUYÊN MỤC
// =============================================================================

function parseListResponse(html) {
    try {
        var cleanHtml = stripAdsHtml(html);
        var items = [];
        var seen = {};

        var isPornstarPage = (cleanHtml.indexOf('class="pornstar') !== -1 || cleanHtml.indexOf('/pornstar/') !== -1) &&
                             cleanHtml.indexOf('video-thumb') === -1;

        if (isPornstarPage) {
            var idolRegex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/pornstar\/([^"\/]+)\/?"[^>]*>([\s\S]*?)<\/a>/gi;
            var iMatch;
            while ((iMatch = idolRegex.exec(cleanHtml)) !== null) {
                var idolSlug = iMatch[1];
                var inner = iMatch[2];
                if (!idolSlug || seen[idolSlug]) continue;

                var imgMatch = inner.match(/<img[^>]+(?:data-src|data-original|src)="([^"]+)"/i);
                var poster = imgMatch ? normalizeUrl(imgMatch[1]) : "";
                if (!poster) continue;

                var titleMatch = inner.match(/title="([^"]+)"/i) ||
                                 inner.match(/<div[^>]*class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                var name = titleMatch ? cleanHtmlText(titleMatch[1]) : cleanHtmlText(inner);

                if (name) {
                    seen[idolSlug] = true;
                    items.push({
                        id: "pornstar/" + idolSlug,
                        title: "★ " + name,
                        posterUrl: poster,
                        quality: "IDOL"
                    });
                }
            }
        }

        if (items.length === 0) {
            var videoBlockRegex = /<div[^>]*class="[^"]*\bvideo\b[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*\bvideo\b[^"]*"|<\/ul>|<div[^>]*class="[^"]*pagination)/gi;
            var blockMatch;

            while ((blockMatch = videoBlockRegex.exec(cleanHtml)) !== null) {
                var block = blockMatch[1];
                var linkMatch = block.match(/<a[^>]*href="(?:https?:\/\/[^\/]+)?\/(\d+\/[^"\/]+)\/?"/i);
                if (!linkMatch) continue;

                var id = linkMatch[1];
                if (seen[id]) continue;
                seen[id] = true;

                var title = "";
                var tMatch = block.match(/<span[^>]*class="[^"]*video-title[^"]*"[^>]*>([\s\S]*?)<\/span>/i) ||
                             block.match(/<a[^>]*title="([^"]+)"/i) ||
                             block.match(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/i);
                if (tMatch) title = cleanHtmlText(tMatch[1]);

                var posterUrl = "";
                var imgMatch = block.match(/<img[^>]+(?:data-src|data-original|src)="([^"]+)"/i);
                if (imgMatch) posterUrl = normalizeUrl(imgMatch[1]);

                var duration = "";
                var durMatch = block.match(/<div[^>]*class="[^"]*duration[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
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
            var fallbackRegex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/(\d+\/[^"\/]+)\/?"[^>]*title="([^"]+)"[^>]*>[\s\S]*?<img[^>]+(?:data-src|data-original|src)="([^"]+)"/gi;
            var fMatch;
            while ((fMatch = fallbackRegex.exec(cleanHtml)) !== null) {
                if (!seen[fMatch[1]]) {
                    var fbPoster = normalizeUrl(fMatch[3]);
                    if (!fbPoster) continue;
                    seen[fMatch[1]] = true;
                    items.push({
                        id: fMatch[1],
                        title: cleanHtmlText(fMatch[2]),
                        posterUrl: fbPoster,
                        quality: "HD"
                    });
                }
            }
        }

        var currentPage = 1;
        var totalPages = 1;
        var activePageMatch = cleanHtml.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<a[^>]*>(\d+)<\/a>/i);
        if (activePageMatch) currentPage = parseInt(activePageMatch[1], 10);

        var pageNumRegex = /\/(\d+)\/"[^>]*>\d+<\/a>/g;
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
                         cleanHtml.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i);
        if (titleMatch) title = cleanHtmlText(titleMatch[1]);

        var posterUrl = "";
        var posterMatch = cleanHtml.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i) ||
                          cleanHtml.match(/poster\s*:\s*["']([^"']+)["']/i);
        if (posterMatch) posterUrl = normalizeUrl(posterMatch[1]);

        var description = "";
        var descMatch = cleanHtml.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
        if (descMatch) description = cleanHtmlText(descMatch[1]);

        var casts = [];
        var castRegex = /href="(?:https?:\/\/[^\/]+)?\/pornstar\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi;
        var cMatch;
        while ((cMatch = castRegex.exec(cleanHtml)) !== null) {
            var castName = cleanHtmlText(cMatch[1]);
            if (castName && casts.indexOf(castName) === -1) {
                casts.push(castName);
            }
        }

        var categories = [];
        var catRegex = /href="(?:https?:\/\/[^\/]+)?\/(?:categories|tag)\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi;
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

        var allSources = extractAllPlayerSources(cleanHtml);
        var streamEpisodes = [];
        var mirrorEpisodes = [];
        var seenEp = {};

        for (var i = 0; i < allSources.length; i++) {
            var src = allSources[i];
            if (!src.url || isAdUrl(src.url) || seenEp[src.url]) continue;
            seenEp[src.url] = true;

            var epItem = {
                id: src.url,
                name: src.name,
                slug: "server-" + (streamEpisodes.length + mirrorEpisodes.length + 1)
            };

            if (src.kind === "direct" || src.kind === "embed") {
                streamEpisodes.push(epItem);
            } else {
                mirrorEpisodes.push(epItem);
            }
        }

        if (streamEpisodes.length === 0 && mirrorEpisodes.length === 0) {
            var canonicalMatch = cleanHtml.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
            streamEpisodes.push({
                id: canonicalMatch ? canonicalMatch[1] : BASE_URL,
                name: "Full HD",
                slug: "server-1"
            });
        }

        var servers = [];
        if (streamEpisodes.length > 0) {
            servers.push({
                name: "Luồng phát (" + streamEpisodes.length + ")",
                episodes: streamEpisodes
            });
        }
        if (mirrorEpisodes.length > 0) {
            servers.push({
                name: "Server / Mirror (" + mirrorEpisodes.length + ")",
                episodes: mirrorEpisodes
            });
        }

        return JSON.stringify({
            id: title,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers,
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
        if (direct && !isAdUrl(direct.url)) {
            return JSON.stringify({
                url: direct.url,
                isEmbed: false,
                mimeType: direct.mimeType,
                streams: direct.streams,
                headers: {
                    "Referer": BASE_URL + "/",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                }
            });
        }

        var allSources = extractAllPlayerSources(cleanHtml);
        for (var i = 0; i < allSources.length; i++) {
            if (!isAdUrl(allSources[i].url) && allSources[i].kind === "embed") {
                return JSON.stringify({
                    url: allSources[i].url,
                    isEmbed: true,
                    headers: {
                        "Referer": BASE_URL + "/"
                    }
                });
            }
        }

        if (allSources.length > 0 && !isAdUrl(allSources[0].url)) {
            return JSON.stringify({
                url: allSources[0].url,
                isEmbed: !isDirectMediaUrl(allSources[0].url),
                headers: {
                    "Referer": BASE_URL + "/"
                }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        if (sourceUrl && isAdUrl(sourceUrl)) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        var cleanHtml = stripAdsHtml(html);
        var ref = sourceUrl || (BASE_URL + "/");

        if (isDirectMediaUrl(ref)) {
            return JSON.stringify({
                url: ref,
                isEmbed: false,
                mimeType: guessMimeType(ref),
                headers: {
                    "Referer": BASE_URL + "/"
                }
            });
        }

        var direct = extractDirectStream(cleanHtml);
        if (direct && !isAdUrl(direct.url)) {
            return JSON.stringify({
                url: direct.url,
                isEmbed: false,
                mimeType: direct.mimeType,
                streams: direct.streams,
                headers: {
                    "Referer": ref
                }
            });
        }

        var nestedIframe = cleanHtml.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/i);
        if (nestedIframe && nestedIframe[1]) {
            var nestedUrl = normalizeUrl(nestedIframe[1]);
            if (nestedUrl && !isAdUrl(nestedUrl)) {
                return JSON.stringify({
                    url: nestedUrl,
                    isEmbed: !isDirectMediaUrl(nestedUrl),
                    headers: {
                        "Referer": ref
                    }
                });
            }
        }

        if (sourceUrl) {
            return JSON.stringify({
                url: sourceUrl,
                isEmbed: true,
                headers: {
                    "Referer": BASE_URL + "/"
                }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) {
    try {
        var fallbackList = buildCategoryMenuList(DEFAULT_CATEGORIES);
        if (!html || typeof html !== "string") return JSON.stringify(fallbackList);

        var cleanHtml = stripAdsHtml(html);
        var parsed = [];
        var seen = {};

        for (var d = 0; d < fallbackList.length; d++) {
            seen[fallbackList[d].slug] = true;
            parsed.push(fallbackList[d]);
        }

        var regex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/((?:pornstar|channel)\/[a-z0-9-]+|[a-z0-9-]+)\/?"[^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        var ignore = [
            "recent", "popular", "releaseday", "rated", "categories",
            "channels", "calendar", "news", "photo", "search",
            "user", "login", "signup", "playlists", "request",
            "next", "prev", "previous", "home", "dmca", "privacy", "terms"
        ];

        while ((match = regex.exec(cleanHtml)) !== null) {
            var slug = (match[1] || "").replace(/^\/+|\/+$/g, "");
            var name = cleanHtmlText(match[2]);

            if (!slug || !name || name.length > 50 || /^\d+$/.test(name)) continue;
            if (slug.indexOf("/") === -1 && ignore.indexOf(slug.toLowerCase()) !== -1) continue;
            if (seen[slug]) continue;

            seen[slug] = true;
            parsed.push({
                id: slug,
                name: name,
                title: name,
                slug: slug,
                value: slug,
                path: "/" + slug + "/",
                url: BASE_URL + "/" + slug + "/"
            });
        }

        if (parsed.length < fallbackList.length) {
            return JSON.stringify(fallbackList);
        }

        return JSON.stringify(parsed);
    } catch (e) {
        return JSON.stringify(buildCategoryMenuList(DEFAULT_CATEGORIES));
    }
}

function parseCountriesResponse(html) {
    return "[]";
}

function parseYearsResponse(html) {
    return "[]";
}
