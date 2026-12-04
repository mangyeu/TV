// =============================================================================
// VAAPP PLUGIN - JAVHD (ES5 / QuickJS)
// =============================================================================

var BASE_URL = "https://javhdz.today";
var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function getManifest() {
    return JSON.stringify({
        id: "javhd",
        name: "JavHD",
        version: "1.0.6",
        baseUrl: BASE_URL,
        iconUrl: BASE_URL + "/favicon.ico",
        isEnabled: true,
        isAdult: true,
        type: "VIDEO",
        playerType: "exoplay",
        engine: "quickjs",
        esVersion: "ES5"
    });
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Mới cập nhật", slug: "recent" },
        { name: "Không Che", slug: "uncensored-jav" },
        { name: "Khử Che", slug: "reducing-mosaic" },
        { name: "Vietsub", slug: "jav-sub" },
        { name: "Nghiệp Dư", slug: "amateur" }
    ]);
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "popular/today", title: "Xem Nhiều Hôm Nay", type: "Horizontal", path: "" },
        { slug: "uncensored-jav", title: "Jav Uncensored", type: "Horizontal", path: "" },
        { slug: "reducing-mosaic", title: "Reducing Mosaic", type: "Horizontal", path: "" },
        { slug: "jav-sub", title: "Jav Sub", type: "Horizontal", path: "" },
        { slug: "recent", title: "Video Mới Cập Nhật", type: "Grid", path: "" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới nhất", value: "recent" },
            { name: "Xem nhiều hôm nay", value: "popular/today" },
            { name: "Xem nhiều trong tuần", value: "popular/week" },
            { name: "Xem nhiều trong tháng", value: "popular/month" },
            { name: "Xem nhiều tất cả", value: "popular/year" },
            { name: "Nhiều lượt thích", value: "rated/year" }
        ],
        category: [
            { name: "Uncensored Jav", value: "uncensored-jav" },
            { name: "Reducing Mosaic", value: "reducing-mosaic" },
            { name: "Jav Sub", value: "jav-sub" },
            { name: "Chinese Sub", value: "chinese-subtitle" },
            { name: "Creampie", value: "creampie" },
            { name: "Big Tits", value: "big-tits" },
            { name: "Amateur", value: "amateur" },
            { name: "Married Woman", value: "married-woman" },
            { name: "Beautiful Girl", value: "beautiful-girl" },
            { name: "Mature Woman", value: "mature-woman" },
            { name: "Cuckold", value: "cuckold" },
            { name: "Squirting", value: "squirting" },
            { name: "Nasty", value: "nasty" },
            { name: "Hardcore", value: "hardcore" }
        ]
    });
}

// =============================================================================
// URL BUILDERS
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = parseInt(filters.page, 10) || 1;
    var sortPath = (filters.sort && filters.sort !== "recent") ? (filters.sort + "/") : "";
    var targetSlug = filters.category || slug || "recent";

    var browsePrefixes = ["recent", "popular", "rated", "discussed", "downloaded", "longest", "watched"];
    var isBrowse = false;
    for (var i = 0; i < browsePrefixes.length; i++) {
        if (targetSlug.indexOf(browsePrefixes[i]) === 0) {
            isBrowse = true;
            break;
        }
    }

    var finalUrl = "";
    if (filters.category) {
        finalUrl = BASE_URL + "/" + filters.category + "/" + sortPath;
    } else if (!slug || slug === "recent") {
        finalUrl = BASE_URL + "/recent/";
    } else if (slug.indexOf("http") === 0) {
        finalUrl = slug.replace(/\/+$/, "") + "/";
    } else {
        var cleanSlug = slug.replace(/^\/+/, "").replace(/\/+$/, "");
        finalUrl = BASE_URL + "/" + cleanSlug + "/" + sortPath;
    }

    var params = [];
    params.push(isBrowse ? "ajax=browse_videos" : "ajax=1");
    if (page > 1) {
        params.push("page=" + page);
    }

    var sep = (finalUrl.indexOf("?") !== -1) ? "&" : "?";
    return finalUrl + sep + params.join("&");
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = parseInt(filters.page, 10) || 1;
    var url = BASE_URL + "/search/video/?s=" + encodeURIComponent(keyword || "") + "&ajax=1";
    if (page > 1) {
        url += "&page=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (slug.indexOf("http") === 0) return slug;
    if (slug.indexOf("/") === 0) return BASE_URL + slug;
    return BASE_URL + "/" + slug;
}

