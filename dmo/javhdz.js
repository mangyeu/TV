// =============================================================================
// CONFIGURATION & METADATA (Full Menu + Idols + Search by Idol + AdBlock)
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

function isAdContent(str) {
    if (!str) return false;
    var s = String(str);
    for (var i = 0; i < AD_PATTERNS.length; i++) {
        if (AD_PATTERNS[i].test(s)) return true;
    }
    return false;
}

function getManifest() {
    return JSON.stringify({
        "id": "javhd",
        "name": "JavHD",
        "version": "1.1.0",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "embedtoexoplay"
    });
}

function getPrimaryCategories() {
    return JSON.stringify([
        // Các trang chính trên web
        { name: 'Mới cập nhật (Recent)', slug: 'recent' },
        { name: 'Xem nhiều hôm nay', slug: 'popular/today' },
        { name: 'Xem nhiều tuần này', slug: 'popular/week' },
        { name: 'Xem nhiều tháng này', slug: 'popular/month' },
        { name: 'Xem nhiều nhất (All)', slug: 'popular/year' },
        { name: 'Đánh giá cao (Rated)', slug: 'rated/year' },
        { name: 'Ngày phát hành (Release Day)', slug: 'releaseday' },
        { name: 'Tất cả thể loại (Categories)', slug: 'categories' },

        // Mục Idol AV & tìm kiếm theo Idol
        { name: '★ Tất cả Idol AV (Pornstars)', slug: 'pornstar' },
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

        // Các chuyên mục phổ biến
        { name: 'Không Che (Uncensored)', slug: 'uncensored-jav' },
        { name: 'Khử Che (Reducing Mosaic)', slug: 'reducing-mosaic' },
        { name: 'Vietsub / Engsub', slug: 'jav-sub' },
        { name: 'Chinese Sub', slug: 'chinese-subtitle' },
        { name: 'Nghiệp Dư (Amateur)', slug: 'amateur' },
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
        { name: 'Nasty', slug: 'nasty' },
        { name: 'Hardcore', slug: 'hardcore' },
        { name: 'FC2PPV', slug: 'channel/fc2ppv' }
    ]);
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'popular/today', title: 'Xem Nhiều Hôm Nay', type: 'Horizontal', path: '' },
        { slug: 'pornstar', title: '★ Danh Sách Idol AV', type: 'Horizontal', path: '' },
        { slug: 'uncensored-jav', title: 'Jav Uncensored', type: 'Horizontal', path: '' },
        { slug: 'reducing-mosaic', title: 'Reducing Mosaic', type: 'Horizontal', path: '' },
        { slug: 'jav-sub', title: 'Jav Sub', type: 'Horizontal', path: '' },
        { slug: 'releaseday', title: 'New Release Day', type: 'Horizontal', path: '' },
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
            { name: "★ Tất cả Idol AV", value: "pornstar" },
            { name: "Idol: Yua Mikami", value: "pornstar/yua-mikami" },
            { name: "Idol: Eimi Fukada", value: "pornstar/eimi-fukada" },
            { name: "Idol: Hatano Yui", value: "pornstar/hatano-yui" },
            { name: "Idol: Matsumoto Ichika", value: "pornstar/matsumoto-ichika" },
            { name: "Idol: Hasumi Kurea", value: "pornstar/hasumi-kurea" },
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
            { name: "Cosplay", value: "cosplay" },
            { name: "Debut Production", value: "debut-production" },
            { name: "Solowork", value: "solowork" },
            { name: "Nasty", value: "nasty" },
            { name: "Hardcore", value: "hardcore" }
        ]
    });
}

// =============================================================================
// URL GENERATION
// =============================================================================

