// =============================================================================
// VAAPP Plugin Complete: JAVHDZ (https://javhdz.today)
// =============================================================================

var BASE_URL = "https://javhdz.today";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhdz_today",
        "name": "JAVHDZ",
        "version": "1.0.3",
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
        // Mục Idol AV chính & Top Idols trên web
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

        // Các chuyên mục & thể loại chính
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
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var cleanSlug = (slug || "recent").replace(/^\/+|\/+$/g, "");

    if (page > 1) {
        return BASE_URL + "/" + cleanSlug + "/" + page + "/";
    }
    return BASE_URL + "/" + cleanSlug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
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
// NHÓM 3: HÀM HỖ TRỢ & PARSER
// =============================================================================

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
    url = url.trim().replace(/\\\//g, "/");
    if (url.indexOf("//") === 0) return "https:" + url;
    if (url.indexOf("/") === 0) return BASE_URL + url;
    return url;
}

function extractPlayerUrl(html) {
    var wrapMatch = html.match(/<(?:div|section)[^>]*(?:id|class)="[^"]*player[^"]*"[^>]*>([\s\S]*?)<\/(?:div|section)>/i);
    var scope = wrapMatch ? wrapMatch[1] : html;

    var iframeMatch = scope.match(/<iframe[^>]+(?:src|data-src)="([^"]+)"/i);
    if (iframeMatch && iframeMatch[1]) {
        return normalizeUrl(iframeMatch[1]);
    }

    var dataMatch = scope.match(/<(?:a|button|li|div)[^>]+(?:data-embed|data-url|data-src)="([^"]+)"/i);
    if (dataMatch && dataMatch[1]) {
        return normalizeUrl(dataMatch[1]);
    }

    return "";
}

function extractDirectStream(html) {
    var unescaped = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");

    var hlsMatch = unescaped.match(/(https?:\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\]*)/i);
    if (hlsMatch && hlsMatch[1]) {
        return {
            url: hlsMatch[1],
            mimeType: "application/x-mpegURL"
        };
    }

    var mp4Match = unescaped.match(/(https?:\/\/[^\s"'<>\\]+\.mp4[^\s"'<>\\]*)/i);
    if (mp4Match && mp4Match[1]) {
        return {
            url: mp4Match[1],
            mimeType: "video/mp4"
        };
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

        var isPornstarPage = (html.indexOf('class="pornstar') !== -1 || html.indexOf('/pornstar/') !== -1) &&
                             html.indexOf('video-thumb') === -1;

        if (isPornstarPage) {
            var idolRegex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/pornstar\/([^"\/]+)\/?"[^>]*>([\s\S]*?)<\/a>/gi;
            var iMatch;
            while ((iMatch = idolRegex.exec(html)) !== null) {
                var idolSlug = iMatch[1];
                var inner = iMatch[2];
                if (!idolSlug || seen[idolSlug]) continue;

                var imgMatch = inner.match(/<img[^>]+(?:data-src|data-original|src)="([^"]+)"/i);
                var titleMatch = inner.match(/title="([^"]+)"/i) ||
                                 inner.match(/<div[^>]*class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                var name = titleMatch ? cleanHtmlText(titleMatch[1]) : cleanHtmlText(inner);

                if (name && imgMatch) {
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
            var videoBlockRegex = /<div[^>]*class="[^"]*\bvideo\b[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*\bvideo\b[^"]*"|<\/ul>|<div[^>]*class="[^"]*pagination)/gi;
            var blockMatch;

            while ((blockMatch = videoBlockRegex.exec(html)) !== null) {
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
            while ((fMatch = fallbackRegex.exec(html)) !== null) {
                if (!seen[fMatch[1]]) {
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
        if (posterMatch) posterUrl = normalizeUrl(posterMatch[1]);

        var description = "";
        var descMatch = html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
        if (descMatch) description = cleanHtmlText(descMatch[1]);

        var casts = [];
        var castRegex = /href="(?:https?:\/\/[^\/]+)?\/pornstar\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi;
        var cMatch;
        while ((cMatch = castRegex.exec(html)) !== null) {
            var castName = cleanHtmlText(cMatch[1]);
            if (castName && casts.indexOf(castName) === -1) {
                casts.push(castName);
            }
        }

        var categories = [];
        var catRegex = /href="(?:https?:\/\/[^\/]+)?\/(?:categories|tag)\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi;
        var catMatch;
        while ((catMatch = catRegex.exec(html)) !== null) {
            var catName = cleanHtmlText(catMatch[1]);
            if (catName && categories.indexOf(catName) === -1) {
                categories.push(catName);
            }
        }

        var duration = "";
        var durMatch = html.match(/Duration:\s*<[^>]*>([^<]+)</i) || html.match(/(\d{2}:\d{2}:\d{2})/);
        if (durMatch) duration = cleanHtmlText(durMatch[1]);

        var episodes = [];
        var seenEp = {};
        var primaryPlayer = extractPlayerUrl(html);
        if (primaryPlayer) {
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
            if (svUrl && !seenEp[svUrl] && (svUrl.indexOf("/embed/") !== -1 || svUrl.indexOf("player") !== -1)) {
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
            var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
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

/**
 * Parse link phát video từ trang chi tiết hoặc URL server/embed được chọn
 */
function parseDetailResponse(html) {
    try {
        var direct = extractDirectStream(html);
        if (direct) {
            return JSON.stringify({
                url: direct.url,
                isEmbed: false,
                mimeType: direct.mimeType,
                headers: {
                    "Referer": BASE_URL + "/",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                }
            });
        }

        var embedUrl = extractPlayerUrl(html);
        if (embedUrl) {
            return JSON.stringify({
                url: embedUrl,
                isEmbed: true,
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

/**
 * Xử lý tiếp bên trong trang /embed/<id>/ hoặc server player trung gian
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        var ref = sourceUrl || (BASE_URL + "/");

        var direct = extractDirectStream(html);
        if (direct) {
            return JSON.stringify({
                url: direct.url,
                isEmbed: false,
                mimeType: direct.mimeType,
                headers: {
                    "Referer": ref
                }
            });
        }

        var nestedIframe = html.match(/<iframe[^>]+(?:src|data-src)="([^"]+)"/i);
        if (nestedIframe && nestedIframe[1]) {
            return JSON.stringify({
                url: normalizeUrl(nestedIframe[1]),
                isEmbed: false,
                headers: {
                    "Referer": ref
                }
            });
        }

        if (sourceUrl) {
            return JSON.stringify({
                url: sourceUrl,
                isEmbed: false,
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

/**
 * Parse danh sách thể loại từ /categories/
 */
function parseCategoriesResponse(html) {
    try {
        var list = [];
        var seen = {};
        var regex = /<a[^>]*href="(?:https?:\/\/[^\/]+)?\/([a-z0-9-]+)\/"[^>]*>([\s\S]*?)<\/a>/gi;
        var match;
        var ignore = ["recent", "popular", "releaseday", "rated", "categories", "pornstar", "channels", "calendar", "news", "photo"];

        while ((match = regex.exec(html)) !== null) {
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
