// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

var PLUGIN_VERSION = "1.1.8";
var DEFAULT_USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.4370.61";

function getManifest() {
    return JSON.stringify({
        "id": "nguonc",
        "name": "Phim NguonC",
        "version": PLUGIN_VERSION,
        "baseUrl": "https://phim.nguonc.com",
        "iconUrl": "https://raw.githubusercontent.com/youngbi/repo/main/plugins/nguonC.png",
        "isEnabled": true,
        "type": "MOVIE",
        "playerType": "embedtoexoplay"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'phim-le', title: 'Phim Lẻ', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'phim-bo', title: 'Phim Bộ', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'tv-shows', title: 'TV Shows', type: 'Horizontal', path: 'danh-sach' },
        { slug: 'hoat-hinh', title: 'Hoạt Hình', type: 'Horizontal', path: 'the-loai' },
        { slug: 'phim-moi-cap-nhat', title: 'Phim Mới Cập Nhật', type: 'Grid', path: 'phim-moi-cap-nhat' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Phim lẻ', slug: 'phim-le' },
        { name: 'Phim bộ', slug: 'phim-bo' },
        { name: 'TV Shows', slug: 'tv-shows' },
        { name: 'Hoạt hình', slug: 'hoat-hinh' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới cập nhật', value: 'updated' },
            { name: 'Mới nhất', value: 'new' },
            { name: 'Lượt xem', value: 'view' }
        ]
    });
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    try {
        var filters = JSON.parse(filtersJson || "{}");
        var page = parseInt(filters.page, 10) || 1;
        var sort = filters.sort || "updated";

        if (slug === 'phim-moi-cap-nhat' && !filters.category && !filters.country && !filters.year) {
            return "https://phim.nguonc.com/api/films/phim-moi-cap-nhat?page=" + page;
        }

        if (filters.category) {
            return "https://phim.nguonc.com/api/films/the-loai/" + encodeURIComponent(filters.category) + "?page=" + page + "&sort=" + encodeURIComponent(sort);
        }

        if (filters.country) {
            return "https://phim.nguonc.com/api/films/quoc-gia/" + encodeURIComponent(filters.country) + "?page=" + page + "&sort=" + encodeURIComponent(sort);
        }

        if (filters.year) {
            return "https://phim.nguonc.com/api/films/nam-phat-hanh/" + encodeURIComponent(filters.year) + "?page=" + page + "&sort=" + encodeURIComponent(sort);
        }

        if (/^\d{4}$/.test(slug)) {
            return "https://phim.nguonc.com/api/films/nam-phat-hanh/" + slug + "?page=" + page + "&sort=" + encodeURIComponent(sort);
        }

        var listSlugs = ['phim-le', 'phim-bo', 'phim-dang-chieu', 'tv-shows', 'subteam'];
        if (listSlugs.indexOf(slug) >= 0) {
            return "https://phim.nguonc.com/api/films/danh-sach/" + encodeURIComponent(slug) + "?page=" + page + "&sort=" + encodeURIComponent(sort);
        }

        var countrySlugs = [
            'au-my', 'anh', 'trung-quoc', 'indonesia', 'viet-nam', 'phap', 'hong-kong',
            'han-quoc', 'nhat-ban', 'thai-lan', 'dai-loan', 'nga', 'ha-lan',
            'philippines', 'an-do', 'quoc-gia-khac'
        ];
        if (countrySlugs.indexOf(slug) >= 0) {
            return "https://phim.nguonc.com/api/films/quoc-gia/" + encodeURIComponent(slug) + "?page=" + page + "&sort=" + encodeURIComponent(sort);
        }

        return "https://phim.nguonc.com/api/films/the-loai/" + encodeURIComponent(slug) + "?page=" + page + "&sort=" + encodeURIComponent(sort);
    } catch (e) {
        return "https://phim.nguonc.com/api/films/phim-moi-cap-nhat?page=1";
    }
}

