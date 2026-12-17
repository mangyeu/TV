// =============================================================================
// VAAPP Plugin - NguonC (ES5)
// =============================================================================

var NGUONC_BASE_URL = "https://phim.nguonc.com";
var NGUONC_EMBED_ORIGIN = "https://embed10.streamc.xyz";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_phim",
        "name": "NGUỒN C",
        "version": "1.0.1",
        "baseUrl": NGUONC_BASE_URL,
        "iconUrl": "https://img.nguonc.com/images/img-6f4dad12be11077f1fd5ff0bc0c4f8d72b9708c882e65dc1bdbad6bac79e1455.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-bo", title: "Phim Bộ Mới", type: "Horizontal", path: "danh-sach" },
        { slug: "phim-le", title: "Phim Lẻ Mới", type: "Horizontal", path: "danh-sach" },
        { slug: "tv-shows", title: "TV Shows", type: "Horizontal", path: "danh-sach" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Hoạt Hình", slug: "hoat-hinh" },
        { name: "Hài", slug: "phim-hai" },
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Phiêu Lưu", slug: "phieu-luu" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Khoa Học Viễn Tưởng", slug: "khoa-hoc-vien-tuong" },
        { name: "Tâm Lý", slug: "tam-ly" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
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
    var base = NGUONC_BASE_URL + "/" + pathPrefix + "/" + slug;
    return page > 1 ? (base + "?page=" + page) : base;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = safeParseJson(filtersJson, {});
    var page = parseInt(filters.page, 10) || 1;
    var base = NGUONC_BASE_URL + "/tim-kiem?keyword=" + encodeURIComponent(keyword || "");
    return page > 1 ? (base + "&page=" + page) : base;
}

