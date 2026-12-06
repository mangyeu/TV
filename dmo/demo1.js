// =============================================================================
// VAAPP Plugin - Nguonc (https://phim.nguonc.com) - Embed Player Mode
// =============================================================================

var NGUONC_BASE_URL = "https://phim.nguonc.com";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "nguonc_phim",
        "name": "NguồnC Phim",
        "version": "1.0.3",
        "baseUrl": NGUONC_BASE_URL,
        "iconUrl": "https://phim.nguonc.com/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-moi-cap-nhat", title: "Phim Mới Cập Nhật", type: "Horizontal", path: "" },
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "" },
        { slug: "hoat-hinh", title: "Hoạt Hình", type: "Horizontal", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Cổ Trang", slug: "co-trang" },
        { name: "Tình Cảm", slug: "tinh-cam" },
        { name: "Hành Động", slug: "hanh-dong" },
        { name: "Phiêu Lưu", slug: "phieu-luu" },
        { name: "Kinh Dị", slug: "kinh-di" },
        { name: "Hài Hước", slug: "hai-huoc" },
        { name: "Viễn Tưởng", slug: "vien-tuong" },
        { name: "Hoạt Hình", slug: "hoat-hinh" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL (App gọi hàm → nhận URL → tự fetch HTTP)
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = filters.page || 1;
    var endpointSlug = slug || "phim-moi-cap-nhat";

    var filmListSlugs = [
        "phim-moi-cap-nhat",
        "phim-le",
        "phim-bo",
        "phim-dang-chieu",
        "hoat-hinh",
        "tv-shows"
    ];

    if (filmListSlugs.indexOf(endpointSlug) !== -1) {
        return NGUONC_BASE_URL + "/api/films/" + encodeURIComponent(endpointSlug) + "?page=" + page;
    }

    return NGUONC_BASE_URL + "/api/films/the-loai/" + encodeURIComponent(endpointSlug) + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }
    var page = filters.page || 1;
    return NGUONC_BASE_URL + "/api/films/search?keyword=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(slug) {
    return NGUONC_BASE_URL + "/api/film/" + encodeURIComponent(slug || "");
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HỖ TRỢ PARSE & CHUẨN HÓA DỮ LIỆU
// =============================================================================

function normalizeMediaUrl(url) {
    if (!url || typeof url !== "string") return "";
    var trimmed = url.trim();
    if (!trimmed) return "";
    if (trimmed.indexOf("//") === 0) return "https:" + trimmed;
    if (trimmed.indexOf("http://") === 0 || trimmed.indexOf("https://") === 0) return trimmed;
    if (trimmed.indexOf("/") === 0) return NGUONC_BASE_URL + trimmed;
    return NGUONC_BASE_URL + "/" + trimmed;
}

function stripHtmlTags(htmlText) {
    if (!htmlText || typeof htmlText !== "string") return "";
    return htmlText
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#039;/gi, "'")
        .replace(/\n{2,}/g, "\n")
        .trim();
}

function getCategoryGroupsArray(categories) {
    if (!categories) return [];
    if (Array.isArray(categories)) return categories;
    if (typeof categories === "object") {
        return Object.keys(categories).map(function(key) {
            return categories[key];
        });
    }
    return [];
}

function extractCategoryGroupValue(categories, groupNameTarget) {
    var groups = getCategoryGroupsArray(categories);
    var target = (groupNameTarget || "").toLowerCase();
    for (var i = 0; i < groups.length; i++) {
        var grp = groups[i] || {};
        var groupName = grp.group && grp.group.name ? String(grp.group.name).toLowerCase() : "";
        var list = Array.isArray(grp.list) ? grp.list : [];
        if (groupName === target && list.length > 0) {
            return list.map(function(item) { return item && item.name; }).filter(Boolean).join(", ");
        }
    }
    return "";
}

function extractAllCategories(categories) {
    var groups = getCategoryGroupsArray(categories);
    var result = [];
    for (var i = 0; i < groups.length; i++) {
        var grp = groups[i] || {};
        var groupName = grp.group && grp.group.name ? String(grp.group.name).toLowerCase() : "";
        var list = Array.isArray(grp.list) ? grp.list : [];
        if (groupName !== "năm" && groupName !== "quốc gia" && groupName !== "định dạng") {
            for (var j = 0; j < list.length; j++) {
                if (list[j] && list[j].name) {
                    result.push(list[j].name);
                }
            }
        }
    }
    return result.join(", ");
}

// =============================================================================
// NHÓM 3: PARSER & LUỒNG PHÁT EMBED
// =============================================================================

var _nguoncEmbedMap = {};

function buildEpisodeKey(movieSlug, serverIndex, epSlug, epIndex) {
    var safeSlug = epSlug || ("tap-" + (epIndex + 1));
    return String(movieSlug || "") + "::sv" + String(serverIndex) + "::" + String(safeSlug) + "::" + String(epIndex);
}

function extractEmbedUrl(obj) {
    if (!obj || typeof obj !== "object") return "";
    return normalizeMediaUrl(obj.embed || obj.link_embed || obj.url || obj.m3u8 || obj.link_m3u8 || "");
}

function buildEmbedPayload(embedUrl) {
    var finalUrl = normalizeMediaUrl(embedUrl);
    if (!finalUrl) {
        return JSON.stringify({ url: "" });
    }
    return JSON.stringify({
        url: finalUrl,
        isEmbed: false,
        headers: {
            "Referer": NGUONC_BASE_URL + "/"
        },
        subtitles: []
    });
}

function parseListResponse(html) {
    try {
        var data = typeof html === "string" ? JSON.parse(html) : html;
        var rawItems = Array.isArray(data.items) ? data.items : [];

        var items = rawItems.map(function(item) {
            var slug = item.slug || "";
            return {
                id: slug || String(item._id || ""),
                slug: slug,
                title: item.name || item.origin_name || "",
                originTitle: item.origin_name || "",
                posterUrl: normalizeMediaUrl(item.thumb_url || item.poster_url || ""),
                backdropUrl: normalizeMediaUrl(item.poster_url || item.thumb_url || ""),
                year: item.year || ""
            };
        }).filter(function(item) {
            return item.id && item.title;
        });

        var paginate = data.paginate || {};
        var currentPage = parseInt(paginate.current_page, 10) || 1;
        var totalPages = parseInt(paginate.total_page, 10) || 1;

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages,
                totalItems: parseInt(paginate.total_items, 10) || items.length,
                itemsPerPage: parseInt(paginate.items_per_page, 10) || items.length
            }
        });
    } catch (e) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1 }
        });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var data = typeof html === "string" ? JSON.parse(html) : html;
        var movie = data && data.movie ? data.movie : null;
        if (!movie) {
            return JSON.stringify({});
        }

        var movieSlug = movie.slug || String(movie.id || "");
        var rawEpisodes = Array.isArray(movie.episodes) ? movie.episodes : [];
        var servers = [];

        for (var sIdx = 0; sIdx < rawEpisodes.length; sIdx++) {
            var epGroup = rawEpisodes[sIdx] || {};
            var serverName = epGroup.server_name || ("Server #" + (sIdx + 1));
            var rawItems = Array.isArray(epGroup.items) ? epGroup.items : [];
            var episodes = [];

            for (var eIdx = 0; eIdx < rawItems.length; eIdx++) {
                var epItem = rawItems[eIdx] || {};
                var epSlug = epItem.slug || ("tap-" + (eIdx + 1));
                var epKey = buildEpisodeKey(movieSlug, sIdx, epSlug, eIdx);
                var embedUrl = extractEmbedUrl(epItem);

                _nguoncEmbedMap[epKey] = embedUrl;

                episodes.push({
                    id: epKey,
                    name: epItem.name || ("Tập " + (eIdx + 1)),
                    slug: epSlug,
                    embed: embedUrl,
                    url: embedUrl
                });
            }

            servers.push({
                name: serverName,
                episodes: episodes
            });
        }

        var yearStr = extractCategoryGroupValue(movie.category, "Năm");
        var yearNum = parseInt(yearStr, 10) || parseInt(movie.year, 10) || null;
        var countryStr = extractCategoryGroupValue(movie.category, "Quốc gia");
        var categoryStr = extractAllCategories(movie.category);

        return JSON.stringify({
            id: movieSlug,
            slug: movieSlug,
            title: movie.name || movie.original_name || "",
            originTitle: movie.original_name || "",
            posterUrl: normalizeMediaUrl(movie.thumb_url || ""),
            backdropUrl: normalizeMediaUrl(movie.poster_url || movie.thumb_url || ""),
            description: stripHtmlTags(movie.description || ""),
            servers: servers,
            quality: movie.quality || "",
            year: yearNum,
            country: countryStr,
            status: movie.current_episode || "",
            duration: movie.time || "",
            casts: movie.casts || "",
            director: movie.director || "",
            category: categoryStr,
            lang: movie.language || ""
        });
    } catch (e) {
        return JSON.stringify({});
    }
}

