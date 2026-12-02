// =============================================================================
// VAAPP Plugin: 123AV (https://123av.lol) — Bản hoàn chỉnh (ES5)
// =============================================================================

var BASE_URL = "https://123av.lol";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "123av_lol",
        "name": "123AV",
        "version": "1.0.2",
        "baseUrl": BASE_URL,
        "iconUrl": "https://123av.lol/wp-content/themes/av123/assets/favicon.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "new", title: "New", type: "Grid", path: "" },
        { slug: "hot", title: "Hot", type: "Grid", path: "" },
        { slug: "recent", title: "Recent", type: "Grid", path: "" },
        { slug: "trending", title: "Trending", type: "Grid", path: "" },
        { slug: "censored", title: "Censored", type: "Grid", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "New", slug: "new" },
        { name: "Hot", slug: "hot" },
        { name: "Recent", slug: "recent" },
        { name: "Trending", slug: "trending" },
        { name: "Censored", slug: "censored" },
        { name: "Dirty Talk", slug: "genres/dirty-talk" },
        { name: "Elder Sister", slug: "genres/elder-sister" },
        { name: "Exclusive", slug: "genres/exclusive" },
        { name: "Pretty Girl", slug: "genres/pretty-girl" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Today", value: "today" },
            { name: "This Week", value: "week" },
            { name: "This Month", value: "month" }
        ],
        category: []
    });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page, 10) || 1;
    var cleanSlug = (slug || "new").replace(/^\/+|\/+$/g, "");
    var url = BASE_URL + "/" + cleanSlug + "/";

    if (page > 1) {
        url += "page/" + page + "/";
    }
    if (cleanSlug === "trending" && filters.sort && filters.sort !== "today") {
        url += "?period=" + encodeURIComponent(filters.sort);
    }
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = parseInt(filters.page, 10) || 1;
    var q = encodeURIComponent(keyword || "");

    if (page > 1) {
        return BASE_URL + "/page/" + page + "/?s=" + q;
    }
    return BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    if (slug.indexOf("http") === 0) {
        return slug;
    }
    var cleanSlug = slug.replace(/^\/+|\/+$/g, "").replace(/^v\//, "");
    return BASE_URL + "/v/" + cleanSlug + "/";
}

