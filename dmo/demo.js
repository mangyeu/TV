// =============================================================================
// GLOBAL DEBUG FLAG - BẬT/TẮT LOG
// Đặt thành true để bật log, false để tắt
// =============================================================================
var DEBUG_MODE = true;

// Prefix cho tất cả log để dễ nhận biết
var LOG_PREFIX = "[123AV]";

/**
 * Hàm log chính - chỉ log khi DEBUG_MODE = true
 * @param {string} level - 'LOG' | 'INFO' | 'WARN' | 'ERROR' | 'STEP' | 'DATA'
 * @param {string} message - Thông điệp
 * @param {any} data - Dữ liệu kèm theo (tùy chọn)
 */
function _log(level, message, data) {
    if (!DEBUG_MODE) return;
    var timestamp = new Date().toISOString().substring(11, 23);
    var prefix = LOG_PREFIX + "[" + timestamp + "][" + level + "]";

    if (typeof data !== 'undefined') {
        var displayData = data;
        if (typeof data === 'string' && data.length > 500) {
            displayData = data.substring(0, 500) + "... [TRUNCATED " + data.length + " chars]";
        }
        console.log(prefix, message, displayData);
    } else {
        console.log(prefix, message);
    }
}

function logInfo(msg, data)  { _log("INFO",  msg, data); }
function logWarn(msg, data)  { _log("WARN",  msg, data); }
function logError(msg, data) { _log("ERROR", msg, data); }
function logStep(msg, data)  { _log("STEP",  msg, data); }
function logData(msg, data)  { _log("DATA",  msg, data); }

function logSection(title) {
    if (!DEBUG_MODE) return;
    console.log(LOG_PREFIX + " ========== " + title + " ==========");
}

function setDebugMode(enabled) {
    DEBUG_MODE = !!enabled;
    console.log(LOG_PREFIX + " DEBUG_MODE đã được đặt thành: " + DEBUG_MODE);
}

// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

var DEFAULT_BASE_URL = "https://123av.lol";

function getManifest() {
    logSection("getManifest()");
    var manifest = {
        "id": "123av",
        "name": "123AV [XXX]",
        "version": "1.0.4",
        "baseUrl": DEFAULT_BASE_URL,
        "fallbackUrls": [
            "https://123av.net",
            "https://123av.org"
        ],
        "author": "Huỳnh Nhật Huy",
        "referrer": DEFAULT_BASE_URL + "/",
        "imageReferer": DEFAULT_BASE_URL + "/",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon/123av.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "layoutType": "HORIZONTAL",
        "playerType": "exoplayer",
        "subtitleCat": false,
        "debug": DEBUG_MODE,
        "adblock": true
    };
    logData("Manifest:", manifest);
    return JSON.stringify(manifest);
}

function getHomeSections() {
    logSection("getHomeSections()");
    var sections = [
        { slug: 'vi/hot', title: 'Hot & Thịnh Hành', type: 'Horizontal', path: '' },
        { slug: 'vi/recent', title: 'Mới thêm gần đây', type: 'Horizontal', path: '' },
        { slug: 'vi/all?sort=today&type=uncensored-leaked', title: 'Xu hướng (Hôm Nay)', type: 'Horizontal', path: '' },
        { slug: 'vi/all?sort=week&type=uncensored-leaked', title: 'Xu hướng (Tuần Này)', type: 'Horizontal', path: '' },
        { slug: 'vi/new', title: 'Mới Cập Nhật', type: 'Grid', path: '' }
    ];
    logData("Số lượng home sections: " + sections.length, sections);
    return JSON.stringify(sections);
}

function getPrimaryCategories() {
    logSection("getPrimaryCategories()");
    var categories = [
        { name: 'Mới cập nhật', slug: 'vi/new' },
        { name: 'Thịnh hành', slug: 'vi/hot' },
        { name: 'Mới thêm gần đây', slug: 'vi/recent' },
        { name: 'Xu hướng (Hôm Nay)', slug: 'vi/all?sort=today&type=uncensored-leaked' },
        { name: 'Xu hướng (Tuần Này)', slug: 'vi/all?sort=week&type=uncensored-leaked' },
        { name: 'Thể loại', slug: 'vi/genres' },
        { name: 'Diễn viên', slug: 'vi/actresses' },
        { name: 'Nhà sản xuất', slug: 'vi/makers' },
        { name: 'Loạt phim (Series)', slug: 'vi/series' }
    ];
    logData("Số lượng categories: " + categories.length, categories);
    return JSON.stringify(categories);
}

