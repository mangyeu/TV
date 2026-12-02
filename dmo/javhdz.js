// =============================================================================
// VAAPP Plugin - JavHD (https://javhdz.today)
// =============================================================================

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhd",
        "name": "JavHD",
        "version": "1.1.1",
        "baseUrl": "https://javhdz.today",
        "iconUrl": "https://javhdz.today/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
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
    var page = parseInt(filters.page, 10) || 1;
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
        var cleanSlug = String(slug).replace(/^\/+/, '').replace(/\/+$/, '');
        finalUrl = "https://javhdz.today/" + cleanSlug + "/" + sortPath;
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
    var page = parseInt(filters.page, 10) || 1;
    var url = "https://javhdz.today/search/video/?s=" + encodeURIComponent(keyword || "") + "&ajax=1";
    if (page > 1) {
        url += "&page=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    if (!slug) return "https://javhdz.today/";
    if (slug.indexOf("http") === 0) return slug;
    if (slug.indexOf("/") === 0) return "https://javhdz.today" + slug;
    return "https://javhdz.today/" + slug;
}

function getUrlCategories() { return "https://javhdz.today/categories/"; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER & TIỆN ÍCH
// =============================================================================

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return String(text)
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\\\//g, "/")
            .replace(/\s+/g, " ")
            .trim();
    },

    normalizeUrl: function (url) {
        if (!url) return "";
        var u = String(url).trim().replace(/&amp;/g, "&").replace(/\\\//g, "/");
        if (!u || u.indexOf("data:") === 0 || u.indexOf("javascript:") === 0) return "";
        if (u.indexOf("//") === 0) return "https:" + u;
        if (u.indexOf("http://") === 0 || u.indexOf("https://") === 0) return u;
        if (u.indexOf("/") === 0) return "https://javhdz.today" + u;
        return "https://javhdz.today/" + u;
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
            "imasdk.googleapis.com",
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
            "/ads/",
            "/adserver",
            "preroll",
            "midroll",
            "postroll",
            "vast",
            "skipad",
            "skip_ad",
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

    isAdStreamUrl: function (url) {
        if (!url) return true;
        var u = String(url).toLowerCase();
        if (this.isAdLink(u)) return true;
        var badStreamKeywords = ["vast", "preroll", "midroll", "postroll", "ads", "ad_", "skip", "commercial", "promo"];
        for (var i = 0; i < badStreamKeywords.length; i++) {
            if (u.indexOf(badStreamKeywords[i]) !== -1) {
                return true;
            }
        }
        return false;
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

    decodeBase64: function (b64str) {
        if (!b64str) return "";
        var clean = String(b64str).replace(/\s+/g, "");
        try {
            if (typeof atob === "function") {
                return atob(clean);
            }
        } catch (e) {}

        var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var str = clean.replace(/=+$/, "");
        if (str.length % 4 === 1) return "";
        var output = "";
        for (var bc = 0, bs = 0, buffer, idx = 0; (buffer = str.charAt(idx++)); ) {
            buffer = chars.indexOf(buffer);
            if (~buffer) {
                bs = bc % 4 ? bs * 64 + buffer : buffer;
                if (bc++ % 4) {
                    output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)));
                }
            }
        }
        return output;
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

    extractCleanStream: function (content) {
        if (!content) return null;
        var text = String(content).replace(/\\\//g, "/");

        var varPatterns = [
            /(?:file|src|source|url|hls|m3u8|mp4)\s*[:=]\s*["'](https?:\/\/[^"'\s]+\.(?:m3u8|mp4)(?:\?[^"'\s]*)?)["']/gi,
            /["'](https?:\/\/[^"'\s]+\.(?:m3u8|mp4)(?:\?[^"'\s]*)?)["']/gi
        ];

        for (var p = 0; p < varPatterns.length; p++) {
            var re = varPatterns[p];
            var m;
            while ((m = re.exec(text)) !== null) {
                var candidate = this.normalizeUrl(m[1]);
                if (candidate && !this.isAdStreamUrl(candidate)) {
                    var isHls = candidate.toLowerCase().indexOf(".m3u8") !== -1;
                    return {
                        url: candidate,
                        mimeType: isHls ? "application/x-mpegURL" : "video/mp4"
                    };
                }
            }
        }
        return null;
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

            var slug = fullUrl || "";
            if (slug.indexOf('https://javhdz.today/') === 0) {
                slug = slug.substring('https://javhdz.today/'.length);
            } else if (slug.indexOf('http://javhdz.today/') === 0) {
                slug = slug.substring('http://javhdz.today/'.length);
            }
            if (slug.indexOf('/') === 0) slug = slug.substring(1);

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

                if (!moviesMap[slug]) {
                    moviesMap[slug] = {
                        id: slug,
                        title: rawTitle || "Phim không tiêu đề",
                        posterUrl: thumb,
                        backdropUrl: thumb,
                        year: 0,
                        quality: "HD",
                        status: labels.join(" | ") || "HD"
                    };
                } else if (!moviesMap[slug].posterUrl && thumb) {
                    moviesMap[slug].posterUrl = thumb;
                    moviesMap[slug].backdropUrl = thumb;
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
        var paginationSrc = paginationHtml || responseHtml;
        var pagBlock = paginationSrc.match(/<ul[^>]*class="[^"]*pagination[^"]*"[^>]*>([\s\S]*?)<\/ul>/);
        var pagNav = pagBlock ? pagBlock[1] : paginationHtml;

        if (pagNav) {
            var activeMatch = pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<(?:a|span)[^>]*>(\d+)<\/(?:a|span)>/i);
            if (activeMatch) {
                currentPage = parseInt(activeMatch[1], 10) || 1;
            }
            var pageMatches = pagNav.match(/(?:href="[^"]*\/(\d+)\/?[^"]*"|(?:[?&]|&amp;)page=(\d+))/g) || [];
            for (var j = 0; j < pageMatches.length; j++) {
                var numM = pageMatches[j].match(/(\d+)/);
                if (numM) {
                    var p = parseInt(numM[1], 10);
                    if (p > totalPages) totalPages = p;
                }
            }
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages || 1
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
 * Parse chi tiết phim: hỗ trợ cả nút button_choice_server và khối external-download-link.
 */
function parseMovieDetail(html) {
    try {
        var content = html || "";
        var titleMatch = content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "";

        var descMatch = content.match(/<p[^>]*class=["']description["'][^>]*>([\s\S]*?)<\/p>/i);
        var description = descMatch ? PluginUtils.cleanText(descMatch[1]) : "";

        var servers = [];
        var seenServerKeys = {};

        function addServerItem(srvName, rawUrl) {
            var cleanUrl = PluginUtils.normalizeUrl(rawUrl);
            if (!cleanUrl || PluginUtils.isAdLink(cleanUrl)) return;
            var name = PluginUtils.cleanText(srvName) || "Server";
            var key = name.toLowerCase() + "::" + cleanUrl.toLowerCase();
            if (seenServerKeys[key]) return;
            seenServerKeys[key] = true;

            servers.push({
                name: name,
                episodes: [
                    { id: cleanUrl, name: "Full", slug: "full" }
                ]
            });
        }

        // 1. Lấy các nút chọn server (nếu có)
        var btnRegex = /<button[^>]*class=["'][^"']*button_choice_server[^"']*["'][^>]*>/gi;
        var btnMatch;
        while ((btnMatch = btnRegex.exec(content)) !== null) {
            var tag = btnMatch[0];
            var embedM = tag.match(/data-embed=["']([^"']+)["']/i);
            var nameM = tag.match(/data-name=["']([^"']*)["']/i);
            var decodedUrl = embedM ? PluginUtils.decodeBase64(embedM[1]) : "";
            addServerItem(nameM ? nameM[1] : "Server", decodedUrl || (embedM ? embedM[1] : ""));
        }

        // 2. Lấy các link server dạng external-download-link (F4splay, Mycloudz, Cloudwish, Dooood...)
        var extLinkRegex = /<a[^>]*class=["'][^"']*external-download-link[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
        var extMatch;
        while ((extMatch = extLinkRegex.exec(content)) !== null) {
            var aTag = extMatch[0];
            var innerHtml = extMatch[1] || "";

            var hrefM = aTag.match(/href=["']([^"']+)["']/i);
            if (!hrefM || !hrefM[1]) continue;

            var serverName = "";
            var spanM = innerHtml.match(/<span[^>]*>([\s\S]*?)<\/span>/i);
            if (spanM && spanM[1]) {
                serverName = PluginUtils.cleanText(spanM[1]).replace(/^Open download page on\s+/i, "");
            }
            if (!serverName) {
                var ariaM = aTag.match(/aria-label=["']([^"']+)["']/i);
                if (ariaM && ariaM[1]) {
                    serverName = PluginUtils.cleanText(ariaM[1]).replace(/^Open download page on\s+/i, "");
                }
            }
            if (!serverName) {
                try {
                    var hostMatch = hrefM[1].match(/^https?:\/\/(?:www\.)?([^\/.]+)/i);
                    serverName = hostMatch ? hostMatch[1] : "Server";
                } catch (e) {
                    serverName = "Server";
                }
            }

            addServerItem(serverName, hrefM[1]);
        }

        // 3. Fallback từ #main-player nếu chưa có server nào
        if (servers.length === 0) {
            var mainPlayerIdx = content.indexOf('id="main-player"');
            if (mainPlayerIdx !== -1) {
                var sub = content.substring(mainPlayerIdx, mainPlayerIdx + 600);
                var srcM = sub.match(/src=["']([^"']+)["']/i);
                if (srcM && srcM[1]) {
                    addServerItem("Embed Server", srcM[1]);
                }
            }
        }

        // Ưu tiên Mycloudz trước rồi đến các server tiếp theo
        servers = PluginUtils.prioritizeServers(servers, "Mycloudz");

        var thumbMatch = content.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i)
            || content.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i);
        var thumb = thumbMatch ? PluginUtils.normalizeUrl(thumbMatch[1]) : "";
        if (!thumb || PluginUtils.isAdLink(thumb)) {
            thumb = PluginUtils.extractImageFromHtml(content);
        }

        var codeMatch = content.match(/Label:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
        var statusText = codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "Full";

        var categoryRegex = /<a[^>]*href=["']\/([^"']+)["'][^>]*><i[^>]*class=["']fa fa-th-list["'][^>]*><\/i>([^<]+)<\/a>/gi;
        var categoriesArr = [];
        var catMatch;
        while ((catMatch = categoryRegex.exec(content)) !== null) {
            var catName = PluginUtils.cleanText(catMatch[2]);
            if (catName) categoriesArr.push(catName);
        }

        return JSON.stringify({
            id: "",
            title: title || "Phim không tiêu đề",
            posterUrl: thumb,
            backdropUrl: thumb,
            description: description,
            servers: servers,
            quality: "HD",
            year: 0,
            rating: 0,
            status: statusText,
            duration: "",
            casts: "",
            director: "",
            category: categoriesArr.join(", ")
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

function parseDetailResponse(html) {
    try {
        var content = html || "";
        var stream = PluginUtils.extractCleanStream(content);
        if (stream) {
            return JSON.stringify({
                url: stream.url,
                mimeType: stream.mimeType,
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                    "Referer": "https://javhdz.today/"
                },
                subtitles: [],
                isEmbed: false
            });
        }

        var mainPlayerIdx = content.indexOf('id="main-player"');
        var embedUrl = "";
        if (mainPlayerIdx !== -1) {
            var sub = content.substring(mainPlayerIdx, mainPlayerIdx + 600);
            var srcM = sub.match(/src=["']([^"']+)["']/i);
            if (srcM && srcM[1]) {
                embedUrl = PluginUtils.normalizeUrl(srcM[1]);
            }
        }

        if (embedUrl && !PluginUtils.isAdLink(embedUrl)) {
            return JSON.stringify({
                url: embedUrl,
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                    "Referer": "https://javhdz.today/"
                },
                subtitles: [],
                isEmbed: true
            });
        }

        return JSON.stringify({
            url: "",
            headers: {
                "Referer": "https://javhdz.today/"
            },
            subtitles: [],
            isEmbed: false
        });
    } catch (e) {
        return JSON.stringify({ url: "", headers: {}, subtitles: [], isEmbed: false });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var content = html || "";
        var safeSource = PluginUtils.normalizeUrl(sourceUrl);
        if (safeSource && PluginUtils.isAdLink(safeSource)) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        if (content.trim().indexOf("{") === 0) {
            try {
                var obj = JSON.parse(content);
                var rawField = obj.url || obj.file || obj.stream || obj.player || obj.html || "";
                if (rawField) {
                    content = String(rawField);
                }
            } catch (e) {}
        }

        var stream = PluginUtils.extractCleanStream(content);
        if (stream) {
            return JSON.stringify({
                url: stream.url,
                mimeType: stream.mimeType,
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                    "Referer": safeSource || "https://javhdz.today/"
                },
                subtitles: [],
                isEmbed: false
            });
        }

        var iframeM = content.match(/<iframe[^>]*src=["']([^"']+)["'][^>]*>/i);
        if (iframeM && iframeM[1]) {
            var nextUrl = PluginUtils.normalizeUrl(iframeM[1]);
            if (nextUrl && !PluginUtils.isAdLink(nextUrl) && nextUrl !== safeSource) {
                return JSON.stringify({
                    url: nextUrl,
                    headers: {
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                        "Referer": safeSource || "https://javhdz.today/"
                    },
                    subtitles: [],
                    isEmbed: true
                });
            }
        }

        return JSON.stringify({
            url: safeSource,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Referer": "https://javhdz.today/"
            },
            subtitles: [],
            isEmbed: true
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) {
    try {
        var categories = [];
        var parts = (html || "").split(/<li[^>]*id=["']category-[^"']*["'][^>]*>/i);
        for (var i = 1; i < parts.length; i++) {
            var itemHtml = parts[i];
            var linkMatch = itemHtml.match(/href=["']\/([^"']+)[\/]?["']/i);
            var nameMatch = itemHtml.match(/<div[^>]*class=["']category-title["'][^>]*>([\s\S]*?)<\/div>/i);
            if (linkMatch && nameMatch) {
                var slug = linkMatch[1].replace(/\/+$/, "");
                if (slug && !PluginUtils.isAdLink(slug)) {
                    categories.push({
                        name: PluginUtils.cleanText(nameMatch[1]),
                        slug: slug
                    });
                }
            }
        }
        return JSON.stringify(categories);
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