function slugifyIdolName(keyword) {
    return String(keyword || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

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
        finalUrl = BASE_URL + "/" + filters.category + "/" + sortPath;
    } else if (!slug || slug === 'recent') {
        finalUrl = BASE_URL + "/recent/";
    } else if (slug.indexOf("http") === 0) {
        finalUrl = slug.replace(/\/+$/, '') + '/';
    } else {
        var cleanSlug = String(slug).replace(/^\/+|\/+$/g, '');
        finalUrl = BASE_URL + "/" + cleanSlug + "/" + sortPath;
    }

    var params = [];
    params.push(isBrowse ? "ajax=browse_videos" : "ajax=1");
    if (page > 1) {
        params.push("page=" + page);
    }

    var separator = (finalUrl.indexOf('?') !== -1) ? '&' : '?';
    return finalUrl + separator + params.join('&');
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page) || 1;
    var rawKw = String(keyword || "").trim();

    // Nếu người dùng nhập dạng "idol: ten dien vien" -> chuyển thẳng sang trang /pornstar/<slug>/
    var idolPrefixMatch = rawKw.match(/^(?:idol|pornstar|dien vien|diễn viên)\s*:\s*(.+)$/i);
    if (idolPrefixMatch) {
        var idolSlug = slugifyIdolName(idolPrefixMatch[1]);
        if (idolSlug) {
            return BASE_URL + "/pornstar/" + idolSlug + "/" + (page > 1 ? ("?page=" + page) : "");
        }
    }

    var url = BASE_URL + "/search/video/?s=" + encodeURIComponent(rawKw) + "&ajax=1";
    if (page > 1) {
        url += "&page=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    if (!slug || isAdContent(slug)) return BASE_URL;
    if (slug.indexOf("http") === 0) return slug;
    if (slug.indexOf("/") === 0) return BASE_URL + slug;
    return BASE_URL + "/" + slug;
}

function getUrlCategories() { return BASE_URL + "/categories/"; }
function getUrlCountries() { return BASE_URL + "/pornstar/"; }
function getUrlYears() { return BASE_URL + "/releaseday/"; }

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
        var u = String(url).trim();
        if (!u || isAdContent(u)) return "";
        if (u.indexOf("//") === 0) return "https:" + u;
        if (u.indexOf("/") === 0) return BASE_URL + u;
        return u;
    }
};