function getUrlCategories() { return BASE_URL + "/genres/"; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HÀM HỖ TRỢ PARSE
// =============================================================================

function decodeHtmlEntities(str) {
    if (!str) return "";
    return str
        .replace(/&#039;|&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#8212;|&mdash;/g, "—")
        .replace(/&#8211;|&ndash;/g, "–")
        .replace(/&#8220;|&#8221;/g, '"')
        .replace(/&#8216;|&#8217;/g, "'")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

// =============================================================================
// NHÓM 3: PARSER
// =============================================================================

function parseListResponse(html) {
    try {
        var items = [];
        var seen = {};
        var cardRegex = /<article[^>]*class="[^"]*kartu[^"]*"[^>]*>([\s\S]*?)<\/article>/gi;
        var cardMatch;

        while ((cardMatch = cardRegex.exec(html)) !== null) {
            var cardHtml = cardMatch[1];
            var linkMatch = cardHtml.match(/href="(?:https?:\/\/[^\/]+)?\/v\/([^\/"]+)\/?"/i);
            if (!linkMatch) continue;

            var id = linkMatch[1];
            if (seen[id]) continue;
            seen[id] = true;

            var imgMatch = cardHtml.match(/<img[^>]*\bsrc="([^"]+)"/i) ||
                           cardHtml.match(/\bdata-i="([^"]+)"/i);
            var posterUrl = imgMatch ? imgMatch[1] : "";

            var titleMatch = cardHtml.match(/class="kartu-judul"[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/i) ||
                             cardHtml.match(/\btitle="([^"]+)"/i) ||
                             cardHtml.match(/\balt="([^"]+)"/i);
            var title = titleMatch ? decodeHtmlEntities(titleMatch[1]) : id.toUpperCase();

            var badgeMatch = cardHtml.match(/<span[^>]*class="lencana"[^>]*>([^<]+)<\/span>/i);
            var duration = badgeMatch ? decodeHtmlEntities(badgeMatch[1]) : "";

            items.push({
                id: id,
                title: title,
                posterUrl: posterUrl,
                backdropUrl: posterUrl,
                quality: "HD",
                duration: duration
            });
        }

        var currentPage = 1;
        var currentMatch = html.match(/aria-current="page"[^>]*>(\d+)</i) ||
                           html.match(/class="[^"]*page-numbers current[^"]*"[^>]*>(\d+)</i) ||
                           html.match(/class="[^"]*current[^"]*"[^>]*>(\d+)</i);
        if (currentMatch) {
            currentPage = parseInt(currentMatch[1], 10) || 1;
        }

        var totalPages = currentPage;
        var pageRegex = /\/page\/(\d+)\//g;
        var pMatch;
        while ((pMatch = pageRegex.exec(html)) !== null) {
            var pNum = parseInt(pMatch[1], 10);
            if (pNum > totalPages) totalPages = pNum;
        }

        if ((/class="[^"]*next[^"]*"[^>]*href=/i.test(html) || /rel="next"/i.test(html)) &&
            totalPages <= currentPage &&
            items.length > 0) {
            totalPages = currentPage + 1;
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: totalPages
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
        var canonMatch = html.match(/<link[^>]*rel="canonical"[^>]*href="[^"]*\/v\/([^\/"]+)\/?"/i);
        var id = canonMatch ? canonMatch[1] : "";

        var titleMatch = html.match(/<h1[^>]*class="judul-video"[^>]*>([\s\S]*?)<\/h1>/i);
        var title = titleMatch ? decodeHtmlEntities(titleMatch[1]) : id.toUpperCase();

        var posterMatch = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i);
        var posterUrl = posterMatch ? posterMatch[1] : "";

        var descMatch = html.match(/Synopsis<\/h2>\s*<div[^>]*class="prosa"[^>]*>([\s\S]*?)<\/div>/i) ||
                        html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
        var description = descMatch ? decodeHtmlEntities(descMatch[1]) : "";

        var durationMatch = html.match(/<dt>Duration<\/dt>\s*<dd>([^<]+)<\/dd>/i);
        var duration = durationMatch ? decodeHtmlEntities(durationMatch[1]) : "";

        var releaseMatch = html.match(/<dt>Release date<\/dt>\s*<dd>([^<]+)<\/dd>/i);
        var year = 2026;
        if (releaseMatch) {
            var yearDigits = releaseMatch[1].match(/\b(19\d{2}|20\d{2})\b/);
            if (yearDigits) year = parseInt(yearDigits[1], 10);
        }

        var directorMatch = html.match(/<dt>Director<\/dt>\s*<dd>([^<]+)<\/dd>/i);
        var director = directorMatch ? decodeHtmlEntities(directorMatch[1]) : "";

        var casts = [];
        var actorBlock = html.match(/<dt>Actresses<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
        if (actorBlock) {
            var actorRegex = /<a[^>]*class="pemeran-item"[^>]*>[\s\S]*?<span>([^<]+)<\/span>/gi;
            var aMatch;
            while ((aMatch = actorRegex.exec(actorBlock[1])) !== null) {
                casts.push(decodeHtmlEntities(aMatch[1]));
            }
        }

        var genres = [];
        var genreBlock = html.match(/<dt>Genres<\/dt>\s*<dd>([\s\S]*?)<\/dd>/i);
        if (genreBlock) {
            var genreRegex = /<a[^>]*class="chip"[^>]*>([^<]+)<\/a>/gi;
            var gMatch;
            while ((gMatch = genreRegex.exec(genreBlock[1])) !== null) {
                genres.push(decodeHtmlEntities(gMatch[1]));
            }
        }

        var embedMatch = html.match(/<div[^>]*class="pemutar"[^>]*>[\s\S]*?<iframe[^>]*src="([^"]+)"/i) ||
                         html.match(/<meta[^>]*property="og:video:url"[^>]*content="([^"]+)"/i);
        var embedUrl = embedMatch ? embedMatch[1] : "";

        var episodes = [];
        if (embedUrl) {
            episodes.push({
                id: embedUrl,
                name: "Full HD",
                slug: id || "full"
            });
        }

        return JSON.stringify({
            id: id,
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: [
                {
                    name: "Server 1 (Putarin)",
                    episodes: episodes
                }
            ],
            quality: "HD",
            year: year,
            rating: 8.5,
            status: "Full",
            duration: duration,
            casts: casts.join(", "),
            director: director,
            category: genres.join(", ")
        });
    } catch (e) {
        return JSON.stringify({
            id: "",
            title: "Error parsing detail",
            servers: []
        });
    }
}

function parseDetailResponse(html) {
    var iframeMatch = html.match(/<div[^>]*class="pemutar"[^>]*>[\s\S]*?<iframe[^>]*src="([^"]+)"/i) ||
                      html.match(/<meta[^>]*property="og:video:url"[^>]*content="([^"]+)"/i);
    if (iframeMatch) {
        return JSON.stringify({
            url: iframeMatch[1],
            isEmbed: true,
            headers: {
                "Referer": BASE_URL + "/"
            }
        });
    }

    return extractStreamFromPlayerHtml(html, "https://putarin.xyz/");
}

function parseEmbedResponse(html, sourceUrl) {
    return extractStreamFromPlayerHtml(html, sourceUrl || "https://putarin.xyz/");
}

function extractStreamFromPlayerHtml(html, refererUrl) {
    var originMatch = refererUrl.match(/^(https?:\/\/[^\/]+)/i);
    var origin = originMatch ? originMatch[1] : "https://putarin.xyz";

    var m3u8Match = html.match(/["'](https?:\/\/[^"'\s]+\.m3u8[^"'\s]*)["']/i) ||
                    html.match(/file\s*:\s*["'](https?:\/\/[^"']+)["']/i) ||
                    html.match(/source\s*:\s*["'](https?:\/\/[^"']+)["']/i);
    if (m3u8Match) {
        return JSON.stringify({
            url: m3u8Match[1].replace(/\\\//g, "/"),
            isEmbed: false,
            mimeType: "application/x-mpegURL",
            headers: {
                "Referer": refererUrl,
                "Origin": origin
            },
            subtitles: []
        });
    }

    var mp4Match = html.match(/["'](https?:\/\/[^"'\s]+\.mp4[^"'\s]*)["']/i);
    if (mp4Match) {
        return JSON.stringify({
            url: mp4Match[1].replace(/\\\//g, "/"),
            isEmbed: false,
            mimeType: "video/mp4",
            headers: {
                "Referer": refererUrl,
                "Origin": origin
            },
            subtitles: []
        });
    }

    return JSON.stringify({
        url: refererUrl,
        isEmbed: false,
        headers: {
            "Referer": BASE_URL + "/"
        },
        subtitles: []
    });
}

function parseCategoriesResponse(html) {
    try {
        var list = [];
        var seen = {};
        var regex = /href="(?:https?:\/\/[^\/]+)?\/genres\/([^\/"]+)\/?"[^>]*>([^<]+)</gi;
        var match;
        while ((match = regex.exec(html)) !== null) {
            var slug = "genres/" + match[1];
            if (!seen[slug]) {
                seen[slug] = true;
                list.push({
                    name: decodeHtmlEntities(match[2]),
                    slug: slug
                });
            }
        }
        return JSON.stringify(list);
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