function getUrlSearch(keyword, filtersJson) {
    try {
        var filters = JSON.parse(filtersJson || "{}");
        var page = parseInt(filters.page, 10) || 1;
        return "https://phim.nguonc.com/api/films/search?keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
    } catch (e) {
        return "https://phim.nguonc.com/api/films/search?keyword=" + encodeURIComponent(keyword || "");
    }
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    return "https://phim.nguonc.com/api/film/" + encodeURIComponent(slug);
}

function getUrlCategories() { return "https://phim.nguonc.com"; }
function getUrlCountries() { return "https://phim.nguonc.com"; }
function getUrlYears() { return "https://phim.nguonc.com"; }

// =============================================================================
// STREAM & URL HELPERS
// =============================================================================

function normalizeHttpBody(res) {
    if (res === null || res === undefined) return "";
    if (typeof res === "string") return res;
    if (typeof res === "object") {
        if (typeof res.body === "string") return res.body;
        if (typeof res.data === "string") return res.data;
        if (typeof res.content === "string") return res.content;
        if (res.data && typeof res.data === "object") {
            try {
                return JSON.stringify(res.data);
            } catch (e1) {}
        }
        try {
            return JSON.stringify(res);
        } catch (e2) {}
    }
    return String(res);
}

function normalizeStreamUrl(rawUrl, baseUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    var cleaned = rawUrl.trim().replace(/\\\//g, "/");
    if (!cleaned) return "";
    if (cleaned.indexOf("//") === 0) {
        return "https:" + cleaned;
    }
    if (/^https?:\/\//i.test(cleaned)) {
        return cleaned;
    }
    if (baseUrl && typeof baseUrl === "string") {
        var cleanBase = baseUrl.trim().replace(/\\\//g, "/");
        if (cleanBase.indexOf("//") === 0) cleanBase = "https:" + cleanBase;
        var baseNoQuery = cleanBase.split("?")[0];
        if (cleaned.charAt(0) === "/") {
            var originMatch = baseNoQuery.match(/^(https?:\/\/[^/]+)/i);
            return originMatch && originMatch[1] ? originMatch[1] + cleaned : "";
        }
        var dirMatch = baseNoQuery.match(/^(https?:\/\/[^?#]*\/)/i);
        if (dirMatch && dirMatch[1]) {
            return dirMatch[1] + cleaned;
        }
    }
    return "";
}

function extractHashFromUrl(url) {
    if (!url || typeof url !== "string") return "";
    var m = url.match(/[?&]hash=([a-zA-Z0-9_-]+)/i);
    if (m && m[1]) return m[1];
    var pathMatch = url.match(/\/([a-f0-9]{20,64})(?:[\/?#]|$)/i);
    return pathMatch && pathMatch[1] ? pathMatch[1] : "";
}

function isHlsPlaylistUrl(url) {
    if (!url || typeof url !== "string") return false;
    return /(?:\.m3u8|\/playlist\.m3u8|\/master\.m3u8|application\/vnd\.apple\.mpegurl|embed\.streamc\.xyz\/eyJ)/i.test(url);
}

function isDirectPlayableUrl(url) {
    if (!url || typeof url !== "string") return false;
    return isHlsPlaylistUrl(url) || /\.mp4(?:\?|$)/i.test(url);
}

function isPlayableStreamCandidate(url) {
    if (!url || typeof url !== "string") return false;
    return isDirectPlayableUrl(url) || /streamaaa\d+\.png/i.test(url);
}

function buildStreamHeaders(sourceUrl, isFormPost) {
    var headers = {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": "https://embed.streamc.xyz/",
        "Origin": "https://embed.streamc.xyz"
    };
    if (sourceUrl && typeof sourceUrl === "string") {
        var normalizedSource = normalizeStreamUrl(sourceUrl);
        if (normalizedSource) {
            headers["Referer"] = normalizedSource;
            var originMatch = normalizedSource.match(/^(https?:\/\/[^/]+)/i);
            if (originMatch && originMatch[1]) {
                headers["Origin"] = originMatch[1];
            }
        }
    }
    if (isFormPost) {
        headers["Content-Type"] = "application/x-www-form-urlencoded";
    }
    return headers;
}

function scoreStreamQuality(url) {
    if (!url) return 0;
    var score = 0;
    if (/master\.m3u8(?:\?|$)/i.test(url)) score += 100;
    if (/\.m3u8(?:\?|$)/i.test(url)) score += 60;
    if (/\.mp4(?:\?|$)/i.test(url)) score += 40;
    if (/(?:^|[^0-9])1080(?:p|i)?(?:[^0-9]|$)/i.test(url)) score += 30;
    else if (/(?:^|[^0-9])720(?:p|i)?(?:[^0-9]|$)/i.test(url)) score += 20;
    else if (/(?:^|[^0-9])480(?:p|i)?(?:[^0-9]|$)/i.test(url)) score += 10;
    return score;
}

function pickBestVariantFromM3u8(m3u8Text, masterUrl) {
    if (!m3u8Text || typeof m3u8Text !== "string" || m3u8Text.indexOf("#EXT-X-STREAM-INF") === -1) {
        return masterUrl;
    }
    var lines = m3u8Text.split(/\r?\n/);
    var variants = [];
    var i, line, nextLine, bwMatch, resMatch, bw, height;

    for (i = 0; i < lines.length; i++) {
        line = lines[i].replace(/^\s+|\s+$/g, "");
        if (line.indexOf("#EXT-X-STREAM-INF:") === 0) {
            nextLine = "";
            for (var j = i + 1; j < lines.length; j++) {
                var cand = lines[j].replace(/^\s+|\s+$/g, "");
                if (cand && cand.charAt(0) !== "#") {
                    nextLine = cand;
                    i = j;
                    break;
                }
            }
            if (nextLine) {
                bwMatch = line.match(/BANDWIDTH=(\d+)/i);
                resMatch = line.match(/RESOLUTION=\d+x(\d+)/i);
                bw = bwMatch ? parseInt(bwMatch[1], 10) : 0;
                height = resMatch ? parseInt(resMatch[1], 10) : 0;
                var resolved = normalizeStreamUrl(nextLine, masterUrl);
                if (resolved) {
                    variants.push({
                        url: resolved,
                        bandwidth: bw,
                        height: height
                    });
                }
            }
        }
    }

    if (!variants.length) return masterUrl;

    // Ưu tiên 1080p -> 720p -> độ phân giải & bandwidth cao nhất
    variants.sort(function (a, b) {
        var aPref = (a.height === 1080) ? 2 : (a.height === 720 ? 1 : 0);
        var bPref = (b.height === 1080) ? 2 : (b.height === 720 ? 1 : 0);
        if (aPref !== bPref) return bPref - aPref;
        if (a.height !== b.height) return b.height - a.height;
        return b.bandwidth - a.bandwidth;
    });

    return variants[0].url;
}

function resolveMasterIfNeeded(streamUrl, sourceUrl) {
    var finalUrl = normalizeStreamUrl(streamUrl, sourceUrl);
    if (!finalUrl) return "";
    if (/master\.m3u8(?:\?|$)/i.test(finalUrl) && typeof httpGet === "function") {
        try {
            var body = normalizeHttpBody(httpGet(finalUrl, buildStreamHeaders(sourceUrl || finalUrl, false)));
            if (body) {
                return pickBestVariantFromM3u8(body, finalUrl);
            }
        } catch (e) {}
    }
    return finalUrl;
}

function collectStreamCandidatesFromJson(jsonText, baseUrl) {
    var list = [];
    if (!jsonText || typeof jsonText !== "string") return list;

    var addCandidate = function (raw) {
        var norm = normalizeStreamUrl(raw, baseUrl);
        if (norm && isPlayableStreamCandidate(norm) && list.indexOf(norm) === -1) {
            list.push(norm);
        }
    };

    try {
        var parsed = JSON.parse(jsonText);
        var priorityKeys = ["file", "url", "link", "src", "source", "stream", "hls", "m3u8", "master", "play_url", "video_url", "playlist"];

        var walk = function (node) {
            if (!node) return;
            if (typeof node === "string") {
                addCandidate(node);
                return;
            }
            if (Array.isArray(node)) {
                for (var i = 0; i < node.length; i++) {
                    walk(node[i]);
                }
                return;
            }
            if (typeof node === "object") {
                for (var p = 0; p < priorityKeys.length; p++) {
                    var keyName = priorityKeys[p];
                    if (typeof node[keyName] === "string") {
                        addCandidate(node[keyName]);
                    }
                }
                for (var key in node) {
                    if (!Object.prototype.hasOwnProperty.call(node, key)) continue;
                    walk(node[key]);
                }
            }
        };

        walk(parsed);
    } catch (e) {}

    return list;
}

function extractBestStreamFromText(text, baseUrl) {
    if (!text || typeof text !== "string") return "";

    var candidates = collectStreamCandidatesFromJson(text, baseUrl);
    var patterns = [
        /["']((?:https?:)?\/\/embed\.streamc\.xyz\/[A-Za-z0-9+/=_-]{20,})["']/gi,
        /(?:file|source|src|hls|m3u8|master|play_url|video_url)\s*[:=]\s*["']([^"']+(?:\.m3u8|\.mp4|playlist\.m3u8|master\.m3u8|streamaaa\d+\.png)[^"']*)["']/gi,
        /((?:https?:)?\/\/[^\s"'<>\\]+(?:\.m3u8|\.mp4|playlist\.m3u8|master\.m3u8|streamaaa\d+\.png)[^\s"'<>\\]*)/gi
    ];

    var p, match, norm;
    for (p = 0; p < patterns.length; p++) {
        var re = patterns[p];
        while ((match = re.exec(text)) !== null) {
            if (match && match[1]) {
                norm = normalizeStreamUrl(match[1], baseUrl);
                if (norm && isPlayableStreamCandidate(norm) && candidates.indexOf(norm) === -1) {
                    candidates.push(norm);
                }
            }
        }
    }

    if (!candidates.length) return "";

    candidates.sort(function (a, b) {
        return scoreStreamQuality(b) - scoreStreamQuality(a);
    });

    for (var i = 0; i < candidates.length; i++) {
        if (isDirectPlayableUrl(candidates[i])) {
            return resolveMasterIfNeeded(candidates[i], baseUrl);
        }
    }

    return resolveMasterIfNeeded(candidates[0], baseUrl);
}

function buildHostRequestPayload(targetUrl, postBody, sourceUrl) {
    var cleanTarget = normalizeStreamUrl(targetUrl, sourceUrl || "https://embed.streamc.xyz/") || targetUrl || "";
    var bodyStr = postBody || "";
    var payload = {
        url: cleanTarget,
        isEmbed: true,
        postBody: bodyStr,
        headers: buildStreamHeaders(sourceUrl || cleanTarget || "https://embed.streamc.xyz/", !!bodyStr)
    };
    var hash = extractHashFromUrl(cleanTarget) || extractHashFromUrl(bodyStr);
    if (hash) {
        payload.hash = hash;
    }
    return JSON.stringify(payload);
}

function parseEmbedLikeHtml(html, sourceUrl, isRootDetail) {
    var headers = buildStreamHeaders(sourceUrl || "https://embed.streamc.xyz/", false);
    var streamUrl = extractBestStreamFromText(html, sourceUrl || "https://embed.streamc.xyz/");

    if (streamUrl) {
        var directFlag = isDirectPlayableUrl(streamUrl);
        var result = {
            url: streamUrl,
            headers: headers
        };
        if (!isRootDetail) {
            result.isEmbed = !directFlag;
        }
        if (isHlsPlaylistUrl(streamUrl)) {
            result.mimeType = "application/x-mpegURL";
        }
        return JSON.stringify(result);
    }

    var ajaxMatch = html.match(/(?:url|ajaxUrl|endpoint)\s*[:=]\s*["']([^"']*(?:ajax|embed)[^"']*\.php[^"']*)["']/i);
    if (ajaxMatch && ajaxMatch[1] && !isRootDetail) {
        var ajaxUrl = normalizeStreamUrl(ajaxMatch[1], sourceUrl || "https://embed.streamc.xyz/");
        var hashFromHtml = extractHashFromUrl(html) || extractHashFromUrl(sourceUrl || "");
        var postBody = hashFromHtml ? ("hash=" + encodeURIComponent(hashFromHtml)) : "";
        return buildHostRequestPayload(ajaxUrl, postBody, sourceUrl || "https://embed.streamc.xyz/");
    }

    var iframeMatch = html.match(/<iframe[^>]*src=["']([^"']+)["']/i);
    if (iframeMatch && iframeMatch[1]) {
        var nextUrl = normalizeStreamUrl(iframeMatch[1], sourceUrl || "https://embed.streamc.xyz/");
        if (nextUrl) {
            return buildHostRequestPayload(nextUrl, "", sourceUrl || "https://embed.streamc.xyz/");
        }
    }

    return isRootDetail ? "{}" : JSON.stringify({ url: "", postBody: "", isEmbed: false });
}

function embedtoexoplay(embedUrl, options) {
    var opts = options || {};
    var rawInput = embedUrl || "";
    var targetUrl = normalizeStreamUrl(rawInput, "https://embed.streamc.xyz/") || rawInput;
    var hash = opts.hash || extractHashFromUrl(targetUrl);
    var postBody = typeof opts.postBody === "string" ? opts.postBody : "";

    if (!targetUrl && hash) {
        targetUrl = "https://embed.streamc.xyz/embed.php?hash=" + encodeURIComponent(hash);
    }

    // 1. Nếu đã là link trực tiếp (.m3u8 / .mp4)
    if (targetUrl && isDirectPlayableUrl(targetUrl)) {
        var directUrl = resolveMasterIfNeeded(targetUrl, targetUrl);
        var directRes = {
            url: directUrl,
            isEmbed: false,
            headers: buildStreamHeaders(targetUrl, false)
        };
        if (isHlsPlaylistUrl(directUrl)) {
            directRes.mimeType = "application/x-mpegURL";
        }
        return JSON.stringify(directRes);
    }

    // 2. Nếu có httpPost / httpGet sẵn trong runtime, thử lấy stream trực tiếp trước
    if (hash && typeof httpPost === "function") {
        try {
            var bodyToSend = postBody || JSON.stringify({ hash: hash });
            var isForm = bodyToSend.charAt(0) !== "{";
            var postHeaders = buildStreamHeaders(targetUrl || "https://embed.streamc.xyz/", isForm);
            if (!isForm) postHeaders["Content-Type"] = "application/json";

            var postResp = normalizeHttpBody(
                httpPost("https://embed.streamc.xyz/embed.php", bodyToSend, postHeaders)
            );
            var postStream = extractBestStreamFromText(postResp, targetUrl || "https://embed.streamc.xyz/");
            if (postStream) {
                var postRes = {
                    url: postStream,
                    isEmbed: !isDirectPlayableUrl(postStream),
                    headers: buildStreamHeaders(targetUrl || "https://embed.streamc.xyz/", false)
                };
                if (isHlsPlaylistUrl(postStream)) {
                    postRes.mimeType = "application/x-mpegURL";
                }
                return JSON.stringify(postRes);
            }
        } catch (ePost) {}
    }

    if (targetUrl && typeof httpGet === "function") {
        try {
            var getResp = normalizeHttpBody(httpGet(targetUrl, buildStreamHeaders(targetUrl, false)));
            var parsedGetJson = parseEmbedLikeHtml(getResp, targetUrl, false);
            var parsedGet = JSON.parse(parsedGetJson);
            if (parsedGet && parsedGet.url && !parsedGet.isEmbed) {
                return parsedGetJson;
            }
        } catch (eGet) {}
    }

    // 3. Ủy quyền request cho host xử lý qua { url, isEmbed: true, postBody, headers }
    if (targetUrl) {
        var delegateBody = postBody || (hash ? ("hash=" + encodeURIComponent(hash)) : "");
        return buildHostRequestPayload(targetUrl, delegateBody, "https://embed.streamc.xyz/");
    }

    return JSON.stringify({
        url: "",
        isEmbed: false,
        postBody: "",
        headers: buildStreamHeaders("https://embed.streamc.xyz/", false)
    });
}

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(apiResponseJson) {
    try {
        var response = JSON.parse(apiResponseJson);
        var data = response && response.data ? response.data : {};
        var items = [];

        if (Array.isArray(data)) {
            items = data;
        } else if (Array.isArray(response.items)) {
            items = response.items;
        } else if (data && Array.isArray(data.items)) {
            items = data.items;
        }

        var paginate = response.paginate || response.pagination || (data && data.params && data.params.pagination) || {};

        var movies = items.map(function (item) {
            if (!item) return null;
            return {
                id: item.slug || "",
                title: item.name || "",
                posterUrl: getImageUrl(item.thumb_url),
                backdropUrl: getImageUrl(item.poster_url),
                year: parseInt(item.year, 10) || 0,
                quality: item.quality || "",
                episode_current: item.current_episode || item.episode_current || "",
                lang: item.language || item.lang || ""
            };
        }).filter(Boolean);

        var currentPage = parseInt(paginate.current_page || paginate.currentPage, 10) || 1;
        var totalItems = parseInt(paginate.total_items || paginate.totalItems, 10) || 0;
        var itemsPerPage = parseInt(paginate.items_per_page || paginate.itemsPerPage || paginate.totalItemsPerPage, 10) || 24;

        var totalPages = parseInt(paginate.total_page || paginate.totalPages, 10) || 0;
        if (totalPages === 0 && totalItems > 0 && itemsPerPage > 0) {
            totalPages = Math.ceil(totalItems / itemsPerPage);
        }
        if (totalPages === 0) totalPages = 1;

        return JSON.stringify({
            items: movies,
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages,
                totalItems: totalItems,
                itemsPerPage: itemsPerPage
            }
        });
    } catch (error) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(apiResponseJson) {
    return parseListResponse(apiResponseJson);
}

function parseMovieDetail(apiResponseJson) {
    try {
        var response = JSON.parse(apiResponseJson);
        var dataObj = response && response.data ? response.data : null;
        var dataItem = dataObj && dataObj.item ? dataObj.item : null;
        var movie = (response && response.movie) || dataItem || dataObj || {};

        var rawEpisodes = movie.episodes || (response && response.episodes) || (dataItem && dataItem.episodes) || [];

        var servers = [];
        if (Array.isArray(rawEpisodes)) {
            rawEpisodes.forEach(function (server) {
                if (!server) return;
                var episodes = [];
                var serverItems = server.items || server.server_data || [];

                if (Array.isArray(serverItems)) {
                    serverItems.forEach(function (ep) {
                        if (!ep) return;
                        var m3u8 = normalizeStreamUrl(ep.m3u8 || ep.link_m3u8 || "");
                        var embed = normalizeStreamUrl(ep.embed || ep.link_embed || "");

                        // Ưu tiên link m3u8 trực tiếp trước, chỉ dùng embed khi không có m3u8
                        var link = m3u8 || embed;

                        if (link) {
                            episodes.push({
                                id: link,
                                name: ep.name || ep.episode_name || "",
                                slug: ep.slug || ep.episode_slug || ""
                            });
                        }
                    });
                }

                if (episodes.length > 0) {
                    servers.push({
                        name: server.server_name || server.name || "Server",
                        episodes: episodes
                    });
                }
            });
        }

        var extractGroup = function (categoryObj, groupName) {
            if (!categoryObj) return "";

            if (Array.isArray(categoryObj)) {
                return categoryObj.map(function (item) {
                    return typeof item === "string" ? item : (item && item.name ? item.name : "");
                }).filter(Boolean).join(", ");
            }

            if (typeof categoryObj === "object") {
                for (var key in categoryObj) {
                    if (!Object.prototype.hasOwnProperty.call(categoryObj, key)) continue;
                    var group = categoryObj[key];
                    if (group && group.group && group.group.name === groupName && Array.isArray(group.list) && group.list.length > 0) {
                        return group.list.map(function (item) { return item && item.name ? item.name : ""; }).filter(Boolean).join(", ");
                    }
                }
            }
            return "";
        };

        var extractedYear = extractGroup(movie.category, "Năm");

        return JSON.stringify({
            id: movie.slug || "",
            title: movie.name || "",
            posterUrl: getImageUrl(movie.thumb_url),
            backdropUrl: getImageUrl(movie.poster_url),
            description: (movie.description || movie.content || "").replace(/<[^>]*>/g, ""),
            year: parseInt(movie.year || extractedYear, 10) || 0,
            rating: parseFloat(movie.view) || 0,
            quality: movie.quality || "",
            servers: servers,
            episode_current: movie.current_episode || movie.episode_current || "",
            lang: movie.language || movie.lang || "",
            casts: movie.casts || movie.actor || "",
            director: movie.director || "",
            category: extractGroup(movie.category, "Thể loại"),
            country: extractGroup(movie.category, "Quốc gia"),
            view: parseInt(movie.view, 10) || 0,
            status: movie.status || ""
        });
    } catch (error) {
        return "{}";
    }
}

function parseDetailResponse(html) {
    try {
        if (!html || typeof html !== "string") return "{}";
        return parseEmbedLikeHtml(html, "https://embed.streamc.xyz/", true);
    } catch (error) {
        return "{}";
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        if (!html || typeof html !== "string") {
            return JSON.stringify({ url: "", postBody: "", isEmbed: false });
        }
        return parseEmbedLikeHtml(html, sourceUrl || "https://embed.streamc.xyz/", false);
    } catch (error) {
        return JSON.stringify({ url: "", postBody: "", isEmbed: false });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    var genres = [
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Phiêu Lưu", slug: "phieu-luu" },
        { name: "Hoạt Hình", slug: "hoat-hinh" },
        { name: "Hài", slug: "phim-hai" },
        { name: "Hình Sự", slug: "hinh-su" },
        { name: "Tài Liệu", slug: "tai-lieu" },
        { name: "Chính Kịch", slug: "chinh-kich" },
        { name: "Gia Đình", slug: "gia-dinh" },
        { name: "Giả Tưởng", slug: "gia-tuong" },
        { name: "Lịch Sử", slug: "lich-su" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Nhạc", slug: "phim-nhac" },
        { name: "Bí Ẩn", slug: "bi-an" },
        { name: "Lãng Mạn", slug: "lang-man" },
        { name: "Khoa Học Viễn Tưởng", slug: "khoa-hoc-vien-tuong" },
        { name: "Gây Cấn", slug: "gay-can" },
        { name: "Chiến Tranh", slug: "chien-tranh" },
        { name: "Tâm Lý", slug: "tam-ly" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Miền Tây", slug: "mien-tay" },
        { name: "Phim 18+", slug: "phim-18" }
    ];
    return JSON.stringify(genres);
}

function parseCountriesResponse(apiResponseJson) {
    var countries = [
        { name: "Âu Mỹ", value: "au-my" },
        { name: "Anh", value: "anh" },
        { name: "Trung Quốc", value: "trung-quoc" },
        { name: "Indonesia", value: "indonesia" },
        { name: "Việt Nam", value: "viet-nam" },
        { name: "Pháp", value: "phap" },
        { name: "Hồng Kông", value: "hong-kong" },
        { name: "Hàn Quốc", value: "han-quoc" },
        { name: "Nhật Bản", value: "nhat-ban" },
        { name: "Thái Lan", value: "thai-lan" },
        { name: "Đài Loan", value: "dai-loan" },
        { name: "Nga", value: "nga" },
        { name: "Hà Lan", value: "ha-lan" },
        { name: "Philippines", value: "philippines" },
        { name: "Ấn Độ", value: "an-do" },
        { name: "Quốc gia khác", value: "quoc-gia-khac" }
    ];
    return JSON.stringify(countries);
}

function parseYearsResponse(apiResponseJson) {
    var years = [];
    for (var i = 2026; i >= 2004; i--) {
        years.push({ name: i.toString(), value: i.toString() });
    }
    return JSON.stringify(years);
}

function getImageUrl(path) {
    if (!path) return "";
    if (path.indexOf("http") === 0) return path;
    return "https://img.phimapi.com/" + path;
}