function parseIdolItems(responseHtml) {
    var idols = [];
    var seen = {};

    // Dạng thẻ <li ...> hoặc <div> chứa /pornstar/<slug>/
    var idolLinkRegex = /<a[^>]*href=["'](?:https?:\/\/[^"'\/]+)?\/pornstar\/([^"'\/?#]+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
    var match;
    while ((match = idolLinkRegex.exec(responseHtml)) !== null) {
        var idolSlug = match[1].replace(/^\/+|\/+$/g, '');
        var inner = match[2];
        var fullTag = match[0];

        if (!idolSlug || idolSlug === 'pornstar' || seen[idolSlug]) continue;
        if (isAdContent(idolSlug) || isAdContent(inner)) continue;

        var imgMatch = inner.match(/<img[^>]+>/i) || fullTag.match(/<img[^>]+>/i);
        var thumb = "";
        if (imgMatch) {
            var srcM = imgMatch[0].match(/(?:data-src|data-original|src)=["']([^"']+)["']/i);
            if (srcM && srcM[1]) thumb = PluginUtils.normalizeUrl(srcM[1]);
        }

        var titleAttr = fullTag.match(/title=["']([^"']+)["']/i);
        var titleDiv = inner.match(/<(?:div|span|p|h\d)[^>]*class=["'][^"']*(?:title|name|pornstar)[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|span|p|h\d)>/i);
        var name = titleAttr ? PluginUtils.cleanText(titleAttr[1]) :
                   (titleDiv ? PluginUtils.cleanText(titleDiv[1]) : PluginUtils.cleanText(inner));

        if (name && name.length < 80 && !isAdContent(name)) {
            seen[idolSlug] = true;
            idols.push({
                id: "pornstar/" + idolSlug,
                title: "★ " + name,
                posterUrl: thumb,
                backdropUrl: thumb,
                year: 0,
                quality: "IDOL",
                episode_current: "Idol AV",
                lang: "Vietsub"
            });
        }
    }

    return idols;
}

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
        } catch (e) {}
    }

    var moviesMap = {};
    var parts = responseHtml.split(/<li[^>]*id=["']video-[^"']*["'][^>]*>/);

    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];
        if (isAdContent(itemHtml)) continue;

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

        var slug = fullUrl;
        if (slug && slug.indexOf('/') === 0) slug = slug.substring(1);

        var thumb = "";
        var imgMatch = itemHtml.match(/<img([^>]+)>/);
        if (imgMatch) {
            var imgAttrs = imgMatch[1];
            var srcM = imgAttrs.match(/src=["']([^"']+)["']/);
            var dataSrcM = imgAttrs.match(/data-src=["']([^"']+)["']/);
            var rawThumb = (dataSrcM && dataSrcM[1]) ? dataSrcM[1] : (srcM ? srcM[1] : "");
            thumb = PluginUtils.normalizeUrl(rawThumb);
        }

        var rawTitle = PluginUtils.cleanText(title);
        if (slug && !isAdContent(slug) && !isAdContent(rawTitle) && !isAdContent(thumb)) {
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
            }
        }
    }

    var movies = [];
    for (var key in moviesMap) {
        if (moviesMap.hasOwnProperty(key)) {
            movies.push(moviesMap[key]);
        }
    }

    // Nếu không có video nào (ví dụ đang ở trang /pornstar/ hoặc tìm kiếm tên Idol), trả về danh sách Idol
    if (movies.length === 0) {
        movies = parseIdolItems(responseHtml);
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
            var serverName = serverMatch[2];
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
            } catch (e) {}

            if (decodedUrl && !isAdContent(decodedUrl) && !isAdContent(serverName)) {
                foundServer = true;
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
                        if (!isAdContent(embedUrl)) {
                            servers.push({
                                name: "Embed Server",
                                episodes: [{
                                    id: embedUrl,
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
            if (ultimateMatch && !isAdContent(ultimateMatch[1])) {
                servers.push({
                    name: "Default Embed",
                    episodes: [{
                        id: ultimateMatch[1],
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

        var thumbMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/);
        var thumb = (thumbMatch && !isAdContent(thumbMatch[1])) ? thumbMatch[1] : "";

        var codeMatch = html.match(/Label:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
        var code = codeMatch ? codeMatch[1].replace(/<[^>]+>/g, '').trim() : "Full";

        var castsArr = [];
        var castRegex = /<a[^>]*href=["'](?:https?:\/\/[^"'\/]+)?\/pornstar\/[^"']+["'][^>]*>([\s\S]*?)<\/a>/gi;
        var castMatch;
        while ((castMatch = castRegex.exec(html)) !== null) {
            var castName = PluginUtils.cleanText(castMatch[1]);
            if (castName && !isAdContent(castName) && castsArr.indexOf(castName) === -1) {
                castsArr.push(castName);
            }
        }

        var categoryRegex = /<a[^>]*href=["']\/([^"']+)["'][^>]*><i[^>]*class=["']fa fa-th-list["'][^>]*><\/i>([^<]+)<\/a>/g;
        var categoriesArr = [];
        var catMatch;
        while ((catMatch = categoryRegex.exec(html)) !== null) {
            var catName = catMatch[2].replace(/<[^>]+>/g, '').trim();
            if (catName && !isAdContent(catName)) {
                categoriesArr.push(catName);
            }
        }

        return JSON.stringify({
            id: "",
            title: title.replace(/<[^>]+>/g, '').trim(),
            posterUrl: thumb,
            backdropUrl: thumb,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            year: 0,
            rating: 0,
            casts: castsArr.join(", "),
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
        var hostUrl = (fallbackUrl && !isAdContent(fallbackUrl)) ? fallbackUrl : "";

        var mainPlayerStr = 'id="main-player"';
        var idxMain = html.indexOf(mainPlayerStr);
        if (idxMain !== -1) {
            var srcStr = 'src="';
            var idxSrc = html.indexOf(srcStr, idxMain);
            if (idxSrc !== -1 && idxSrc - idxMain < 500) {
                var startUrl = idxSrc + srcStr.length;
                var endUrl = html.indexOf('"', startUrl);
                if (endUrl !== -1) {
                    var candidate = html.substring(startUrl, endUrl);
                    if (!isAdContent(candidate)) {
                        hostUrl = candidate;
                    }
                }
            }
        }

        return JSON.stringify({
            url: hostUrl,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Referer": BASE_URL + "/"
            },
            subtitles: [],
            isEmbed: true,
            embedRegex: "['\"](https?:\\/\\/[^\\s'\"]+\\.m3u8[^'\"]*)['\"]"
        });
    } catch (e) {
        return JSON.stringify({ url: fallbackUrl || "", headers: {}, subtitles: [] });
    }
}

function parseEmbedResponse(html, fallbackUrl) {
    var safeUrl = (fallbackUrl && !isAdContent(fallbackUrl)) ? fallbackUrl : "";
    return JSON.stringify({
        url: safeUrl,
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Referer": BASE_URL + "/"
        },
        subtitles: [],
        isEmbed: false
    });
}

function parseCategoriesResponse(html) {
    var categories = [];
    var seen = {};

    // Thêm nhanh mục Idol AV và các trang chính lên đầu danh sách menu động
    var quickItems = [
        { name: "★ Tất cả Idol AV", slug: "pornstar" },
        { name: "Mới cập nhật", slug: "recent" },
        { name: "Xem nhiều hôm nay", slug: "popular/today" },
        { name: "Ngày phát hành", slug: "releaseday" }
    ];
    for (var q = 0; q < quickItems.length; q++) {
        seen[quickItems[q].slug] = true;
        categories.push(quickItems[q]);
    }

    var parts = html.split(/<li[^>]*id=["']category-[^"']*["'][^>]*>/);
    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];
        if (isAdContent(itemHtml)) continue;

        var linkMatch = itemHtml.match(/href=["']\/([^"']+)[\/]?["']/);
        var nameMatch = itemHtml.match(/<div[^>]*class=["']category-title["'][^>]*>([\s\S]*?)<\/div>/);

        if (linkMatch && nameMatch) {
            var slug = linkMatch[1].replace(/^\/+|\/+$/g, '');
            var name = PluginUtils.cleanText(nameMatch[1]);
            if (slug && name && !seen[slug] && !isAdContent(slug) && !isAdContent(name)) {
                seen[slug] = true;
                categories.push({
                    name: name,
                    slug: slug
                });
            }
        }
    }

    // Fallback nếu trang /categories/ dùng cấu trúc link khác
    if (categories.length <= quickItems.length) {
        var linkRegex = /<a[^>]*href=["'](?:https?:\/\/[^"'\/]+)?\/((?:pornstar|channel)\/[a-z0-9-]+|[a-z0-9-]+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
        var m;
        var ignoreSlugs = ["recent", "popular", "rated", "releaseday", "categories", "pornstar", "channels", "search", "login", "signup", "dmca", "privacy", "terms"];
        while ((m = linkRegex.exec(html)) !== null) {
            var s = m[1].replace(/^\/+|\/+$/g, '');
            var n = PluginUtils.cleanText(m[2]);
            if (!s || !n || n.length > 40 || seen[s] || ignoreSlugs.indexOf(s) !== -1) continue;
            if (isAdContent(s) || isAdContent(n)) continue;
            seen[s] = true;
            categories.push({ name: n, slug: s });
        }
    }

    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
