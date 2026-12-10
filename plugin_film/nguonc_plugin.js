// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

var DEFAULT_USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.4370.61";

function getManifest() {
    return JSON.stringify({
        "id": "nguonc",
        "name": "Phim NguonC",
        "version": "1.0.5",
        "baseUrl": "https://phim.nguonc.com",
        "iconUrl": "",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "playerType": "embedtoexoplay"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "phim-le", title: "Phim Lẻ", type: "Horizontal", path: "danh-sach" },
        { slug: "phim-bo", title: "Phim Bộ", type: "Horizontal", path: "danh-sach" },
        { slug: "tv-shows", title: "TV Shows", type: "Horizontal", path: "danh-sach" },
        { slug: "hoat-hinh", title: "Hoạt Hình", type: "Horizontal", path: "the-loai" },
        { slug: "phim-moi-cap-nhat", title: "Phim Mới Cập Nhật", type: "Grid", path: "phim-moi-cap-nhat" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Phim lẻ", slug: "phim-le" },
        { name: "Phim bộ", slug: "phim-bo" },
        { name: "TV Shows", slug: "tv-shows" },
        { name: "Hoạt hình", slug: "hoat-hinh" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Mới cập nhật", value: "updated" },
            { name: "Mới nhất", value: "new" },
            { name: "Lượt xem", value: "view" }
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

        if (slug === "phim-moi-cap-nhat" && !filters.category && !filters.country && !filters.year) {
            return "https://phim.nguonc.com/api/films/phim-moi-cap-nhat?page=" + page + "&sort=" + encodeURIComponent(sort);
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

        var listSlugs = ["phim-le", "phim-bo", "phim-dang-chieu", "tv-shows", "subteam", "phim-hoat-hinh"];
        if (listSlugs.indexOf(slug) >= 0) {
            return "https://phim.nguonc.com/api/films/danh-sach/" + encodeURIComponent(slug) + "?page=" + page + "&sort=" + encodeURIComponent(sort);
        }

        var countrySlugs = [
            "au-my", "anh", "trung-quoc", "indonesia", "viet-nam", "phap", "hong-kong",
            "han-quoc", "nhat-ban", "thai-lan", "dai-loan", "nga", "ha-lan",
            "philippines", "an-do", "quoc-gia-khac"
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
// HELPER FUNCTIONS
// =============================================================================

function getImageUrl(path) {
    if (!path) return "";
    if (path.indexOf("http") === 0) return path;
    if (path.indexOf("//") === 0) return "https:" + path;
    var cleanPath = path.replace(/^\/+/, "");
    return "https://phim.nguonc.com/" + cleanPath;
}

function stripHtmlTags(text) {
    if (!text) return "";
    return text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function buildStreamHeaders(sourceUrl) {
    var headers = {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": "https://embed.streamc.xyz/"
    };
    if (sourceUrl && sourceUrl.indexOf("http") === 0) {
        headers["Referer"] = sourceUrl;
        var originMatch = sourceUrl.match(/^(https?:\/\/[^/]+)/i);
        if (originMatch && originMatch[1]) {
            headers["Origin"] = originMatch[1];
        }
    }
    return headers;
}

function extractDirectStreamUrl(text) {
    if (!text) return "";

    // 1. Tìm trong JSON nếu phản hồi là JSON
    try {
        var json = JSON.parse(text);
        var found = "";
        var walk = function (node) {
            if (found || !node) return;
            if (typeof node === "string") {
                if (/https?:\/\/[^\s"'<>]+(?:\.(?:m3u8|mp4)|\/playlist\.m3u8|\/master\.m3u8)[^\s"'<>]*/i.test(node)) {
                    found = node;
                }
                return;
            }
            if (Array.isArray(node)) {
                for (var i = 0; i < node.length; i++) {
                    walk(node[i]);
                    if (found) return;
                }
                return;
            }
            if (typeof node === "object") {
                var priorityKeys = ["file", "url", "link", "src", "source", "stream", "hls", "m3u8", "play_url", "video_url"];
                for (var k = 0; k < priorityKeys.length; k++) {
                    var prop = priorityKeys[k];
                    if (typeof node[prop] === "string" && node[prop].indexOf("http") === 0) {
                        found = node[prop];
                        return;
                    }
                }
                for (var key in node) {
                    if (!Object.prototype.hasOwnProperty.call(node, key)) continue;
                    walk(node[key]);
                    if (found) return;
                }
            }
        };
        walk(json);
        if (found) return found;
    } catch (e) {}

    // 2. Tìm trong HTML / JS / text
    var attrMatch = text.match(/(?:file|source|src|hls|play_url|video_url)\s*[:=]\s*["']([^"']+)["']/i);
    if (attrMatch && attrMatch[1] && attrMatch[1].indexOf("http") === 0) {
        return attrMatch[1];
    }

    var directMatch = text.match(/(https?:\/\/[^\s"'<>]+(?:\.(?:m3u8|mp4)|\/playlist\.m3u8|\/master\.m3u8)[^\s"'<>]*)/i);
    if (directMatch && directMatch[1]) {
        return directMatch[1];
    }

    return "";
}

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html) {
    try {
        var response = JSON.parse(html);
        var data = response && response.data ? response.data : {};
        var items = [];

        if (Array.isArray(response.items)) {
            items = response.items;
        } else if (Array.isArray(data)) {
            items = data;
        } else if (data && Array.isArray(data.items)) {
            items = data.items;
        }

        var paginate = response.paginate || response.pagination || (data && data.params && data.params.pagination) || {};

        var movies = items.map(function (item) {
            if (!item) return null;
            return {
                id: item.slug || "",
                title: item.name || "",
                originalName: item.original_name || "",
                posterUrl: getImageUrl(item.thumb_url),
                backdropUrl: getImageUrl(item.poster_url),
                description: stripHtmlTags(item.description || ""),
                year: parseInt(item.year, 10) || 0,
                quality: item.quality || "",
                episode_current: item.current_episode || item.episode_current || "",
                lang: item.language || item.lang || ""
            };
        }).filter(Boolean);

        var currentPage = parseInt(paginate.current_page || paginate.currentPage, 10) || 1;
        var totalItems = parseInt(paginate.total_items || paginate.totalItems, 10) || 0;
        var itemsPerPage = parseInt(paginate.items_per_page || paginate.itemsPerPage || paginate.totalItemsPerPage, 10) || (movies.length > 0 ? movies.length : 10);

        var totalPages = parseInt(paginate.total_page || paginate.totalPages, 10) || 0;
        if (totalPages === 0 && totalItems > 0 && itemsPerPage > 0) {
            totalPages = Math.ceil(totalItems / itemsPerPage);
        }
        if (totalPages < 1) totalPages = 1;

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
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1, totalItems: 0, itemsPerPage: 10 }
        });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var response = JSON.parse(html);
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
                        var link = ep.embed || ep.link_embed || ep.m3u8 || ep.link_m3u8 || "";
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
                    if (
                        group &&
                        group.group &&
                        group.group.name === groupName &&
                        Array.isArray(group.list) &&
                        group.list.length > 0
                    ) {
                        return group.list
                            .map(function (item) { return item && item.name ? item.name : ""; })
                            .filter(Boolean)
                            .join(", ");
                    }
                }
            }
            return "";
        };

        var extractedYear = extractGroup(movie.category, "Năm");

        return JSON.stringify({
            id: movie.slug || "",
            title: movie.name || "",
            originalName: movie.original_name || "",
            posterUrl: getImageUrl(movie.thumb_url),
            backdropUrl: getImageUrl(movie.poster_url),
            description: stripHtmlTags(movie.description || movie.content || ""),
            year: parseInt(movie.year || extractedYear, 10) || 0,
            rating: 0,
            quality: movie.quality || "",
            duration: movie.time || "",
            servers: servers,
            episode_current: movie.current_episode || movie.episode_current || "",
            lang: movie.language || movie.lang || "",
            casts: movie.casts || movie.actor || "",
            director: movie.director || "",
            category: extractGroup(movie.category, "Thể loại"),
            country: extractGroup(movie.category, "Quốc gia"),
            status: movie.status || ""
        });
    } catch (error) {
        return "{}";
    }
}

function parseDetailResponse(html) {
    try {
        if (!html) return "{}";

        var headers = buildStreamHeaders("https://embed.streamc.xyz/");
        var directUrl = extractDirectStreamUrl(html);
        if (directUrl) {
            var isHls = /\.m3u8/i.test(directUrl);
            return JSON.stringify({
                url: directUrl,
                mimeType: isHls ? "application/x-mpegURL" : "",
                headers: headers
            });
        }

        var iframeMatch = html.match(/<iframe[^>]*src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            var nextUrl = iframeMatch[1];
            if (nextUrl.indexOf("//") === 0) nextUrl = "https:" + nextUrl;
            return JSON.stringify({
                url: nextUrl,
                isEmbed: true,
                headers: headers
            });
        }

        return "{}";
    } catch (error) {
        return "{}";
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        if (!html) {
            return JSON.stringify({ url: "", isEmbed: false });
        }

        var headers = buildStreamHeaders(sourceUrl);
        var directUrl = extractDirectStreamUrl(html);
        if (directUrl) {
            var isHls = /\.m3u8/i.test(directUrl);
            return JSON.stringify({
                url: directUrl,
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "",
                headers: headers
            });
        }

        var iframeMatch = html.match(/<iframe[^>]*src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            var nextUrl = iframeMatch[1];
            if (nextUrl.indexOf("//") === 0) nextUrl = "https:" + nextUrl;
            return JSON.stringify({
                url: nextUrl,
                isEmbed: true,
                headers: headers
            });
        }

        return JSON.stringify({ url: "", isEmbed: false });
    } catch (error) {
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    var genres = [
        { name: "Hành Động", slug: "hanh-dong", value: "hanh-dong" },
        { name: "Phiêu Lưu", slug: "phieu-luu", value: "phieu-luu" },
        { name: "Hoạt Hình", slug: "hoat-hinh", value: "hoat-hinh" },
        { name: "Hài", slug: "phim-hai", value: "phim-hai" },
        { name: "Hình Sự", slug: "hinh-su", value: "hinh-su" },
        { name: "Tài Liệu", slug: "tai-lieu", value: "tai-lieu" },
        { name: "Chính Kịch", slug: "chinh-kich", value: "chinh-kich" },
        { name: "Gia Đình", slug: "gia-dinh", value: "gia-dinh" },
        { name: "Giả Tưởng", slug: "gia-tuong", value: "gia-tuong" },
        { name: "Lịch Sử", slug: "lich-su", value: "lich-su" },
        { name: "Kinh Dị", slug: "kinh-di", value: "kinh-di" },
        { name: "Nhạc", slug: "phim-nhac", value: "phim-nhac" },
        { name: "Bí Ẩn", slug: "bi-an", value: "bi-an" },
        { name: "Lãng Mạn", slug: "lang-man", value: "lang-man" },
        { name: "Khoa Học Viễn Tưởng", slug: "khoa-hoc-vien-tuong", value: "khoa-hoc-vien-tuong" },
        { name: "Gây Cấn", slug: "gay-can", value: "gay-can" },
        { name: "Chiến Tranh", slug: "chien-tranh", value: "chien-tranh" },
        { name: "Tâm Lý", slug: "tam-ly", value: "tam-ly" },
        { name: "Tình Cảm", slug: "tinh-cam", value: "tinh-cam" },
        { name: "Cổ Trang", slug: "co-trang", value: "co-trang" },
        { name: "Miền Tây", slug: "mien-tay", value: "mien-tay" },
        { name: "Phim 18+", slug: "phim-18", value: "phim-18" }
    ];
    return JSON.stringify(genres);
}

function parseCountriesResponse(apiResponseJson) {
    var countries = [
        { name: "Âu Mỹ", slug: "au-my", value: "au-my" },
        { name: "Anh", slug: "anh", value: "anh" },
        { name: "Trung Quốc", slug: "trung-quoc", value: "trung-quoc" },
        { name: "Indonesia", slug: "indonesia", value: "indonesia" },
        { name: "Việt Nam", slug: "viet-nam", value: "viet-nam" },
        { name: "Pháp", slug: "phap", value: "phap" },
        { name: "Hồng Kông", slug: "hong-kong", value: "hong-kong" },
        { name: "Hàn Quốc", slug: "han-quoc", value: "han-quoc" },
        { name: "Nhật Bản", slug: "nhat-ban", value: "nhat-ban" },
        { name: "Thái Lan", slug: "thai-lan", value: "thai-lan" },
        { name: "Đài Loan", slug: "dai-loan", value: "dai-loan" },
        { name: "Nga", slug: "nga", value: "nga" },
        { name: "Hà Lan", slug: "ha-lan", value: "ha-lan" },
        { name: "Philippines", slug: "philippines", value: "philippines" },
        { name: "Ấn Độ", slug: "an-do", value: "an-do" },
        { name: "Quốc gia khác", slug: "quoc-gia-khac", value: "quoc-gia-khac" }
    ];
    return JSON.stringify(countries);
}

function parseYearsResponse(apiResponseJson) {
    var years = [];
    for (var i = 2026; i >= 2004; i--) {
        var y = i.toString();
        years.push({ name: y, slug: y, value: y });
    }
    return JSON.stringify(years);
}
