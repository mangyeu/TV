// =============================================================================
// CẤU HÌNH & XỬ LÝ PHÁT VIDEO THEO HƯỚNG EMBED (VAAPP PLUGIN)
// =============================================================================

var EMBED_BASE_URL = "https://phim.nguonc.com";

function getManifestEmbedConfig() {
    return {
        "id": "nguonc_phim",
        "name": "Phim Nguonc",
        "version": "1.3.0",
        "baseUrl": EMBED_BASE_URL,
        "iconUrl": EMBED_BASE_URL + "/favicon.ico",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embed" // "embed" hoặc "auto"
    };
}

function sanitizeEmbedUrl(rawUrl) {
    if (!rawUrl) return "";
    var clean = String(rawUrl)
        .replace(/\\u0026/gi, "&")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&")
        .trim();
    if (!clean) return "";
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean.indexOf("//") === 0) return "https:" + clean;
    if (clean.charAt(0) === "/") return EMBED_BASE_URL + clean;
    return EMBED_BASE_URL + "/" + clean;
}

function getOriginHeader(targetUrl) {
    var match = String(targetUrl || "").match(/^(https?:\/\/[^/]+)/i);
    return match ? match[1] : EMBED_BASE_URL;
}

function extractEmbedCandidate(text) {
    if (!text) return "";
    var normalized = String(text)
        .replace(/\\u0026/gi, "&")
        .replace(/\\\//g, "/")
        .replace(/&amp;/g, "&");

    // 1. Khớp trực tiếp URL embed.php?hash=... hoặc đường dẫn embed/player
    var directEmbed = normalized.match(
        /(https?:\/\/[^"'\s<>]+(?:\/embed(?:\.php)?\?[^"'\s<>]+|\/(?:embed|player)\/[^"'\s<>]+))/i
    );
    if (directEmbed && directEmbed[1]) {
        return sanitizeEmbedUrl(directEmbed[1]);
    }

    // 2. Khớp thuộc tính iframe hoặc biến embed/iframe_url trong HTML/JSON
    var attrMatch =
        normalized.match(/<iframe\b[^>]*\b(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i) ||
        normalized.match(/["']?(?:embed_url|iframe_url|player_url|embed)["']?\s*[:=]\s*["']([^"']+)["']/i);

    return attrMatch && attrMatch[1] ? sanitizeEmbedUrl(attrMatch[1]) : "";
}

/**
 * Gán episode.id = URL embed từ JSON chi tiết phim để app mở theo luồng nhúng.
 */
function mapEpisodesToEmbed(movieObj) {
    var rawServers = movieObj && Array.isArray(movieObj.episodes) ? movieObj.episodes : [];
    var servers = [];

    for (var i = 0; i < rawServers.length; i++) {
        var srv = rawServers[i] || {};
        var items = Array.isArray(srv.items) ? srv.items : [];
        var episodes = [];

        for (var j = 0; j < items.length; j++) {
            var ep = items[j] || {};
            var embedUrl = sanitizeEmbedUrl(ep.embed);
            if (!embedUrl) continue;

            episodes.push({
                id: embedUrl,
                name: ep.name ? ("Tập " + ep.name) : ("Tập " + (j + 1)),
                slug: ep.slug || ("tap-" + (j + 1))
            });
        }

        if (episodes.length > 0) {
            servers.push({
                name: srv.server_name || ("Server " + (i + 1)),
                episodes: episodes
            });
        }
    }

    return servers;
}

/**
 * Xử lý đầu vào từ tập phim đã chọn.
 * Nếu nhận sẵn URL embed, trả về luôn để player nhúng mở;
 * nếu nhận HTML/JSON chứa iframe/embed, đặt isEmbed: true để app fetch tiếp.
 */
function parseDetailResponse(raw) {
    try {
        var text = String(raw || "").trim();
        if (!text) {
            return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
        }

        // Trường hợp app truyền thẳng URL embed (ví dụ https://embed17.streamc.xyz/embed.php?hash=...)
        if (/^https?:\/\//i.test(text) && text.indexOf("<") !== 0 && text.indexOf("{") !== 0) {
            var cleanUrl = sanitizeEmbedUrl(text);
            return JSON.stringify({
                url: cleanUrl,
                isEmbed: false,
                headers: {
                    "Referer": EMBED_BASE_URL + "/",
                    "Origin": EMBED_BASE_URL
                },
                subtitles: []
            });
        }

        // Trường hợp HTML hoặc JSON chứa link embed / iframe
        var nextEmbed = extractEmbedCandidate(text);
        if (nextEmbed) {
            return JSON.stringify({
                url: nextEmbed,
                isEmbed: true,
                headers: {
                    "Referer": EMBED_BASE_URL + "/",
                    "Origin": EMBED_BASE_URL
                },
                subtitles: []
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}

/**
 * Xử lý các bước nhúng kế tiếp (tối đa 3 lần theo chuẩn template).
 */
function parseEmbedResponse(html, sourceUrl) {
    try {
        var currentUrl = sanitizeEmbedUrl(sourceUrl || "");
        var referer = currentUrl || (EMBED_BASE_URL + "/");
        var text = String(html || "").trim();

        // Nếu bên trong trang nhúng còn một iframe/URL nhúng con khác
        var childEmbed = extractEmbedCandidate(text);
        if (childEmbed && childEmbed !== currentUrl) {
            return JSON.stringify({
                url: childEmbed,
                isEmbed: true,
                headers: {
                    "Referer": referer,
                    "Origin": getOriginHeader(referer)
                },
                subtitles: []
            });
        }

        // Dừng lặp và dùng chính trang nhúng hiện tại để hiển thị trong player nhúng
        if (currentUrl) {
            return JSON.stringify({
                url: currentUrl,
                isEmbed: false,
                headers: {
                    "Referer": EMBED_BASE_URL + "/",
                    "Origin": EMBED_BASE_URL
                },
                subtitles: []
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, subtitles: [] });
    }
}
