// =============================================================================
// VAAPP Plugin - Phimbet.top
// =============================================================================

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "phimbet_top",
        "name": "Phimbet.top",
        "version": "1.0.5",
        "baseUrl": "https://phimbet.top",
        "iconUrl": "https://phimbet.top/Theme/images/logo.png?v=2",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'danh-sach/phim-moi.html', title: 'Phim Mới Nhất', type: 'Horizontal', path: '' },
        { slug: 'danh-sach/phim-bo.html', title: 'Phim Bộ Mới', type: 'Horizontal', path: '' },
        { slug: 'danh-sach/phim-le.html', title: 'Phim Lẻ Mới', type: 'Horizontal', path: '' },
        { slug: 'danh-sach/phim-thuyet-minh.html', title: 'Phim Thuyết Minh', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Hành Động', slug: 'the-loai/hanh-dong.html' },
        { name: 'Võ Thuật - Kiếm Hiệp', slug: 'the-loai/vo-thuat-kiem-hiep.html' },
        { name: 'Tâm Lý - Tình Cảm', slug: 'the-loai/tam-ly-tinh-cam.html' },
        { name: 'Hài Hước', slug: 'the-loai/hai-huoc.html' },
        { name: 'Hoạt Hình', slug: 'the-loai/hoat-hinh.html' },
        { name: 'Cổ Trang', slug: 'the-loai/co-trang.html' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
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
    return (rawId || "").split("#")[0];
}

function _extractServerIndex(rawId) {
    var m = (rawId || "").match(/[#&]srv=(\d+)/i);
    return m ? parseInt(m[1], 10) : 0;
}

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page || 1, 10) || 1;
    var cleanSlug = (slug || "").replace(/^\/+/, "");
    if (/^https?:\/\//i.test(cleanSlug)) {
        return _withPage(cleanSlug, page);
    }
    return _withPage("https://phimbet.top/" + cleanSlug, page);
}

function getUrlSearch(keyword, filtersJson) {
    var page = parseInt((JSON.parse(filtersJson || "{}")).page || 1, 10) || 1;
    var encoded = encodeURIComponent(keyword || "");
    return _withPage("https://phimbet.top/tim-kiem/" + encoded + ".html", page);
}

function getUrlDetail(slug) {
    var clean = _stripEpisodeMeta((slug || "").trim());
    if (/^https?:\/\//i.test(clean)) return clean;
    clean = clean.replace(/^\/+/, "");
    if (/\.html$/i.test(clean)) {
        return "https://phimbet.top/" + clean;
    }
    return "https://phimbet.top/" + clean + ".html";
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER & BÓC TÁCH LUỒNG PHÁT VIDEO
// =============================================================================

function _decodeHtml(str) {
    if (!str) return "";
    return str
        .replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
            return String.fromCharCode(parseInt(hex, 16));
        })
        .replace(/&#(\d+);/g, function (_, dec) {
            return String.fromCharCode(parseInt(dec, 10));
        })
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&hellip;/g, "...")
        .replace(/&ndash;/g, "-")
        .replace(/&mdash;/g, "-")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
}

