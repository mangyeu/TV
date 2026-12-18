// =============================================================================
// VAAPP Plugin - NguonC (ES5) - Full /api, movie.episodes[].items & embed player
// =============================================================================

var NGUONC_BASE_URL = "https://phim.nguonc.com";
var NGUONC_EMBED_ORIGIN = "https://embed.streamc.xyz";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_phim",
        "name": "NGUỒN C",
        "version": "1.2.0",
        "baseUrl": NGUONC_BASE_URL,
        "iconUrl": "https://img.nguonc.com/images/img-6f4dad12be11077f1fd5ff0bc0c4f8d72b9708c882e65dc1bdbad6bac79e1455.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi-cap-nhat", title: "Mới Cập Nhật", type: "Horizontal", path: "root" },
        { slug: "phim-bo", title: "Phim Bộ Mới", type: "Horizontal", path: "danh-sach" },
        { slug: "phim-le", title: "Phim Lẻ Mới", type: "Horizontal", path: "danh-sach" },
        { slug: "tv-shows", title: "TV Shows", type: "Horizontal", path: "danh-sach" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hoạt Hình", slug: "hoat-hinh", path: "the-loai" },
        { name: "Hài", slug: "phim-hai", path: "the-loai" },
        { name: "Hành Động", slug: "hanh-dong", path: "the-loai" },
        { name: "Phiêu Lưu", slug: "phieu-luu", path: "the-loai" },
        { name: "Kinh Dị", slug: "kinh-di", path: "the-loai" },
        { name: "Tình Cảm", slug: "tinh-cam", path: "the-loai" },
        { name: "Khoa Học Viễn Tưởng", slug: "khoa-hoc-vien-tuong", path: "the-loai" },
        { name: "Tâm Lý", slug: "tam-ly", path: "the-loai" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL (/api)
// =============================================================================

function safeParseJson(str, fallback) {
    if (!str || typeof str !== "string") return fallback;
    try {
        return JSON.parse(str);
    } catch (e) {
        return fallback;
    }
}

function getUrlList(slug, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    var pathPrefix = filters.path || "danh-sach";
    var base;

    if (pathPrefix === "root" || slug === "phim-moi-cap-nhat") {
        base = NGUONC_BASE_URL + "/api/films/phim-moi-cap-nhat";
    } else if (
        pathPrefix === "danh-sach" ||
        pathPrefix === "the-loai" ||
        pathPrefix === "quoc-gia" ||
        pathPrefix === "nam-phat-hanh" ||
        pathPrefix === "ngon-ngu"
    ) {
        base = NGUONC_BASE_URL + "/api/films/" + pathPrefix + "/" + encodeURIComponent(slug);
    } else {
        base = NGUONC_BASE_URL + "/api/films/danh-sach/" + encodeURIComponent(slug);
    }

    return base + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    return NGUONC_BASE_URL + "/api/films/search?keyword=" +
        encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    if (!slug) return "";
    var s = String(slug).trim();
    if (s.indexOf("http://") === 0 || s.indexOf("https://") === 0) {
        return s;
    }
    var hashIdx = s.indexOf("#");
    if (hashIdx !== -1) {
        s = s.substring(0, hashIdx);
    }
    return NGUONC_BASE_URL + "/api/film/" + encodeURIComponent(s);
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HỖ TRỢ PARSE & EMBED STREAM (ES5)
// =============================================================================

function decodeHtmlEntities(str) {
    if (!str) return "";
    return String(str)
        .replace(/&#039;/g, "'")
        .replace(/&#x27;/gi, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\s+/g, " ")
        .trim();
}

function stripHtmlTags(str) {
    if (!str) return "";
    return decodeHtmlEntities(String(str).replace(/<[^>]+>/g, " "));
}

function normalizeUrl(url) {
    if (!url) return "";
    var clean = decodeHtmlEntities(String(url)).replace(/\\\//g, "/").trim();
    if (!clean) return "";
    if (clean.indexOf("http://") === 0 || clean.indexOf("https://") === 0) {
        return clean;
    }
    if (clean.indexOf("//") === 0) {
        return "https:" + clean;
    }
    if (clean.charAt(0) === "/") {
        return NGUONC_BASE_URL + clean;
    }
    return NGUONC_BASE_URL + "/" + clean;
}

function extractTagText(html, regex) {
    if (!html) return "";
    var m = regex.exec(html);
    return m && m[1] ? decodeHtmlEntities(m[1]) : "";
}

function detectStreamMimeType(url) {
    if (!url) return "";
    var lower = String(url).toLowerCase();
    if (lower.indexOf(".m3u8") !== -1 || lower.indexOf("application/x-mpegurl") !== -1) {
        return "application/x-mpegURL";
    }
    if (lower.indexOf(".mp4") !== -1) {
        return "video/mp4";
    }
    return "text/html";
}

function isMediaUrl(url) {
    if (!url) return false;
    var lower = String(url).toLowerCase();
    return lower.indexOf(".m3u8") !== -1 || lower.indexOf(".mp4") !== -1;
}

function findMediaUrlInText(text) {
    if (!text) return "";
    var cleaned = String(text).replace(/\\\//g, "/");
    var m = /(https?:\/\/[^\s"'<>\\]+(?:\.m3u8|\.mp4)[^\s"'<>\\]*)/i.exec(cleaned);
    return m && m[1] ? normalizeUrl(m[1]) : "";
}

function findIframeSrcInText(text) {
    if (!text) return "";
    var m = /<iframe[^>]*\ssrc=["']([^"']+)["'][^>]*>/i.exec(text);
    return m && m[1] ? normalizeUrl(m[1]) : "";
}

function isApiErrorPayload(obj) {
    if (!obj || typeof obj !== "object") return false;
    if (obj.status === "error" || obj.error) return true;
    return false;
}

function getOriginFromUrl(url, fallback) {
    if (!url) return fallback;
    var m = /^(https?:\/\/[^\/]+)/i.exec(String(url).trim());
    return (m && m[1]) ? m[1] : fallback;
}

function pickEmbedOrStreamFromObject(obj) {
    if (!obj || typeof obj !== "object") return "";
    var direct = obj.embed || obj.link_embed || obj.m3u8 || obj.link_m3u8 || obj.url || obj.file || obj.src || obj.source || "";
    if (direct) return String(direct);

    if (obj.data && typeof obj.data === "object") {
        var nested = pickEmbedOrStreamFromObject(obj.data);
        if (nested) return nested;
    }
    if (obj.sources && obj.sources.length) {
        var first = obj.sources[0];
        if (typeof first === "string") return first;
        if (first && typeof first === "object") {
            return first.embed || first.file || first.url || first.src || "";
        }
    }
    return "";
}

function buildEmbedResultJson(url, options) {
    var opts = options || {};
    var normalized = normalizeUrl(url);
    var isEmbed = opts.isEmbed !== undefined ? !!opts.isEmbed : true;
    var mime = opts.mimeType || (isEmbed ? "text/html" : detectStreamMimeType(normalized));
    var refOrigin = getOriginFromUrl(normalized, NGUONC_EMBED_ORIGIN);
    var headers = opts.headers || {
        "Referer": NGUONC_BASE_URL + "/",
        "Origin": refOrigin
    };

    return JSON.stringify({
        url: normalized,
        headers: headers,
        subtitles: opts.subtitles || [],
        isEmbed: isEmbed,
        postBody: opts.postBody || "",
        mimeType: mime
    });
}

function normalizeExternalIds(filmObj) {
    var src = filmObj || {};
    var tmdb = (src.tmdb && typeof src.tmdb === "object") ? src.tmdb : null;
    var imdb = (src.imdb && typeof src.imdb === "object") ? src.imdb : null;

    var tmdbId = (tmdb && tmdb.id !== null && tmdb.id !== undefined) ? (parseInt(tmdb.id, 10) || null) : null;
    var tmdbSeason = (tmdb && tmdb.season !== null && tmdb.season !== undefined) ? parseInt(tmdb.season, 10) : null;
    if (tmdbSeason !== null && isNaN(tmdbSeason)) tmdbSeason = null;

    return {
        tmdb: tmdb ? {
            id: tmdbId,
            type: tmdb.type || null,
            season: tmdbSeason,
            url: tmdb.url || null
        } : null,
        imdb: imdb ? {
            id: imdb.id ? String(imdb.id) : null,
            url: imdb.url || null
        } : null
    };
}

function extractCategoriesText(categoryField) {
    var names = [];
    var key, grp, list, i;

    if (!categoryField) return "";
    if (typeof categoryField === "string") return decodeHtmlEntities(categoryField);

    if (typeof categoryField === "object") {
        for (key in categoryField) {
            if (!categoryField.hasOwnProperty(key)) continue;
            grp = categoryField[key] || {};
            list = grp.list || grp.items || [];
            for (i = 0; i < list.length; i++) {
                if (list[i] && list[i].name) {
                    names.push(decodeHtmlEntities(list[i].name));
                }
            }
        }
    }
    return names.join(", ");
}

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function parseListResponse(html) {
    try {
        var raw = String(html || "").trim();
        if (!raw) {
            return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        }

        if (raw.charAt(0) === "{") {
            var apiList = safeParseJson(raw, null);
            if (!apiList || isApiErrorPayload(apiList)) {
                return JSON.stringify({
                    items: [],
                    pagination: { currentPage: 1, totalPages: 1 }
                });
            }

            var container = (apiList.data && typeof apiList.data === "object") ? apiList.data : apiList;
            var rawItems = container.items || apiList.items || [];
            var items = [];
            var i;

            for (i = 0; i < rawItems.length; i++) {
                var it = rawItems[i] || {};
                var slug = it.slug || "";
                if (!slug) continue;
                var extIds = normalizeExternalIds(it);
                items.push({
                    id: slug,
                    title: decodeHtmlEntities(it.name || it.title || slug),
                    posterUrl: normalizeUrl(it.thumb_url || it.poster_url || it.posterUrl || ""),
                    tmdb: extIds.tmdb,
                    imdb: extIds.imdb
                });
            }

            var pg = container.paginate || apiList.paginate || {};
            var catObj = container.cat || apiList.cat || null;

            return JSON.stringify({
                items: items,
                category: catObj ? decodeHtmlEntities(catObj.name || catObj.title || "") : "",
                pagination: {
                    currentPage: parseInt(pg.current_page, 10) || 1,
                    totalPages: parseInt(pg.total_page, 10) || 1,
                    totalItems: parseInt(pg.total_items, 10) || items.length,
                    itemsPerPage: parseInt(pg.items_per_page, 10) || items.length
                }
            });
        }

        var htmlItems = [];
        var seen = {};
        var regex = /href="(?:https?:\/\/phim\.nguonc\.com)?\/phim\/([^"\/?#]+)"/gi;
        var match;
        while ((match = regex.exec(raw)) !== null) {
            var hSlug = match[1];
            if (!hSlug || seen[hSlug]) continue;
            seen[hSlug] = true;
            htmlItems.push({ id: hSlug, title: hSlug, posterUrl: "" });
        }

        return JSON.stringify({
            items: htmlItems,
            pagination: { currentPage: 1, totalPages: 1 }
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
        var src = String(html || "").trim();
        if (!src) {
            return JSON.stringify({
                id: "", title: "", posterUrl: "", backdropUrl: "", description: "", servers: []
            });
        }

        if (src.charAt(0) === "{") {
            var apiData = safeParseJson(src, null);
            if (!apiData || isApiErrorPayload(apiData)) {
                return JSON.stringify({
                    id: "", title: "", posterUrl: "", backdropUrl: "", description: "", servers: []
                });
            }

            var filmObj = (apiData.movie && typeof apiData.movie === "object") ? apiData.movie : apiData;
            if (filmObj && (filmObj.name || filmObj.title)) {
                var apiSlug = filmObj.slug || "";
                var apiServers = [];
                var serverList = filmObj.episodes || apiData.episodes || [];
                var extIds = normalizeExternalIds(filmObj);
                var i, j;

                for (i = 0; i < serverList.length; i++) {
                    var srv = serverList[i] || {};
                    var rawEps = srv.items || srv.server_data || srv.episodes || [];
                    var mappedEps = [];

                    for (j = 0; j < rawEps.length; j++) {
                        var ep = rawEps[j] || {};
                        var epEmbed = normalizeUrl(ep.embed || ep.link_embed || ep.url || "");
                        var epStream = normalizeUrl(ep.m3u8 || ep.link_m3u8 || "");
                        var epLink = epEmbed || epStream;
                        var epNameRaw = ep.name !== undefined && ep.name !== null ? String(ep.name).trim() : "";
                        var epLabel = epNameRaw
                            ? (epNameRaw.toLowerCase().indexOf("tập") === 0 ? epNameRaw : ("Tập " + epNameRaw))
                            : ("Tập " + (j + 1));

                        mappedEps.push({
                            id: epLink || (apiSlug + "#s" + i + "-e" + j),
                            name: decodeHtmlEntities(epLabel),
                            slug: ep.slug || ("tap-" + (j + 1)),
                            embedUrl: epEmbed,
                            streamUrl: epStream,
                            playerType: "embed"
                        });
                    }

                    if (mappedEps.length > 0) {
                        apiServers.push({
                            name: decodeHtmlEntities(srv.server_name || srv.name || ("Server " + (i + 1))),
                            episodes: mappedEps
                        });
                    }
                }

                var poster = normalizeUrl(filmObj.thumb_url || filmObj.poster_url || filmObj.posterUrl || "");
                var backdrop = normalizeUrl(filmObj.poster_url || filmObj.thumb_url || poster);
                var statusText = filmObj.current_episode || filmObj.episode_current || filmObj.status || "";

                return JSON.stringify({
                    id: apiSlug || filmObj.name || filmObj.title,
                    title: decodeHtmlEntities(filmObj.name || filmObj.title),
                    posterUrl: poster,
                    backdropUrl: backdrop,
                    description: stripHtmlTags(filmObj.description || ""),
                    servers: apiServers,
                    quality: decodeHtmlEntities(filmObj.quality || ""),
                    year: parseInt(filmObj.year, 10) || 0,
                    rating: 0,
                    status: decodeHtmlEntities(statusText),
                    duration: decodeHtmlEntities(filmObj.time || filmObj.duration || ""),
                    casts: decodeHtmlEntities(filmObj.casts || ""),
                    director: decodeHtmlEntities(filmObj.director || ""),
                    category: extractCategoriesText(filmObj.category),
                    playerType: "embed",
                    tmdb: extIds.tmdb,
                    imdb: extIds.imdb
                });
            }
        }

        var title = extractTagText(src, /<h1[^>]*id="nc-film-title"[^>]*>([\s\S]*?)<\/h1>/i)
            || extractTagText(src, /<title>([\s\S]*?)<\/title>/i);
        var slug = extractTagText(src, /data-film-slug="([^"]+)"/i);
        var posterUrl = normalizeUrl(
            extractTagText(src, /<meta\s+property="og:image"\s+content="([^"]+)"/i)
        );
        var description = stripHtmlTags(
            extractTagText(src, /<meta\s+name="description"\s+content="([^"]+)"/i)
        );

        return JSON.stringify({
            id: slug || title,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            playerType: "embed",
            servers: []
        });
    } catch (e) {
        return JSON.stringify({
            id: "", title: "", posterUrl: "", backdropUrl: "", description: "", playerType: "embed", servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var raw = String(html || "").trim();
        if (!raw) {
            return buildEmbedResultJson("", { isEmbed: true });
        }

        if (raw.indexOf("http://") === 0 || raw.indexOf("https://") === 0) {
            var directUrl = raw.split(/\s+/)[0];
            var isDirectMedia = isMediaUrl(directUrl);
            return buildEmbedResultJson(directUrl, {
                isEmbed: !isDirectMedia,
                mimeType: detectStreamMimeType(directUrl)
            });
        }

        if (raw.charAt(0) === "{") {
            var jsonObj = safeParseJson(raw, null);
            if (!jsonObj || isApiErrorPayload(jsonObj)) {
                return buildEmbedResultJson("", { isEmbed: true });
            }

            var candidateUrl = pickEmbedOrStreamFromObject(jsonObj);
            if (!candidateUrl && jsonObj.movie && jsonObj.movie.episodes && jsonObj.movie.episodes.length > 0) {
                var firstSrv = jsonObj.movie.episodes[0] || {};
                var firstItems = firstSrv.items || firstSrv.server_data || [];
                if (firstItems.length > 0) {
                    candidateUrl = pickEmbedOrStreamFromObject(firstItems[0]);
                }
            }

            if (candidateUrl) {
                var normalizedJsonUrl = normalizeUrl(candidateUrl);
                var directMedia = isMediaUrl(normalizedJsonUrl);
                return buildEmbedResultJson(normalizedJsonUrl, {
                    isEmbed: jsonObj.isEmbed !== undefined ? !!jsonObj.isEmbed : !directMedia,
                    postBody: jsonObj.postBody || "",
                    mimeType: jsonObj.mimeType || detectStreamMimeType(normalizedJsonUrl),
                    headers: jsonObj.headers,
                    subtitles: jsonObj.subtitles || []
                });
            }
        }

        var iframeUrl = findIframeSrcInText(raw);
        if (iframeUrl) {
            return buildEmbedResultJson(iframeUrl, {
                isEmbed: true,
                headers: { "Referer": NGUONC_BASE_URL + "/" }
            });
        }

        var streamUrl = findMediaUrlInText(raw);
        if (streamUrl) {
            return buildEmbedResultJson(streamUrl, {
                isEmbed: false,
                mimeType: detectStreamMimeType(streamUrl)
            });
        }

        return buildEmbedResultJson("", { isEmbed: true });
    } catch (e) {
        return buildEmbedResultJson("", { isEmbed: true });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var text = String(html || "");
        var ref = sourceUrl || (NGUONC_BASE_URL + "/");
        if (!text) {
            return buildEmbedResultJson(ref, { isEmbed: true });
        }

        var nextIframe = findIframeSrcInText(text);
        if (nextIframe) {
            return buildEmbedResultJson(nextIframe, {
                isEmbed: true,
                headers: { "Referer": ref }
            });
        }

        var streamUrl = findMediaUrlInText(text);
        if (streamUrl) {
            return buildEmbedResultJson(streamUrl, {
                isEmbed: false,
                mimeType: detectStreamMimeType(streamUrl),
                headers: {
                    "Referer": ref,
                    "Origin": getOriginFromUrl(ref, NGUONC_EMBED_ORIGIN)
                }
            });
        }

        return buildEmbedResultJson(ref, { isEmbed: true });
    } catch (e) {
        return buildEmbedResultJson(sourceUrl || "", { isEmbed: true });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
