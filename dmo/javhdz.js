// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "javhd",
        "name": "JavHD",
        "version": "1.0.3",
        "baseUrl": "https://javhdz.today",
        "iconUrl": "https://javhdz.today/favicon.ico",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getAllowedPlayerHosts() {
    return JSON.stringify([
        "javhdz.today",
        "nguonc.com",
        "streamc.xyz"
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
// NHÓM 2: SINH URL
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
        var cleanSlug = slug.replace(/^\/+/, '').replace(/\/+$/, '');
        finalUrl = "https://javhdz.today/" + cleanSlug + "/" + sortPath;
    }

    var params = [isBrowse ? "ajax=browse_videos" : "ajax=1"];
    if (page > 1) params.push("page=" + page);

    var separator = (finalUrl.indexOf('?') !== -1) ? '&' : '?';
    return finalUrl + separator + params.join('&');
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page, 10) || 1;
    var url = "https://javhdz.today/search/video/?s=" + encodeURIComponent(keyword) + "&ajax=1";
    if (page > 1) url += "&page=" + page;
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
// NHÓM 3: PARSER & ES5 EMBED GUARD
// =============================================================================

var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

var AD_URL_REGEX = /(doubleclick\.net|googlesyndication\.com|adnxs\.com|exoclick\.com|exosrv\.com|juicyads\.com|trafficjunky\.com|popads\.net|popcash\.net|hilltopads\.net|propellerads\.com|tsyndicate\.com|adtng\.com|plugrush\.com|ero-advertising\.com|\/vast|vpaid|ima3|preroll|midroll|postroll|\/ads(\/|\?|$)|adserver|clickid)/i;

function getEmbedGuardJs() {
    return [
        "(function () {",
        "    var BLOCKED = /doubleclick|googlesyndication|exoclick|exosrv|juicyads|trafficjunky|popads|popcash|hilltopads|propellerads|tsyndicate|adtng|plugrush|ero-advertising|vast|vpaid|ima3|clickid/i;",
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
        "        nodes = document.querySelectorAll('a[target=\"_blank\"], [onclick*=\"window.open\"], ins.adsbyexoclick, [id*=\"ad-\"], [class*=\"popunder\"]');",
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
        var clean = String(input).trim();
        try { if (typeof atob === 'function') return atob(clean); } catch (e) {}
        var b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
        var str = clean.replace(/[^A-Za-z0-9+/=]/g, '').replace(/=+$/, '');
        if (!str || str.length % 4 === 1) return "";
        var out = "";
        for (var bc = 0, bs = 0, buffer, idx = 0; (buffer = str.charAt(idx++)); ) {
            buffer = b64chars.indexOf(buffer);
            if (~buffer) {
                bs = bc % 4 ? bs * 64 + buffer : buffer;
                if (bc++ % 4) out += String.fromCharCode(255 & bs >> (-2 * bc & 6));
            }
        }
        return out;
    },

    normalizeUrl: function (url, baseUrl) {
        if (!url) return "";
        var u = String(url).trim().replace(/\\\//g, "/");
        if (u.indexOf("//") === 0) return "https:" + u;
        if (u.indexOf("http") === 0) return u;
        var originMatch = (baseUrl || "https://javhdz.today/").match(/^(https?:\/\/[^\/]+)/i);
        var origin = originMatch ? originMatch[1] : "https://javhdz.today";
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

    findFirstStream: function (html, baseUrl) {
        if (!html) return null;
        var cleanHtml = html.replace(/\\\//g, "/");
        var m3u8Match = cleanHtml.match(/(?:file|src|hls|url|source)?["']?\s*[:=]\s*["'](https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/i);
        if (m3u8Match && m3u8Match[1]) {
            var m3u8Url = PluginUtils.normalizeUrl(m3u8Match[1], baseUrl);
            if (!PluginUtils.isAdUrl(m3u8Url)) return { url: m3u8Url, mimeType: "application/x-mpegURL", isEmbed: false };
        }
        var mp4Match = cleanHtml.match(/(?:file|src|url|source)?["']?\s*[:=]\s*["'](https?:\/\/[^\s"'<>]+\.(?:mp4|m4v|webm)(?:\?[^\s"'<>]*)?)/i);
        if (mp4Match && mp4Match[1]) {
            var mp4Url = PluginUtils.normalizeUrl(mp4Match[1], baseUrl);
            if (!PluginUtils.isAdUrl(mp4Url)) return { url: mp4Url, mimeType: "video/mp4", isEmbed: false };
        }
        return null;
    },

    findEmbedUrl: function (html, baseUrl) {
        if (!html) return "";
        var iframeRegex = /<iframe[^>]+src=["']([^"']+)["'][^>]*>/gi;
        var match, fallback = "";
        while ((match = iframeRegex.exec(html)) !== null) {
            var candidate = PluginUtils.normalizeUrl(match[1], baseUrl);
            if (PluginUtils.isAdUrl(candidate)) continue;
            if (/player|embed|stream|video|\/e\/|\/v\//i.test(candidate)) return candidate;
            if (!fallback) fallback = candidate;
        }
        return fallback;
    }
};

function parseListResponse(html) {
    try {
        var responseHtml = html || "", paginationHtml = "";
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
            var itemHtml = parts[i], fullUrl = "", title = "";
            var aRegex = /<a([^>]+)>/g, aMatch;
            while ((aMatch = aRegex.exec(itemHtml)) !== null) {
                if (aMatch[1].indexOf('thumbnail') !== -1) {
                    var linkM = aMatch[1].match(/href=["']([^"']+)["']/);
                    var titleM = aMatch[1].match(/title=["']([^"']*)["']/);
                    if (linkM) fullUrl = linkM[1];
                    if (titleM) title = titleM[1];
                    break;
                }
            }
            var slug = fullUrl && fullUrl.indexOf('/') === 0 ? fullUrl.substring(1) : fullUrl;
            var imgMatch = itemHtml.match(/<img([^>]+)>/), thumb = "";
            if (imgMatch) {
                var srcM = imgMatch[1].match(/src=["']([^"']+)["']/);
                var dataSrcM = imgMatch[1].match(/data-src=["']([^"']+)["']/);
                thumb = (dataSrcM && dataSrcM[1]) ? dataSrcM[1] : (srcM ? srcM[1] : "");
            }
            if (slug && !PluginUtils.isAdUrl(slug)) {
                var durationMatch = itemHtml.match(/<span[^>]*class=["']video-overlay badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
                var codeMatch = itemHtml.match(/<span[^>]*class=["']video-overlay1 badge transparent["'][^>]*>([\s\S]*?)<\/span>/);
                var labels = [];
                if (durationMatch) labels.push(PluginUtils.cleanText(durationMatch[1]));
                if (codeMatch) labels.push(PluginUtils.cleanText(codeMatch[1]));
                var thumbNorm = PluginUtils.normalizeUrl(thumb);
                if (!moviesMap[slug]) {
                    moviesMap[slug] = {
                        id: slug,
                        title: PluginUtils.cleanText(title) || "Phim không tiêu đề",
                        posterUrl: thumbNorm,
                        backdropUrl: thumbNorm,
                        year: 0,
                        quality: "HD",
                        episode_current: labels.join(" | ") || "HD",
                        lang: "Vietsub"
                    };
                }
            }
        }
        var movies = [];
        for (var key in moviesMap) if (moviesMap.hasOwnProperty(key)) movies.push(moviesMap[key]);
        var totalPages = 1, currentPage = 1;
        var paginationSrc = paginationHtml || responseHtml;
        var paginationBlock = paginationSrc.match(/<ul[^>]*class="[^"]*pagination[^"]*"[^>]*>([\s\S]*?)<\/ul>/);
        var pagNav = paginationBlock ? paginationBlock[1] : paginationHtml;
        if (pagNav) {
            var activeMatch = pagNav.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*<(?:a|span)[^>]*>(\d+)<\/(?:a|span)>/i);
            if (activeMatch) currentPage = parseInt(activeMatch[1], 10) || 1;
            var pageLinks = pagNav.match(/href="[^"]*\/(\d+)\/?[^"]*"/g) || [];
            for (var j = 0; j < pageLinks.length; j++) {
                var pMatch = pageLinks[j].match(/\/(\d+)\/?"/);
                if (pMatch && parseInt(pMatch[1], 10) > totalPages) totalPages = parseInt(pMatch[1], 10);
            }
        }
        return JSON.stringify({
            items: movies,
            pagination: { currentPage: currentPage, totalPages: totalPages || 1, totalItems: movies.length, itemsPerPage: 20 }
        });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) { return parseListResponse(html); }

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
        var descMatch = html.match(/<p[^>]*class=["']description["'][^>]*>([\s\S]*?)<\/p>/);
        var servers = [], seenUrls = {};
        function addServer(name, url) {
            var norm = PluginUtils.normalizeUrl(url);
            if (!norm || PluginUtils.isAdUrl(norm) || seenUrls[norm]) return;
            seenUrls[norm] = true;
            servers.push({ name: name || "Server", episodes: [{ id: norm, name: "Full", slug: "full" }] });
        }
        var btnRegex = /<button[^>]*class=["'][^"']*button_choice_server[^"']*["'][^>]*>/gi, btnMatch;
        while ((btnMatch = btnRegex.exec(html)) !== null) {
            var embedM = btnMatch[0].match(/data-embed=["']([^"']+)["']/i);
            var nameM = btnMatch[0].match(/data-name=["']([^"']+)["']/i);
            if (embedM && embedM[1]) {
                var decoded = PluginUtils.decodeBase64(embedM[1]);
                addServer(nameM ? PluginUtils.cleanText(nameM[1]) : "Server", decoded || embedM[1]);
            }
        }
        if (servers.length === 0) {
            var embedUrl = PluginUtils.findEmbedUrl(html, "https://javhdz.today/");
            if (embedUrl) addServer("Embed Server", embedUrl);
        }
        if (servers.length === 0) servers.push({ name: "Unknown", episodes: [{ id: "", name: "Full", slug: "full" }] });
        var thumbMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/);
        var codeMatch = html.match(/Label:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
        var categoryRegex = /<a[^>]*href=["']\/([^"']+)["'][^>]*><i[^>]*class=["']fa fa-th-list["'][^>]*><\/i>([^<]+)<\/a>/g, catMatch, categoriesArr = [];
        while ((catMatch = categoryRegex.exec(html)) !== null) categoriesArr.push(PluginUtils.cleanText(catMatch[2]));
        return JSON.stringify({
            id: "",
            title: titleMatch ? PluginUtils.cleanText(titleMatch[1]) : "",
            posterUrl: thumbMatch ? PluginUtils.normalizeUrl(thumbMatch[1]) : "",
            backdropUrl: thumbMatch ? PluginUtils.normalizeUrl(thumbMatch[1]) : "",
            description: descMatch ? PluginUtils.cleanText(descMatch[1]) : "",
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
            status: codeMatch ? PluginUtils.cleanText(codeMatch[1]) : "Full"
        });
    } catch (e) { return "null"; }
}

function parseDetailResponse(html, sourceUrl) {
    try {
        var hostUrl = sourceUrl || "";
        var embedUrl = PluginUtils.findEmbedUrl(html, hostUrl || "https://javhdz.today/");
        if (embedUrl) hostUrl = embedUrl;
        var isSafeEmbed = Boolean(hostUrl) && !PluginUtils.isAdUrl(hostUrl);
        var host = PluginUtils.extractHost(hostUrl);
        return JSON.stringify({
            url: hostUrl,
            headers: { "User-Agent": DEFAULT_UA, "Referer": "https://javhdz.today/" },
            subtitles: [],
            isEmbed: isSafeEmbed,
            allowedHosts: host ? ["javhdz.today", host] : ["javhdz.today"],
            injectJs: isSafeEmbed ? getEmbedGuardJs() : ""
        });
    } catch (e) {
        return JSON.stringify({ url: sourceUrl || "", headers: {}, subtitles: [], allowedHosts: ["javhdz.today"], injectJs: "" });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var baseUrl = sourceUrl || "https://javhdz.today/";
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
        return JSON.stringify({
            url: target,
            headers: { "User-Agent": DEFAULT_UA, "Referer": baseUrl },
            subtitles: [],
            isEmbed: Boolean(target),
            allowedHosts: host ? ["javhdz.today", host] : ["javhdz.today"],
            injectJs: target ? getEmbedGuardJs() : ""
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, injectJs: "" });
    }
}

function parseCategoriesResponse(html) {
    var categories = [], parts = html.split(/<li[^>]*id=["']category-[^"']*["'][^>]*>/);
    for (var i = 1; i < parts.length; i++) {
        var linkMatch = parts[i].match(/href=["']\/([^"']+)[\/]?["']/);
        var nameMatch = parts[i].match(/<div[^>]*class=["']category-title["'][^>]*>([\s\S]*?)<\/div>/);
        if (linkMatch && nameMatch) {
            categories.push({ name: PluginUtils.cleanText(nameMatch[1]), slug: linkMatch[1].replace(/\/+$/, '') });
        }
    }
    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
