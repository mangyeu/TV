// =============================================================================
// VAAPP Plugin - VLXX AI
// =============================================================================

var BASE_URL = "https://vlxxai.com";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "vlxxai_plugin",
        "name": "VLXX AI",
        "version": "1.0.3",
        "baseUrl": BASE_URL,
        "iconUrl": BASE_URL + "/phimhay.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'co-trang', title: 'Cổ Trang', type: 'Horizontal', path: '' },
        { slug: 'tam-ly-tinh-cam', title: 'Tâm Lý + Tình Cảm', type: 'Horizontal', path: '' },
        { slug: 'xuyen-khong', title: 'Xuyên Không', type: 'Horizontal', path: '' },
        { slug: 'moi-cap-nhat', title: 'Phim Mới Cập Nhật', type: 'Grid', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Trùng Sinh', slug: 'trung-sinh' },
        { name: 'Học Đường', slug: 'hoc-duong' },
        { name: 'Loạn Luân', slug: 'loan-luan' },
        { name: 'Xuyên Không', slug: 'xuyen-khong' },
        { name: 'Hiện Đại', slug: 'hien-ai' },
        { name: 'Công Sở', slug: 'cong-so' },
        { name: 'Cổ Trang', slug: 'co-trang' },
        { name: 'Hệ Thống', slug: 'he-thong' },
        { name: 'Tu Tiên', slug: 'tu-tien' },
        { name: 'Ngoại Tình', slug: 'ngoai-tinh' },
        { name: 'Hấp Diêm', slug: 'hap-diem' },
        { name: 'Viễn Tưởng', slug: 'vien-tuong' },
        { name: 'Tâm Lý + Tình Cảm', slug: 'tam-ly-tinh-cam' },
        { name: 'Hành Động', slug: 'hanh-ong' },
        { name: 'Kinh Dị', slug: 'kinh-di' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;

    if (slug === 'moi-cap-nhat' || slug === '' || slug === '/') {
        return BASE_URL + "/?tab=1&page=" + page;
    }
    if (slug.indexOf('tab=') !== -1) {
        var cleanTab = slug.replace(/^\/?\??/, "");
        return BASE_URL + "/?" + cleanTab + "&page=" + page;
    }
    return BASE_URL + "/" + slug + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = JSON.parse(filtersJson || "{}").page || 1;
    return BASE_URL + "/search.php?q=" + encodeURIComponent(keyword) + "&page=" + page;
}

function getUrlDetail(slug) {
    if (!slug) return BASE_URL;
    if (slug.indexOf("http") === 0) return slug;
    var cleanSlug = slug.replace(/^\/+/, "");
    return BASE_URL + "/" + cleanSlug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function decodeHtmlEntities(str) {
    if (!str) return "";
    return str
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
}

function extractRootSlug(href) {
    if (!href) return "";
    var clean = href.replace(/^https?:\/\/[^/]+/, "").replace(/^\/+/, "").split("?")[0];
    var parts = clean.split("/");
    if (parts.length >= 2 && /^tap-\d+$/i.test(parts[parts.length - 1])) {
        parts.pop();
        return parts.join("/");
    }
    return clean;
}

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var articleRegex = /<article[^>]*class="[^"]*post-card[^"]*"[^>]*>([\s\S]*?)<\/article>/gi;
        var match;

        while ((match = articleRegex.exec(html)) !== null) {
            var cardHtml = match[1];
            var hrefMatch = cardHtml.match(/<a[^>]*href="([^"]+)"[^>]*>/i);
            var imgMatch = cardHtml.match(/<img[^>]*src="([^"]+)"[^>]*>/i);
            var titleMatch = cardHtml.match(/<h[34][^>]*class="[^"]*(?:movie-card-title|post-title)[^"]*"[^>]*>([\s\S]*?)<\/h[34]>/i);
            var epMatch = cardHtml.match(/<span[^>]*class="[^"]*(?:ep-status|badge-ep)[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
            var badgeMatch = cardHtml.match(/<span[^>]*class="[^"]*(?:badge|badge-quality)[^"]*"[^>]*>([\s\S]*?)<\/span>/i);

            if (hrefMatch && titleMatch) {
                var slug = extractRootSlug(hrefMatch[1]);
                if (!slug || seen[slug]) continue;
                seen[slug] = true;

                var title = decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, ""));
                var posterUrl = imgMatch ? imgMatch[1].trim() : "";
                if (posterUrl && posterUrl.indexOf("http") !== 0) {
                    posterUrl = BASE_URL + "/" + posterUrl.replace(/^\/+/, "");
                }

                items.push({
                    id: slug,
                    title: title,
                    posterUrl: posterUrl,
                    status: epMatch ? decodeHtmlEntities(epMatch[1].replace(/<[^>]+>/g, "")) : "",
                    quality: badgeMatch ? decodeHtmlEntities(badgeMatch[1].replace(/<[^>]+>/g, "")) : ""
                });
            }
        }

        // Parse số trang hiện tại và tổng số trang (ưu tiên title="Trang cuối")
        var currentPage = 1;
        var totalPages = 1;

        var activePageMatch = html.match(/<(?:a|span|button)[^>]*class="[^"]*active[^"]*"[^>]*>(\d+)<\/(?:a|span|button)>/i);
        if (activePageMatch) {
            currentPage = parseInt(activePageMatch[1], 10) || 1;
        }

        var lastPageMatch = html.match(/<a[^>]*href="[^"]*page=(\d+)[^"]*"[^>]*title="Trang cuối"/i)
            || html.match(/<a[^>]*title="Trang cuối"[^>]*href="[^"]*page=(\d+)[^"]*"/i);
        if (lastPageMatch) {
            totalPages = parseInt(lastPageMatch[1], 10) || 1;
        } else {
            var pageNumRegex = /[?&]page=(\d+)|\/page\/(\d+)/gi;
            var pMatch;
            while ((pMatch = pageNumRegex.exec(html)) !== null) {
                var pNum = parseInt(pMatch[1] || pMatch[2], 10);
                if (pNum > totalPages) totalPages = pNum;
            }
        }

        if (currentPage > totalPages) totalPages = currentPage;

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
        var h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var rawTitle = h1Match ? decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, "")) : "Đang cập nhật";
        var title = rawTitle.replace(/\s*-\s*Tập\s*\d+\s*$/i, "").trim() || rawTitle;

        var ogImgMatch = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i);
        var posterUrl = ogImgMatch ? ogImgMatch[1].trim() : "";

        var descMatch = html.match(/<div[^>]*id="movieContent"[^>]*>([\s\S]*?)<\/div>/i);
        var description = descMatch ? decodeHtmlEntities(descMatch[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")) : "";

        var qualMatch = html.match(/⭐\s*([^<]+)/);
        var quality = qualMatch ? decodeHtmlEntities(qualMatch[1]) : "HD";

        var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
        var rootSlug = canonicalMatch ? extractRootSlug(canonicalMatch[1]) : "";

        var episodes = [];
        var epRegex = /<a[^>]*href="([^"]+)"[^>]*class="[^"]*ep-item[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
        var epMatch;
        while ((epMatch = epRegex.exec(html)) !== null) {
            var epUrl = epMatch[1].trim();
            var epName = decodeHtmlEntities(epMatch[2].replace(/<[^>]+>/g, ""));
            var epSlug = epUrl.replace(/^https?:\/\/[^/]+/, "").replace(/^\/+/, "");
            episodes.push({
                id: epSlug,
                name: epName,
                slug: epSlug
            });
        }

        episodes.sort(function(a, b) {
            var numA = parseInt((a.name.match(/\d+/) || [0])[0], 10);
            var numB = parseInt((b.name.match(/\d+/) || [0])[0], 10);
            return numA - numB;
        });

        if (episodes.length === 0 && rootSlug) {
            episodes.push({
                id: rootSlug,
                name: "Tập 1",
                slug: rootSlug
            });
        }

        return JSON.stringify({
            id: rootSlug,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "Server Chính",
                    episodes: episodes
                }
            ],
            quality: quality,
            year: 2026,
            rating: 0,
            status: episodes.length > 0 ? "Tập " + episodes.length : "Đang cập nhật",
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
            servers: []
        });
    }
}

