// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhd",
        "name": "JavHD",
        "version": "1.0.9",
        "baseUrl": "https://javhdz.today",
        "iconUrl": "https://javhdz.today/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "embedtoexoplay"
    });
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Mới cập nhật', slug: 'recent' },
        { name: 'Không Che', slug: 'uncensored-jav' },
        { name: 'Khử Che', slug: 'reducing-mosaic' },
        { name: 'Vietsub', slug: 'jav-sub' },
        { name: 'Nghiệp Dư', slug: 'amateur' }
    ]);
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'popular/today', title: 'Xem Nhiều Hôm Nay', type: 'Horizontal', path: '' },
        { slug: 'uncensored-jav', title: 'Jav Uncensored', type: 'Horizontal', path: '' },
        { slug: 'reducing-mosaic', title: 'Reducing Mosaic', type: 'Horizontal', path: '' },
        { slug: 'jav-sub', title: 'Jav Sub', type: 'Horizontal', path: '' },
        { slug: 'recent', title: 'Video Mới Cập Nhật', type: 'Grid', path: '' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới nhất', value: 'recent' },
            { name: 'Xem nhiều hôm nay', value: 'popular/today' },
            { name: 'Xem nhiều trong tuần', value: 'popular/week' },
            { name: 'Xem nhiều trong tháng', value: 'popular/month' },
            { name: 'Xem nhiều tất cả', value: 'popular/year' },
            { name: 'Nhiều lượt thích', value: 'rated/year' }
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
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page) || 1;
    var sortPath = (filters.sort && filters.sort !== 'recent') ? (filters.sort + '/') : '';

    var targetSlug = slug || 'recent';
    if (filters.category) {
        targetSlug = filters.category;
    }

    var isBrowse = false;
    var browsePrefixes = ['recent', 'popular', 'rated', 'discussed', 'downloaded', 'longest', 'watched'];
    for (var i = 0; i < browsePrefixes.length; i++) {
        if (targetSlug.indexOf(browsePrefixes[i]) === 0) {
            isBrowse = true;
            break;
        }
    }

    var finalUrl = "";
    if (filters.category) {
        finalUrl = "https://javhdz.today/" + filters.category + "/" + sortPath;
    } else if (!slug || slug === 'recent') {
        finalUrl = "https://javhdz.today/recent/";
    } else if (slug.indexOf("http") === 0) {
        finalUrl = slug.replace(/\/+$/, '') + '/';
    } else {
        if (slug.indexOf("/") === 0) {
            slug = slug.replace(/^\/+/, '').replace(/\/+$/, '');
        }
        finalUrl = "https://javhdz.today/" + slug + "/" + sortPath;
    }

    var params = [];
    if (isBrowse) {
        params.push("ajax=browse_videos");
    } else {
        params.push("ajax=1");
    }

    if (page > 1) {
        params.push("page=" + page);
    }

    var separator = (finalUrl.indexOf('?') !== -1) ? '&' : '?';
    return finalUrl + separator + params.join('&');
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page) || 1;
    var url = "https://javhdz.today/search/video/?s=" + encodeURIComponent(keyword) + "&ajax=1";
    if (page > 1) {
        url += "&page=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    if (slug.indexOf("http") === 0) return slug;
    if (slug.indexOf("/") === 0) return "https://javhdz.today" + slug;
    return "https://javhdz.today/" + slug;
}

function getUrlCategories() { return "https://javhdz.today/categories/"; }
function getUrlCountries() { return "https://javhdz.today/"; }
function getUrlYears() { return "https://javhdz.today/"; }

