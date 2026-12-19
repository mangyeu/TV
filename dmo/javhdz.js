// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhd",
        "name": "JavHD",
        "version": "1.1.0",
        "baseUrl": "https://javhdz.today",
        "iconUrl": "https://javhdz.today/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "native", // Ưu tiên native/HLS nếu bóc được stream; app fallback embed nếu cần
        "adBlock": {
            "enabled": true,
            "blockPopups": true,
            "blockedDomains": [
                "doubleclick.net", "googlesyndication.com", "adnxs.com",
                "exoclick.com", "exosrv.com", "juicyads.com", "trafficjunky.com",
                "popads.net", "popcash.net", "hilltopads.net", "propellerads.com",
                "tsyndicate.com", "adtng.com", "plugrush.com", "ero-advertising.com"
            ]
        }
    });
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

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Mới cập nhật', slug: 'recent' },
        { name: 'Không Che', slug: 'uncensored-jav' },
        { name: 'Khử Che', slug: 'reducing-mosaic' },
        { name: 'Vietsub', slug: 'jav-sub' },
        { name: 'Nghiệp Dư', slug: 'amateur' }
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
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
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
        var cleanSlug = slug.replace(/^\/+/, '').replace(/\/+$/, '');
        finalUrl = "https://javhdz.today/" + cleanSlug + "/" + sortPath;
    }

    var params = [isBrowse ? "ajax=browse_videos" : "ajax=1"];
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
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    if (slug.indexOf("/") === 0) return "https://javhdz.today" + slug;
    return "https://javhdz.today/" + slug;
}