function getUrlDetail(slug) {
    if (!slug) return "";
    var s = String(slug).trim();
    if (s.indexOf("http://") === 0 || s.indexOf("https://") === 0) {
        return s;
    }
    // Nếu episode.id có dạng "slug#tap-1" thì lấy phần slug phim làm trang chi tiết gốc
    var hashIdx = s.indexOf("#");
    if (hashIdx !== -1) {
        s = s.substring(0, hashIdx);
    }
    return NGUONC_BASE_URL + "/phim/" + s;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HỖ TRỢ PARSE, STREAM & TÁCH PAYLOAD PNG (ES5)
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
    return "";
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

/**
 * Tìm vị trí kết thúc chunk PNG IEND (8 bytes: "IEND" + CRC AE 42 60 82)
 * trong chuỗi nhị phân/ký tự và trả về phần dữ liệu nối thêm phía sau.
 */
function extractPayloadAfterPngIendFromString(rawStr) {
    if (!rawStr || typeof rawStr !== "string") return "";

    var marker = "IEND\xae\x42\x60\x82";
    var idx = rawStr.indexOf(marker);
    if (idx !== -1) {
        return rawStr.substring(idx + marker.length);
    }

    var iendOnly = rawStr.indexOf("IEND");
    if (iendOnly !== -1 && iendOnly + 8 <= rawStr.length) {
        return rawStr.substring(iendOnly + 8);
    }

    return "";
}

/**
 * Tách dữ liệu nối thêm sau chunk PNG IEND từ Uint8Array / ArrayBuffer.
 */
function extractPayloadAfterPngIendBytes(input) {
    if (!input) return null;
    var bytes = (typeof Uint8Array !== "undefined" && input instanceof Uint8Array)
        ? input
        : new Uint8Array(input);
    var marker = [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
    var i, j, matched;

    for (i = 0; i <= bytes.length - marker.length; i++) {
        matched = true;
        for (j = 0; j < marker.length; j++) {
            if (bytes[i + j] !== marker[j]) {
                matched = false;
                break;
            }
        }
        if (matched) {
            return bytes.slice(i + marker.length);
        }
    }
    return null;
}

function decodeStreamFromPngPayload(payload) {
    if (!payload) return "";
    var text = String(payload).replace(/\\\//g, "/").trim();

    var directUrl = findMediaUrlInText(text);
    if (directUrl) return directUrl;

    if (text.charAt(0) === "{") {
        var obj = safeParseJson(text, null);
        if (obj) {
            var candidate = obj.url || obj.file || obj.source || obj.m3u8 || obj.embed || "";
            if (candidate) return normalizeUrl(candidate);
        }
    }

    if (typeof atob === "function") {
        var b64Match = /([A-Za-z0-9+\/_=-]{24,})/.exec(text);
        if (b64Match && b64Match[1]) {
            try {
                var b64 = b64Match[1].replace(/-/g, "+").replace(/_/g, "/");
                var decoded = atob(b64);
                var decodedUrl = findMediaUrlInText(decoded);
                if (decodedUrl) return decodedUrl;
            } catch (e) {
                // bỏ qua nếu không phải base64 hợp lệ
            }
        }
    }

    return "";
}

function buildStreamResultJson(url, options) {
    var opts = options || {};
    var normalized = normalizeUrl(url);
    var mime = opts.mimeType || detectStreamMimeType(normalized);
    var headers = opts.headers || {
        "Referer": NGUONC_EMBED_ORIGIN + "/",
        "Origin": NGUONC_EMBED_ORIGIN
    };

    return JSON.stringify({
        url: normalized,
        headers: headers,
        subtitles: opts.subtitles || [],
        isEmbed: !!opts.isEmbed,
        postBody: opts.postBody || "",
        mimeType: mime
    });
}

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var regex = /href="(?:https?:\/\/phim\.nguonc\.com)?\/phim\/([^"\/?#]+)"/gi;
        var match;

        while ((match = regex.exec(html || "")) !== null) {
            var slug = match[1];
            if (!slug || seen[slug]) continue;
            seen[slug] = true;
            items.push({
                id: slug,
                title: slug,
                posterUrl: ""
            });
        }

        return JSON.stringify({
            items: items,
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
        var src = html || "";

        // Nếu nhận JSON trực tiếp từ API phim
        if (src.charAt(0) === "{") {
            var apiData = safeParseJson(src, null);
            var filmObj = (apiData && apiData.movie) ? apiData.movie : apiData;
            if (filmObj && (filmObj.name || filmObj.title)) {
                var apiSlug = filmObj.slug || "";
                var apiEpisodes = [];
                var serverList = (apiData && apiData.episodes) || filmObj.episodes || [];
                var i, j;

                if (serverList && serverList.length > 0) {
                    for (i = 0; i < serverList.length; i++) {
                        var srv = serverList[i];
                        var rawEps = srv.server_data || srv.episodes || [];
                        var mappedEps = [];
                        for (j = 0; j < rawEps.length; j++) {
                            var ep = rawEps[j];
                            var epLink = ep.link_m3u8 || ep.link_embed || ep.url || "";
                            mappedEps.push({
                                id: epLink || (apiSlug + "#tap-" + (j + 1)),
                                name: ep.name || ("Tập " + (j + 1)),
                                slug: ep.slug || ("tap-" + (j + 1))
                            });
                        }
                        if (mappedEps.length > 0) {
                            apiEpisodes.push({
                                name: srv.server_name || srv.name || ("Server " + (i + 1)),
                                episodes: mappedEps
                            });
                        }
                    }
                }

                return JSON.stringify({
                    id: apiSlug || filmObj.name || filmObj.title,
                    title: decodeHtmlEntities(filmObj.name || filmObj.title),
                    posterUrl: normalizeUrl(filmObj.thumb_url || filmObj.poster_url || filmObj.posterUrl || ""),
                    backdropUrl: normalizeUrl(filmObj.poster_url || filmObj.thumb_url || ""),
                    description: decodeHtmlEntities(filmObj.description || ""),
                    servers: apiEpisodes,
                    quality: decodeHtmlEntities(filmObj.quality || ""),
                    year: parseInt(filmObj.year, 10) || 0,
                    rating: 0,
                    status: decodeHtmlEntities(filmObj.episode_current || filmObj.status || ""),
                    duration: decodeHtmlEntities(filmObj.time || filmObj.duration || ""),
                    casts: decodeHtmlEntities(filmObj.casts || ""),
                    director: decodeHtmlEntities(filmObj.director || ""),
                    category: ""
                });
            }
        }

        var title = extractTagText(src, /<h1[^>]*id="nc-film-title"[^>]*>([\s\S]*?)<\/h1>/i)
            || extractTagText(src, /<title>([\s\S]*?)<\/title>/i);

        var slug = extractTagText(src, /data-film-slug="([^"]+)"/i);
        if (!slug) {
            slug = extractTagText(src, /<link\s+rel="canonical"\s+href="[^"]*\/phim\/([^"\/?#]+)"/i);
        }

        var posterUrl = normalizeUrl(
            extractTagText(src, /<div[^>]*class="[^"]*nc-film-poster[^"]*"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"/i)
            || extractTagText(src, /<meta\s+property="og:image"\s+content="([^"]+)"/i)
        );

        var description = extractTagText(src, /<p[^>]*class="[^"]*nc-film-description[^"]*"[^>]*>([\s\S]*?)<\/p>/i)
            || extractTagText(src, /<meta\s+name="description"\s+content="([^"]+)"/i);

        var totalEpText = extractTagText(src, /<dt>\s*Số tập\s*<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
        var totalEpisodes = parseInt(totalEpText, 10) || 1;
        var duration = extractTagText(src, /<dt>\s*Thời lượng\s*<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
        var director = extractTagText(src, /<dt>\s*Đạo diễn\s*<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
        var casts = extractTagText(src, /<dt>\s*Diễn viên\s*<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
        var yearText = extractTagText(src, /<dt>\s*Năm phát hành\s*<\/dt>\s*<dd[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
        var year = parseInt(yearText, 10) || 0;

        var quality = "";
        var kickerMatch = /<div[^>]*class="[^"]*nc-film-kickers[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(src);
        if (kickerMatch && kickerMatch[1]) {
            var spanMatch = /<span[^>]*>([^<]+)<\/span>/i.exec(kickerMatch[1]);
            if (spanMatch && spanMatch[1]) {
                quality = decodeHtmlEntities(spanMatch[1]);
            }
        }

        var status = extractTagText(src, /class="[^"]*nc-film-status[^"]*"[^>]*>([\s\S]*?)<\/span>/i);

        var episodes = [];
        var epIndex;
        for (epIndex = 1; epIndex <= totalEpisodes; epIndex++) {
            episodes.push({
                id: slug ? (slug + "#tap-" + epIndex) : ("tap-" + epIndex),
                name: "Tập " + epIndex,
                slug: "tap-" + epIndex
            });
        }

        return JSON.stringify({
            id: slug || title,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "Vietsub",
                    episodes: episodes
                }
            ],
            quality: quality,
            year: year,
            rating: 0,
            status: status,
            duration: duration,
            casts: casts,
            director: director,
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

function parseDetailResponse(html) {
    try {
        var raw = html || "";
        if (!raw) {
            return buildStreamResultJson("", { isEmbed: false });
        }

        // 1. Response dạng JSON
        if (raw.charAt(0) === "{") {
            var jsonObj = safeParseJson(raw, null);
            if (jsonObj) {
                var candidateUrl = jsonObj.link_m3u8 || jsonObj.url || jsonObj.file || jsonObj.link_embed || jsonObj.embed || "";
                if (candidateUrl) {
                    var normalizedJsonUrl = normalizeUrl(candidateUrl);
                    var directJsonMedia = isMediaUrl(normalizedJsonUrl);
                    return buildStreamResultJson(normalizedJsonUrl, {
                        isEmbed: jsonObj.isEmbed !== undefined ? !!jsonObj.isEmbed : !directJsonMedia,
                        postBody: jsonObj.postBody || "",
                        mimeType: jsonObj.mimeType || detectStreamMimeType(normalizedJsonUrl),
                        headers: jsonObj.headers || {
                            "Referer": NGUONC_EMBED_ORIGIN + "/",
                            "Origin": NGUONC_EMBED_ORIGIN
                        },
                        subtitles: jsonObj.subtitles || []
                    });
                }
            }
        }

        // 2. Link stream trực tiếp (.m3u8 / .mp4) trong HTML/script
        var streamUrl = findMediaUrlInText(raw);
        if (streamUrl) {
            return buildStreamResultJson(streamUrl, {
                isEmbed: false,
                mimeType: detectStreamMimeType(streamUrl),
                headers: {
                    "Referer": NGUONC_EMBED_ORIGIN + "/",
                    "Origin": NGUONC_EMBED_ORIGIN
                }
            });
        }

        // 3. Thẻ <iframe> embed trong HTML
        var iframeUrl = findIframeSrcInText(raw);
        if (iframeUrl) {
            return buildStreamResultJson(iframeUrl, {
                isEmbed: true,
                headers: {
                    "Referer": NGUONC_BASE_URL + "/"
                }
            });
        }

        // 4. Response là PNG có dữ liệu nối sau chunk IEND
        if (raw.indexOf("\x89PNG") === 0 || raw.indexOf("IEND") !== -1) {
            var appended = extractPayloadAfterPngIendFromString(raw);
            var pngStreamUrl = decodeStreamFromPngPayload(appended || raw);
            if (pngStreamUrl) {
                return buildStreamResultJson(pngStreamUrl, {
                    isEmbed: false,
                    mimeType: detectStreamMimeType(pngStreamUrl),
                    headers: {
                        "Referer": NGUONC_EMBED_ORIGIN + "/",
                        "Origin": NGUONC_EMBED_ORIGIN
                    }
                });
            }
        }

        return buildStreamResultJson("", { isEmbed: false });
    } catch (e) {
        return buildStreamResultJson("", { isEmbed: false });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var text = html || "";
        var ref = sourceUrl || (NGUONC_EMBED_ORIGIN + "/");

        if (!text) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        // 1. Nếu response có payload sau chunk PNG IEND
        var afterIend = extractPayloadAfterPngIendFromString(text);
        if (afterIend) {
            var pngUrl = decodeStreamFromPngPayload(afterIend);
            if (pngUrl) {
                return buildStreamResultJson(pngUrl, {
                    isEmbed: false,
                    mimeType: detectStreamMimeType(pngUrl),
                    headers: {
                        "Referer": ref,
                        "Origin": NGUONC_EMBED_ORIGIN
                    }
                });
            }
            text = afterIend + "\n" + text;
        }

        // 2. Tìm link .m3u8 / .mp4
        var streamUrl = findMediaUrlInText(text);
        if (streamUrl) {
            return buildStreamResultJson(streamUrl, {
                isEmbed: false,
                mimeType: detectStreamMimeType(streamUrl),
                headers: {
                    "Referer": ref,
                    "Origin": NGUONC_EMBED_ORIGIN
                }
            });
        }

        // 3. Nếu còn iframe lồng nhau thì tiếp tục duyệt embed
        var nextIframe = findIframeSrcInText(text);
        if (nextIframe) {
            return buildStreamResultJson(nextIframe, {
                isEmbed: true,
                headers: {
                    "Referer": ref
                }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