// =============================================================================
// PARSERS
// =============================================================================

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return text.replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/\s+/g, " ")
            .trim();
    },
    normalizeUrl: function (url) {
        if (!url) return "";
        var u = String(url).trim().replace(/&amp;/g, "&");
        if (!u || u.indexOf("data:image") === 0) return "";
        if (u.indexOf("//") === 0) return "https:" + u;
        if (u.indexOf("http://") === 0 || u.indexOf("https://") === 0) return u;
        if (u.indexOf("/") === 0) return "https://javhdz.today" + u;
        return "https://javhdz.today/" + u;
    },
    extractImageFromHtml: function (html) {
        if (!html) return "";
        var imgTags = html.match(/<img\b[^>]*>/gi) || [];
        var attrsList = ["data-src", "data-original", "data-lazy-src", "data-lazy", "data-bg", "src", "data-srcset", "srcset"];

        for (var i = 0; i < imgTags.length; i++) {
            var tag = imgTags[i];
            for (var a = 0; a < attrsList.length; a++) {
                var attr = attrsList[a];
                var re = new RegExp("\\b" + attr + "\\s*=\\s*[\"']([^\"']+)[\"']", "i");
                var m = tag.match(re);
                if (m && m[1]) {
                    var val = m[1].trim();
                    if (attr.indexOf("srcset") !== -1) {
                        val = val.split(",")[0].trim().split(/\s+/)[0];
                    }
                    var norm = this.normalizeUrl(val);
                    if (norm && !this.isAdLink(norm) && norm.indexOf("blank") === -1 && norm.indexOf("placeholder") === -1) {
                        return norm;
                    }
                }
            }
        }

        var styleMatch = html.match(/(?:data-poster|poster|data-background|background-image)\s*[:=]\s*["']?url?\(["']?([^"')\s]+)["']?\)?/i);
        if (styleMatch && styleMatch[1]) {
            var bgNorm = this.normalizeUrl(styleMatch[1]);
            if (bgNorm && !this.isAdLink(bgNorm)) return bgNorm;
        }
        return "";
    },
    isAdLink: function (url) {
        if (!url) return false;
        var u = String(url).toLowerCase();
        var adPatterns = [
            "doubleclick.net",
            "googlesyndication.com",
            "googleadservices.com",
            "adservice.google",
            "googletagmanager.com",
            "adnxs.com",
            "popads.net",
            "popcash.net",
            "propellerads.com",
            "exoclick.com",
            "juicyads.com",
            "trafficjunky.com",
            "hilltopads.com",
            "clickadu.com",
            "revcontent.com",
            "mgid.com",
            "taboola.com",
            "outbrain.com",
            "tsyndicate.com",
            "adtng.com",
            "bidgear.com",
            "imasdk.googleapis.com",
            "/ads/",
            "/adserver",
            "preroll",
            "vast",
            "utm_source=ad",
            "clickid="
        ];
        for (var i = 0; i < adPatterns.length; i++) {
            if (u.indexOf(adPatterns[i]) !== -1) {
                return true;
            }
        }
        return false;
    },
    sanitizeLink: function (url, fallbackUrl) {
        if (!url) return fallbackUrl ? this.normalizeUrl(fallbackUrl) : "";
        var norm = this.normalizeUrl(url);
        if (!norm || this.isAdLink(norm)) return fallbackUrl ? this.normalizeUrl(fallbackUrl) : "";
        return norm;
    },
    prioritizeServers: function (servers, preferredName) {
        if (!servers || servers.length <= 1) return servers;
        var target = String(preferredName || "").toLowerCase();
        var priority = [];
        var others = [];
        for (var i = 0; i < servers.length; i++) {
            var srv = servers[i];
            var name = (srv && srv.name) ? String(srv.name).toLowerCase() : "";
            var epUrl = (srv && srv.episodes && srv.episodes[0] && srv.episodes[0].id)
                ? String(srv.episodes[0].id).toLowerCase()
                : "";
            if (name.indexOf(target) !== -1 || epUrl.indexOf(target) !== -1) {
                priority.push(srv);
            } else {
                others.push(srv);
            }
        }
        return priority.concat(others);
    },
    formatServerListSummary: function (servers) {
        if (!servers || !servers.length) return "";
        var names = [];
        for (var i = 0; i < servers.length; i++) {
            var n = servers[i] && servers[i].name ? PluginUtils.cleanText(servers[i].name) : "";
            var hasLink = servers[i] && servers[i].episodes && servers[i].episodes[0] && servers[i].episodes[0].id;
            if (n && hasLink) {
                names.push((i === 0 ? "★ " : "") + n);
            }
        }
        return names.length ? ("Servers (" + names.length + "): " + names.join(" | ")) : "";
    }
};

