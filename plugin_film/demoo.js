// =============================================================================
// VAAPP Plugin - Phimbet.top (Complete Updated Version)
// =============================================================================

var BASE_URL = "https://phimbet.top";
var HYDRAX_URL = "https://playhydrax.com";
var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

var _PATTERNS = {
    itemBlock: /<li[^>]*class="[^"]*film-item[^"]*"[^>]*>([\s\S]*?)<\/li>/gi,
    href: /href=["']([^"']+)["']/i,
    imgSrc: /<img[^>]*\b(?:data-src|data-original|src)=["']([^"']+)["']/i,
    itemTitle: /<p[^>]*class="[^"]*name[^"]*"[^>]*>([\s\S]*?)<\/p>/i,
    titleAttr: /title=["']([^"']+)["']/i,
    statusLabel: /<label[^>]*class="[^"]*current-status[^"]*"[^>]*>([\s\S]*?)<\/label>/i,
    currentPage: /class="[^"]*(?:current|active)[^"]*"[^>]*>\s*(\d+)\s*</i,
    paginationBlock: /<(?:ul|div|nav)[^>]*class="[^"]*(?:pagination|paging|page-nav)[^"]*"[^>]*>([\s\S]*?)<\/(?:ul|div|nav)>/i,
    pageLink: /trang-(\d+)\.html/gi,

    canonical: /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i,
    varSlug: /var\s+Slug\s*=\s*['"]([^'"]+)['"]/i,
    varName: /var\s+Name\s*=\s*['"]([^'"]+)['"]/i,
    h1: /<h1[^>]*>([\s\S]*?)<\/h1>/i,
    ogImage: /(?:property=["']og:image["'][^>]*content=["']([^"']+)["']|content=["']([^"']+)["'][^>]*property=["']og:image["'])/i,
    playerPoster: /<div[^>]*id=["']player["'][^>]*>[\s\S]*?<img[^>]*src=["']([^"']+)["']/i,
    descId: /<p[^>]*id=["']detail-film-desc["'][^>]*>([\s\S]*?)<\/p>/i,
    metaDesc: /(?:name=["']description["'][^>]*content=["']([^"']+)["']|content=["']([^"']+)["'][^>]*name=["']description["'])/i,
    ratingId: /id=["']average["'][^>]*>([\d.]+)</i,
    ratingJson: /"ratingValue"\s*:\s*["']?([\d.]+)["']?/i,
    episodesUl: /<ul[^>]*id=["']list_episodes["'][^>]*>([\s\S]*?)<\/ul>/i,
    serverDiv: /<div[^>]*id=["']list-server["'][^>]*>([\s\S]*?)<\/div>/i,
    serverBtn: /<span[^>]*data-index=["']?(\d+)["']?[^>]*>([\s\S]*?)<\/span>/gi,
    anchor: /<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,

    staticAsset: /\.(?:jpg|jpeg|png|gif|webp|svg|ico|css|js|woff2?|ttf|eot|map)(?:\?|$)/i,
    streamExt: /\.(?:m3u8|mpd|mp4|m4s|webm|flv|ts)(?:\?|$)|\/(?:playlist|master|manifest)\.m3u8|\/manifest\.mpd/i,
    streamPathHint: /(?:\/(?:hls|dash|stream|playlist)\/(?:[^\s"'<>]+))/i,
    adOrNoise: /(?:doubleclick|googlesyndication|googletagmanager|facebook\.com|histats|cnzz|popads|exoclick|juicyads|analytics|pixel)/i,
    streamKv: /(?:^|[,{\s;"'])(?:file|src|url|hls|hlsUrl|hls_url|stream|streamUrl|source|sources|videoUrl|video_url|m3u8|mp4)\s*[:=]\s*["']?((?:https?:\/\/|\/)[^"'`\s<>\\]+)["']?/gi,
    streamAbs: /(https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mpd|mp4|m4s|webm|flv)(?:\?[^\s"'<>\\]*)?)/gi,
    streamRel: /(\/[^\s"'<>\\]+\.(?:m3u8|mpd|mp4|m4s|webm)(?:\?[^\s"'<>\\]*)?)/gi,

    subtitle: /(?:["']?(?:file|src|url|track)["']?\s*[:=]\s*["']([^"']+\.(?:vtt|srt|ass)(?:\?[^"']*)?)["']|(https?:\/\/[^\s"'<>\\]+\.(?:vtt|srt|ass)(?:\?[^\s"'<>\\]*)?))/gi,
    subLabel: /["']?(?:label|name|language|lang|srclang)["']?\s*[:=]\s*["']([^"']+)["']/i,

    embedPatterns: [
        /"embedUrl"\s*[:=]\s*["']([^"']+)["']/gi,
        /<iframe[^>]*\b(?:src|data-src|data-url|data-lazy-src)=["']([^"']+)["']/gi,
        /(https?:\/\/[^\s"'<>\\]*(?:\/embed\/|\/v\/|\/e\/|\/player\/|playhydrax\.com)[^\s"'<>\\]*)/gi,
        /(\/(?:embed|v|e|player)\/[^\s"'<>\\]+)/gi
    ],
    packer: /eval\s*\(\s*function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k\s*,\s*e\s*,\s*[dr]\s*\)\s*\{[\s\S]*?\}\s*\(\s*(['"])([\s\S]*?)\1\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(['"])([\s\S]*?)\6\.split\s*\(\s*(['"])(.*?)\7\s*\)/gi,
    base64Token: /(?:atob\s*\(\s*["']([A-Za-z0-9+/=]{20,})["']\s*\)|["']([A-Za-z0-9+/=]{28,})["'])/g
};

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "phimbet_top",
        "name": "Phimbet.top",
        "version": "1.0.9",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/Theme/images/logo.png?v=2",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "danh-sach/phim-moi.html", title: "Phim Mới Nhất", type: "Horizontal", path: "" },
        { slug: "danh-sach/phim-bo.html", title: "Phim Bộ Mới", type: "Horizontal", path: "" },
        { slug: "danh-sach/phim-le.html", title: "Phim Lẻ Mới", type: "Horizontal", path: "" },
        { slug: "danh-sach/phim-thuyet-minh.html", title: "Phim Thuyết Minh", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hành Động", slug: "the-loai/hanh-dong.html" },
        { name: "Võ Thuật - Kiếm Hiệp", slug: "the-loai/vo-thuat-kiem-hiep.html" },
        { name: "Tâm Lý - Tình Cảm", slug: "the-loai/tam-ly-tinh-cam.html" },
        { name: "Hài Hước", slug: "the-loai/hai-huoc.html" },
        { name: "Hoạt Hình", slug: "the-loai/hoat-hinh.html" },
        { name: "Cổ Trang", slug: "the-loai/co-trang.html" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL & ĐIỀU HƯỚNG TẬP / SERVER
// =============================================================================

function _withPage(url, page) {
    if (!page || page <= 1) return url;
    if (/trang-\d+\.html$/i.test(url)) {
        return url.replace(/trang-\d+\.html$/i, "trang-" + page + ".html");
    }
    if (/\.html$/i.test(url)) {
        return url.replace(/\.html$/i, "/trang-" + page + ".html");
    }
    var sep = url.indexOf("?") === -1 ? "?" : "&";
    return url + sep + "page=" + page;
}

function _stripEpisodeMeta(rawId) {
    return String(rawId || "").split("#")[0];
}

function _extractServerIndex(rawId) {
    var m = String(rawId || "").match(/[#&]srv=(\d+)/i);
    return m ? (parseInt(m[1], 10) || 0) : 0;
}

function _parsePageFromFilters(filtersJson) {
    try {
        var page = parseInt((JSON.parse(filtersJson || "{}")).page || 1, 10);
        return page > 0 ? page : 1;
    } catch (e) {
        return 1;
    }
}

function getUrlList(slug, filtersJson) {
    var page = _parsePageFromFilters(filtersJson);
    var cleanSlug = String(slug || "").trim().replace(/^\/+/, "");
    if (!cleanSlug) return _withPage(BASE_URL + "/", page);
    if (/^https?:\/\//i.test(cleanSlug)) {
        return _withPage(cleanSlug, page);
    }
    return _withPage(BASE_URL + "/" + cleanSlug, page);
}

function getUrlSearch(keyword, filtersJson) {
    var page = _parsePageFromFilters(filtersJson);
    var encoded = encodeURIComponent(String(keyword || "").trim());
    return _withPage(BASE_URL + "/tim-kiem/" + encoded + ".html", page);
}

function getUrlDetail(slug) {
    var clean = _stripEpisodeMeta(String(slug || "").trim());
    if (!clean) return BASE_URL;
    if (/^https?:\/\//i.test(clean)) return clean;
    clean = clean.replace(/^\/+/, "");
    return /\.html$/i.test(clean) ? (BASE_URL + "/" + clean) : (BASE_URL + "/" + clean + ".html");
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: TIỆN ÍCH GIẢI MÃ & BÓC TÁCH LUỒNG PHÁT
// =============================================================================

var _HTML_ENTITIES = {
    "&amp;": "&",
    "&quot;": '"',
    "&#039;": "'",
    "&apos;": "'",
    "&hellip;": "...",
    "&ndash;": "-",
    "&mdash;": "-",
    "&lt;": "<",
    "&gt;": ">",
    "&nbsp;": " "
};

function _decodeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
            return String.fromCharCode(parseInt(hex, 16));
        })
        .replace(/&#(\d+);/g, function (_, dec) {
            return String.fromCharCode(parseInt(dec, 10));
        })
        .replace(/&(?:amp|quot|#039|apos|hellip|ndash|mdash|lt|gt|nbsp);/gi, function (ent) {
            return _HTML_ENTITIES[ent.toLowerCase()] || ent;
        })
        .trim();
}

function _stripTags(html) {
    return _decodeHtml(String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
}

function _absUrl(url) {
    if (!url) return "";
    var clean = String(url).trim();
    if (!clean) return "";
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean.indexOf("//") === 0) return "https:" + clean;
    return BASE_URL + "/" + clean.replace(/^\/+/, "");
}

function _extractOrigin(url) {
    var m = String(url || "").match(/^(https?:\/\/[^/]+)/i);
    return m ? m[1] : BASE_URL;
}

function _safeAtob(b64) {
    if (!b64) return "";
    try {
        if (typeof atob === "function") {
            return atob(b64);
        }
    } catch (e) {}

    try {
        var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
        var str = String(b64).replace(/[^A-Za-z0-9+/=]/g, "");
        var output = "";
        var i = 0;
        while (i < str.length) {
            var enc1 = chars.indexOf(str.charAt(i++));
            var enc2 = chars.indexOf(str.charAt(i++));
            var enc3 = chars.indexOf(str.charAt(i++));
            var enc4 = chars.indexOf(str.charAt(i++));

            var chr1 = (enc1 << 2) | (enc2 >> 4);
            var chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
            var chr3 = ((enc3 & 3) << 6) | enc4;

            output += String.fromCharCode(chr1);
            if (enc3 !== 64 && enc3 !== -1) output += String.fromCharCode(chr2);
            if (enc4 !== 64 && enc4 !== -1) output += String.fromCharCode(chr3);
        }
        return output;
    } catch (e2) {
        return "";
    }
}

function _toBase36(num, radix) {
    return num.toString(radix);
}

function _unpackJsEval(code) {
    if (!code || code.indexOf("eval(") === -1) return "";
    var unpackedParts = [];
    _PATTERNS.packer.lastIndex = 0;
    var m;
    while ((m = _PATTERNS.packer.exec(code)) !== null) {
        var payload = m[2];
        var radix = parseInt(m[3], 10) || 36;
        var count = parseInt(m[4], 10) || 0;
        var symTab = m[7].split(m[8]);
        if (!count || !symTab.length) continue;

        var dict = {};
        for (var i = count - 1; i >= 0; i--) {
            var key = _toBase36(i, radix);
            dict[key] = symTab[i] || key;
        }

        var decoded = payload.replace(/\b[0-9a-zA-Z]+\b/g, function (token) {
            return Object.prototype.hasOwnProperty.call(dict, token) && dict[token] ? dict[token] : token;
        });
        unpackedParts.push(decoded);
    }
    return unpackedParts.join("\n");
}

function _normalizeMediaBlob(raw) {
    if (!raw) return "";
    var text = String(raw)
        .replace(/\\\//g, "/")
        .replace(/\\u0026/gi, "&")
        .replace(/\\u003d/gi, "=")
        .replace(/\\u002f/gi, "/")
        .replace(/\\"/g, '"')
        .replace(/\\'/g, "'");

    var unpacked = _unpackJsEval(text);
    if (unpacked) {
        text += "\n" + unpacked.replace(/\\\//g, "/");
    }

    _PATTERNS.base64Token.lastIndex = 0;
    var bMatch;
    while ((bMatch = _PATTERNS.base64Token.exec(text)) !== null) {
        var b64 = bMatch[1] || bMatch[2];
        var decoded = _safeAtob(b64);
        if (decoded && (_PATTERNS.streamExt.test(decoded) || _PATTERNS.streamPathHint.test(decoded) || /\/embed\//i.test(decoded))) {
            text += "\n" + decoded.replace(/\\\//g, "/");
        }
    }

    return text;
}

function _isAdOrNoiseUrl(url) {
    if (!url) return true;
    return _PATTERNS.adOrNoise.test(String(url));
}

function _isLikelyStreamUrl(url) {
    if (!url) return false;
    var clean = String(url).trim();
    var lower = clean.toLowerCase();
    if (_PATTERNS.staticAsset.test(lower)) return false;
    if (_isAdOrNoiseUrl(lower)) return false;
    if (_PATTERNS.streamExt.test(lower)) return true;
    if (/\.html?(?:\?|$)/i.test(lower)) return false;
    return _PATTERNS.streamPathHint.test(lower);
}

function _detectMimeType(url) {
    var lower = String(url || "").toLowerCase();
    if (/\.m3u8(?:\?|$)/i.test(lower) || /m3u8/i.test(lower)) return "application/x-mpegURL";
    if (/\.mpd(?:\?|$)/i.test(lower) || /mpd/i.test(lower)) return "application/dash+xml";
    if (/\.webm(?:\?|$)/i.test(lower)) return "video/webm";
    if (/\.flv(?:\?|$)/i.test(lower)) return "video/x-flv";
    return "video/mp4";
}

function _scoreStreamUrl(url) {
    if (/master\.m3u8|playlist\.m3u8/i.test(url)) return 0;
    if (/\.m3u8(?:\?|$)/i.test(url)) return 1;
    if (/\.mpd(?:\?|$)/i.test(url)) return 2;
    if (/\.mp4(?:\?|$)/i.test(url)) return 3;
    if (/\.webm(?:\?|$)/i.test(url)) return 4;
    return 5;
}

function _extractDirectStreamUrl(html) {
    var blob = _normalizeMediaBlob(html);
    if (!blob) return "";

    var candidates = [];
    var m;

    _PATTERNS.streamKv.lastIndex = 0;
    while ((m = _PATTERNS.streamKv.exec(blob)) !== null) {
        var c1 = _absUrl(_decodeHtml(m[1] || ""));
        if (c1 && _isLikelyStreamUrl(c1) && candidates.indexOf(c1) === -1) {
            candidates.push(c1);
        }
    }

    var fallbackList = [_PATTERNS.streamAbs, _PATTERNS.streamRel];
    for (var i = 0; i < fallbackList.length; i++) {
        var re = fallbackList[i];
        re.lastIndex = 0;
        while ((m = re.exec(blob)) !== null) {
            var c2 = _absUrl(_decodeHtml(m[1] || m[0] || ""));
            if (c2 && _isLikelyStreamUrl(c2) && candidates.indexOf(c2) === -1) {
                candidates.push(c2);
            }
        }
    }

    if (!candidates.length) return "";
    candidates.sort(function (a, b) {
        return _scoreStreamUrl(a) - _scoreStreamUrl(b);
    });
    return candidates[0];
}

function _extractSubtitles(html) {
    var blob = _normalizeMediaBlob(html);
    var subs = [];
    var seen = {};
    if (!blob) return subs;

    _PATTERNS.subtitle.lastIndex = 0;
    var m;
    while ((m = _PATTERNS.subtitle.exec(blob)) !== null) {
        var subUrl = _absUrl(_decodeHtml(m[1] || m[2] || ""));
        if (!subUrl || seen[subUrl]) continue;
        seen[subUrl] = true;

        var windowText = blob.slice(Math.max(0, m.index - 120), Math.min(blob.length, m.index + 180));
        var labelMatch = windowText.match(_PATTERNS.subLabel);
        subs.push({
            url: subUrl,
            label: labelMatch ? _decodeHtml(labelMatch[1]) : "Vietsub",
            lang: "vi"
        });
    }

    return subs;
}

function _extractEmbedUrl(html) {
    var blob = _normalizeMediaBlob(html);
    if (!blob) return "";

    var candidates = [];
    for (var i = 0; i < _PATTERNS.embedPatterns.length; i++) {
        var re = _PATTERNS.embedPatterns[i];
        re.lastIndex = 0;
        var m;
        while ((m = re.exec(blob)) !== null) {
            var raw = _decodeHtml(m[1] || m[0] || "");
            var abs = _absUrl(raw);
            if (!abs || _isAdOrNoiseUrl(abs) || _isLikelyStreamUrl(abs)) continue;
            if (candidates.indexOf(abs) === -1) {
                candidates.push(abs);
            }
        }
    }

    if (!candidates.length) return "";

    candidates.sort(function (a, b) {
        var sa = /(?:playhydrax|embed|player|\/v\/|\/e\/)/i.test(a) ? 0 : 1;
        var sb = /(?:playhydrax|embed|player|\/v\/|\/e\/)/i.test(b) ? 0 : 1;
        return sa - sb;
    });

    return candidates[0];
}

function _resolveEmbedHeaders(targetUrl, sourceUrl, isEmbed) {
    var targetOrigin = _extractOrigin(targetUrl);
    var sourceOrigin = sourceUrl ? _extractOrigin(sourceUrl) : BASE_URL;
    var srcStr = String(sourceUrl || "");
    var tgtStr = String(targetUrl || "");

    var isHydrax = /playhydrax\.com/i.test(targetOrigin)
        || /playhydrax\.com/i.test(sourceOrigin)
        || /playhydrax\.com/i.test(srcStr)
        || /playhydrax\.com/i.test(tgtStr);

    if (isHydrax) {
        return {
            "User-Agent": DEFAULT_UA,
            "Referer": HYDRAX_URL + "/",
            "Origin": HYDRAX_URL
        };
    }

    if (isEmbed) {
        return {
            "User-Agent": DEFAULT_UA,
            "Referer": srcStr || (BASE_URL + "/"),
            "Origin": sourceOrigin || BASE_URL
        };
    }

    var refUrl = (srcStr && sourceOrigin !== BASE_URL)
        ? (srcStr.indexOf("http") === 0 ? srcStr : (sourceOrigin + "/"))
        : (BASE_URL + "/");

    return {
        "User-Agent": DEFAULT_UA,
        "Referer": refUrl,
        "Origin": sourceOrigin || BASE_URL
    };
}

function _buildStreamResult(rawUrl, sourceUrl, isEmbed, subtitles) {
    var cleanUrl = _decodeHtml(String(rawUrl || "").replace(/\\\//g, "/"));
    if (!cleanUrl) return null;

    var abs = _absUrl(cleanUrl);
    var headers = _resolveEmbedHeaders(abs, sourceUrl, isEmbed);

    if (isEmbed) {
        return {
            url: abs,
            isEmbed: true,
            headers: headers,
            subtitles: subtitles || []
        };
    }

    return {
        url: abs,
        isEmbed: false,
        mimeType: _detectMimeType(abs),
        headers: headers,
        subtitles: subtitles || []
    };
}

// =============================================================================
// NHÓM 4: PARSER DANH SÁCH, CHI TIẾT & LUỒNG PHÁT
// =============================================================================

function _parseEpisodesFromHtml(html, pageUrl) {
    var episodes = [];
    var seen = {};
    var ulMatch = html.match(_PATTERNS.episodesUl);

    if (ulMatch) {
        _PATTERNS.anchor.lastIndex = 0;
        var m;
        while ((m = _PATTERNS.anchor.exec(ulMatch[1])) !== null) {
            var epUrl = _absUrl(m[1]);
            if (!epUrl || seen[epUrl]) continue;
            seen[epUrl] = true;

            var label = _stripTags(m[2]);
            episodes.push({
                id: epUrl,
                name: label ? (/^tập/i.test(label) ? label : "Tập " + label) : "Tập",
                slug: epUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "")
            });
        }
    }

    if (!episodes.length && pageUrl) {
        episodes.push({
            id: pageUrl,
            name: "Xem ngay",
            slug: pageUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "")
        });
    }

    return episodes;
}

function _parseServersFromHtml(html, baseEpisodes) {
    var servers = [];
    var seen = {};
    var serverBlockMatch = html.match(_PATTERNS.serverDiv);
    var scope = serverBlockMatch ? serverBlockMatch[1] : html;

    _PATTERNS.serverBtn.lastIndex = 0;
    var m;
    while ((m = _PATTERNS.serverBtn.exec(scope)) !== null) {
        var idx = parseInt(m[1], 10);
        if (isNaN(idx) || seen[idx]) continue;
        seen[idx] = true;

        var label = _stripTags(m[2]) || ("Server #" + (idx + 1));
        servers.push({
            name: label,
            episodes: baseEpisodes.map(function (ep) {
                var cleanId = _stripEpisodeMeta(ep.id);
                return {
                    id: idx > 0 ? (cleanId + "#srv=" + idx) : cleanId,
                    name: ep.name,
                    slug: ep.slug
                };
            })
        });
    }

    if (!servers.length) {
        servers.push({
            name: "Server Chính",
            episodes: baseEpisodes
        });
    }

    return servers;
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        _PATTERNS.itemBlock.lastIndex = 0;
        var match;

        while ((match = _PATTERNS.itemBlock.exec(html)) !== null) {
            var block = match[1];
            var hrefMatch = block.match(_PATTERNS.href);
            if (!hrefMatch) continue;

            var fullUrl = _absUrl(hrefMatch[1]);
            var slug = fullUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "");
            if (!slug || seen[slug]) continue;
            seen[slug] = true;

            var imgMatch = block.match(_PATTERNS.imgSrc);
            var titleMatch = block.match(_PATTERNS.itemTitle) || block.match(_PATTERNS.titleAttr);
            var statusMatch = block.match(_PATTERNS.statusLabel);

            var title = _stripTags(titleMatch ? titleMatch[1] : "");
            if (!title) continue;

            items.push({
                id: slug,
                title: title,
                posterUrl: _absUrl(imgMatch ? imgMatch[1] : ""),
                status: _stripTags(statusMatch ? statusMatch[1] : "")
            });
        }

        var currentPage = 1;
        var curMatch = html.match(_PATTERNS.currentPage);
        if (curMatch) currentPage = parseInt(curMatch[1], 10) || 1;

        var totalPages = currentPage;
        var pagBlock = html.match(_PATTERNS.paginationBlock);
        var pageScope = pagBlock ? pagBlock[1] : html;
        _PATTERNS.pageLink.lastIndex = 0;
        var pMatch;
        while ((pMatch = _PATTERNS.pageLink.exec(pageScope)) !== null) {
            var pNum = parseInt(pMatch[1], 10);
            if (pNum > totalPages) totalPages = pNum;
        }

        return JSON.stringify({
            items: items,
            pagination: { currentPage: currentPage, totalPages: totalPages }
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
        var canonMatch = html.match(_PATTERNS.canonical);
        var pageUrl = canonMatch ? _absUrl(canonMatch[1]) : "";

        var slugMatch = html.match(_PATTERNS.varSlug);
        var movieId = slugMatch
            ? slugMatch[1].trim()
            : (pageUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "") || "phimbet-item");

        var nameMatch = html.match(_PATTERNS.varName);
        var h1Match = html.match(_PATTERNS.h1);
        var title = nameMatch ? _decodeHtml(nameMatch[1]) : _stripTags(h1Match ? h1Match[1] : "");

        var ogMatch = html.match(_PATTERNS.ogImage);
        var posterMatch = html.match(_PATTERNS.playerPoster);
        var posterRaw = (ogMatch && (ogMatch[1] || ogMatch[2])) || (posterMatch && posterMatch[1]) || "";
        var posterUrl = _absUrl(posterRaw);

        var descIdMatch = html.match(_PATTERNS.descId);
        var metaDescMatch = html.match(_PATTERNS.metaDesc);
        var description = descIdMatch
            ? _stripTags(descIdMatch[1])
            : _decodeHtml((metaDescMatch && (metaDescMatch[1] || metaDescMatch[2])) || "");

        var ratingMatch = html.match(_PATTERNS.ratingId) || html.match(_PATTERNS.ratingJson);
        var rating = ratingMatch ? (parseFloat(ratingMatch[1]) || 0) : 0;

        var yearMatch = title.match(/\((\d{4})\)/) || description.match(/\b(19\d{2}|20\d{2})\b/);
        var year = yearMatch ? parseInt(yearMatch[1], 10) : 0;

        var baseEpisodes = _parseEpisodesFromHtml(html, pageUrl);
        var servers = _parseServersFromHtml(html, baseEpisodes);

        return JSON.stringify({
            id: movieId,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers,
            quality: "HD",
            year: year,
            rating: rating,
            status: "",
            duration: "",
            casts: "",
            director: "",
            category: ""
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

function _resolveStreamFromHtml(html, sourceUrl) {
    var serverIndex = _extractServerIndex(sourceUrl);
    var cleanSourceUrl = _stripEpisodeMeta(sourceUrl);
    var subtitles = _extractSubtitles(html);

    var directUrl = _extractDirectStreamUrl(html);
    if (directUrl) {
        var directResult = _buildStreamResult(directUrl, cleanSourceUrl, false, subtitles);
        if (directResult && directResult.url) {
            directResult.serverIndex = serverIndex;
            return directResult;
        }
    }

    var embedUrl = _extractEmbedUrl(html);
    if (embedUrl) {
        var embedResult = _buildStreamResult(embedUrl, cleanSourceUrl, true, subtitles);
        if (embedResult && embedResult.url) {
            embedResult.serverIndex = serverIndex;
            return embedResult;
        }
    }

    if (cleanSourceUrl && /^https?:\/\//i.test(cleanSourceUrl) && cleanSourceUrl !== BASE_URL && cleanSourceUrl !== (BASE_URL + "/")) {
        var fallbackEmbed = _buildStreamResult(cleanSourceUrl, cleanSourceUrl, true, subtitles);
        if (fallbackEmbed) {
            fallbackEmbed.serverIndex = serverIndex;
            return fallbackEmbed;
        }
    }

    var fallbackHeaders = _resolveEmbedHeaders(cleanSourceUrl || BASE_URL, cleanSourceUrl, false);
    return {
        url: "",
        isEmbed: false,
        serverIndex: serverIndex,
        headers: fallbackHeaders,
        subtitles: subtitles
    };
}

function parseDetailResponse(html, sourceUrl) {
    try {
        return JSON.stringify(_resolveStreamFromHtml(html, sourceUrl));
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        return JSON.stringify(_resolveStreamFromHtml(html, sourceUrl));
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