function _absUrl(url) {
    if (!url) return "";
    url = url.trim();
    if (/^https?:\/\//i.test(url)) return url;
    if (url.indexOf("//") === 0) return "https:" + url;
    return "https://phimbet.top/" + url.replace(/^\/+/, "");
}

function _safeAtob(b64) {
    try {
        if (typeof atob === "function") {
            return atob(b64);
        }
    } catch (e) {}
    return "";
}

function _normalizeMediaBlob(raw) {
    if (!raw) return "";
    var text = String(raw)
        .replace(/\\\//g, "/")
        .replace(/\\u0026/gi, "&")
        .replace(/\\u003d/gi, "=")
        .replace(/\\u002f/gi, "/");

    // Thử giải mã base64 nếu phát hiện chuỗi base64 chứa link stream
    var b64Regex = /(?:atob\s*\(\s*["']([A-Za-z0-9+/=]{24,})["']\s*\)|["']([A-Za-z0-9+/=]{32,})["'])/g;
    var bMatch;
    while ((bMatch = b64Regex.exec(text)) !== null) {
        var encoded = bMatch[1] || bMatch[2];
        var decoded = _safeAtob(encoded);
        if (decoded && /https?:\/\/[^\s"'<>]+\.(?:m3u8|mpd|mp4|m4s|webm)/i.test(decoded)) {
            text += "\n" + decoded;
        }
    }

    return text;
}

function _isLikelyStreamUrl(url) {
    if (!url) return false;
    var lower = url.toLowerCase();
    if (/\.(?:jpg|jpeg|png|gif|webp|svg|ico|css|js|woff2?|ttf|eot)(?:\?|$)/i.test(lower)) {
        return false;
    }
    return /\.(?:m3u8|mpd|mp4|m4s|webm|flv|ts)(?:\?|$)/i.test(lower)
        || /\/(?:playlist|master|manifest)\.m3u8/i.test(lower)
        || /\/(?:manifest)\.mpd/i.test(lower);
}

function _detectMimeType(url) {
    var lower = (url || "").toLowerCase();
    if (/\.m3u8(?:\?|$)/i.test(lower) || /m3u8/i.test(lower)) {
        return "application/x-mpegURL";
    }
    if (/\.mpd(?:\?|$)/i.test(lower) || /mpd/i.test(lower)) {
        return "application/dash+xml";
    }
    if (/\.webm(?:\?|$)/i.test(lower)) {
        return "video/webm";
    }
    if (/\.flv(?:\?|$)/i.test(lower)) {
        return "video/x-flv";
    }
    return "video/mp4";
}

function _extractDirectStreamUrl(html) {
    var blob = _normalizeMediaBlob(html);
    if (!blob) return "";

    var candidates = [];
    var patterns = [
        // Cấu hình player JSON / JS phổ biến (JWPlayer, Video.js, Clappr, Plyr, custom config)
        /["']?(?:file|src|url|hls|hlsUrl|stream|streamUrl|source|sources|videoUrl|m3u8|mp4)["']?\s*[:=]\s*\[?\s*\{?\s*["']?(?:file|src|url)?["']?\s*[:=]?\s*["'](https?:\/\/[^"'\s<>\\]+|\/[^"'\s<>\\]+\.(?:m3u8|mpd|mp4|m4s|webm)(?:\?[^"'\s<>\\]*)?)["']/gi,
        // Link HLS / DASH / MP4 trực tiếp kèm query string
        /(https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mpd|mp4|m4s|webm|flv)(?:\?[^\s"'<>\\]*)?)/gi,
        // Link tương đối trỏ trực tiếp tới file luồng phát
        /(\/[^\s"'<>\\]+\.(?:m3u8|mpd|mp4|m4s|webm)(?:\?[^\s"'<>\\]*)?)/gi
    ];

    for (var p = 0; p < patterns.length; p++) {
        var regex = patterns[p];
        var m;
        while ((m = regex.exec(blob)) !== null) {
            var rawCandidate = _decodeHtml((m[1] || m[0] || "").trim());
            var absCandidate = _absUrl(rawCandidate);
            if (_isLikelyStreamUrl(absCandidate) && candidates.indexOf(absCandidate) === -1) {
                candidates.push(absCandidate);
            }
        }
    }

    if (candidates.length === 0) return "";

    // Ưu tiên master / playlist m3u8 trước, sau đó đến mpd, mp4, các file khác
    candidates.sort(function (a, b) {
        var scoreA = /master\.m3u8|playlist\.m3u8/i.test(a) ? 0 : (/\.m3u8/i.test(a) ? 1 : (/\.mpd/i.test(a) ? 2 : (/\.mp4/i.test(a) ? 3 : 4)));
        var scoreB = /master\.m3u8|playlist\.m3u8/i.test(b) ? 0 : (/\.m3u8/i.test(b) ? 1 : (/\.mpd/i.test(b) ? 2 : (/\.mp4/i.test(b) ? 3 : 4)));
        return scoreA - scoreB;
    });

    return candidates[0];
}

function _extractSubtitles(html) {
    var blob = _normalizeMediaBlob(html);
    var subs = [];
    var seen = {};
    if (!blob) return subs;

    var subRegex = /(?:["']?(?:file|src|url|kind|label|language|srclang)["']?\s*[:=]\s*["']([^"']+\.(?:vtt|srt|ass)(?:\?[^"']*)?)["']|(https?:\/\/[^\s"'<>\\]+\.(?:vtt|srt|ass)(?:\?[^\s"'<>\\]*)?))/gi;
    var m;
    while ((m = subRegex.exec(blob)) !== null) {
        var subUrl = _absUrl(_decodeHtml(m[1] || m[2] || ""));
        if (!subUrl || seen[subUrl]) continue;
        seen[subUrl] = true;

        var labelMatch = blob.slice(Math.max(0, m.index - 120), Math.min(blob.length, m.index + 180))
            .match(/["']?(?:label|name|language|lang)["']?\s*[:=]\s*["']([^"']+)["']/i);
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

    var patterns = [
        /"embedUrl"\s*[:=]\s*["']([^"']+)["']/i,
        /<iframe[^>]*\b(?:src|data-src|data-url)=["']([^"']+)["']/i,
        /src=["'](https?:\/\/[^"']*\/embed\/[^"']+)["']/i,
        /src=["'](\/embed\/[^"']+)["']/i,
        /(https?:\/\/[^\s"'<>\\]+\/embed\/[^\s"'<>\\]+)/i,
        /(\/embed\/[^\s"'<>\\]+)/i
    ];

    for (var i = 0; i < patterns.length; i++) {
        var m = blob.match(patterns[i]);
        if (m && m[1]) {
            var candidate = _absUrl(_decodeHtml(m[1]));
            if (!_isLikelyStreamUrl(candidate)) {
                return candidate;
            }
        }
    }
    return "";
}

function _buildStreamResult(rawUrl, refererUrl, isEmbed, subtitles) {
    var cleanUrl = _decodeHtml((rawUrl || "").replace(/\\\//g, "/"));
    if (!cleanUrl) return null;

    var abs = _absUrl(cleanUrl);
    var ref = refererUrl || "https://phimbet.top/";
    var origin = "https://phimbet.top";

    try {
        var refOriginMatch = ref.match(/^(https?:\/\/[^/]+)/i);
        if (refOriginMatch) origin = refOriginMatch[1];
    } catch (e) {}

    if (isEmbed) {
        return {
            url: abs,
            isEmbed: true,
            headers: {
                "Referer": ref,
                "Origin": origin
            },
            subtitles: subtitles || []
        };
    }

    return {
        url: abs,
        isEmbed: false,
        mimeType: _detectMimeType(abs),
        headers: {
            "Referer": "https://phimbet.top/",
            "Origin": "https://phimbet.top"
        },
        subtitles: subtitles || []
    };
}

function _parseEpisodesFromHtml(html, pageUrl) {
    var episodes = [];
    var epListMatch = html.match(/<ul[^>]*id="list_episodes"[^>]*>([\s\S]*?)<\/ul>/i);
    if (epListMatch) {
        var epRegex = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var epMatch;
        while ((epMatch = epRegex.exec(epListMatch[1])) !== null) {
            var epUrl = _absUrl(epMatch[1]);
            var epLabel = _decodeHtml(epMatch[2].replace(/<[^>]+>/g, ""));
            episodes.push({
                id: epUrl,
                name: epLabel ? (/^tập/i.test(epLabel) ? epLabel : "Tập " + epLabel) : "Tập",
                slug: epUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "")
            });
        }
    }

    if (episodes.length === 0 && pageUrl) {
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
    var serverBlockMatch = html.match(/<div[^>]*id="list-server"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
    var searchScope = serverBlockMatch ? serverBlockMatch[1] : html;

    var btnRegex = /<span[^>]*data-index=["']?(\d+)["']?[^>]*>([\s\S]*?)<\/span>/gi;
    var m;
    while ((m = btnRegex.exec(searchScope)) !== null) {
        var idx = parseInt(m[1], 10);
        if (isNaN(idx) || seen[idx]) continue;
        seen[idx] = true;

        var label = _decodeHtml(m[2].replace(/<[^>]+>/g, "")) || ("Server #" + (idx + 1));
        servers.push({
            name: label,
            episodes: baseEpisodes.map(function (ep) {
                var baseId = _stripEpisodeMeta(ep.id);
                return {
                    id: idx > 0 ? (baseId + "#srv=" + idx) : baseId,
                    name: ep.name,
                    slug: ep.slug
                };
            })
        });
    }

    if (servers.length === 0) {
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
        var itemRegex = /<li[^>]*class="[^"]*film-item[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
        var match;

        while ((match = itemRegex.exec(html)) !== null) {
            var block = match[1];
            var hrefMatch = block.match(/href="([^"]+)"/i);
            if (!hrefMatch) continue;

            var fullUrl = _absUrl(hrefMatch[1]);
            var slug = fullUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "");
            if (seen[slug]) continue;
            seen[slug] = true;

            var imgMatch = block.match(/<img[^>]*\b(?:data-src|src)="([^"]+)"/i);
            var titleMatch = block.match(/<p[^>]*class="[^"]*name[^"]*"[^>]*>([\s\S]*?)<\/p>/i)
                || block.match(/title="([^"]+)"/i);
            var statusMatch = block.match(/<label[^>]*class="[^"]*current-status[^"]*"[^>]*>([\s\S]*?)<\/label>/i);

            var title = _decodeHtml((titleMatch ? titleMatch[1] : "").replace(/<[^>]+>/g, ""));
            if (!title) continue;

            items.push({
                id: slug,
                title: title,
                posterUrl: _absUrl(imgMatch ? imgMatch[1] : ""),
                status: _decodeHtml((statusMatch ? statusMatch[1] : "").replace(/<[^>]+>/g, ""))
            });
        }

        var currentPage = 1;
        var curMatch = html.match(/class="[^"]*(?:current|active)[^"]*"[^>]*>\s*(\d+)\s*</i);
        if (curMatch) currentPage = parseInt(curMatch[1], 10) || 1;

        var totalPages = currentPage;
        var paginationScopeMatch = html.match(/<(?:ul|div)[^>]*class="[^"]*(?:pagination|paging|page-nav)[^"]*"[^>]*>([\s\S]*?)<\/(?:ul|div)>/i);
        var pageScope = paginationScopeMatch ? paginationScopeMatch[1] : html;
        var pageRegex = /trang-(\d+)\.html/gi;
        var pMatch;
        while ((pMatch = pageRegex.exec(pageScope)) !== null) {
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
        var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
        var pageUrl = canonicalMatch ? canonicalMatch[1].trim() : "";

        var slugMatch = html.match(/var\s+Slug\s*=\s*'([^']+)'/i);
        var movieId = slugMatch
            ? slugMatch[1].trim()
            : (pageUrl.replace(/^https?:\/\/[^/]+\//, "").replace(/\.html$/i, "") || "phimbet-item");

        var nameVarMatch = html.match(/var\s+Name\s*=\s*'([^']+)'/i);
        var h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = _decodeHtml(nameVarMatch ? nameVarMatch[1] : (h1Match ? h1Match[1].replace(/<[^>]+>/g, "") : ""));

        var posterMatch = html.match(/property="og:image"[^>]*content="([^"]+)"/i)
            || html.match(/<div[^>]*id="player"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"/i);
        var posterUrl = _absUrl(posterMatch ? posterMatch[1] : "");

        var descMatch = html.match(/<p[^>]*id="detail-film-desc"[^>]*>([\s\S]*?)<\/p>/i)
            || html.match(/name="description"[^>]*content="([^"]+)"/i);
        var description = _decodeHtml((descMatch ? descMatch[1] : "").replace(/<[^>]+>/g, ""));

        var ratingMatch = html.match(/id="average"[^>]*>([\d.]+)</i)
            || html.match(/"ratingValue"\s*:\s*"([\d.]+)"/i);
        var rating = ratingMatch ? parseFloat(ratingMatch[1]) || 0 : 0;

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

function parseDetailResponse(html, sourceUrl) {
    try {
        var subtitles = _extractSubtitles(html);

        var directUrl = _extractDirectStreamUrl(html);
        var directResult = _buildStreamResult(directUrl, sourceUrl, false, subtitles);
        if (directResult) {
            return JSON.stringify(directResult);
        }

        var embedUrl = _extractEmbedUrl(html);
        var embedResult = _buildStreamResult(embedUrl, sourceUrl, true, subtitles);
        if (embedResult) {
            return JSON.stringify(embedResult);
        }

        return JSON.stringify({
            url: "",
            isEmbed: false,
            headers: {
                "Referer": "https://phimbet.top/",
                "Origin": "https://phimbet.top"
            },
            subtitles: subtitles
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var subtitles = _extractSubtitles(html);

        var streamUrl = _extractDirectStreamUrl(html);
        var streamResult = _buildStreamResult(streamUrl, sourceUrl, false, subtitles);
        if (streamResult) {
            return JSON.stringify(streamResult);
        }

        var nestedEmbed = _extractEmbedUrl(html);
        var nestedResult = _buildStreamResult(nestedEmbed, sourceUrl, true, subtitles);
        if (nestedResult) {
            return JSON.stringify(nestedResult);
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: subtitles });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