function getUrlCategories() { return "https://javhdz.today/categories/"; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER & STREAM EXTRACTOR (Tối ưu luồng + Lọc quảng cáo)
// =============================================================================

var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

var AD_PATTERNS = [
    /doubleclick\.net/i, /googlesyndication\.com/i, /adnxs\.com/i,
    /exoclick\.com/i, /exosrv\.com/i, /juicyads\.com/i, /trafficjunky\.com/i,
    /popads\.net/i, /popcash\.net/i, /hilltopads\.net/i, /propellerads\.com/i,
    /tsyndicate\.com/i, /adtng\.com/i, /plugrush\.com/i, /ero-advertising\.com/i,
    /vast/i, /vpaid/i, /ima3/i, /preroll/i, /midroll/i, /postroll/i,
    /\/ads(\/|\?|$)/i, /adserver/i, /banner/i, /clickid/i
];

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return text
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/gi, "&")
            .replace(/&quot;/gi, '"')
            .replace(/&#039;|&apos;/gi, "'")
            .replace(/&lt;/gi, "<")
            .replace(/&gt;/gi, ">")
            .replace(/\s+/g, " ")
            .trim();
    },

    decodeBase64: function (input) {
        if (!input) return "";
        try {
            if (typeof atob === 'function') {
                return atob(input.trim());
            }
        } catch (e) {}

        var b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
        var str = String(input).replace(/[^A-Za-z0-9+/=]/g, '').replace(/=+$/, '');
        if (!str || str.length % 4 === 1) return "";

        var output = "";
        for (var bc = 0, bs = 0, buffer, idx = 0; (buffer = str.charAt(idx++)); ) {
            buffer = b64chars.indexOf(buffer);
            if (~buffer) {
                bs = bc % 4 ? bs * 64 + buffer : buffer;
                if (bc++ % 4) {
                    output += String.fromCharCode(255 & bs >> (-2 * bc & 6));
                }
            }
        }
        return output;
    },

    normalizeUrl: function (url, baseUrl) {
        if (!url) return "";
        var u = String(url).trim().replace(/\\\//g, "/");
        if (u.indexOf("//") === 0) return "https:" + u;
        if (u.indexOf("http") === 0) return u;
        if (!baseUrl) return u;
        try {
            var originMatch = baseUrl.match(/^(https?:\/\/[^\/]+)/i);
            var origin = originMatch ? originMatch[1] : "https://javhdz.today";
            if (u.indexOf("/") === 0) return origin + u;
            return origin + "/" + u;
        } catch (e) {
            return u;
        }
    },

    isAdUrl: function (url) {
        if (!url) return true;
        var lower = String(url).toLowerCase();
        for (var i = 0; i < AD_PATTERNS.length; i++) {
            if (AD_PATTERNS[i].test(lower)) return true;
        }
        return false;
    },

    buildHeaders: function (refererUrl) {
        var ref = refererUrl || "https://javhdz.today/";
        var originMatch = ref.match(/^(https?:\/\/[^\/]+)/i);
        return {
            "User-Agent": DEFAULT_UA,
            "Referer": ref,
            "Origin": originMatch ? originMatch[1] : "https://javhdz.today"
        };
    },

    extractStreams: function (html, baseUrl) {
        if (!html) return [];
        var cleanHtml = html
            .replace(/<script[^>]*>(?:[\s\S]*?)(?:popunder|onclick|adsby|googlesyndication|exoclick|juicyads|hilltopads)[\s\S]*?<\/script>/gi, "")
            .replace(/\\\//g, "/");

        var candidates = [];
        var seen = {};

        function addCandidate(rawUrl, quality, mimeType, priority) {
            var url = PluginUtils.normalizeUrl(rawUrl, baseUrl);
            if (!url || PluginUtils.isAdUrl(url)) return;
            if (seen[url]) return;
            seen[url] = true;
            candidates.push({
                url: url,
                quality: quality || "AUTO",
                mimeType: mimeType || (url.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "video/mp4"),
                priority: priority || 50
            });
        }

        // 1. Ưu tiên cao nhất: HLS (.m3u8)
        var m3u8Regex = /(?:file|src|hls|url|source)?["']?\s*[:=]\s*["'](https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/gi;
        var match;
        while ((match = m3u8Regex.exec(cleanHtml)) !== null) {
            addCandidate(match[1], "HLS", "application/x-mpegURL", 100);
        }

        // 2. MP4 / Direct video (kèm nhận diện độ phân giải nếu có)
        var mp4Regex = /(?:file|src|url|source)?["']?\s*[:=]\s*["'](https?:\/\/[^\s"'<>]+\.(?:mp4|m4v|webm)(?:\?[^\s"'<>]*)?)/gi;
        while ((match = mp4Regex.exec(cleanHtml)) !== null) {
            var u = match[1];
            var qMatch = u.match(/(2160|1440|1080|720|480|360)p?/i);
            addCandidate(u, qMatch ? (qMatch[1] + "p") : "HD", "video/mp4", 80);
        }

        // 3. Thẻ <source src="...">
        var sourceTagRegex = /<source[^>]+src=["']([^"']+)["'][^>]*(?:label=["']([^"']+)["']|res=["']([^"']+)["'])?/gi;
        while ((match = sourceTagRegex.exec(cleanHtml)) !== null) {
            var label = match[2] || match[3] || "HD";
            var isHls = match[1].indexOf(".m3u8") !== -1;
            addCandidate(match[1], label, isHls ? "application/x-mpegURL" : "video/mp4", isHls ? 95 : 75);
        }

        candidates.sort(function (a, b) { return b.priority - a.priority; });
        return candidates;
    },

    extractSubtitles: function (html, baseUrl) {
        if (!html) return [];
        var subs = [];
        var trackRegex = /<track[^>]+src=["']([^"']+\.(?:vtt|srt))["'][^>]*(?:srclang=["']([^"']*)["'])?[^>]*(?:label=["']([^"']*)["'])?/gi;
        var m;
        while ((m = trackRegex.exec(html)) !== null) {
            subs.push({
                url: PluginUtils.normalizeUrl(m[1], baseUrl),
                lang: m[2] || "vi",
                label: m[3] || "Subtitles"
            });
        }
        return subs;
    },

    extractEmbedUrl: function (html, baseUrl) {
        if (!html) return "";

        // Ưu tiên iframe có id/class liên quan player
        var iframeRegex = /<iframe[^>]+src=["']([^"']+)["'][^>]*>/gi;
        var m;
        var fallback = "";
        while ((m = iframeRegex.exec(html)) !== null) {
            var candidate = PluginUtils.normalizeUrl(m[1], baseUrl);
            if (PluginUtils.isAdUrl(candidate)) continue;
            if (/player|embed|stream|video|e\/|v\//i.test(candidate)) {
                return candidate;
            }
            if (!fallback) fallback = candidate;
        }
        return fallback;
    }
};

function parseListResponse(html) {
    try {
        var responseHtml = html || "";
        var paginationHtml = "";

        if (responseHtml.trim().indexOf('{') === 0) {
            try {
                var data = JSON.parse(responseHtml);
                if (data && data.html) {
                    responseHtml = data.html;
                    if (data.pagination) paginationHtml = data.pagination;
                }
            } catch (e) {}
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

            var slug = fullUrl;
            if (slug && slug.indexOf('/') === 0) slug = slug.substring(1);

            var thumb = "";
            var imgMatch = itemHtml.match(/<img([^>]+)>/);
            if (imgMatch) {
                var imgAttrs = imgMatch[1];
                var srcM = imgAttrs.match(/src=["']([^"']+)["']/);
                var dataSrcM = imgAttrs.match(/data-src=["']([^"']+)["']/);
                thumb = (dataSrcM && dataSrcM[1]) ? dataSrcM[1] : (srcM ? srcM[1] : "");
            }

            if (slug && !PluginUtils.isAdUrl(slug)) {
                var rawTitle = PluginUtils.cleanText(title);
                var durationMatch = itemHtml.match(/<span[^>]*class=["']video-overlay badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
                var duration = durationMatch ? PluginUtils.cleanText(durationMatch[1]) : "";

                var codeMatch = itemHtml.match(/<span[^>]*class=["']video-overlay1 badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
                var code = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "";

                var labels = [];
                if (duration) labels.push(duration);
                if (code) labels.push(code);

                if (!moviesMap[slug]) {
                    moviesMap[slug] = {
                        id: slug,
                        title: rawTitle || "Phim không tiêu đề",
                        posterUrl: PluginUtils.normalizeUrl(thumb),
                        backdropUrl: PluginUtils.normalizeUrl(thumb),
                        year: 0,
                        quality: "HD",
                        episode_current: labels.join(" | ") || "HD",
                        lang: "Vietsub"
                    };
                }
            }
        }

        var movies = [];
        for (var key in moviesMap) {
            if (moviesMap.hasOwnProperty(key)) movies.push(moviesMap[key]);
        }

        var totalPages = 1;
        var currentPage = 1;
        var paginationSrc = paginationHtml || responseHtml;
        var paginationBlock = paginationSrc.match(/<ul[^>]*class="[^"]*pagination[^"]*"[^>]*>([\s\S]*?)<\/ul>/);
        var pagNav = paginationBlock ? paginationBlock[1] : paginationHtml;

        if (pagNav) {
            var activeMatch = pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<(?:a|span)[^>]*>(\d+)<\/(?:a|span)>/i);
            if (activeMatch) currentPage = parseInt(activeMatch[1]) || 1;

            var pageMatches = pagNav.match(/(?:href="[^"]*\/(\d+)\/?[^"]*"|(?:[?&]|&)page=(\d+))/g) || [];
            for (var j = 0; j < pageMatches.length; j++) {
                var numM = pageMatches[j].match(/(?:\/(\d+)\/?|page=(\d+))/);
                var p = parseInt((numM && (numM[1] || numM[2])) || "1");
                if (p > totalPages) totalPages = p;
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
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
        var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "";

        var descMatch = html.match(/<p[^>]*class=["']description["'][^>]*>([\s\S]*?)<\/p>/);
        var description = descMatch ? PluginUtils.cleanText(descMatch[1]) : "";

        var servers = [];
        var seenUrls = {};

        function addServer(name, url) {
            var norm = PluginUtils.normalizeUrl(url);
            if (!norm || PluginUtils.isAdUrl(norm) || seenUrls[norm]) return;
            seenUrls[norm] = true;
            servers.push({
                name: name || "Server",
                episodes: [{ id: norm, name: "Full", slug: "full" }]
            });
        }

        // Bắt button_choice_server không phụ thuộc thứ tự attribute
        var btnRegex = /<button[^>]*class=["'][^"']*button_choice_server[^"']*["'][^>]*>/gi;
        var btnMatch;
        while ((btnMatch = btnRegex.exec(html)) !== null) {
            var tag = btnMatch[0];
            var embedM = tag.match(/data-embed=["']([^"']+)["']/i);
            var nameM = tag.match(/data-name=["']([^"']+)["']/i);
            if (embedM && embedM[1]) {
                var decoded = PluginUtils.decodeBase64(embedM[1]) || embedM[1];
                addServer(nameM ? PluginUtils.cleanText(nameM[1]) : "Server", decoded);
            }
        }

        // Fallback: stream trực tiếp nếu có sẵn trong trang detail
        var directStreams = PluginUtils.extractStreams(html, "https://javhdz.today/");
        for (var s = 0; s < directStreams.length; s++) {
            addServer("Direct (" + directStreams[s].quality + ")", directStreams[s].url);
        }

        // Fallback: main-player / iframe
        if (servers.length === 0) {
            var embedUrl = PluginUtils.extractEmbedUrl(html, "https://javhdz.today/");
            if (embedUrl) {
                addServer("Embed Server", embedUrl);
            }
        }

        var thumbMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/);
        var thumb = thumbMatch ? PluginUtils.normalizeUrl(thumbMatch[1]) : "";

        var codeMatch = html.match(/Label:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
        var code = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "Full";

        var categoryRegex = /<a[^>]*href=["']\/([^"']+)["'][^>]*><i[^>]*class=["']fa fa-th-list["'][^>]*><\/i>([^<]+)<\/a>/g;
        var categoriesArr = [];
        var catMatch;
        while ((catMatch = categoryRegex.exec(html)) !== null) {
            categoriesArr.push(PluginUtils.cleanText(catMatch[2]));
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
            duration: "",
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

function parseDetailResponse(html, sourceUrl) {
    try {
        var baseUrl = sourceUrl || "https://javhdz.today/";
        var streams = PluginUtils.extractStreams(html, baseUrl);
        var subs = PluginUtils.extractSubtitles(html, baseUrl);

        if (streams.length > 0) {
            var best = streams[0];
            return JSON.stringify({
                url: best.url,
                streams: streams,
                headers: PluginUtils.buildHeaders(baseUrl),
                subtitles: subs,
                isEmbed: false,
                mimeType: best.mimeType
            });
        }

        var embedUrl = PluginUtils.extractEmbedUrl(html, baseUrl) || baseUrl;
        return JSON.stringify({
            url: embedUrl,
            headers: PluginUtils.buildHeaders("https://javhdz.today/"),
            subtitles: subs,
            isEmbed: !PluginUtils.isAdUrl(embedUrl)
        });
    } catch (e) {
        return JSON.stringify({
            url: sourceUrl || "",
            headers: PluginUtils.buildHeaders("https://javhdz.today/"),
            subtitles: [],
            isEmbed: false
        });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var baseUrl = sourceUrl || "https://javhdz.today/";
        var streams = PluginUtils.extractStreams(html, baseUrl);
        var subs = PluginUtils.extractSubtitles(html, baseUrl);

        if (streams.length > 0) {
            var best = streams[0];
            return JSON.stringify({
                url: best.url,
                streams: streams,
                headers: PluginUtils.buildHeaders(baseUrl),
                subtitles: subs,
                isEmbed: false,
                mimeType: best.mimeType
            });
        }

        // Nếu embed trả về iframe lồng nhau thì báo isEmbed: true để app fetch tiếp lớp trong
        var nestedEmbed = PluginUtils.extractEmbedUrl(html, baseUrl);
        if (nestedEmbed) {
            return JSON.stringify({
                url: nestedEmbed,
                headers: PluginUtils.buildHeaders(baseUrl),
                subtitles: subs,
                isEmbed: true
            });
        }

        // Không bóc được luồng trực tiếp: giữ isEmbed đúng theo sourceUrl (tránh trả nhầm mimeType m3u8)
        var isSafeEmbed = Boolean(sourceUrl) && !PluginUtils.isAdUrl(sourceUrl);
        return JSON.stringify({
            url: isSafeEmbed ? sourceUrl : "",
            headers: PluginUtils.buildHeaders(baseUrl),
            subtitles: subs,
            isEmbed: isSafeEmbed
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseCategoriesResponse(html) {
    var categories = [];
    var parts = html.split(/<li[^>]*id=["']category-[^"']*["'][^>]*>/);
    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];
        var linkMatch = itemHtml.match(/href=["']\/([^"']+)[\/]?["']/);
        var nameMatch = itemHtml.match(/<div[^>]*class=["']category-title["'][^>]*>([\s\S]*?)<\/div>/);

        if (linkMatch && nameMatch) {
            var slug = linkMatch[1].replace(/\/+$/, '');
            categories.push({
                name: PluginUtils.cleanText(nameMatch[1]),
                slug: slug
            });
        }
    }
    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