function parseListResponse(html) {
    var responseHtml = html || "";
    var paginationHtml = "";

    if (responseHtml.trim().indexOf('{') === 0) {
        try {
            var data = JSON.parse(responseHtml);
            if (data && data.html) {
                responseHtml = data.html;
                if (data.pagination) {
                    paginationHtml = data.pagination;
                }
            }
        } catch (e) {
            // Fallback to original html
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
            if (attrs.indexOf('thumbnail') !== -1) {
                var linkM = attrs.match(/href=["']([^"']+)["']/);
                var titleM = attrs.match(/title=["']([^"']*)["']/);
                if (linkM) fullUrl = linkM[1];
                if (titleM) title = titleM[1];
                break;
            }
        }

        if (!fullUrl) {
            var anyLink = itemHtml.match(/<a[^>]*href=["']([^"']+)["'][^>]*>/);
            if (anyLink) fullUrl = anyLink[1];
        }

        if (PluginUtils.isAdLink(fullUrl)) {
            continue;
        }

        var slug = fullUrl;
        if (slug && slug.indexOf('https://javhdz.today/') === 0) {
            slug = slug.substring('https://javhdz.today/'.length);
        } else if (slug && slug.indexOf('http://javhdz.today/') === 0) {
            slug = slug.substring('http://javhdz.today/'.length);
        }
        if (slug && slug.indexOf('/') === 0) slug = slug.substring(1);

        var thumb = PluginUtils.extractImageFromHtml(itemHtml);

        if (slug) {
            var rawTitle = PluginUtils.cleanText(title);
            if (!rawTitle) {
                var tMatch = itemHtml.match(/<a[^>]*class=["'][^"']*title[^"']*["'][^>]*>([\s\S]*?)<\/a>/i)
                    || itemHtml.match(/<span[^>]*class=["'][^"']*title[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
                if (tMatch) rawTitle = PluginUtils.cleanText(tMatch[1]);
            }

            var durationMatch = itemHtml.match(/<span[^>]*class=["']video-overlay badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
            var duration = durationMatch ? PluginUtils.cleanText(durationMatch[1]) : "";

            var codeMatch = itemHtml.match(/<span[^>]*class=["']video-overlay1 badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
            var code = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "";

            var labels = [];
            if (duration) labels.push(duration);
            if (code) labels.push(code);

            var labelText = labels.join(" | ") || "HD";

            if (!moviesMap[slug]) {
                moviesMap[slug] = {
                    id: slug,
                    title: rawTitle || "Phim không tiêu đề",
                    posterUrl: thumb,
                    backdropUrl: thumb,
                    year: 0,
                    quality: "HD",
                    episode_current: labelText,
                    lang: "Vietsub"
                };
            } else if (!moviesMap[slug].posterUrl && thumb) {
                moviesMap[slug].posterUrl = thumb;
                moviesMap[slug].backdropUrl = thumb;
            }
        }
    }

    var movies = [];
    for (var key in moviesMap) {
        if (moviesMap.hasOwnProperty(key)) {
            movies.push(moviesMap[key]);
        }
    }

    var totalPages = 1;
    var currentPage = 1;

    var paginationSrc = paginationHtml || responseHtml;
    var pagNav = "";
    var paginationBlock = paginationSrc.match(/<ul[^>]*class="[^"]*pagination[^"]*"[^>]*>([\s\S]*?)<\/ul>/);
    if (paginationBlock) {
        pagNav = paginationBlock[1];
    } else if (paginationHtml) {
        pagNav = paginationHtml;
    }

    if (pagNav) {
        var activeMatch = pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<a[^>]*>(\d+)<\/a>/i)
            || pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<span[^>]*>(\d+)<\/span>/i);
        if (activeMatch) {
            currentPage = parseInt(activeMatch[1]) || 1;
        }

        var pageLinks = pagNav.match(/href="[^"]*\/(\d+)\/?[^"]*"/g);
        if (pageLinks) {
            for (var j = 0; j < pageLinks.length; j++) {
                var pMatch = pageLinks[j].match(/\/(\d+)\/?"/);
                if (pMatch) {
                    var p = parseInt(pMatch[1]);
                    if (p > totalPages) totalPages = p;
                }
            }
        }

        var queryPageLinks = pagNav.match(/href="[^"]*(?:[?&]|&amp;)page=(\d+)[^"]*"/g);
        if (queryPageLinks) {
            for (var j = 0; j < queryPageLinks.length; j++) {
                var pMatch = queryPageLinks[j].match(/(?:[?&]|&amp;)page=(\d+)/);
                if (pMatch) {
                    var p = parseInt(pMatch[1]);
                    if (p > totalPages) totalPages = p;
                }
            }
        }
    }

    if (totalPages <= 1) {
        var queryPages = paginationSrc.match(/(?:[?&]|&amp;)page=(\d+)/g);
        if (queryPages) {
            for (var k = 0; k < queryPages.length; k++) {
                var qMatch = queryPages[k].match(/page=(\d+)/) || queryPages[k].match(/(\d+)/);
                if (qMatch) {
                    var qp = parseInt(qMatch[1]);
                    if (qp > totalPages) totalPages = qp;
                }
            }
        }
    }

    return JSON.stringify({
        items: movies,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages || 1,
            totalItems: movies.length,
            itemsPerPage: 20
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
        var title = titleMatch ? titleMatch[1].trim() : "";

        var descMatch = html.match(/<p[^>]*class=["']description["'][^>]*>([\s\S]*?)<\/p>/);
        var description = descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        var servers = [];

        var serverRegex = /<button[^>]*class=["'][^"']*button_choice_server[^"']*["'][^>]*data-embed=["']([^"']+)["'][^>]*data-name=["']([^"']+)["']/gi;
        var b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
        var serverMatch;
        var foundServer = false;

        while ((serverMatch = serverRegex.exec(html)) !== null) {
            var b64url = serverMatch[1];
            var serverName = PluginUtils.cleanText(serverMatch[2]) || "Server";
            var decodedUrl = "";
            try {
                if (typeof atob === 'function') {
                    decodedUrl = atob(b64url);
                } else {
                    var str = String(b64url).replace(/[=]+$/, '');
                    if (str.length % 4 !== 1) {
                        for (var bc = 0, bs, buffer, idx = 0; buffer = str.charAt(idx++); ~buffer && (bs = bc % 4 ? bs * 64 + buffer : buffer, bc++ % 4) ? decodedUrl += String.fromCharCode(255 & bs >> (-2 * bc & 6)) : 0) {
                            buffer = b64chars.indexOf(buffer);
                        }
                    }
                }
            } catch (e) { }

            if (decodedUrl && !PluginUtils.isAdLink(decodedUrl)) {
                foundServer = true;
                servers.push({
                    name: serverName,
                    episodes: [{
                        id: PluginUtils.normalizeUrl(decodedUrl),
                        name: "Full",
                        slug: "full"
                    }]
                });
            }
        }

        if (!foundServer) {
            var mainPlayerStr = 'id="main-player"';
            var idxMain = html.indexOf(mainPlayerStr);
            if (idxMain !== -1) {
                var srcStr = 'src="';
                var idxSrc = html.indexOf(srcStr, idxMain);
                if (idxSrc !== -1 && idxSrc - idxMain < 500) {
                    var startUrl = idxSrc + srcStr.length;
                    var endUrl = html.indexOf('"', startUrl);
                    if (endUrl !== -1) {
                        var embedUrl = html.substring(startUrl, endUrl);
                        if (!PluginUtils.isAdLink(embedUrl)) {
                            servers.push({
                                name: "Embed Server",
                                episodes: [{
                                    id: PluginUtils.normalizeUrl(embedUrl),
                                    name: "Full",
                                    slug: "full"
                                }]
                            });
                            foundServer = true;
                        }
                    }
                }
            }
        }

        if (!foundServer) {
            var ultimateMatch = html.match(/src=["'](https?:\/\/[a-z0-9A-Z.-]+\/(v|e|embed)\/[^"']+)["']/i);
            if (ultimateMatch && !PluginUtils.isAdLink(ultimateMatch[1])) {
                servers.push({
                    name: "Default Embed",
                    episodes: [{
                        id: PluginUtils.normalizeUrl(ultimateMatch[1]),
                        name: "Full",
                        slug: "full"
                    }]
                });
            } else {
                servers.push({
                    name: "Unknown",
                    episodes: [{
                        id: "",
                        name: "Full",
                        slug: "full"
                    }]
                });
            }
        }

        servers = PluginUtils.prioritizeServers(servers, "Mycloudz");

        var serverSummary = PluginUtils.formatServerListSummary(servers);
        var fullDescription = serverSummary
            ? (serverSummary + (description ? "\n\n" + description : ""))
            : description;

        var thumbMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i)
            || html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i);
        var thumb = thumbMatch ? PluginUtils.sanitizeLink(thumbMatch[1], "") : "";
        if (!thumb) {
            thumb = PluginUtils.extractImageFromHtml(html);
        }

        var codeMatch = html.match(/Label:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
        var code = codeMatch ? codeMatch[1].replace(/<[^>]+>/g, '').trim() : "Full";

        var categoryRegex = /<a[^>]*href=["']\/([^"']+)["'][^>]*><i[^>]*class=["']fa fa-th-list["'][^>]*><\/i>([^<]+)<\/a>/g;
        var categoriesArr = [];
        var catMatch;
        while ((catMatch = categoryRegex.exec(html)) !== null) {
            categoriesArr.push(catMatch[2].replace(/<[^>]+>/g, '').trim());
        }

        return JSON.stringify({
            id: "",
            title: title.replace(/<[^>]+>/g, '').trim(),
            posterUrl: thumb,
            backdropUrl: thumb,
            description: fullDescription,
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            year: 0,
            rating: 0,
            casts: "",
            director: "",
            country: "",
            category: categoriesArr.join(", "),
            status: code
        });
    } catch (e) {
        return "null";
    }
}

function parseDetailResponse(html, fallbackUrl) {
    try {
        var safeFallback = PluginUtils.sanitizeLink(fallbackUrl, "");
        var hostUrl = safeFallback;

        var mainPlayerStr = 'id="main-player"';
        var idxMain = html.indexOf(mainPlayerStr);
        if (idxMain !== -1) {
            var srcStr = 'src="';
            var idxSrc = html.indexOf(srcStr, idxMain);
            if (idxSrc !== -1 && idxSrc - idxMain < 500) {
                var startUrl = idxSrc + srcStr.length;
                var endUrl = html.indexOf('"', startUrl);
                if (endUrl !== -1) {
                    var candidateUrl = html.substring(startUrl, endUrl);
                    if (!PluginUtils.isAdLink(candidateUrl)) {
                        hostUrl = PluginUtils.normalizeUrl(candidateUrl);
                    }
                }
            }
        }

        return JSON.stringify({
            url: hostUrl,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Referer": "https://javhdz.today/"
            },
            subtitles: [],
            isEmbed: true,
            embedRegex: "['\"](https?:\\/\\/(?!.*(?:vast|preroll|ads|doubleclick|googlesyndication))[^\\s'\"]+\\.m3u8[^'\"]*)['\"]"
        });
    } catch (e) {
        return JSON.stringify({ url: PluginUtils.sanitizeLink(fallbackUrl, ""), headers: {}, subtitles: [] });
    }
}

function parseEmbedResponse(html, fallbackUrl) {
    var safeUrl = PluginUtils.sanitizeLink(fallbackUrl, "");
    var content = html || "";

    var streamRegex = /['"](https?:\/\/[^'"\s]+\.(?:m3u8|mp4)(?:\?[^'"\s]*)?)['"]/gi;
    var match;
    var cleanStream = "";

    while ((match = streamRegex.exec(content)) !== null) {
        var candidate = PluginUtils.normalizeUrl(match[1]);
        var lower = candidate.toLowerCase();
        if (
            candidate &&
            !PluginUtils.isAdLink(candidate) &&
            lower.indexOf("vast") === -1 &&
            lower.indexOf("preroll") === -1 &&
            lower.indexOf("ads") === -1 &&
            lower.indexOf("skip") === -1
        ) {
            cleanStream = candidate;
            break;
        }
    }

    if (cleanStream) {
        return JSON.stringify({
            url: cleanStream,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Referer": safeUrl || "https://javhdz.today/"
            },
            subtitles: [],
            isEmbed: false
        });
    }

    return JSON.stringify({
        url: safeUrl,
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Referer": "https://javhdz.today/"
        },
        subtitles: [],
        isEmbed: true
    });
}

function parseCategoriesResponse(html) {
    var categories = [];
    var parts = html.split(/<li[^>]*id=["']category-[^"']*["'][^>]*>/);
    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];
        var linkMatch = itemHtml.match(/href=["']\/([^"']+)[\/]?["']/);
        var nameMatch = itemHtml.match(/<div[^>]*class=["']category-title["'][^>]*>([\s\S]*?)<\/div>/);

        if (linkMatch && nameMatch) {
            var slug = linkMatch[1];
            if (PluginUtils.isAdLink(slug)) continue;
            if (slug.endsWith('/')) slug = slug.substring(0, slug.length - 1);
            var name = PluginUtils.cleanText(nameMatch[1]);
            categories.push({
                name: name,
                slug: slug
            });
        }
    }
    return JSON.stringify(categories);
}
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