function getUrlCategories() { return BASE_URL + "/categories/"; }
function getUrlCountries() { return BASE_URL + "/"; }
function getUrlYears() { return BASE_URL + "/"; }

// =============================================================================
// HELPERS (ES5)
// =============================================================================

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return String(text)
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, "\"")
            .replace(/&#039;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\s+/g, " ")
            .trim();
    },

    decodeBase64: function (input) {
        if (!input) return "";
        if (typeof atob === "function") {
            try {
                return atob(input);
            } catch (e) {
                return "";
            }
        }
        var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var str = String(input).replace(/=+$/, "");
        if (str.length % 4 === 1) return "";
        var output = "";
        var bc = 0;
        var bs;
        var buffer;
        var idx = 0;
        while ((buffer = str.charAt(idx++))) {
            buffer = chars.indexOf(buffer);
            if (~buffer) {
                bs = bc % 4 ? bs * 64 + buffer : buffer;
                if (bc++ % 4) {
                    output += String.fromCharCode(255 & bs >> (-2 * bc & 6));
                }
            }
        }
        return output;
    },

    pickBestDirectStream: function (html) {
        if (!html) return null;
        var candidates = [];
        var regex = /(https?:\/\/[^\s"'<>\\]+(?:\.m3u8|\.mp4)[^\s"'<>\\]*)/gi;
        var match;
        while ((match = regex.exec(html)) !== null) {
            var url = match[1].replace(/\\\//g, "/");
            if (candidates.indexOf(url) === -1) {
                candidates.push(url);
            }
        }
        if (candidates.length === 0) return null;

        var priorities = ["master.m3u8", "1080", "720", ".m3u8", ".mp4"];
        for (var p = 0; p < priorities.length; p++) {
            var token = priorities[p];
            for (var i = 0; i < candidates.length; i++) {
                if (candidates[i].toLowerCase().indexOf(token) !== -1) {
                    return { url: candidates[i], candidates: candidates };
                }
            }
        }
        return { url: candidates[0], candidates: candidates };
    }
};

// =============================================================================
// PARSERS -> OUTPUT FOR KOTLIN REPOSITORY
// =============================================================================

function parseListResponse(html) {
    var responseHtml = html || "";
    var paginationHtml = "";

    if (responseHtml.trim().indexOf("{") === 0) {
        try {
            var parsed = JSON.parse(responseHtml);
            if (parsed && parsed.html) {
                responseHtml = parsed.html;
                if (parsed.pagination) paginationHtml = parsed.pagination;
            }
        } catch (e) {
            // Keep raw html
        }
    }

    var moviesMap = {};
    var parts = responseHtml.split(/<li[^>]*id=["']video-[^"']*["'][^>]*>/);

    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];
        var fullUrl = "";
        var title = "";

        var aRegex = /<a([^>]+)>/g;
        var aMatch;
        while ((aMatch = aRegex.exec(itemHtml)) !== null) {
            var attrs = aMatch[1];
            if (attrs.indexOf("thumbnail") !== -1) {
                var linkM = attrs.match(/href=["']([^"']+)["']/);
                var titleM = attrs.match(/title=["']([^"']*)["']/);
                if (linkM) fullUrl = linkM[1];
                if (titleM) title = titleM[1];
                break;
            }
        }

        var slug = fullUrl;
        if (slug && slug.indexOf("/") === 0) {
            slug = slug.substring(1);
        }

        var thumb = "";
        var imgMatch = itemHtml.match(/<img([^>]+)>/);
        if (imgMatch) {
            var imgAttrs = imgMatch[1];
            var dataSrcM = imgAttrs.match(/data-src=["']([^"']+)["']/);
            var srcM = imgAttrs.match(/src=["']([^"']+)["']/);
            thumb = (dataSrcM && dataSrcM[1]) ? dataSrcM[1] : (srcM ? srcM[1] : "");
        }

        if (slug) {
            var durationMatch = itemHtml.match(/<span[^>]*class=["']video-overlay badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
            var codeMatch = itemHtml.match(/<span[^>]*class=["']video-overlay1 badge transparent["'][^>]*>([\s\S]*?)<\/span>/);

            var duration = durationMatch ? PluginUtils.cleanText(durationMatch[1]) : "";
            var code = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "";

            var labels = [];
            if (duration) labels.push(duration);
            if (code) labels.push(code);

            if (!moviesMap[slug]) {
                moviesMap[slug] = {
                    id: slug,
                    title: PluginUtils.cleanText(title) || "Phim không tiêu đề",
                    posterUrl: thumb,
                    backdropUrl: thumb,
                    year: 0,
                    quality: "HD",
                    episode_current: labels.join(" | ") || "HD",
                    lang: "Vietsub"
                };
            }
        }
    }

    var items = [];
    for (var key in moviesMap) {
        if (moviesMap.hasOwnProperty(key)) {
            items.push(moviesMap[key]);
        }
    }

    var currentPage = 1;
    var totalPages = 1;
    var pagSrc = paginationHtml || responseHtml;
    var pagBlock = pagSrc.match(/<ul[^>]*class="[^"]*pagination[^"]*"[^>]*>([\s\S]*?)<\/ul>/);
    var pagNav = pagBlock ? pagBlock[1] : (paginationHtml || "");

    if (pagNav) {
        var activeMatch = pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<(?:a|span)[^>]*>(\d+)<\/(?:a|span)>/i);
        if (activeMatch) {
            currentPage = parseInt(activeMatch[1], 10) || 1;
        }

        var pathMatches = pagNav.match(/href="[^"]*\/(\d+)\/?[^"]*"/g) || [];
        for (var j = 0; j < pathMatches.length; j++) {
            var m1 = pathMatches[j].match(/\/(\d+)\/?"/);
            if (m1) {
                var p1 = parseInt(m1[1], 10);
                if (p1 > totalPages) totalPages = p1;
            }
        }

        var queryMatches = pagNav.match(/(?:[?&]|&amp;)page=(\d+)/g) || [];
        for (var k = 0; k < queryMatches.length; k++) {
            var m2 = queryMatches[k].match(/page=(\d+)/);
            if (m2) {
                var p2 = parseInt(m2[1], 10);
                if (p2 > totalPages) totalPages = p2;
            }
        }
    }

    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages || 1,
            totalItems: items.length,
            itemsPerPage: 20
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var src = html || "";
        var titleMatch = src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
        var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "";

        var descMatch = src.match(/<p[^>]*class=["']description["'][^>]*>([\s\S]*?)<\/p>/);
        var description = descMatch ? PluginUtils.cleanText(descMatch[1]) : "";

        var servers = [];
        var serverRegex = /<button[^>]*class=["'][^"']*button_choice_server[^"']*["'][^>]*data-embed=["']([^"']+)["'][^>]*data-name=["']([^"']+)["']/gi;
        var match;

        while ((match = serverRegex.exec(src)) !== null) {
            var decodedUrl = PluginUtils.decodeBase64(match[1]);
            var serverName = PluginUtils.cleanText(match[2]) || "Server";
            if (decodedUrl) {
                servers.push({
                    name: serverName,
                    episodes: [{
                        id: decodedUrl,
                        name: "Full",
                        slug: "full"
                    }]
                });
            }
        }

        if (servers.length === 0) {
            var idxMain = src.indexOf('id="main-player"');
            if (idxMain !== -1) {
                var idxSrc = src.indexOf('src="', idxMain);
                if (idxSrc !== -1 && idxSrc - idxMain < 500) {
                    var startUrl = idxSrc + 5;
                    var endUrl = src.indexOf('"', startUrl);
                    if (endUrl !== -1) {
                        servers.push({
                            name: "Direct Player",
                            episodes: [{
                                id: src.substring(startUrl, endUrl),
                                name: "Full",
                                slug: "full"
                            }]
                        });
                    }
                }
            }
        }

        if (servers.length === 0) {
            var fallbackEmbed = src.match(/src=["'](https?:\/\/[a-z0-9A-Z.-]+\/(?:v|e|embed)\/[^"']+)["']/i);
            servers.push({
                name: fallbackEmbed ? "Default Stream" : "Unknown",
                episodes: [{
                    id: fallbackEmbed ? fallbackEmbed[1] : "",
                    name: "Full",
                    slug: "full"
                }]
            });
        }

        var thumbMatch = src.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/);
        var thumb = thumbMatch ? thumbMatch[1] : "";

        var codeMatch = src.match(/Label:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
        var statusText = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "Full";

        var categoriesArr = [];
        var catRegex = /<a[^>]*href=["']\/([^"']+)["'][^>]*><i[^>]*class=["']fa fa-th-list["'][^>]*><\/i>([^<]+)<\/a>/g;
        var catMatch;
        while ((catMatch = catRegex.exec(src)) !== null) {
            var catName = PluginUtils.cleanText(catMatch[2]);
            if (catName && categoriesArr.indexOf(catName) === -1) {
                categoriesArr.push(catName);
            }
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: thumb,
            backdropUrl: thumb,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            year: 0,
            rating: 0,
            casts: "",
            director: "",
            country: "",
            category: categoriesArr.join(", "),
            status: statusText
        });
    } catch (e) {
        return "null";
    }
}

function parseDetailResponse(html, fallbackUrl) {
    try {
        var src = html || "";
        var streamUrl = fallbackUrl || "";

        var idxMain = src.indexOf('id="main-player"');
        if (idxMain !== -1) {
            var idxSrc = src.indexOf('src="', idxMain);
            if (idxSrc !== -1 && idxSrc - idxMain < 500) {
                var startUrl = idxSrc + 5;
                var endUrl = src.indexOf('"', startUrl);
                if (endUrl !== -1) {
                    streamUrl = src.substring(startUrl, endUrl);
                }
            }
        }

        var direct = PluginUtils.pickBestDirectStream(src);
        var isDirect = false;
        if (direct && direct.url) {
            streamUrl = direct.url;
            isDirect = true;
        }

        return JSON.stringify({
            url: streamUrl,
            headers: {
                "User-Agent": DEFAULT_UA,
                "Referer": BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: !isDirect,
            streamType: isDirect ? "direct" : "resolve_required",
            candidates: direct ? direct.candidates : []
        });
    } catch (e) {
        return JSON.stringify({
            url: fallbackUrl || "",
            headers: { "User-Agent": DEFAULT_UA, "Referer": BASE_URL + "/" },
            subtitles: [],
            isEmbed: false,
            streamType: "direct"
        });
    }
}

function parseEmbedResponse(html, fallbackUrl) {
    var src = html || "";
    var direct = PluginUtils.pickBestDirectStream(src);
    var resolvedUrl = (direct && direct.url) ? direct.url : (fallbackUrl || "");

    return JSON.stringify({
        url: resolvedUrl,
        headers: {
            "User-Agent": DEFAULT_UA,
            "Referer": BASE_URL + "/"
        },
        subtitles: [],
        isEmbed: false,
        streamType: "direct",
        candidates: direct ? direct.candidates : []
    });
}

function parseCategoriesResponse(html) {
    var categories = [];
    var parts = (html || "").split(/<li[^>]*id=["']category-[^"']*["'][^>]*>/);
    for (var i = 1; i < parts.length; i++) {
        var linkMatch = parts[i].match(/href=["']\/([^"']+)[\/]?["']/);
        var nameMatch = parts[i].match(/<div[^>]*class=["']category-title["'][^>]*>([\s\S]*?)<\/div>/);
        if (linkMatch && nameMatch) {
            var slug = linkMatch[1].replace(/\/+$/, "");
            var name = PluginUtils.cleanText(nameMatch[1]);
            categories.push({ name: name, slug: slug });
        }
    }
    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
