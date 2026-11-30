// =============================================================================
// AVThai Plugin - VAAPP
// Nguồn: https://www.avthai.us.com/
// Tương thích cấu trúc hàm của VAAPP Plugin Template
// =============================================================================

var BASE_URL = "https://www.avthai.us.com";
var API_URL = BASE_URL + "/wp-json/wp/v2";
var DEFAULT_HEADERS = { "Referer": BASE_URL + "/" };

function getManifest() {
    return JSON.stringify({
        id: "avthai_jav",
        name: "AVThai",
        version: "1.0.0",
        baseUrl: BASE_URL,
        iconUrl: BASE_URL + "/favicon.ico",
        isEnabled: true,
        isAdult: true,
        type: "MOVIE",
        layoutType: "VERTICAL",
        playerType: "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "latest", title: "Mới cập nhật", type: "Horizontal", path: "/" },
        { slug: "popular", title: "Phim nổi bật", type: "Horizontal", path: "/" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Mới cập nhật", slug: "latest" },
        { name: "Danh mục", slug: "categories" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// -----------------------------------------------------------------------------
// URL builders
// -----------------------------------------------------------------------------

function _pageFrom(filtersJson) {
    try {
        var f = JSON.parse(filtersJson || "{}");
        return Math.max(1, parseInt(f.page, 10) || 1);
    } catch (e) { return 1; }
}

function _encode(s) {
    return encodeURIComponent(String(s || ""));
}

function getUrlList(slug, filtersJson) {
    var page = _pageFrom(filtersJson);
    slug = String(slug || "latest").replace(/^\/+|\/+$/g, "");

    if (slug === "categories") return API_URL + "/categories?per_page=100&hide_empty=true";
    if (slug === "popular") {
        // Trang chủ thường chứa các khối bài viết được sắp xếp theo theme.
        return BASE_URL + "/page/" + page + "/";
    }
    if (slug === "latest" || slug === "") {
        return page === 1 ? BASE_URL + "/" : BASE_URL + "/page/" + page + "/";
    }
    if (slug.indexOf("http://") === 0 || slug.indexOf("https://") === 0) return slug;
    if (slug.indexOf("category/") === 0) {
        var cat = slug.substring("category/".length);
        return BASE_URL + "/category/" + cat + "/page/" + page + "/";
    }
    return BASE_URL + "/category/" + slug + "/page/" + page + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var page = _pageFrom(filtersJson);
    return BASE_URL + "/?s=" + _encode(keyword) + "&paged=" + page;
}

function getUrlDetail(slug) {
    slug = String(slug || "");
    if (/^https?:\/\//i.test(slug)) return slug;
    slug = slug.replace(/^\/+/, "");
    if (slug.indexOf("phim/") === 0) return BASE_URL + "/" + slug;
    return BASE_URL + "/" + slug.replace(/\/+$/, "") + "/";
}

function getUrlCategories() { return API_URL + "/categories?per_page=100&hide_empty=true"; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// -----------------------------------------------------------------------------
// Shared parsing helpers
// -----------------------------------------------------------------------------

function _decode(s) {
    return String(s || "")
        .replace(/&amp;/g, "&").replace(/&#038;/g, "&")
        .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/&#(\d+);/g, function(_, n) { return String.fromCharCode(parseInt(n, 10)); });
}

function _stripTags(s) {
    return _decode(String(s || "").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();
}

function _attr(tag, name) {
    var re = new RegExp("\\b" + name + "\\s*=\\s*(['\"])([\\s\\S]*?)\\1", "i");
    var m = String(tag || "").match(re);
    return m ? _decode(m[2]).trim() : "";
}

function _absolute(url) {
    url = _decode(String(url || "").trim());
    if (!url || /^data:/i.test(url) || /^javascript:/i.test(url)) return "";
    if (/^\/\//.test(url)) return "https:" + url;
    if (/^https?:\/\//i.test(url)) return url;
    if (url.charAt(0) === "/") return BASE_URL + url;
    return BASE_URL + "/" + url;
}

function _firstMatch(text, patterns) {
    for (var i = 0; i < patterns.length; i++) {
        var m = String(text || "").match(patterns[i]);
        if (m && m[1]) return _decode(m[1]).trim();
    }
    return "";
}

function _jsonTry(text) {
    try { return JSON.parse(text); } catch (e) { return null; }
}

function _wpImage(post) {
    try {
        var media = post && post._embedded && post._embedded["wp:featuredmedia"];
        if (media && media[0]) {
            return media[0].source_url || (media[0].media_details && media[0].media_details.sizes &&
                media[0].media_details.sizes.medium && media[0].media_details.sizes.medium.source_url) || "";
        }
    } catch (e) {}
    return "";
}

function _wpItem(post) {
    var title = "";
    if (post && post.title) title = typeof post.title === "string" ? post.title : post.title.rendered;
    var content = post && post.content ? (post.content.rendered || post.content) : "";
    var excerpt = post && post.excerpt ? (post.excerpt.rendered || post.excerpt) : "";
    var poster = _wpImage(post) || _firstMatch(content, [
        /<img[^>]+(?:src|data-src)=["']([^"']+)["']/i
    ]);
    poster = _absolute(poster);
    return {
        id: post.link || post.slug || String(post.id || ""),
        title: _stripTags(title),
        posterUrl: poster,
        description: _stripTags(excerpt || content),
        url: post.link || "",
        year: "",
        quality: ""
    };
}

function _parseWpList(data) {
    var arr = Array.isArray(data) ? data : (data && (data.items || data.posts || data.results));
    if (!Array.isArray(arr)) return null;
    var items = [];
    for (var i = 0; i < arr.length; i++) {
        var p = _wpItem(arr[i]);
        if (p.title && p.id) items.push(p);
    }
    return items;
}

function _parseHtmlList(html) {
    var items = [];
    var seen = {};
    var anchors = String(html || "").match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];
    for (var i = 0; i < anchors.length; i++) {
        var a = anchors[i];
        var href = _attr(a, "href");
        if (!href || !/avthai\.us\.com/i.test(href) && href.charAt(0) !== "/") continue;
        if (/\/(category|tag|author|page|wp-content|wp-admin)\//i.test(href)) continue;
        var imgTag = (a.match(/<img\b[^>]*>/i) || [])[0] || "";
        var poster = _firstMatch(imgTag, [
            /\bdata-src=["']([^"']+)["']/i,
            /\bdata-lazy-src=["']([^"']+)["']/i,
            /\bdata-original=["']([^"']+)["']/i,
            /\bsrc=["']([^"']+)["']/i
        ]);
        var title = _firstMatch(a, [
            /\btitle=["']([^"']+)["']/i,
            /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i,
            /<img[^>]+\balt=["']([^"']+)["']/i
        ]);
        if (!title) title = _stripTags(a);
        title = _stripTags(title);
        var absolute = _absolute(href);
        if (!title || !absolute || !poster) continue;
        if (seen[absolute]) continue;
        seen[absolute] = true;
        items.push({
            id: absolute,
            title: title,
            posterUrl: _absolute(poster),
            url: absolute,
            description: "",
            quality: ""
        });
    }

    // Fallback: WordPress JSON-LD Article data may be present in page source.
    if (!items.length) {
        var ld = String(html || "").match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
        for (var j = 0; j < ld.length; j++) {
            var raw = ld[j].replace(/^.*?>/s, "").replace(/<\/script>$/i, "");
            var obj = _jsonTry(raw);
            var graph = obj && (obj["@graph"] || [obj]);
            if (!Array.isArray(graph)) graph = [graph];
            for (var k = 0; k < graph.length; k++) {
                var q = graph[k];
                if (q && q.url && q.name && q.image) {
                    var im = typeof q.image === "string" ? q.image : (q.image.url || "");
                    items.push({ id: q.url, title: q.name, posterUrl: _absolute(im), url: q.url, description: q.description || "" });
                }
            }
        }
    }
    return items;
}

// -----------------------------------------------------------------------------
// List / search
// -----------------------------------------------------------------------------

function parseListResponse(html) {
    try {
        var data = _jsonTry(html);
        if (data) {
            // WP REST API may return posts, categories, or a wrapper object.
            var wpItems = _parseWpList(data);
            if (wpItems) return JSON.stringify({
                items: wpItems,
                pagination: { currentPage: 1, totalPages: 1 }
            });
            if (Array.isArray(data) && data.length && data[0] && data[0].id && data[0].name) {
                var cats = data.map(function(c) {
                    return { id: String(c.id), title: c.name, name: c.name, slug: c.slug, posterUrl: "" };
                });
                return JSON.stringify({ items: cats, pagination: { currentPage: 1, totalPages: 1 } });
            }
        }
        var items = _parseHtmlList(html);
        var current = 1;
        var total = 1;
        var m = String(html || "").match(/[?&](?:paged|page)=(\d+)/i);
        if (m) current = parseInt(m[1], 10) || 1;
        var totalMatch = String(html || "").match(/(?:page|paged)[^"'<>]*["']?[^>]*>\s*(\d+)\s*<\/a>/i);
        if (totalMatch) total = Math.max(current, parseInt(totalMatch[1], 10) || 1);
        return JSON.stringify({ items: items, pagination: { currentPage: current, totalPages: total } });
    } catch (e) {
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

// -----------------------------------------------------------------------------
// Detail page
// -----------------------------------------------------------------------------
// WordPress oEmbed XML is metadata + an iframe wrapper, NOT a direct media URL.
// Extract the useful fields explicitly so poster/title are not lost.
function _extractOEmbed(html) {
    var s = String(html || "");
    function tag(name) {
        var re = new RegExp("<" + name + "\\b[^>]*>([\\s\\S]*?)<\\/" + name + ">", "i");
        var m = s.match(re);
        return m ? _stripTags(m[1]) : "";
    }
    var title = tag("title");
    var thumb = tag("thumbnail_url");
    var provider = tag("provider_url");
    var iframe = _firstMatch(s, [
        /<iframe\b[^>]+src=["']([^"']+)["']/i
    ]);
    var article = _firstMatch(s, [
        /<blockquote\b[^>]*>\s*<a\b[^>]+href=["']([^"']+)["']/i,
        /<a\b[^>]+href=["'](https?:\/\/www\.avthai\.us\.com\/[^"']+)["']/i
    ]);
    return {
        title: title,
        posterUrl: _absolute(thumb),
        iframeUrl: _absolute(iframe),
        articleUrl: _absolute(article),
        providerUrl: _absolute(provider)
    };
}


function parseMovieDetail(html) {
    try {
        var oembed = _extractOEmbed(html);
        if (oembed.iframeUrl || oembed.title || oembed.posterUrl) {
            var oembedEpisode = oembed.iframeUrl || oembed.articleUrl;
            return JSON.stringify({
                id: oembed.articleUrl || oembed.iframeUrl,
                title: oembed.title || "AVThai",
                posterUrl: oembed.posterUrl,
                backdropUrl: oembed.posterUrl,
                description: "",
                servers: [{
                    name: "AVThai Embed",
                    episodes: oembedEpisode ? [{ id: oembedEpisode, name: "Xem phim", slug: "full" }] : []
                }],
                quality: "HD", year: "", rating: "", status: "Full",
                duration: "", casts: "", director: "", category: ""
            });
        }

        var data = _jsonTry(html);
        if (data && !Array.isArray(data)) {
            var wp = _wpItem(data);
            var wpContent = data.content ? (data.content.rendered || data.content) : "";
            var wpStream = _extractVideo(wpContent);
            return JSON.stringify({
                id: wp.id, title: wp.title, posterUrl: wp.posterUrl,
                backdropUrl: wp.posterUrl, description: wp.description,
                servers: [{ name: "AVThai", episodes: [{ id: wpStream.url || wp.url, name: "Xem phim", slug: "full" }] }],
                quality: "HD", year: "", rating: "", status: "Full",
                duration: "", casts: "", director: "", category: ""
            });
        }

        var source = String(html || "");
        var title = _firstMatch(source, [
            /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i,
            /<title[^>]*>([\s\S]*?)<\/title>/i,
            /<h1[^>]*>([\s\S]*?)<\/h1>/i
        ]);
        title = _stripTags(title);
        var poster = _firstMatch(source, [
            /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i,
            /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)/i,
            /<img[^>]+class=["'][^"']*(?:poster|featured|wp-post-image)[^"']*["'][^>]+(?:src|data-src)=["']([^"']+)/i
        ]);
        poster = _absolute(poster);

        var description = _firstMatch(source, [
            /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i,
            /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)/i
        ]);
        if (!description) {
            var article = _firstMatch(source, [/<article[^>]*>([\s\S]*?)<\/article>/i]);
            description = _stripTags(article).substring(0, 1200);
        }

        var video = _extractVideo(source);
        var pageUrl = _firstMatch(source, [/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i]);
        if (!pageUrl) pageUrl = BASE_URL + "/";
        var episodeId = video.url || pageUrl;

        return JSON.stringify({
            id: pageUrl, title: title || "AVThai",
            posterUrl: poster, backdropUrl: poster,
            description: _stripTags(description),
            servers: [{ name: video.name || "Server 1", episodes: [{ id: episodeId, name: "Xem phim", slug: "full" }] }],
            quality: "HD", year: "", rating: "", status: "Full",
            duration: "", casts: "", director: "", category: ""
        });
    } catch (e) {
        return JSON.stringify({
            id: "", title: "Không đọc được thông tin phim", posterUrl: "",
            backdropUrl: "", description: "",
            servers: [{ name: "AVThai", episodes: [] }]
        });
    }
}

// -----------------------------------------------------------------------------
// Video extraction: direct MP4/HLS or iframe. Does not bypass DRM/login walls.
// -----------------------------------------------------------------------------

function _extractVideo(html) {
    var s = String(html || "")
        .replace(/&amp;/g, "&")
        .replace(/&#038;/g, "&")
        .replace(/\\u0026/g, "&")
        .replace(/\\\\\\//g, "/");
    var url = _firstMatch(s, [
        /<video\b[^>]*>[\s\S]*?<source\b[^>]*src=["']([^"']+\.(?:m3u8|mp4)(?:\?[^"']*)?)/i,
        /<source\b[^>]+src=["']([^"']+\.(?:m3u8|mp4)(?:\?[^"']*)?)/i,
        /<video\b[^>]+src=["']([^"']+)/i,
        /["'](?:file|src|url|hls|mp4)["']\s*:\s*["'](https?:[^"']+\.(?:m3u8|mp4)(?:\?[^"']*)?)["']/i,
        /(https?:\\?\/\\?\/[^"'\\\s]+\.m3u8(?:\?[^"'\\\s]*)?)/i,
        /(https?:\\?\/\\?\/[^"'\\\s]+\.mp4(?:\?[^"'\\\s]*)?)/i
    ]);
    if (url) {
        url = url.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
        return { url: _decode(url), name: "Direct video", isEmbed: false };
    }

    var iframe = _firstMatch(s, [
        /<iframe\b[^>]+src=["']([^"']+)["']/i,
        /["'](?:embed|iframe|player)["']\s*:\s*["'](https?:[^"']+)["']/i
    ]);
    if (iframe) return { url: _absolute(iframe), name: "Embed player", isEmbed: true };
    return { url: "", name: "Chưa tìm thấy nguồn phát", isEmbed: false };
}

function parseDetailResponse(html) {
    try {
        // For a WordPress oEmbed response this returns the iframe's /post/embed/ URL.
        // VAAPP should fetch it again; parseEmbedResponse then inspects the player page.
        var video = _extractVideo(html);
        if (!video.url) return JSON.stringify({ url: "", isEmbed: false, headers: DEFAULT_HEADERS, subtitles: [] });
        return JSON.stringify({
            url: video.url,
            isEmbed: !!video.isEmbed,
            headers: DEFAULT_HEADERS,
            subtitles: [],
            mimeType: /\.m3u8(?:\?|$)/i.test(video.url) ? "application/x-mpegURL" :
                      (/\.mp4(?:\?|$)/i.test(video.url) ? "video/mp4" : "")
        });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: DEFAULT_HEADERS, subtitles: [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        // The first iframe in a WP oEmbed document is only a wrapper. Continue
        // following nested player iframes until a media URL is found.
        var video = _extractVideo(html);
        if (video.url) {
            // Stop recursive embed handling for actual media files.
            if (/\.(?:m3u8|mp4)(?:\?|$)/i.test(video.url)) {
                return JSON.stringify({
                    url: video.url, isEmbed: false, headers: DEFAULT_HEADERS,
                    mimeType: /\.m3u8(?:\?|$)/i.test(video.url) ? "application/x-mpegURL" : "video/mp4",
                    subtitles: []
                });
            }
            if (video.isEmbed && video.url !== sourceUrl) {
                return JSON.stringify({ url: video.url, isEmbed: true, headers: DEFAULT_HEADERS });
            }
        }
        // Some embed pages expose the media URL in escaped JSON/script data.
        var raw = String(html || "").replace(/\\u0026/g, "&").replace(/\\\//g, "/");
        var m = raw.match(/https?:\/\/[^"'\\\s<>]+?\.(?:m3u8|mp4)(?:\?[^"'\\\s<>]*)?/i);
        if (m) {
            return JSON.stringify({
                url: m[0], isEmbed: false, headers: DEFAULT_HEADERS,
                mimeType: /\.m3u8(?:\?|$)/i.test(m[0]) ? "application/x-mpegURL" : "video/mp4",
                subtitles: []
            });
        }
    } catch (e) {}
    return JSON.stringify({ url: "", isEmbed: false, headers: DEFAULT_HEADERS, subtitles: [] });
}

function parseCategoriesResponse(html) {
    try {
        var data = _jsonTry(html);
        if (Array.isArray(data)) {
            return JSON.stringify(data.map(function(c) {
                return { name: _stripTags(c.name && (c.name.rendered || c.name)), slug: c.slug || String(c.id || "") };
            }));
        }
        var result = [];
        var re = /<a\b[^>]*href=["']([^"']*\/category\/([^"'\/?#]+)\/?[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var m;
        var seen = {};
        while ((m = re.exec(String(html || ""))) !== null) {
            if (!seen[m[2]]) {
                seen[m[2]] = true;
                result.push({ name: _stripTags(m[3]), slug: "category/" + m[2] });
            }
        }
        return JSON.stringify(result);
    } catch (e) { return "[]"; }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