function parseDetailResponse(html) {
    try {
        var slugMatch = html.match(/url:\s*['"]\?get_player=1['"][\s\S]*?data:\s*\{[\s\S]*?slug:\s*['"]([^'"]+)['"][\s\S]*?ep_index:\s*(\d+)/i);
        var canonicalMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i);
        var refererUrl = canonicalMatch ? canonicalMatch[1] : BASE_URL + "/";

        if (slugMatch) {
            var ajaxUrl = refererUrl + (refererUrl.indexOf("?") !== -1 ? "&" : "?") + "get_player=1";
            var postBody = "slug=" + encodeURIComponent(slugMatch[1]) + "&ep_index=" + encodeURIComponent(slugMatch[2]);

            return JSON.stringify({
                url: ajaxUrl,
                isEmbed: true,
                postBody: postBody,
                headers: {
                    "Referer": refererUrl,
                    "X-Requested-With": "XMLHttpRequest",
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
                }
            });
        }

        var streamMatch = html.match(/(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/i);
        if (streamMatch) {
            return JSON.stringify({
                url: streamMatch[1],
                headers: { "Referer": refererUrl }
            });
        }

        var iframeMatch = html.match(/<iframe[^>]*src="([^"]+)"/i);
        if (iframeMatch) {
            return JSON.stringify({
                url: iframeMatch[1],
                isEmbed: true,
                headers: { "Referer": refererUrl }
            });
        }

        return JSON.stringify({ url: "", headers: { "Referer": refererUrl } });
    } catch (e) {
        return JSON.stringify({ url: "" });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        if (html.trim().charAt(0) === "{") {
            var json = JSON.parse(html);
            if (json.status === "success") {
                if (json.sources && json.sources.length > 0) {
                    var src = json.sources[0];
                    var isEmbedType = src.type === "embed";
                    return JSON.stringify({
                        url: src.file || json.link || "",
                        isEmbed: isEmbedType,
                        mimeType: !isEmbedType && (src.file || "").indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : "",
                        headers: { "Referer": BASE_URL + "/" }
                    });
                }
                if (json.link) {
                    var isM3u8 = json.link.indexOf(".m3u8") !== -1;
                    return JSON.stringify({
                        url: json.link,
                        isEmbed: false,
                        mimeType: isM3u8 ? "application/x-mpegURL" : "video/mp4",
                        headers: { "Referer": BASE_URL + "/" }
                    });
                }
            }
        }

        var fileMatch = html.match(/(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/i);
        if (fileMatch) {
            return JSON.stringify({
                url: fileMatch[1],
                isEmbed: false,
                headers: { "Referer": sourceUrl || (BASE_URL + "/") }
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