function getFilterConfig() {
    logSection("getFilterConfig()");
    var config = {
        sort: [
            { name: 'Mới nhất', value: 'new' },
            { name: 'Hôm nay', value: 'today' },
            { name: 'Tuần này', value: 'week' },
            { name: 'Tháng này', value: 'month' }
        ],
        category: [
            { name: "Tất cả thể loại", value: "vi/genres" },
            { name: "Có che (Censored)", value: "vi/censored" },
            { name: "Không che (Uncensored)", value: "vi/uncensored" },
            { name: "Không che rò rỉ", value: "vi/uncensored-leaked" },
            { name: "Nữ diễn viên", value: "vi/actresses" },
            { name: "Nhà sản xuất", value: "vi/makers" },
            { name: "Loạt phim (Series)", value: "vi/series" }
        ]
    };
    logData("Filter config:", config);
    return JSON.stringify(config);
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

var PluginUtils = {
    wrapNode: function(node) {
        if (!node) return null;
        if (typeof node.find === "function" && typeof node.attr === "function") {
            return node;
        }
        if (typeof _$ === "function") {
            return _$(node);
        }
        return node;
    },

    cleanText: function(text) {
        if (!text) return "";
        return String(text)
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\s+/g, " ")
            .trim();
    },

    getMeta: function(html, property) {
        if (!html || !property) return "";
        var regex1 = new RegExp('(?:property|name)=["\']' + property + '["\'][^>]*content=(["\'])(.*?)\\1', 'i');
        var regex2 = new RegExp('content=(["\'])(.*?)\\1[^>]*(?:property|name)=["\']' + property + '["\']', 'i');
        var match = html.match(regex1) || html.match(regex2);
        return match ? match[2] : "";
    },

    normalizeUrl: function(url, baseUrl) {
        if (!url) return "";
        var clean = String(url).trim();
        if (!clean) return "";
        var root = (baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
        if (/^https?:\/\//i.test(clean)) return clean;
        if (clean.indexOf("//") === 0) return "https:" + clean;
        if (clean.indexOf("/") === 0) return root + clean;
        return root + "/" + clean;
    },

    extractPosterUrl: function(itemHtml, $element, baseUrl) {
        var poster = "";
        var $el = PluginUtils.wrapNode($element);

        if ($el && typeof $el.find === "function") {
            var img = $el.find(".card__poster img, .featured__poster img, img").first();
            if (img && img.length > 0) {
                poster =
                    (typeof img.attr === "function" && (
                        img.attr("data-src") ||
                        img.attr("data-original") ||
                        img.attr("data-lazy-src") ||
                        img.attr("src")
                    )) || "";
            }

            if (!poster) {
                var box = $el.find(".card__poster, .featured__poster").first();
                if (box && box.length > 0 && typeof box.attr === "function") {
                    poster = box.attr("data-bg") || box.attr("data-poster") || box.attr("data-preview") || "";
                    if (!poster) {
                        var styleAttr = box.attr("style") || "";
                        var bgMatch = styleAttr.match(/url\(['"]?([^'")]+)['"]?\)/i);
                        if (bgMatch) poster = bgMatch[1];
                    }
                }
            }
        }

        if (!poster && itemHtml) {
            var m =
                itemHtml.match(/<img[^>]+(?:data-src|data-original|data-lazy-src|src)=["']([^"']+)["']/i) ||
                itemHtml.match(/data-bg=["']([^"']+)["']/i) ||
                itemHtml.match(/background-image\s*:\s*url\(['"]?([^'")]+)['"]?\)/i);
            if (m) poster = m[1];
        }

        return PluginUtils.normalizeUrl(poster, baseUrl);
    },

    extractPreviewUrl: function(itemHtml, $element, baseUrl) {
        var url = "";
        var $el = PluginUtils.wrapNode($element);

        if (itemHtml) {
            var previewMatch = itemHtml.match(/data-preview=["']([^"']+)["']/i);
            if (previewMatch) url = previewMatch[1];
        }

        if (!url && $el && typeof $el.find === "function") {
            var posterDiv = $el.find(".card__poster, .featured__poster").first();
            if (posterDiv && posterDiv.length > 0 && typeof posterDiv.attr === "function") {
                url = posterDiv.attr("data-preview") || "";
            }
        }

        if (!url && itemHtml) {
            var videoMatch = itemHtml.match(/<video[^>]+data-src=["']([^"']+)["']/i);
            if (videoMatch) url = videoMatch[1];
        }

        return PluginUtils.normalizeUrl(url, baseUrl);
    },

    detectLanguage: function($element, href, title, cardHtml) {
        if (href && href.indexOf('uncensored') !== -1) return 'Uncensored';
        if (title && title.toLowerCase().indexOf('uncensored') !== -1) return 'Uncensored';
        var $el = PluginUtils.wrapNode($element);
        if ($el && typeof $el.attr === "function") {
            var cardClass = $el.attr("class") || "";
            if (cardClass.toLowerCase().indexOf('uncensored') !== -1) return 'Uncensored';
        }
        if (cardHtml && cardHtml.toLowerCase().indexOf('uncensored') !== -1) return 'Uncensored';
        return 'Censored';
    }
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function getQueryParam(urlStr, key) {
    if (!urlStr || !key) return null;
    var regex = new RegExp("[?&]" + key + "=([^&#]+)", "i");
    var m = String(urlStr).match(regex);
    return m ? decodeURIComponent(m[1]) : null;
}

function extractHashId(url) {
    if (!url) return null;
    var str = String(url);

    var hashMatch = str.match(/\/e\/([a-z0-9_]+)/i);
    if (hashMatch) return hashMatch[1];

    var paramMatch = getQueryParam(str, "hash") || getQueryParam(str, "id");
    if (paramMatch) return paramMatch;

    var withoutQuery = str.split("?")[0].split("#")[0];
    var pathSegments = withoutQuery.split("/").filter(function(s) { return !!s; });
    for (var i = 0; i < pathSegments.length; i++) {
        if (/^[a-z0-9_]{6,}$/i.test(pathSegments[i])) {
            return pathSegments[i];
        }
    }

    var fallbackMatch = str.match(/([a-z0-9_]{6,})/i);
    return fallbackMatch ? fallbackMatch[1] : null;
}

function extractPosterFromUrl(url) {
    return getQueryParam(url, "poster");
}

function decodePlayerJson(escapedStr) {
    try {
        var cleanStr = String(escapedStr).replace(/\\u([0-9a-fA-F]{4})/g, function(match, grp) {
            return String.fromCharCode(parseInt(grp, 16));
        }).replace(/\\/g, '');
        return JSON.parse(cleanStr);
    } catch (e) {
        logError("decodePlayerJson thất bại", e.message);
        return [];
    }
}

function cleanText(text) {
    return PluginUtils.cleanText(text);
}

function getMeta(html, property) {
    return PluginUtils.getMeta(html, property);
}

// =============================================================================
// X-DATA PARSER & STREAM FETCHER
// =============================================================================

function extractPlayerDataFromXData(html) {
    logStep("extractPlayerDataFromXData() - Bắt đầu parse x-data");

    try {
        var divMatch = html.match(/<div\s+class="watch__main"\s+x-data="([^"]+)"/);
        if (!divMatch) {
            logWarn("Không tìm thấy watch__main x-data");
            return null;
        }

        var xDataContent = divMatch[1];
        var playerPattern = /player\(\s*JSON\.parse\s*\(\s*'([^']*)'\s*\)\s*,\s*(\d+)\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*\)/;
        var playerMatch = xDataContent.match(playerPattern);

        if (!playerMatch) {
            logWarn("Không tìm thấy player(JSON.parse...)");
            return null;
        }

        var jsonStr = playerMatch[1]
            .replace(/\\"/g, '"')
            .replace(/\\'/g, "'")
            .replace(/\\\\/g, '\\')
            .replace(/\\\//g, '/')
            .replace(/\\u([0-9a-fA-F]{4})/g, function(match, hex) {
                return String.fromCharCode(parseInt(hex, 16));
            });

        var episodeData = JSON.parse(jsonStr);
        if (!Array.isArray(episodeData) || episodeData.length === 0) {
            logWarn("episodeData rỗng hoặc không phải mảng");
            return null;
        }

        var firstEpisode = episodeData[0];
        var iframeUrl = (firstEpisode && firstEpisode.url) ? firstEpisode.url : null;
        if (!iframeUrl) {
            logWarn("Không có iframeUrl trong episode đầu tiên");
            return null;
        }

        var hashId = extractHashId(iframeUrl);
        var poster = extractPosterFromUrl(iframeUrl);

        return {
            episodes: episodeData,
            videoId: parseInt(playerMatch[2], 10),
            code: playerMatch[3],
            apiBase: playerMatch[4],
            recKey: playerMatch[5],
            iframeUrl: iframeUrl,
            hashId: hashId,
            poster: poster
        };
    } catch (e) {
        logError("Lỗi parse x-data: " + e.message, e.stack);
        return null;
    }
}

function fetchStreamDataAdvanced(hashId, poster) {
    logStep("fetchStreamDataAdvanced() - hashId: " + hashId);
    var result = { stream: null, vtt: null, poster: null };

    var endpoints = [
        'https://javplayer.cc/stream',
        'https://stream.javplayer.cc/stream'
    ];

    for (var i = 0; i < endpoints.length; i++) {
        try {
            var url = endpoints[i] + '?id=' + encodeURIComponent(hashId);
            if (poster) url += '&poster=' + encodeURIComponent(poster);

            var response = httpRequest(url, {
                method: "GET",
                headers: {
                    "Accept": "application/json",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                }
            });

            if (response && response.isSuccessful && response.status === 200) {
                var data = JSON.parse(response.body);
                if (data && data.status === 'ok' && data.media && data.media.stream) {
                    result.stream = data.media.stream;
                    result.vtt = data.media.vtt || null;
                    result.poster = data.media.poster || poster || null;
                    return result;
                }
            }
        } catch (e) {
            logWarn("Lỗi endpoint " + endpoints[i] + ": " + e.message);
        }
    }

    logError("✗ Không lấy được stream từ bất kỳ endpoint nào");
    return result;
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    logSection("getUrlList()");
    logInfo("Input slug: " + slug);
    logInfo("Input filtersJson: " + filtersJson);

    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var rawSlug = String(slug || "vi/new").trim();
    if (/^https?:\/\//i.test(rawSlug)) {
        return rawSlug;
    }

    // Tách query có sẵn nếu slug chứa '?' (ví dụ vi/all?sort=today&type=uncensored-leaked)
    var existingQuery = "";
    var qIdx = rawSlug.indexOf("?");
    if (qIdx >= 0) {
        existingQuery = rawSlug.substring(qIdx + 1);
        rawSlug = rawSlug.substring(0, qIdx);
    }

    var cleanPath = rawSlug.replace(/^\/+/, "");
    if (!cleanPath) cleanPath = "vi/new";
    if (cleanPath.indexOf("vi/") !== 0 && cleanPath.indexOf("en/") !== 0) {
        cleanPath = "vi/" + cleanPath;
    }

    var params = [];
    if (existingQuery) {
        params.push(existingQuery);
    }

    var page = filters.page || 1;
    if (existingQuery.indexOf("page=") === -1) {
        params.push("page=" + encodeURIComponent(page));
    }

    if (filters.type) params.push("type=" + encodeURIComponent(filters.type));
    if (filters.year) params.push("year=" + encodeURIComponent(filters.year));
    if (filters.actress) params.push("actress=" + encodeURIComponent(filters.actress));

    if (filters.sort) {
        var sortMap = {
            'new': 'release_date',
            'today': 'today_views',
            'week': 'weekly_views',
            'month': 'monthly_views',
            'views': 'total_views',
            'rating': 'rating'
        };
        var sortValue = sortMap[filters.sort] || filters.sort;
        params.push("sort=" + encodeURIComponent(sortValue));
    }

    if (filters.keyword) params.push("keyword=" + encodeURIComponent(filters.keyword));
    if (filters.genre) params.push("genre=" + encodeURIComponent(filters.genre));
    if (filters.maker) params.push("maker=" + encodeURIComponent(filters.maker));
    if (filters.series) params.push("series=" + encodeURIComponent(filters.series));

    var finalUrl = DEFAULT_BASE_URL + "/" + cleanPath + (params.length ? "?" + params.join("&") : "");
    logInfo("✓ URL cuối cùng: " + finalUrl);
    return finalUrl;
}

function getUrlSearch(keyword, filtersJson) {
    logSection("getUrlSearch()");
    var filters = {};
    try {
        filters = JSON.parse(filtersJson || "{}");
    } catch (e) {
        filters = {};
    }

    var page = filters.page || 1;
    var url = DEFAULT_BASE_URL + "/vi/search?keyword=" + encodeURIComponent(keyword || "") + "&page=" + encodeURIComponent(page);

    if (filters.sort) {
        var sortMap = {
            'new': 'release_date',
            'today': 'today_views',
            'week': 'weekly_views',
            'month': 'monthly_views',
            'views': 'total_views'
        };
        url += "&sort=" + encodeURIComponent(sortMap[filters.sort] || filters.sort);
    }

    if (filters.type) url += "&type=" + encodeURIComponent(filters.type);

    logInfo("✓ URL search: " + url);
    return url;
}

function getUrlDetail(slug, datasend) {
    logSection("getUrlDetail()");
    if (datasend) {
        try {
            var data = JSON.parse(datasend);
            if (data && data.id) {
                return datasend;
            }
        } catch (e) {}
    }

    var s = String(slug || "").trim();
    if (/^https?:\/\//i.test(s)) return s;

    var clean = s.replace(/^\/+/, "");
    if (clean.indexOf("vi/v/") === 0 || clean.indexOf("en/v/") === 0) {
        return DEFAULT_BASE_URL + "/" + clean;
    }
    if (clean.indexOf("v/") === 0) {
        return DEFAULT_BASE_URL + "/vi/" + clean;
    }
    return DEFAULT_BASE_URL + "/vi/v/" + clean;
}

function getUrlCategories() {
    return DEFAULT_BASE_URL + "/vi/genres";
}

function getUrlCountries() {
    return "";
}

function getUrlYears() {
    return "";
}

// =============================================================================
// LIST & MENU PARSER
// =============================================================================

function parseListResponse(html, apiUrl, datasend) {
    logSection("parseListResponse()");
    logInfo("API URL: " + apiUrl);
    logInfo("HTML length: " + (html ? html.length : 0));

    var items = [];
    if (!html) {
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1, totalItems: 0, itemsPerPage: 20 }
        });
    }

    var $doc = _$(html);

    var isActressesPage = $doc.find("a[href*='/actresses/']").length > 10 &&
        html.indexOf('Actresses') !== -1;

    var isAllGenresPage = html.indexOf('/vi/genres/') !== -1 &&
        html.indexOf('Genres') !== -1 &&
        html.indexOf('title="Genres"') === -1;

    // 1. Parse trang diễn viên
    if (isActressesPage) {
        logStep("Parse trang DIỄN VIÊN");
        $doc.find("a[href*='/actresses/']").each(function() {
            var $a = PluginUtils.wrapNode(this);
            var href = $a.attr("href") || "";
            var slugMatch = href.match(/\/actresses\/([^"/?#]+)/i);
            if (!slugMatch) return;

            var name = cleanText($a.text());
            if (!name || name.length < 2 || /^\d+/.test(name) || name.indexOf('.') !== -1) return;

            var slug = "vi/actresses/" + slugMatch[1];
            var exists = false;
            for (var i = 0; i < items.length; i++) {
                if (items[i].id === slug) { exists = true; break; }
            }

            if (!exists) {
                var poster = PluginUtils.extractPosterUrl("", $a.parent(), DEFAULT_BASE_URL);
                items.push({
                    id: slug,
                    title: name,
                    posterUrl: poster,
                    backdropUrl: poster,
                    description: "Nữ diễn viên",
                    year: 0,
                    quality: "ACTRESS",
                    episode_current: "",
                    lang: "",
                    previewUrl: ""
                });
            }
        });

        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 1, totalItems: items.length, itemsPerPage: 20 }
        });
    }

    // 2. Parse trang thể loại
    if (isAllGenresPage) {
        logStep("Parse trang THỂ LOẠI");
        $doc.find("a[href*='/genres/']").each(function() {
            var $a = PluginUtils.wrapNode(this);
            var href = $a.attr("href") || "";
            var slugMatch = href.match(/\/genres\/([^"/?#]+)/i);
            if (!slugMatch) return;

            var name = cleanText($a.text()).replace(/\d+,\d+|\d+/g, '').trim();
            if (!name || name.length < 2) return;

            var slug = "vi/genres/" + slugMatch[1];
            var exists = false;
            for (var i = 0; i < items.length; i++) {
                if (items[i].id === slug) { exists = true; break; }
            }

            if (!exists) {
                var poster = PluginUtils.extractPosterUrl("", $a.parent(), DEFAULT_BASE_URL);
                items.push({
                    id: slug,
                    title: name,
                    posterUrl: poster,
                    backdropUrl: poster,
                    description: "Thể loại",
                    year: 0,
                    quality: "CAT",
                    episode_current: "",
                    lang: "",
                    previewUrl: ""
                });
            }
        });

        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 1, totalItems: items.length, itemsPerPage: 20 }
        });
    }

    // 3. Parse danh sách phim / menu
    logStep("Parse danh sách PHIM");
    var cardCount = 0;
    var skippedCount = 0;

    $doc.find(".card, .featured").each(function() {
        cardCount++;
        var $card = PluginUtils.wrapNode(this);
        var cardHtml = (typeof $card.html === "function") ? ($card.html() || "") : "";

        var href = "";
        var slug = "";

        var bodyLink = $card.find(".card__body .card__link, .featured__body .card__link, .card__title a, .featured__title a").first();
        if (bodyLink && bodyLink.length > 0 && typeof bodyLink.attr === "function") {
            href = bodyLink.attr("href") || "";
            var slugMatch = href.match(/\/v\/([^"/?#]+)/i);
            if (slugMatch) slug = "vi/v/" + slugMatch[1];
        }

        if (!slug) {
            var posterLink = $card.find(".card__poster a, .featured__poster a, a[href*='/v/']").first();
            if (posterLink && posterLink.length > 0 && typeof posterLink.attr === "function") {
                href = posterLink.attr("href") || "";
                var slugMatch2 = href.match(/\/v\/([^"/?#]+)/i);
                if (slugMatch2) slug = "vi/v/" + slugMatch2[1];
            }
        }

        if (!slug) {
            skippedCount++;
            return;
        }

        // Lấy title
        var title = "";
        if (bodyLink && bodyLink.length > 0 && typeof bodyLink.text === "function") {
            title = bodyLink.text().trim();
        }

        if (!title || title === "0" || /^\d+$/.test(title)) {
            var titleEl = $card.find(".card__title, .featured__title, h3, h2").first();
            if (titleEl && titleEl.length > 0 && typeof titleEl.text === "function") {
                title = titleEl.text().trim();
            }
        }

        if (!title || title === "0" || /^\d+$/.test(title)) {
            var bodyEl = $card.find(".card__body, .featured__body").first();
            if (bodyEl && bodyEl.length > 0 && typeof bodyEl.text === "function") {
                var bodyText = bodyEl.text().trim();
                var lastNewLine = bodyText.lastIndexOf("\n");
                title = lastNewLine > 0 ? bodyText.substring(0, lastNewLine).trim() : bodyText;
            }
        }

        if (!title || title === "0" || /^\d+$/.test(title)) {
            var img = $card.find(".card__poster img, .featured__poster img, img").first();
            if (img && img.length > 0 && typeof img.attr === "function") {
                title = img.attr("alt") || "";
            }
        }

        if (!title || title === "0" || /^\d+$/.test(title)) {
            title = slug.replace("vi/v/", "").replace(/-/g, " ");
        }

        title = cleanText(title);

        // Lấy poster & previewUrl
        var poster = PluginUtils.extractPosterUrl(cardHtml, $card, DEFAULT_BASE_URL);
        var previewUrl = PluginUtils.extractPreviewUrl(cardHtml, $card, DEFAULT_BASE_URL);
        if (!poster && previewUrl) {
            poster = previewUrl;
        }

        // Duration & views
        var duration = "";
        var durEl = $card.find(".card__dur, .featured__dur").first();
        if (durEl && durEl.length > 0 && typeof durEl.text === "function") {
            duration = durEl.text().trim();
        }

        var views = "";
        var viewsEl = $card.find(".card__views, .featured__views").first();
        if (viewsEl && viewsEl.length > 0 && typeof viewsEl.text === "function") {
            views = viewsEl.text().trim();
        }

        var lang = PluginUtils.detectLanguage($card, href, title, cardHtml);
        var quality = lang === 'Uncensored' ? "K.K.Duyệt" : "HD";

        var description = "";
        if (duration) description += "⏱ " + duration;
        if (views) description += (description ? " | " : "") + "👁 " + views;

        items.push({
            id: slug,
            title: title,
            posterUrl: poster,
            backdropUrl: poster,
            description: description,
            year: 0,
            quality: quality,
            episode_current: duration || "Full",
            lang: lang,
            previewUrl: previewUrl
        });
    });

    logInfo("✓ Card tìm thấy: " + cardCount + " | Parse thành công: " + items.length + " | Bỏ qua: " + skippedCount);
    if (items.length > 0) {
        logData("3 items đầu tiên:", items.slice(0, 3));
    }

    var currentPage = 1;
    var totalPages = 1;

    var activePageMatch = html.match(/class="[^"]*active[^"]*"[^>]*>(\d+)<\/(?:span|a)>/i);
    if (activePageMatch) currentPage = parseInt(activePageMatch[1], 10);

    var pageLinks = html.match(/page=(\d+)/g);
    if (pageLinks) {
        for (var p = 0; p < pageLinks.length; p++) {
            var num = parseInt(pageLinks[p].replace("page=", ""), 10);
            if (num > totalPages) totalPages = num;
        }
    }

    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: currentPage,
            totalPages: Math.max(totalPages, currentPage),
            totalItems: items.length,
            itemsPerPage: 20
        }
    });
}

function parseSearchResponse(html, apiUrl, datasend) {
    return parseListResponse(html, apiUrl, datasend);
}

// =============================================================================
// MOVIE DETAIL PARSER
// =============================================================================

function parseMovieDetail(htmlContent, apiUrl, datasend) {
    logSection("parseMovieDetail()");

    try {
        if (datasend) {
            try {
                var detailData = JSON.parse(datasend);
                if (detailData && detailData.servers) {
                    return JSON.stringify(detailData);
                }
            } catch (e) {}
        }

        var xDataResult = extractPlayerDataFromXData(htmlContent);
        var servers = [];
        var title = '';
        var thumb = '';
        var desc = '';
        var year = 0;
        var actors = [];
        var genres = [];
        var director = '';
        var slug = '';
        var previewUrl = '';

        if (xDataResult && xDataResult.iframeUrl) {
            title = getMeta(htmlContent, "og:title") || xDataResult.code || '';
            thumb = PluginUtils.normalizeUrl(getMeta(htmlContent, "og:image") || xDataResult.poster || '', DEFAULT_BASE_URL);
            desc = getMeta(htmlContent, "og:description") || '';

            previewUrl = PluginUtils.extractPreviewUrl(htmlContent, null, DEFAULT_BASE_URL);
            if (!previewUrl && thumb) {
                previewUrl = thumb.replace('/cover.jpg', '/preview.png');
            }

            var streamData = fetchStreamDataAdvanced(xDataResult.hashId, xDataResult.poster);
            if (streamData.stream) {
                servers.push({
                    name: "123AV Play",
                    episodes: [{
                        id: streamData.stream,
                        name: "Server HD #1",
                        slug: "server-1",
                        vtt: streamData.vtt || ''
                    }]
                });
            }

            var $doc = _$(htmlContent);
            $doc.find("a[href*='/actresses/']").each(function() {
                var name = cleanText(PluginUtils.wrapNode(this).text());
                if (name && actors.indexOf(name) === -1) actors.push(name);
            });

            $doc.find("a[href*='/genres/']").each(function() {
                var name = cleanText(PluginUtils.wrapNode(this).text());
                if (name && genres.indexOf(name) === -1) genres.push(name);
            });

            var yearMatch = htmlContent.match(/<dt>Release date<\/dt>\s*<dd>([^<]+)<\/dd>/i);
            if (yearMatch) {
                var yr = parseInt(yearMatch[1].substring(0, 4), 10);
                if (yr) year = yr;
            }

            var dirMatch = htmlContent.match(/<dt>Maker<\/dt>\s*<dd>[\s\S]*?href="[^"]*">([^<]+)<\/a>/i);
            if (dirMatch) director = cleanText(dirMatch[1]);

            var canonicalMatch = htmlContent.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']https?:\/\/[^"']*123av\.[^/"']+\/[^/"']+\/v\/([^"'/?#]+)/i);
            if (canonicalMatch) slug = canonicalMatch[1];

            return JSON.stringify({
                id: slug,
                title: cleanText(title),
                posterUrl: thumb,
                backdropUrl: thumb,
                description: cleanText(desc),
                year: year,
                rating: 0,
                quality: "HD",
                servers: servers,
                episode_current: servers.length > 0 ? "Full" : "No Source",
                lang: htmlContent.indexOf('uncensored') !== -1 ? 'Uncensored' : 'Censored',
                category: genres.join(", "),
                country: "Japan",
                director: director,
                casts: actors.join(", "),
                previewUrl: previewUrl
            });
        }

        // Fallback không khai báo lại var trùng tên
        title = getMeta(htmlContent, "og:title") || "";
        thumb = PluginUtils.normalizeUrl(getMeta(htmlContent, "og:image") || "", DEFAULT_BASE_URL);
        desc = getMeta(htmlContent, "og:description") || "";

        var coverMatch =
            htmlContent.match(/style="background-image:url\(['"]?([^'")]+cover\.jpg[^'")]+)['"]?\)"/i) ||
            htmlContent.match(/background-image:url\(['"]?([^'")]+cover\.jpg[^'")]+)['"]?\)/i) ||
            htmlContent.match(/src="([^"]+cover\.jpg[^"]*)"/i);

        if (coverMatch) {
            thumb = PluginUtils.normalizeUrl(coverMatch[1], DEFAULT_BASE_URL);
        } else if (thumb.indexOf("logo-square.png") !== -1 || thumb.indexOf("logo") !== -1) {
            var coverGenericMatch = htmlContent.match(/https?:\/\/[^\s"'><]+?\/cover\.jpg[^\s"'><]*/i);
            if (coverGenericMatch) thumb = coverGenericMatch[0];
        }

        previewUrl = PluginUtils.extractPreviewUrl(htmlContent, null, DEFAULT_BASE_URL);
        if (!previewUrl && thumb) {
            previewUrl = thumb.replace('/cover.jpg', '/preview.png');
        }

        var releaseMatch = htmlContent.match(/<dt>Release date<\/dt>\s*<dd>([^<]+)<\/dd>/i);
        if (releaseMatch) {
            var yrFallback = parseInt(releaseMatch[1].substring(0, 4), 10);
            if (yrFallback) year = yrFallback;
        }

        var actorPattern = /href="[^"]*\/actresses\/[^"]+">([^<]+)<\/a>/gi;
        var match;
        while ((match = actorPattern.exec(htmlContent)) !== null) {
            var aName = cleanText(match[1]);
            if (aName && actors.indexOf(aName) === -1) actors.push(aName);
        }

        var genrePattern = /href="[^"]*\/genres\/[^"]+">([^<]+)<\/a>/gi;
        while ((match = genrePattern.exec(htmlContent)) !== null) {
            var gName = cleanText(match[1]);
            if (gName && genres.indexOf(gName) === -1) genres.push(gName);
        }

        var dirFallbackMatch = htmlContent.match(/<dt>Maker<\/dt>\s*<dd>[\s\S]*?href="[^"]*">([^<]+)<\/a>/i);
        if (dirFallbackMatch) director = cleanText(dirFallbackMatch[1]);

        var playerJsonMatch = /player\(\s*JSON\.parse\(\s*['"]([^'"]+)['"]\s*\)/i.exec(htmlContent);
        if (playerJsonMatch) {
            var playerItems = decodePlayerJson(playerJsonMatch[1]);
            var episodes = [];

            for (var i = 0; i < playerItems.length; i++) {
                var item = playerItems[i];
                var rawUrl = item.url || "";
                var hashId = extractHashId(rawUrl);
                var poster = extractPosterFromUrl(rawUrl) || "";
                var m3u8Url = rawUrl;
                var vttUrl = "";

                if (hashId) {
                    var streamDataFallback = fetchStreamDataAdvanced(hashId, poster);
                    if (streamDataFallback.stream) {
                        m3u8Url = streamDataFallback.stream;
                        vttUrl = streamDataFallback.vtt || "";
                    }
                }

                episodes.push({
                    id: m3u8Url,
                    name: "Server HD #" + (item.name || (i + 1)),
                    slug: "server-" + (i + 1),
                    vtt: vttUrl
                });
            }

            if (episodes.length > 0) {
                servers.push({
                    name: "123AV Play",
                    episodes: (function(arr) {
                        var ids = [];
                        for (var k = 0; k < arr.length; k++) {
                            ids.push({ name: arr[k].name, url: arr[k].id });
                        }
                        if (!ids.length) return [];
                        var ep = { id: ids[0].url, name: "Xem ngay", slug: "full", ids: ids };
                        if (arr[0].vtt) ep.vtt = arr[0].vtt;
                        return [ep];
                    })(episodes)
                });
            }
        }

        var canonicalFallback = htmlContent.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']https?:\/\/[^"']*123av\.[^/"']+\/[^/"']+\/v\/([^"'/?#]+)/i);
        if (canonicalFallback) slug = canonicalFallback[1];

        return JSON.stringify({
            id: slug,
            title: cleanText(title),
            posterUrl: thumb,
            backdropUrl: thumb,
            description: cleanText(desc),
            year: year,
            rating: 0,
            quality: "HD",
            servers: servers,
            episode_current: servers.length > 0 ? "Full" : "No Source",
            lang: htmlContent.indexOf('uncensored') !== -1 ? 'Uncensored' : 'Censored',
            category: genres.join(", "),
            country: "Japan",
            director: director,
            casts: actors.join(", "),
            previewUrl: previewUrl
        });
    } catch (e) {
        logError("Lỗi parseMovieDetail: " + e.message, e.stack);
        if (typeof toast === "function") toast("Lỗi parseMovieDetail: " + e.message);
        return JSON.stringify({ error: true, message: e.message });
    }
}

// =============================================================================
// DETAIL & EMBED PARSERS
// =============================================================================

function parseDetailResponse(htmlContent, apiUrl, datasend) {
    logSection("parseDetailResponse()");
    try {
        if (datasend) {
            try {
                var data = JSON.parse(datasend);
                if (data && data.url) {
                    return JSON.stringify({
                        url: data.url,
                        isEmbed: data.isEmbed || false,
                        headers: data.headers || {
                            "Referer": DEFAULT_BASE_URL + "/",
                            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                        },
                        mimeType: data.mimeType || "application/x-mpegURL",
                        subtitles: data.subtitles || []
                    });
                }
            } catch (e) {}
        }

        var hasXData = htmlContent.indexOf('x-data="') !== -1 && htmlContent.indexOf('player(JSON.parse') !== -1;
        var hasVideo = htmlContent.indexOf('<video') !== -1 || htmlContent.indexOf('.m3u8') !== -1 || htmlContent.indexOf('player(') !== -1;
        var isEmbed = htmlContent.indexOf('iframe') !== -1 && !hasVideo && !hasXData;

        if (isEmbed) {
            var iframeMatch = htmlContent.match(/<iframe[^>]+src=["']([^"']+)["']/i);
            if (iframeMatch) {
                return JSON.stringify({
                    url: PluginUtils.normalizeUrl(iframeMatch[1], DEFAULT_BASE_URL),
                    isEmbed: true,
                    headers: {
                        "Referer": DEFAULT_BASE_URL + "/",
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                    }
                });
            }
        }

        if (hasXData) {
            var xDataResult = extractPlayerDataFromXData(htmlContent);
            if (xDataResult && xDataResult.iframeUrl) {
                var streamData = fetchStreamDataAdvanced(xDataResult.hashId, xDataResult.poster);
                if (streamData.stream) {
                    return JSON.stringify({
                        url: streamData.stream,
                        isEmbed: false,
                        headers: {
                            "Referer": DEFAULT_BASE_URL + "/",
                            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                        },
                        mimeType: "application/x-mpegURL",
                        subtitles: streamData.vtt ? [{ lang: "Preview", url: streamData.vtt }] : []
                    });
                }
            }
        }

        var m3u8Match = htmlContent.match(/https?:\/\/[^\s"']+\.m3u8[^\s"']*/i);
        if (m3u8Match) {
            return JSON.stringify({
                url: m3u8Match[0],
                isEmbed: false,
                headers: {
                    "Referer": DEFAULT_BASE_URL + "/",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                },
                mimeType: "application/x-mpegURL"
            });
        }

        return JSON.stringify({
            url: "",
            isEmbed: false,
            headers: {
                "Referer": DEFAULT_BASE_URL + "/",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            }
        });
    } catch (e) {
        logError("Lỗi parseDetailResponse: " + e.message, e.stack);
        if (typeof toast === "function") toast("Lỗi parseDetailResponse: " + e.message);
        return JSON.stringify({ url: "", isEmbed: false, error: true, message: e.message });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    logSection("parseEmbedResponse()");
    try {
        var ref = sourceUrl || (DEFAULT_BASE_URL + "/");
        var iframeMatch = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (iframeMatch) {
            return JSON.stringify({
                url: PluginUtils.normalizeUrl(iframeMatch[1], ref),
                isEmbed: true,
                headers: { "Referer": ref, "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" }
            });
        }

        var m3u8Match = html.match(/https?:\/\/[^\s"']+\.m3u8[^\s"']*/i);
        if (m3u8Match) {
            return JSON.stringify({
                url: m3u8Match[0],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: { "Referer": ref, "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" }
            });
        }

        var videoMatch = html.match(/["'](?:file|src|url)["']\s*:\s*["']([^"']+\.(?:mp4|mkv|m3u8)[^"']*)["']/i);
        if (videoMatch) {
            return JSON.stringify({
                url: PluginUtils.normalizeUrl(videoMatch[1], ref),
                isEmbed: false,
                headers: { "Referer": ref, "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false });
    } catch (e) {
        logError("Lỗi parseEmbedResponse: " + e.message);
        return JSON.stringify({ url: "", isEmbed: false, error: true, message: e.message });
    }
}

// =============================================================================
// CATEGORIES PARSER
// =============================================================================

function parseCategoriesResponse(html, apiUrl) {
    logSection("parseCategoriesResponse()");
    var categories = [];
    if (!html) return "[]";

    var $doc = _$(html);
    $doc.find("a[href*='/genres/']").each(function() {
        var $a = PluginUtils.wrapNode(this);
        var href = $a.attr("href") || "";
        var slugMatch = href.match(/\/genres\/([^"/?#]+)/i);
        if (!slugMatch) return;

        var name = cleanText($a.text()).replace(/\d+,\d+|\d+/g, '').trim();
        if (!name || name.length < 2) return;

        var slug = "vi/genres/" + slugMatch[1];
        var exists = false;
        for (var i = 0; i < categories.length; i++) {
            if (categories[i].slug === slug) { exists = true; break; }
        }

        if (!exists) {
            categories.push({ name: name, slug: slug });
        }
    });

    logInfo("✓ Đã parse " + categories.length + " categories");
    return JSON.stringify(categories);
}

function parseCountriesResponse(html) {
    return "[]";
}

function parseYearsResponse(html) {
    return "[]";
}

// =============================================================================
// EXPOSE FUNCTIONS & AUTO-REGISTER
// =============================================================================

var pluginExports = {
    getManifest: getManifest,
    getHomeSections: getHomeSections,
    getPrimaryCategories: getPrimaryCategories,
    getFilterConfig: getFilterConfig,
    getUrlList: getUrlList,
    getUrlSearch: getUrlSearch,
    getUrlDetail: getUrlDetail,
    getUrlCategories: getUrlCategories,
    getUrlCountries: getUrlCountries,
    getUrlYears: getUrlYears,
    parseListResponse: parseListResponse,
    parseSearchResponse: parseSearchResponse,
    parseMovieDetail: parseMovieDetail,
    parseDetailResponse: parseDetailResponse,
    parseEmbedResponse: parseEmbedResponse,
    parseCategoriesResponse: parseCategoriesResponse,
    parseCountriesResponse: parseCountriesResponse,
    parseYearsResponse: parseYearsResponse,
    setDebugMode: setDebugMode,
    isDebugMode: function() { return DEBUG_MODE; }
};

logSection("PLUGIN INITIALIZATION");
logInfo("DEBUG_MODE = " + DEBUG_MODE);

if (typeof _vaapp_register !== 'undefined') {
    _vaapp_register(pluginExports);
    logInfo("✓ Đã đăng ký với _vaapp_register");
}

if (typeof window !== 'undefined') {
    for (var key in pluginExports) {
        if (pluginExports.hasOwnProperty(key)) {
            window[key] = pluginExports[key];
        }
    }
    logInfo("✓ Đã expose các hàm ra window");
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = pluginExports;
}
