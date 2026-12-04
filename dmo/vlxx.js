// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

var BASE_URL = "https://vlxx.net";

function getManifest() {
    return JSON.stringify({
        id: "vlxx",
        name: "VLXX",
        version: "1.0.1",
        baseUrl: BASE_URL,
        iconUrl: "https://raw.githubusercontent.com/mangyeu/TV/refs/heads/main/dmo/vlxx.ico",
        isEnabled: true,
        isAdult: true,
        type: "MOVIE",
        playerType: "embedtoexoplay",
        layoutType: "HORIZONTAL"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "jav", title: "Phim JAV", type: "Horizontal", path: "category" },
        { slug: "phim-sex-hay", title: "Phim Sex Hay", type: "Horizontal", path: "category" },
        { slug: "vietsub", title: "Phim Sex Vietsub", type: "Horizontal", path: "category" },
        { slug: "khong-che", title: "Không Che", type: "Horizontal", path: "category" },
        { slug: "home", title: "Phim Sex Mới", type: "Grid", path: "" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "JAV", slug: "jav" },
        { name: "Phim Sex Hay", slug: "phim-sex-hay" },
        { name: "Vietsub", slug: "vietsub" },
        { name: "Không Che", slug: "khong-che" },
        { name: "Sex Học Sinh", slug: "hoc-sinh" },
        { name: "Vụng Trộm", slug: "vung-trom" },
        { name: "Phim Cấp 3", slug: "cap-3" },
        { name: "Mỹ - Châu Âu", slug: "chau-au" },
        { name: "XVIDEOS", slug: "xvideos" },
        { name: "XNXX", slug: "xnxx" },
        { name: "XXX", slug: "xxx" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({});
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;

    if (!slug || slug === "home") {
        return page > 1 ? BASE_URL + "/new/" + page + "/" : BASE_URL + "/";
    }
    return page > 1
        ? BASE_URL + "/" + slug + "/" + page + "/"
        : BASE_URL + "/" + slug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var safeKeyword = encodeURIComponent((keyword || "").trim().replace(/\s+/g, "-"));
    if (!safeKeyword) return "";
    return page > 1
        ? BASE_URL + "/search/" + safeKeyword + "/" + page + "/"
        : BASE_URL + "/search/" + safeKeyword + "/";
}

function getUrlDetail(slugOrUrl) {
    if (!slugOrUrl) return "";
    if (slugOrUrl.indexOf("http") === 0) return slugOrUrl;
    var normalized = slugOrUrl.charAt(0) === "/" ? slugOrUrl : "/" + slugOrUrl;
    return BASE_URL + normalized;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS (LIST, SEARCH, DETAIL)
// =============================================================================

function stripTags(str) {
    return (str || "").replace(/<[^>]+>/g, "").trim();
}

function parseListResponse(html) {
    var items = [];
    var blocks = (html || "").split('class="video-item"');

    for (var i = 1; i < blocks.length; i++) {
        var block = blocks[i];

        var linkMatch = block.match(/href=["']([^"']+)["']/i);
        var link = linkMatch ? linkMatch[1] : "";

        var titleMatch = block.match(/title=["']([^"']+)["']/i);
        var title = titleMatch ? stripTags(titleMatch[1]) : "";

        var thumbMatch = block.match(/data-original=["']([^"']+)["']/i)
            || block.match(/<img[^>]*src=["']([^"']+)["']/i);
        var thumb = thumbMatch ? thumbMatch[1] : "";
        if (thumb && thumb.indexOf("data:image") === 0) thumb = "";

        if (link && title) {
            items.push({
                id: link,
                title: title,
                posterUrl: thumb,
                backdropUrl: thumb,
                year: 0
            });
        }
    }

    var currentPage = 1;
    var totalPages = 1;

    var cpMatch = (html || "").match(/<a[^>]*class=["'][^"']*active[^"']*["'][^>]*data-page=["'](\d+)["']/i);
    if (cpMatch) {
        currentPage = parseInt(cpMatch[1], 10);
    }

    var lpRegex = /<a[^>]*data-page=["'](\d+)["'][^>]*>[0-9]+<\/a>/gi;
    var lpMatch;
    while ((lpMatch = lpRegex.exec(html || "")) !== null) {
        var pageNum = parseInt(lpMatch[1], 10);
        if (pageNum > totalPages) totalPages = pageNum;
    }
    if (currentPage > totalPages) totalPages = currentPage;

    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var src = html || "";
        var titleMatch = src.match(/<h1[^>]*page-title[^>]*>([\s\S]*?)<\/h1>/i)
            || src.match(/<h2[^>]*page-title[^>]*>([\s\S]*?)<\/h2>/i)
            || src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = titleMatch ? stripTags(titleMatch[1]) : "";

        var descMatch = src.match(/<div[^>]*class=["']video-description["'][^>]*>([\s\S]*?)<\/div>/i);
        var description = descMatch ? stripTags(descMatch[1]) : "";

        var codeMatch = src.match(/<span[^>]*class=["']video-code["'][^>]*>([\s\S]*?)<\/span>/i);
        var code = codeMatch ? stripTags(codeMatch[1]) : "";
        if (code && title) {
            title = "(" + code + ") " + title;
        }

        var ogImg = src.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var posterUrl = ogImg ? ogImg[1] : "";

        var castsArr = [];
        var castRegex = /<div[^>]*class=["']actress-tag["'][^>]*><a[^>]*>([\s\S]*?)<\/a>/gi;
        var castMatch;
        while ((castMatch = castRegex.exec(src)) !== null) {
            castsArr.push(stripTags(castMatch[1]));
        }

        var categoriesArr = [];
        var catSectionMatch = src.match(/<div[^>]*class=["']category-tag["'][^>]*>([\s\S]*?)<\/div>/i);
        if (catSectionMatch) {
            var catRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
            var cmMatch;
            while ((cmMatch = catRegex.exec(catSectionMatch[1])) !== null) {
                categoriesArr.push(stripTags(cmMatch[1]));
            }
        }

        var canonicalMatch = src.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
            || src.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i);
        var pageUrl = canonicalMatch ? canonicalMatch[1] : "";

        // Tìm server buttons: onclick="server(1,3105)" / server(2,3105)
        var serverRegex = /onclick=["']server\((\d+),\s*(\d+)\)["']/gi;
        var srvMatch;
        var foundServers = {};
        while ((srvMatch = serverRegex.exec(src)) !== null) {
            var serverId = srvMatch[1];
            if (!foundServers[serverId]) {
                foundServers[serverId] = {
                    name: "Server #" + serverId,
                    episodes: [{
                        id: pageUrl + "#s" + serverId,
                        name: "Full",
                        slug: "full-s" + serverId
                    }]
                };
            }
        }

        // Ưu tiên Server #2 -> Server #1 -> các server khác
        var servers = [];
        var priorityOrder = ["2", "1"];
        for (var p = 0; p < priorityOrder.length; p++) {
            var pid = priorityOrder[p];
            if (foundServers[pid]) {
                servers.push(foundServers[pid]);
                delete foundServers[pid];
            }
        }
        for (var remKey in foundServers) {
            if (foundServers.hasOwnProperty(remKey)) {
                servers.push(foundServers[remKey]);
            }
        }

        // Fallback khi không thấy button server
        if (servers.length === 0 && pageUrl) {
            servers.push({
                name: "Server #2",
                episodes: [{ id: pageUrl + "#s2", name: "Full", slug: "full-s2" }]
            });
            servers.push({
                name: "Server #1",
                episodes: [{ id: pageUrl + "#s1", name: "Full", slug: "full-s1" }]
            });
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            year: 0,
            rating: 0,
            casts: castsArr.join(", "),
            director: "",
            country: "",
            category: categoriesArr.join(", "),
            status: code || "Full"
        });
    } catch (e) {
        return "null";
    }
}

// =============================================================================
// STREAM RESOLUTION (Step 1: detail HTML -> AJAX POST config)
// =============================================================================

function parseDetailResponse(html, fetchedUrl) {
    try {
        var src = html || "";
        var dataIdMatch = src.match(/data-id=["'](\d+)["']/i);
        var videoId = dataIdMatch ? dataIdMatch[1] : "";

        if (!videoId && fetchedUrl) {
            var urlIdMatch = fetchedUrl.match(/\/(\d+)\/?(?:#|$)/);
            if (urlIdMatch) videoId = urlIdMatch[1];
        }

        if (!videoId) {
            return JSON.stringify({ url: "", isEmbed: false, headers: {} });
        }

        var serverId = "2";
        if (fetchedUrl) {
            var fragMatch = fetchedUrl.match(/#s(\d+)/);
            if (fragMatch) {
                serverId = fragMatch[1];
            } else if (src.indexOf("server(2,") === -1 && src.indexOf("server(1,") !== -1) {
                serverId = "1";
            }
        }

        var deviceMatch = src.match(/deviceType\s*=\s*['"](\w+)['"]/i);
        var deviceType = deviceMatch ? deviceMatch[1] : "mobile";
        var vlxxServer = deviceType === "desktop" ? "1" : "2";

        return JSON.stringify({
            url: BASE_URL + "/ajax.php",
            isEmbed: true,
            postBody: "vlxx_server=" + vlxxServer + "&id=" + videoId + "&server=" + serverId,
            headers: {
                origin: BASE_URL,
                Referer: BASE_URL + "/"
            }
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

// =============================================================================
// STREAM RESOLUTION (Step 2 & 3: AJAX JSON -> iframe embed -> .vl stream)
// =============================================================================

function parseEmbedResponse(html, url) {
    try {
        var body = html || "";

        // Depth 1: AJAX JSON {"player":"<iframe src=\"...\">"} -> trả về iframe URL (isEmbed: true)
        if (body.indexOf('"player"') !== -1) {
            try {
                var jsonObj = JSON.parse(body);
                if (jsonObj && jsonObj.player) {
                    var srcMatch = jsonObj.player.match(/src=["']([^"']+)["']/i);
                    if (srcMatch) {
                        return JSON.stringify({
                            url: srcMatch[1],
                            isEmbed: true,
                            headers: {
                                origin: BASE_URL,
                                Referer: BASE_URL + "/"
                            }
                        });
                    }
                }
            } catch (parseErr) {
                var cleaned = body.replace(/\\\//g, "/");
                var iframeMatch = cleaned.match(/src=(?:\\\\)?["'](https?:\/\/[^"'\\]+)(?:\\\\)?["']/i);
                if (iframeMatch) {
                    return JSON.stringify({
                        url: iframeMatch[1],
                        isEmbed: true,
                        headers: {
                            origin: BASE_URL,
                            Referer: BASE_URL + "/"
                        }
                    });
                }
            }
        }

        // Depth 2: Embed page HTML -> trích nguồn .vl cho ExoPlayer (isEmbed: false)
        var fileMatch = body.match(/"file"\s*:\s*"(https?[^"]+\.vl[^"]*)"/i);
        if (fileMatch) {
            return JSON.stringify({
                url: fileMatch[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: {
                    origin: "https://play.vlstream.net",
                    Referer: "https://play.vlstream.net/"
                }
            });
        }

        var sourcesMatch = body.match(/sources\s*:\s*(\[[^\]]+\])/i);
        if (sourcesMatch) {
            try {
                var sources = JSON.parse(sourcesMatch[1]);
                if (sources && sources.length > 0 && sources[0].file) {
                    return JSON.stringify({
                        url: sources[0].file,
                        isEmbed: false,
                        mimeType: sources[0].type === "hls" ? "application/x-mpegURL" : "",
                        headers: {
                            origin: "https://play.vlstream.net",
                            Referer: "https://play.vlstream.net/"
                        }
                    });
                }
            } catch (e) {
                var regexFile = sourcesMatch[1].match(/"file"\s*:\s*"([^"]+)"/i);
                if (regexFile) {
                    return JSON.stringify({
                        url: regexFile[1],
                        isEmbed: false,
                        mimeType: "application/x-mpegURL",
                        headers: {
                            origin: "https://play.vlstream.net",
                            Referer: "https://play.vlstream.net/"
                        }
                    });
                }
            }
        }

        var vlMatch = body.match(/(https?:\/\/[^\s"'\\]+\.vl[^\s"'\\]*)/i);
        if (vlMatch) {
            return JSON.stringify({
                url: vlMatch[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: {
                    origin: "https://play.vlstream.net",
                    Referer: "https://play.vlstream.net/"
                }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}