function parseDetailResponse(html) {
    try {
        if (!html || typeof html !== "string") {
            return JSON.stringify({ url: "" });
        }

        var raw = html.trim();
        if (!raw) {
            return JSON.stringify({ url: "" });
        }

        // 1. Khớp trực tiếp key tập đã lưu từ parseMovieDetail
        if (_nguoncEmbedMap[raw]) {
            return buildEmbedPayload(_nguoncEmbedMap[raw]);
        }

        // 2. App truyền thẳng URL embed
        if (raw.indexOf("http://") === 0 || raw.indexOf("https://") === 0 || raw.indexOf("//") === 0) {
            return buildEmbedPayload(raw);
        }

        // 3. App truyền JSON (từ /api/film/{slug} hoặc object tập phim)
        if (raw.charAt(0) === "{") {
            var parsed = JSON.parse(raw);

            if (parsed.episodeId && _nguoncEmbedMap[parsed.episodeId]) {
                return buildEmbedPayload(_nguoncEmbedMap[parsed.episodeId]);
            }

            var directEmbed = extractEmbedUrl(parsed);
            if (directEmbed) {
                return buildEmbedPayload(directEmbed);
            }

            var movie = parsed.movie || parsed;
            if (movie && Array.isArray(movie.episodes)) {
                var targetEpSlug = parsed.episodeSlug || parsed.epSlug || parsed.slug || "";
                var targetServerName = parsed.serverName || parsed.server_name || "";
                var firstAvailableEmbed = "";

                for (var sIdx = 0; sIdx < movie.episodes.length; sIdx++) {
                    var epGroup = movie.episodes[sIdx] || {};
                    if (targetServerName && epGroup.server_name !== targetServerName) {
                        continue;
                    }
                    var items = Array.isArray(epGroup.items) ? epGroup.items : [];
                    for (var eIdx = 0; eIdx < items.length; eIdx++) {
                        var item = items[eIdx] || {};
                        var epEmbed = extractEmbedUrl(item);
                        if (!firstAvailableEmbed && epEmbed) {
                            firstAvailableEmbed = epEmbed;
                        }
                        if (targetEpSlug && item.slug === targetEpSlug && epEmbed) {
                            return buildEmbedPayload(epEmbed);
                        }
                    }
                }

                if (firstAvailableEmbed) {
                    return buildEmbedPayload(firstAvailableEmbed);
                }
            }
        }

        return JSON.stringify({ url: "" });
    } catch (e) {
        return JSON.stringify({ url: "" });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    return JSON.stringify({ url: "", isEmbed: false });
}

function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
