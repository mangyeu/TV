// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

var BASE_URL = "https://www.javhdporn.net";

function getManifest() {
    return JSON.stringify({
        "id": "javhdporn",
        "name": "JAV HD Porn",
        "version": "1.0.2",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getAllowedPlayerHosts() {
    return JSON.stringify([
        "www.javhdporn.net",
        "javhdporn.net",
        "video.javhdporn.net"
    ]);
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "v3/category/censored", title: "Censored Mới", type: "Horizontal", path: "" },
        { slug: "v5/category/censored/english-subtitle", title: "English Subtitle", type: "Horizontal", path: "" },
        { slug: "v10/category/decensored", title: "Decensored", type: "Horizontal", path: "" },
        { slug: "v7/category/uncensored", title: "Uncensored", type: "Horizontal", path: "" },
        { slug: "v1/category/amateur", title: "Amateur", type: "Grid", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Censored", slug: "v3/category/censored" },
        { name: "English Subtitle", slug: "v5/category/censored/english-subtitle" },
        { name: "Decensored", slug: "v10/category/decensored" },
        { name: "Uncensored", slug: "v7/category/uncensored" },
        { name: "Amateur", slug: "v1/category/amateur" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới nhất", value: "" }
        ],
        category: [
            { name: "Censored", value: "v3/category/censored" },
            { name: "English Subtitle", value: "v5/category/censored/english-subtitle" },
            { name: "Decensored", value: "v10/category/decensored" },
            { name: "Uncensored", value: "v7/category/uncensored" },
            { name: "Amateur", value: "v1/category/amateur" }
        ]
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page, 10) || 1;

    var targetSlug = filters.category || slug || "v3/category/censored";
    var finalUrl = "";

    if (targetSlug.indexOf("http") === 0) {
        finalUrl = targetSlug.replace(/\/+$/, "");
    } else {
        var cleanSlug = targetSlug.replace(/^\/+/, "").replace(/\/+$/, "");
        finalUrl = BASE_URL + "/" + cleanSlug;
    }

    if (page > 1) {
        return finalUrl + "/page/" + page + "/";
    }
    return finalUrl + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page, 10) || 1;
    var q = encodeURIComponent(String(keyword || "").replace(/^\s+|\s+$/g, ""));

    if (page > 1) {
        return BASE_URL + "/page/" + page + "/?s=" + q;
    }
    return BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    var clean = String(slug).replace(/^\/+/, "").replace(/\/+$/, "");
    if (clean.indexOf("video/") === 0) {
        return BASE_URL + "/" + clean + "/";
    }
    return BASE_URL + "/video/" + clean + "/";
}

function getUrlCategories() { return BASE_URL + "/"; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER & ES5 EMBED GUARD
// =============================================================================

var DEFAULT_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

var AD_URL_REGEX = /(javhd-trk\.com|doubleclick\.net|googlesyndication\.com|adnxs\.com|exoclick\.com|exosrv\.com|juicyads\.com|trafficjunky\.com|popads\.net|popcash\.net|hilltopads\.net|propellerads\.com|tsyndicate\.com|adtng\.com|plugrush\.com|ero-advertising\.com|\/vast|vpaid|ima3|preroll|midroll|postroll|\/ads(\/|\?|$)|adserver|clickid)/i;

function getEmbedGuardJs() {
    return [
        "(function () {",
        "    var BLOCKED = /javhd-trk|doubleclick|googlesyndication|exoclick|exosrv|juicyads|trafficjunky|popads|popcash|hilltopads|propellerads|tsyndicate|adtng|plugrush|ero-advertising|vast|vpaid|ima3|clickid/i;",
        "    function blockEvent(e) {",
        "        try {",
        "            if (e && e.preventDefault) e.preventDefault();",
        "            if (e && e.stopPropagation) e.stopPropagation();",
        "            if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();",
        "        } catch (err) {}",
        "        return false;",
        "    }",
        "    try {",
        "        window.open = function () { return null; };",
        "        Object.defineProperty(window, 'open', { value: function () { return null; }, writable: false, configurable: false });",
        "    } catch (e) {}",
        "    try { window.alert = window.confirm = function () { return false; }; } catch (e) {}",
        "    function findAdAnchor(node) {",
        "        var cur = node, depth = 0;",
        "        while (cur && depth < 5) {",
        "            if (cur.tagName && String(cur.tagName).toUpperCase() === 'A') {",
        "                var href = cur.getAttribute ? (cur.getAttribute('href') || '') : '';",
        "                var target = cur.getAttribute ? (cur.getAttribute('target') || '') : '';",
        "                if (target === '_blank' || BLOCKED.test(href) || !href || href === '#' || href.indexOf('javascript:') === 0) {",
        "                    return cur;",
        "                }",
        "            }",
        "            cur = cur.parentNode;",
        "            depth++;",
        "        }",
        "        return null;",
        "    }",
        "    function onPointerGuard(e) {",
        "        var t = e.target;",
        "        if (t && (!t.closest || !t.closest('video'))) {",
        "            var adLink = findAdAnchor(t);",
        "            if (adLink) {",
        "                if (adLink.parentNode) adLink.parentNode.removeChild(adLink);",
        "                return blockEvent(e);",
        "            }",
        "        }",
        "    }",
        "    var evts = ['pointerdown', 'touchstart', 'mousedown', 'click', 'auxclick'];",
        "    for (var i = 0; i < evts.length; i++) {",
        "        try { document.addEventListener(evts[i], onPointerGuard, true); } catch (e) {}",
        "        try { window.addEventListener(evts[i], onPointerGuard, true); } catch (e) {}",
        "    }",
        "    var origCreateElement = document.createElement;",
        "    document.createElement = function (tag) {",
        "        var el = origCreateElement.call(document, tag);",
        "        var lower = String(tag).toLowerCase();",
        "        if (lower === 'a') { try { el.setAttribute('rel', 'noopener noreferrer'); } catch (e) {} }",
        "        if (lower === 'iframe' && typeof Object.defineProperty === 'function') {",
        "            var desc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src');",
        "            if (desc && desc.set) {",
        "                try {",
        "                    Object.defineProperty(el, 'src', {",
        "                        set: function (val) { if (BLOCKED.test(String(val))) return; desc.set.call(this, val); },",
        "                        get: desc.get",
        "                    });",
        "                } catch (e) {}",
        "            }",
        "        }",
        "        return el;",
        "    };",
        "    function cleanDom() {",
        "        var i, nodes, el, style, z, rect, area, vw, vh;",
        "        vw = window.innerWidth || 1;",
        "        vh = window.innerHeight || 1;",
        "        nodes = document.querySelectorAll('a[target=\"_blank\"], a#tracking-url, [onclick*=\"window.open\"], ins.adsbyexoclick, [id*=\"ad-\"], [class*=\"popunder\"]');",
        "        for (i = 0; i < nodes.length; i++) {",
        "            el = nodes[i];",
        "            if (el && (!el.querySelector || !el.querySelector('video')) && el.parentNode) el.parentNode.removeChild(el);",
        "        }",
        "        nodes = document.querySelectorAll('div, section, aside, iframe');",
        "        for (i = 0; i < nodes.length; i++) {",
        "            el = nodes[i];",
        "            if (!el || (el.querySelector && el.querySelector('video'))) continue;",
        "            if (el.tagName && String(el.tagName).toUpperCase() === 'IFRAME') {",
        "                var sSrc = el.getAttribute('src') || '';",
        "                if (BLOCKED.test(sSrc) && el.parentNode) { el.parentNode.removeChild(el); continue; }",
        "            }",
        "            style = window.getComputedStyle ? window.getComputedStyle(el) : el.style;",
        "            z = parseInt(style.zIndex, 10) || 0;",
        "            rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;",
        "            area = rect ? (rect.width * rect.height) / (vw * vh) : 0;",
        "            if ((style.position === 'fixed' || style.position === 'absolute') && z >= 99 && area > 0.25) {",
        "                el.style.setProperty('display', 'none', 'important');",
        "                el.style.setProperty('pointer-events', 'none', 'important');",
        "            }",
        "        }",
        "    }",
        "    var Observer = window.MutationObserver || window.WebKitMutationObserver;",
        "    if (Observer && (document.documentElement || document.body)) {",
        "        new Observer(cleanDom).observe(document.documentElement || document.body, { childList: true, subtree: true });",
        "    }",
        "    setInterval(cleanDom, 1500);",
        "    if (document.addEventListener) {",
        "        document.addEventListener('DOMContentLoaded', cleanDom, false);",
        "        window.addEventListener('load', cleanDom, false);",
        "    }",
        "})();"
    ].join("\n");
}

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return String(text)
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/gi, "&")
            .replace(/&quot;/gi, '"')
            .replace(/&#039;|&apos;/gi, "'")
            .replace(/&lt;/gi, "<")
            .replace(/&gt;/gi, ">")
            .replace(/\s+/g, " ")
            .replace(/^\s+|\s+$/g, "");
    },

    normalizeUrl: function (url, baseUrl) {
        if (!url) return "";
        var u = String(url).replace(/^\s+|\s+$/g, "").replace(/\\\//g, "/").replace(/&amp;/gi, "&");
        if (u.indexOf("//") === 0) return "https:" + u;
        if (u.indexOf("http") === 0) return u;
        var originMatch = (baseUrl || (BASE_URL + "/")).match(/^(https?:\/\/[^\/]+)/i);
        var origin = originMatch ? originMatch[1] : BASE_URL;
        return u.indexOf("/") === 0 ? (origin + u) : (origin + "/" + u);
    },

    extractHost: function (url) {
        if (!url) return "";
        var m = String(url).match(/^https?:\/\/([^\/:?#]+)/i);
        return m ? m[1].toLowerCase() : "";
    },

    isAdUrl: function (url) {
        if (!url) return true;
        return AD_URL_REGEX.test(String(url));
    },

    extractAttr: function (tagHtml, attrName) {
        var re = new RegExp(attrName + "\\s*=\\s*[\"']([^\"']*)[\"']", "i");
        var m = re.exec(tagHtml || "");
        return m ? PluginUtils.cleanText(m[1]) : "";
    },

    findFirstStream: function (html, baseUrl) {
        if (!html) return null;
        var cleanHtml = String(html).replace(/\\\//g, "/");
        var m3u8Match = cleanHtml.match(/(?:file|src|hls|url|source)?["']?\s*[:=]\s*["'](https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/i) ||
                        cleanHtml.match(/(https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/i);
        if (m3u8Match && m3u8Match[1]) {
            var m3u8Url = PluginUtils.normalizeUrl(m3u8Match[1], baseUrl);
            if (!PluginUtils.isAdUrl(m3u8Url)) {
                return { url: m3u8Url, mimeType: "application/x-mpegURL", isEmbed: false };
            }
        }
        var mp4Match = cleanHtml.match(/(?:file|src|url|source)?["']?\s*[:=]\s*["'](https?:\/\/[^\s"'<>]+\.(?:mp4|m4v|webm)(?:\?[^\s"'<>]*)?)/i) ||
                       cleanHtml.match(/(https?:\/\/[^\s"'<>]+\.(?:mp4|m4v|webm)(?:\?[^\s"'<>]*)?)/i);
        if (mp4Match && mp4Match[1]) {
            var mp4Url = PluginUtils.normalizeUrl(mp4Match[1], baseUrl);
            if (!PluginUtils.isAdUrl(mp4Url)) {
                return { url: mp4Url, mimeType: "video/mp4", isEmbed: false };
            }
        }
        return null;
    },

    findEmbedUrl: function (html, baseUrl) {
        if (!html) return "";
        var src = String(html);

        // Ưu tiên iframe / link trỏ đúng về video.javhdporn.net/p/...
        var directPlayer = src.match(/<iframe[^>]+(?:src|data-src)=["']([^"']*video\.javhdporn\.net\/p\/[^"']+)["']/i) ||
                           src.match(/(https?:\/\/video\.javhdporn\.net\/p\/[^"'\\\s<>]+)/i);
        if (directPlayer && directPlayer[1]) {
            var pUrl = PluginUtils.normalizeUrl(directPlayer[1], baseUrl);
            if (!PluginUtils.isAdUrl(pUrl)) return pUrl;
        }

        // Fallback: tìm iframe bất kỳ không phải quảng cáo
        var iframeRegex = /<iframe[^>]+(?:src|data-src)=["']([^"']+)["'][^>]*>/gi;
        var match, fallback = "";
        while ((match = iframeRegex.exec(src)) !== null) {
            var candidate = PluginUtils.normalizeUrl(match[1], baseUrl);
            if (PluginUtils.isAdUrl(candidate)) continue;
            if (/player|embed|stream|video|\/p\/|\/e\/|\/v\//i.test(candidate)) return candidate;
            if (!fallback) fallback = candidate;
        }
        return fallback;
    }
};

function parseListResponse(html) {
    try {
        var src = String(html || "");
        var moviesMap = {};
        var aRegex = /<a[^>]*href=["']([^"']*\/video\/([^"'/?#]+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var match;

        while ((match = aRegex.exec(src)) !== null) {
            var slug = match[2];
            if (!slug || PluginUtils.isAdUrl(match[1]) || moviesMap[slug]) continue;

            var block = match[3];
            var imgMatch = block.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i);
            var titleMatch =
                block.match(/(?:title|alt)=["']([^"']+)["']/i) ||
                block.match(/<(?:h2|h3|h4|span|p)[^>]*>([\s\S]*?)<\/(?:h2|h3|h4|span|p)>/i);

            var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : slug;
            var thumbNorm = imgMatch ? PluginUtils.normalizeUrl(imgMatch[1], BASE_URL + "/") : "";

            if (title && thumbNorm) {
                moviesMap[slug] = {
                    id: slug,
                    title: title,
                    posterUrl: thumbNorm,
                    backdropUrl: thumbNorm,
                    year: 0,
                    quality: "HD",
                    episode_current: "HD",
                    lang: "Engsub"
                };
            }
        }

        var movies = [];
        for (var key in moviesMap) {
            if (moviesMap.hasOwnProperty(key)) movies.push(moviesMap[key]);
        }

        var currentPage = 1, totalPages = 1;
        var activeMatch = src.match(/class=["'][^"']*current[^"']*["'][^>]*>(\d+)</i);
        if (activeMatch) currentPage = parseInt(activeMatch[1], 10) || 1;
        totalPages = currentPage;

        var pageLinks = src.match(/\/page\/(\d+)\//g) || [];
        for (var j = 0; j < pageLinks.length; j++) {
            var pMatch = pageLinks[j].match(/\/page\/(\d+)\//);
            if (pMatch && parseInt(pMatch[1], 10) > totalPages) {
                totalPages = parseInt(pMatch[1], 10);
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
        var src = String(html || "");

        var titleMatch = src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
                         src.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
        var title = titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "";

        var descMatch = src.match(/<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']*)["']/i);
        var description = descMatch ? PluginUtils.cleanText(descMatch[1]) : "";

        var ogImg = src.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var playerImg = src.match(/<div[^>]*id=["']video-player["'][^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["']/i) ||
                        src.match(/data-404-fallback=["']([^"']+)["']/i);
        var thumb = ogImg ? PluginUtils.normalizeUrl(ogImg[1]) : (playerImg ? PluginUtils.normalizeUrl(playerImg[1]) : "");

        var areaMatch = src.match(/<div[^>]*id=["']video-player-area["'][^>]*>/i);
        var videoId = areaMatch ? PluginUtils.extractAttr(areaMatch[0], "data-video-id") : "";

        // Lấy danh mục từ breadcrumbs
        var categoriesArr = [];
        var catRegex = /<li[^>]*class=["'][^"']*item-cat[^"']*["'][^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/gi;
        var catMatch;
        while ((catMatch = catRegex.exec(src)) !== null) {
            categoriesArr.push(PluginUtils.cleanText(catMatch[1]));
        }

        // Bắt mã phim (ví dụ: START-671) từ tiêu đề
        var codeMatch = title.match(/^([A-Z]{2,6}-\d{2,5})/i);
        var code = codeMatch ? codeMatch[1].toUpperCase() : "Full";

        var embedUrl = PluginUtils.findEmbedUrl(src, BASE_URL + "/");
        var servers = [];

        if (embedUrl) {
            servers.push({
                name: "Embed Player",
                episodes: [{ id: embedUrl, name: "Full", slug: "full" }]
            });
        } else if (videoId) {
            servers.push({
                name: "WebView Player",
                episodes: [{ id: BASE_URL + "/?p=" + videoId, name: "Full", slug: "full" }]
            });
        } else {
            servers.push({
                name: "Unknown",
                episodes: [{ id: "", name: "Full", slug: "full" }]
            });
        }

        return JSON.stringify({
            id: videoId,
            title: title,
            posterUrl: thumb,
            backdropUrl: thumb,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Engsub",
            year: 0,
            rating: 0,
            duration: "",
            casts: "",
            director: "",
            country: "Japan",
            category: categoriesArr.join(", "),
            status: code
        });
    } catch (e) {
        return "null";
    }
}

function parseDetailResponse(html, sourceUrl) {
    try {
        var hostUrl = sourceUrl || "";
        var stream = PluginUtils.findFirstStream(html, hostUrl || (BASE_URL + "/"));
        if (stream) {
            return JSON.stringify({
                url: stream.url,
                headers: { "User-Agent": DEFAULT_UA, "Referer": BASE_URL + "/" },
                subtitles: [],
                isEmbed: false,
                mimeType: stream.mimeType,
                allowedHosts: ["www.javhdporn.net", "javhdporn.net", "video.javhdporn.net"],
                injectJs: ""
            });
        }

        var embedUrl = PluginUtils.findEmbedUrl(html, hostUrl || (BASE_URL + "/"));
        if (embedUrl) hostUrl = embedUrl;

        var isSafeEmbed = Boolean(hostUrl) && !PluginUtils.isAdUrl(hostUrl);
        var host = PluginUtils.extractHost(hostUrl);
        var allowed = ["www.javhdporn.net", "javhdporn.net", "video.javhdporn.net"];
        if (host && allowed.indexOf(host) === -1) allowed.push(host);

        return JSON.stringify({
            url: hostUrl,
            headers: { "User-Agent": DEFAULT_UA, "Referer": BASE_URL + "/" },
            subtitles: [],
            isEmbed: isSafeEmbed,
            allowedHosts: allowed,
            injectJs: isSafeEmbed ? getEmbedGuardJs() : ""
        });
    } catch (e) {
        return JSON.stringify({
            url: sourceUrl || "",
            headers: {},
            subtitles: [],
            allowedHosts: ["www.javhdporn.net", "javhdporn.net", "video.javhdporn.net"],
            injectJs: ""
        });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var baseUrl = sourceUrl || (BASE_URL + "/");
        var stream = PluginUtils.findFirstStream(html, baseUrl);
        if (stream) {
            return JSON.stringify({
                url: stream.url,
                headers: { "User-Agent": DEFAULT_UA, "Referer": baseUrl },
                subtitles: [],
                isEmbed: false,
                mimeType: stream.mimeType,
                injectJs: ""
            });
        }

        var nestedEmbed = PluginUtils.findEmbedUrl(html, baseUrl);
        var target = nestedEmbed || (PluginUtils.isAdUrl(sourceUrl) ? "" : (sourceUrl || ""));
        var host = PluginUtils.extractHost(target);
        var allowed = ["www.javhdporn.net", "javhdporn.net", "video.javhdporn.net"];
        if (host && allowed.indexOf(host) === -1) allowed.push(host);

        return JSON.stringify({
            url: target,
            headers: { "User-Agent": DEFAULT_UA, "Referer": baseUrl },
            subtitles: [],
            isEmbed: Boolean(target),
            allowedHosts: allowed,
            injectJs: target ? getEmbedGuardJs() : ""
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, injectJs: "" });
    }
}

function parseCategoriesResponse(html) {
    var src = String(html || "");
    var categories = [];
    var seen = {};
    var catRegex = /<a[^>]*href=["']https?:\/\/(?:www\.)?javhdporn\.net\/(v\d+\/category\/[^"'?#]+?)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
    var match;

    while ((match = catRegex.exec(src)) !== null) {
        var slug = match[1].replace(/\/+$/, "");
        var name = PluginUtils.cleanText(match[2]);
        if (slug && name && !seen[slug]) {
            seen[slug] = true;
            categories.push({ name: name, slug: slug });
        }
    }
    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
