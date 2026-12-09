// =============================================================================
// VAAPP Plugin: nJAV (https://njavtv.com) — Bản hoàn chỉnh ES5 (Ưu tiên HD/Master)
// =============================================================================

var BASE_URL = "https://njavtv.com";
var DEFAULT_LOCALE = "en";
var DEFAULT_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var DEFAULT_EMBED_REGEX = "['\"](https?:\\/\\/[^\\s'\"]+(?:master|index|playlist|1080p?|720p?)[^\\s'\"]*\\.m3u8[^'\"]*|https?:\\/\\/[^\\s'\"]+\\.(?:m3u8|mp4)[^'\"]*)['\"]";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
  return JSON.stringify({
    "id": "njavtv_com",
    "name": "nJAV",
    "version": "1.0.0",
    "baseUrl": BASE_URL,
    "iconUrl": BASE_URL + "/favicon.ico",
    "isEnabled": true,
    "isAdult": true,
    "type": "VIDEO",
    "layoutType": "HORIZONTAL",
    "playerType": "embedtoexoplay"
  });
}

function getHomeSections() {
  return JSON.stringify([
    { slug: "new-releases", title: "New Releases", type: "Grid", path: "" },
    { slug: "recent-update", title: "Recent Update", type: "Grid", path: "" },
    { slug: "uncensored-leak", title: "Uncensored Leak", type: "Grid", path: "" },
    { slug: "english-subtitle", title: "English Subtitle", type: "Grid", path: "" },
    { slug: "trending", title: "Trending", type: "Grid", path: "" }
  ]);
}

function getPrimaryCategories() {
  return JSON.stringify([
    { name: "New Releases", slug: "new-releases" },
    { name: "Recent Update", slug: "recent-update" },
    { name: "Uncensored Leak", slug: "uncensored-leak" },
    { name: "English Subtitle", slug: "english-subtitle" },
    { name: "VR", slug: "vr" },
    { name: "Amateur", slug: "amateur" },
    { name: "Uncensored", slug: "uncensored" },
    { name: "Asia AV", slug: "asia-av" }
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

function buildLocalePrefix() {
  return DEFAULT_LOCALE ? ("/" + DEFAULT_LOCALE) : "";
}

function getUrlList(slug, filtersJson) {
  var filters = JSON.parse(filtersJson || "{}");
  var page = parseInt(filters.page, 10) || 1;
  var cleanSlug = String(slug || "new-releases")
    .replace(/^https?:\/\/[^\/]+/i, "")
    .replace(/^\/+|\/+$/g, "");

  var sortParam = "";
  if (filters.sort && filters.sort !== "today") {
    sortParam = "sort=" + encodeURIComponent(filters.sort);
  }

  // Hỗ trợ cả dạng query ?page=2 và /page/2/ tùy route thực tế của site
  var basePath = BASE_URL + buildLocalePrefix();
  if (cleanSlug.indexOf("genres") === 0 || cleanSlug.indexOf("actors") === 0 || cleanSlug.indexOf("makers") === 0) {
    basePath += "/" + cleanSlug;
  } else {
    basePath += "/" + cleanSlug;
  }

  var queries = [];
  if (page > 1) {
    queries.push("page=" + page);
  }
  if (sortParam) {
    queries.push(sortParam);
  }

  return queries.length > 0 ? (basePath + "?" + queries.join("&")) : basePath;
}

function getUrlSearch(keyword, filtersJson) {
  var filters = JSON.parse(filtersJson || "{}");
  var page = parseInt(filters.page, 10) || 1;
  var q = encodeURIComponent(keyword || "");
  var url = BASE_URL + buildLocalePrefix() + "/search?keyword=" + q;

  if (page > 1) {
    url += "&page=" + page;
  }
  return url;
}

function getUrlDetail(slug) {
  if (!slug) return BASE_URL + "/";
  if (String(slug).indexOf("http") === 0) {
    return slug;
  }
  var cleanSlug = String(slug)
    .replace(/^https?:\/\/[^\/]+/i, "")
    .replace(/^\/+|\/+$/g, "");

  if (cleanSlug.indexOf(DEFAULT_LOCALE + "/") === 0) {
    return BASE_URL + "/" + cleanSlug;
  }
  if (/^(v|video|watch|view)\//i.test(cleanSlug)) {
    return BASE_URL + buildLocalePrefix() + "/" + cleanSlug;
  }
  return BASE_URL + buildLocalePrefix() + "/" + cleanSlug;
}

function getUrlCategories() {
  return BASE_URL + buildLocalePrefix() + "/genres";
}

function getUrlCountries() {
  return "";
}

function getUrlYears() {
  return "";
}

// =============================================================================
// HÀM HỖ TRỢ PARSE
// =============================================================================

function decodeHtmlEntities(str) {
  if (!str) return "";
  return String(str)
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

function normalizeAssetUrl(rawUrl, baseUrl) {
  if (!rawUrl) return "";
  var cleaned = String(rawUrl)
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&")
    .replace(/&amp;/g, "&")
    .trim();

  if (cleaned.indexOf("//") === 0) {
    return "https:" + cleaned;
  }
  if (cleaned.indexOf("/") === 0) {
    var originMatch = String(baseUrl || BASE_URL).match(/^(https?:\/\/[^\/]+)/i);
    return (originMatch ? originMatch[1] : BASE_URL) + cleaned;
  }
  return cleaned;
}

function extractVideoSlugFromHref(href) {
  if (!href) return "";
  var clean = String(href)
    .replace(/^https?:\/\/[^\/]+/i, "")
    .replace(/^\/(?:en|vi|zh|ja|ko)\//i, "/")
    .replace(/^\/+|\/+$/g, "");

  // Bỏ qua các đường dẫn điều hướng danh mục/tìm kiếm/tài khoản
  if (
    !clean ||
    /^(genres|genre|actors|actress|makers|maker|search|login|register|dm\d+)/i.test(clean)
  ) {
    return "";
  }
  return clean;
}

// =============================================================================
// NHÓM 3: PARSER DANH SÁCH & CHI TIẾT
// =============================================================================

function parseListResponse(html) {
  try {
    var src = String(html || "");
    var items = [];
    var seen = {};

    // Tìm các khối card/item phổ biến (article, div.video-item, div.box, v.v.)
    var blockRegex = /<(?:article|div)[^>]*class="[^"]*(?:video|item|card|box|thumb|movie|col)[^"]*"[^>]*>([\s\S]*?)<\/(?:article|div)>/gi;
    var blockMatch;

    while ((blockMatch = blockRegex.exec(src)) !== null) {
      var blockHtml = blockMatch[1];
      var linkMatch = blockHtml.match(/<a[^>]+href=["']([^"']+)["'][^>]*>/i);
      if (!linkMatch) continue;

      var id = extractVideoSlugFromHref(linkMatch[1]);
      if (!id || seen[id]) continue;
      seen[id] = true;

      var imgMatch = blockHtml.match(/<img[^>]+(?:data-src|data-original|data-lazy|src)=["']([^"']+)["'][^>]*>/i);
      var posterUrl = imgMatch ? normalizeAssetUrl(imgMatch[1], BASE_URL) : "";

      var titleMatch =
        blockHtml.match(/class="[^"]*(?:title|name|video-title|caption)[^"]*"[^>]*>\s*(?:<a[^>]*>)?([\s\S]*?)(?:<\/a>)?<\/(?:div|p|h\d|span|a)>/i) ||
        linkMatch[0].match(/\btitle=["']([^"']+)["']/i) ||
        blockHtml.match(/<img[^>]+alt=["']([^"']+)["']/i);

      var title = titleMatch ? decodeHtmlEntities(titleMatch[1]) : id.toUpperCase();

      var durationMatch = blockHtml.match(/class="[^"]*(?:duration|time|badge|quality|hd)[^"]*"[^>]*>([^<]+)<\/[^>]+>/i);
      var duration = durationMatch ? decodeHtmlEntities(durationMatch[1]) : "";

      var quality = /fhd|1080|hd/i.test(blockHtml) ? "HD" : "HD";

      items.push({
        id: id,
        title: title,
        posterUrl: posterUrl,
        backdropUrl: posterUrl,
        quality: quality,
        duration: duration
      });
    }

    // Fallback quét trực tiếp các link video nếu cấu trúc card không khớp
    if (items.length === 0) {
      var directLinkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
      var dMatch;
      while ((dMatch = directLinkRegex.exec(src)) !== null) {
        var dId = extractVideoSlugFromHref(dMatch[1]);
        if (!dId || seen[dId]) continue;

        var dImg = dMatch[2].match(/<img[^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/i);
        var dTitle =
          dMatch[0].match(/\btitle=["']([^"']+)["']/i) ||
          (dImg ? dMatch[2].match(/<img[^>]+alt=["']([^"']+)["']/i) : null) ||
          [null, decodeHtmlEntities(dMatch[2])];

        var cleanTitle = decodeHtmlEntities(dTitle[1] || "");
        if (!cleanTitle && !dImg) continue;

        seen[dId] = true;
        var pUrl = dImg ? normalizeAssetUrl(dImg[1], BASE_URL) : "";

        items.push({
          id: dId,
          title: cleanTitle || dId.toUpperCase(),
          posterUrl: pUrl,
          backdropUrl: pUrl,
          quality: "HD",
          duration: ""
        });
      }
    }

    var currentPage = 1;
    var currentMatch =
      src.match(/aria-current=["']page["'][^>]*>(\d+)</i) ||
      src.match(/class=["'][^"']*(?:page-numbers current|active|current)[^"']*["'][^>]*>\s*(?:<[^>]+>)?(\d+)/i);
    if (currentMatch) {
      currentPage = parseInt(currentMatch[1], 10) || 1;
    }

    var totalPages = currentPage;
    var pageRegex = /[?&]page=(\d+)|\/page\/(\d+)\//gi;
    var pMatch;
    while ((pMatch = pageRegex.exec(src)) !== null) {
      var pNum = parseInt(pMatch[1] || pMatch[2], 10);
      if (pNum > totalPages) totalPages = pNum;
    }

    if (
      (/class=["'][^"']*next[^"']*["'][^>]*href=/i.test(src) || /rel=["']next["']/i.test(src)) &&
      totalPages <= currentPage &&
      items.length > 0
    ) {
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
    var src = String(html || "");

    var canonMatch = src.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    var id = canonMatch ? extractVideoSlugFromHref(canonMatch[1]) : "";

    var titleMatch =
      src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
      src.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    var title = titleMatch ? decodeHtmlEntities(titleMatch[1]) : id.toUpperCase();

    var posterMatch =
      src.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
      src.match(/<video[^>]+poster=["']([^"']+)["']/i);
    var posterUrl = posterMatch ? normalizeAssetUrl(posterMatch[1], BASE_URL) : "";

    var descMatch =
      src.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
      src.match(/class=["'][^"']*(?:description|synopsis|desc)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    var description = descMatch ? decodeHtmlEntities(descMatch[1]) : "";

    var durationMatch = src.match(/(?:Duration|Length|Thời lượng)[^<]*<\/[^>]+>\s*<[^>]+>([^<]+)</i);
    var duration = durationMatch ? decodeHtmlEntities(durationMatch[1]) : "";

    var year = 2026;
    var dateMatch = src.match(/(?:Release|Date|Ngày)[^<]*<\/[^>]+>\s*<[^>]+>([^<]+)</i);
    if (dateMatch) {
      var yearDigits = dateMatch[1].match(/\b(19\d{2}|20\d{2})\b/);
      if (yearDigits) year = parseInt(yearDigits[1], 10);
    }

    var directorMatch = src.match(/(?:Director|Maker|Studio|Nhà sản xuất)[^<]*<\/[^>]+>\s*<[^>]+>([\s\S]*?)<\/[^>]+>/i);
    var director = directorMatch ? decodeHtmlEntities(directorMatch[1]) : "";

    var casts = [];
    var actorBlock = src.match(/(?:Actress(?:es)?|Actor|Cast|Diễn viên)[^<]*<\/[^>]+>\s*<(?:div|dd|ul|p)[^>]*>([\s\S]*?)<\/(?:div|dd|ul|p)>/i);
    if (actorBlock) {
      var actorRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
      var aMatch;
      while ((aMatch = actorRegex.exec(actorBlock[1])) !== null) {
        var aName = decodeHtmlEntities(aMatch[1]);
        if (aName) casts.push(aName);
      }
    }

    var genres = [];
    var genreBlock = src.match(/(?:Genre(?:s)?|Tag(?:s)?|Thể loại)[^<]*<\/[^>]+>\s*<(?:div|dd|ul|p)[^>]*>([\s\S]*?)<\/(?:div|dd|ul|p)>/i);
    if (genreBlock) {
      var genreRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
      var gMatch;
      while ((gMatch = genreRegex.exec(genreBlock[1])) !== null) {
        var gName = decodeHtmlEntities(gMatch[1]);
        if (gName) genres.push(gName);
      }
    }

    var embedUrl = findBestIframeUrl(src, BASE_URL + "/");
    if (!embedUrl) {
      var ogVideo = src.match(/<meta[^>]*property=["']og:video(?::url)?["'][^>]*content=["']([^"']+)["']/i);
      if (ogVideo) {
        embedUrl = resolveStreamUrl(ogVideo[1], BASE_URL + "/");
      }
    }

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
          name: "Server 1",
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

// =============================================================================
// NHÓM 4: XỬ LÝ PHÁT VIDEO & TRÍCH XUẤT STREAM (ES5)
// =============================================================================

function isAdUrl(url) {
  if (!url) return true;
  var lower = String(url).toLowerCase();

  if (
    lower.indexOf("javascript:") === 0 ||
    lower.indexOf("data:") === 0 ||
    lower.indexOf("blob:") === 0 ||
    lower.indexOf("about:") === 0
  ) {
    return true;
  }

  var adPatterns = [
    "doubleclick.net",
    "googlesyndication.com",
    "googletagmanager.com",
    "google-analytics.com",
    "popads",
    "popcash",
    "propellerads",
    "exoclick",
    "juicyads",
    "trafficjunky",
    "adsterra",
    "hilltopads",
    "clickadu",
    "realsrv",
    "histats.com",
    "yllix",
    "bidvertiser",
    "mgid.com",
    "taboola.com",
    "outbrain.com",
    "strip.chat",
    "vast.xml",
    "vpaid",
    "blank.mp4",
    "empty.mp4",
    "preroll.mp4",
    "midroll.mp4",
    "postroll.mp4",
    "trailer.mp4"
  ];

  for (var i = 0; i < adPatterns.length; i++) {
    if (lower.indexOf(adPatterns[i]) !== -1) {
      return true;
    }
  }

  return false;
}

function resolveStreamUrl(rawUrl, refererUrl) {
  if (!rawUrl) return "";
  var cleaned = String(rawUrl)
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&")
    .replace(/\\x26/g, "&")
    .replace(/&amp;/g, "&")
    .trim();

  if (cleaned.indexOf("//") === 0) {
    cleaned = "https:" + cleaned;
  } else if (cleaned.indexOf("/") === 0 && refererUrl) {
    var originMatch = String(refererUrl).match(/^(https?:\/\/[^\/]+)/i);
    if (originMatch) {
      cleaned = originMatch[1] + cleaned;
    }
  }

  if (cleaned.indexOf("http") !== 0) {
    return "";
  }
  if (isAdUrl(cleaned)) {
    return "";
  }
  return cleaned;
}

function decodeBase64Es5(input) {
  try {
    if (!input) return "";
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
    var str = String(input).replace(/[^A-Za-z0-9\+\/\=]/g, "");
    if (str.length < 4) return "";

    var output = "";
    var i = 0;
    while (i < str.length) {
      var enc1 = chars.indexOf(str.charAt(i++));
      var enc2 = chars.indexOf(str.charAt(i++));
      var enc3 = chars.indexOf(str.charAt(i++));
      var enc4 = chars.indexOf(str.charAt(i++));

      var chr1 = (enc1 << 2) | (enc2 >> 4);
      var chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      var chr3 = ((enc3 & 3) << 6) | enc4;

      output += String.fromCharCode(chr1);
      if (enc3 !== 64 && enc3 !== -1) {
        output += String.fromCharCode(chr2);
      }
      if (enc4 !== 64 && enc4 !== -1) {
        output += String.fromCharCode(chr3);
      }
    }
    return output;
  } catch (e) {
    return "";
  }
}

function unpackDeanEdwards(packedStr) {
  try {
    var match = packedStr.match(/\}\s*\(\s*'(.*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'(.*)'\.split\s*\(\s*'\|'\s*\)/);
    if (!match) return "";

    var payload = match[1];
    var radix = parseInt(match[2], 10) || 36;
    var count = parseInt(match[3], 10) || 0;
    var symtab = match[4].split("|");

    function toBase(num, base) {
      var chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
      if (num < base) return chars.charAt(num);
      return toBase(Math.floor(num / base), base) + chars.charAt(num % base);
    }

    var unescaped = payload
      .replace(/\\\\/g, "\\")
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"');

    var dict = {};
    for (var i = count - 1; i >= 0; i--) {
      var key = toBase(i, radix);
      dict[key] = symtab[i] ? symtab[i] : key;
    }

    return unescaped.replace(/\b([0-9a-zA-Z]+)\b/g, function (token) {
      return dict.hasOwnProperty(token) ? dict[token] : token;
    });
  } catch (e) {
    return "";
  }
}

function expandPackedScripts(html) {
  var expanded = String(html || "");
  var evalRegex = /eval\s*\(\s*function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k\s*,\s*e\s*,\s*[dr]\s*\)[\s\S]*?<\/script>/gi;

  for (var pass = 0; pass < 3; pass++) {
    var added = "";
    var m;
    evalRegex.lastIndex = 0;
    while ((m = evalRegex.exec(expanded)) !== null) {
      var unpacked = unpackDeanEdwards(m[0]);
      if (unpacked && expanded.indexOf(unpacked) === -1) {
        added += "\n" + unpacked;
      }
    }
    if (!added) break;
    expanded += "\n" + added;
  }

  return expanded
    .replace(/\\x([0-9a-fA-F]{2})/g, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    })
    .replace(/\\u([0-9a-fA-F]{4})/g, function (_, uhex) {
      return String.fromCharCode(parseInt(uhex, 16));
    });
}

function scoreMediaCandidate(url) {
  var lower = String(url || "").toLowerCase();
  var score = 0;

  if (
    lower.indexOf("master.m3u8") !== -1 ||
    lower.indexOf("playlist.m3u8") !== -1 ||
    lower.indexOf("index.m3u8") !== -1
  ) {
    score += 120;
  } else if (lower.indexOf("master") !== -1 || lower.indexOf("playlist") !== -1) {
    score += 95;
  }

  if (lower.indexOf("2160") !== -1 || lower.indexOf("4k") !== -1) {
    score += 110;
  } else if (lower.indexOf("1080") !== -1) {
    score += 90;
  } else if (lower.indexOf("720") !== -1) {
    score += 70;
  } else if (lower.indexOf("480") !== -1) {
    score += 30;
  } else if (lower.indexOf("360") !== -1 || lower.indexOf("240") !== -1) {
    score += 10;
  }

  if (lower.indexOf("preview") !== -1 || lower.indexOf("sample") !== -1 || lower.indexOf("thumb") !== -1) {
    score -= 100;
  }

  return score;
}

function findMediaByExt(sourceText, extPattern, refererUrl) {
  var patterns = [
    new RegExp("(?:file|source|src|url|hls|mp4|stream|link|data-src|data-url)\\s*[:=]\\s*[\"']([^\"'\\s<>]+" + extPattern + "(?:\\?[^\"'\\s<>]*)?)[\"']", "gi"),
    new RegExp("[\"']((?:https?:\\/\\/|\\/\\/|\\/)[^\"'\\s<>]+" + extPattern + "(?:\\?[^\"'\\s<>]*)?)[\"']", "gi")
  ];

  var candidates = [];
  var seen = {};

  for (var p = 0; p < patterns.length; p++) {
    var regex = patterns[p];
    var match;
    while ((match = regex.exec(sourceText)) !== null) {
      var resolved = resolveStreamUrl(match[1], refererUrl);
      if (resolved && !seen[resolved]) {
        seen[resolved] = true;
        candidates.push(resolved);
      }
    }
  }

  if (candidates.length === 0) return "";

  var bestUrl = candidates[0];
  var bestScore = scoreMediaCandidate(candidates[0]);

  for (var i = 1; i < candidates.length; i++) {
    var curScore = scoreMediaCandidate(candidates[i]);
    if (curScore > bestScore) {
      bestScore = curScore;
      bestUrl = candidates[i];
    }
  }

  return bestUrl;
}

function findBestIframeUrl(html, refererUrl) {
  var patterns = [
    /<iframe[^>]+(?:src|data-src|data-lazy-src)=["']([^"']+)["'][^>]*>/gi,
    /(?:data-embed|data-url|data-src|embedUrl|iframeSrc)\s*[:=]\s*["']([^"']+)["']/gi
  ];

  for (var p = 0; p < patterns.length; p++) {
    var regex = patterns[p];
    var match;
    while ((match = regex.exec(html)) !== null) {
      var resolved = resolveStreamUrl(match[1], refererUrl);
      if (resolved && resolved !== refererUrl) {
        return resolved;
      }
    }
  }
  return "";
}

function extractStreamFromPlayerHtml(html, refererUrl, allowEmbedFallback) {
  var cleanReferer = (!refererUrl || isAdUrl(refererUrl)) ? (BASE_URL + "/") : refererUrl;
  var originMatch = String(cleanReferer).match(/^(https?:\/\/[^\/]+)/i);
  var origin = originMatch ? originMatch[1] : BASE_URL;

  var searchableHtml = expandPackedScripts(html || "");

  // Giải mã các chuỗi base64 khả nghi có chứa .m3u8 hoặc .mp4
  var b64Regex = /["']([A-Za-z0-9+\/_-]{24,}={0,2})["']/g;
  var bMatch;
  while ((bMatch = b64Regex.exec(searchableHtml)) !== null) {
    var decoded = decodeBase64Es5(bMatch[1]);
    if (decoded && (decoded.indexOf(".m3u8") !== -1 || decoded.indexOf(".mp4") !== -1 || decoded.indexOf("http") !== -1)) {
      searchableHtml += "\n" + decoded;
    }
  }

  var m3u8Url = findMediaByExt(searchableHtml, "\\.m3u8", cleanReferer);
  if (m3u8Url) {
    return JSON.stringify({
      url: m3u8Url,
      isEmbed: false,
      mimeType: "application/x-mpegURL",
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": cleanReferer,
        "Origin": origin
      },
      subtitles: []
    });
  }

  var mp4Url = findMediaByExt(searchableHtml, "\\.mp4", cleanReferer);
  if (mp4Url) {
    return JSON.stringify({
      url: mp4Url,
      isEmbed: false,
      mimeType: "video/mp4",
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": cleanReferer,
        "Origin": origin
      },
      subtitles: []
    });
  }

  var nestedUrl = findBestIframeUrl(searchableHtml, cleanReferer);
  if (nestedUrl) {
    return JSON.stringify({
      url: nestedUrl,
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": BASE_URL + "/"
      },
      subtitles: [],
      isEmbed: true,
      embedRegex: DEFAULT_EMBED_REGEX
    });
  }

  if (allowEmbedFallback && cleanReferer && cleanReferer.indexOf("http") === 0 && !isAdUrl(cleanReferer)) {
    return JSON.stringify({
      url: cleanReferer,
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": BASE_URL + "/"
      },
      subtitles: [],
      isEmbed: true,
      embedRegex: DEFAULT_EMBED_REGEX
    });
  }

  return JSON.stringify({
    url: "",
    headers: {
      "User-Agent": DEFAULT_USER_AGENT,
      "Referer": BASE_URL + "/"
    },
    subtitles: [],
    isEmbed: false
  });
}

function parseDetailResponse(html, fallbackUrl) {
  try {
    var srcHtml = String(html || "");
    var hostUrl = fallbackUrl || "";

    var playerBlock = srcHtml.match(/<(?:div|section)[^>]*class="[^"]*(?:player|video-box|embed|watch)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|section)>/i);
    var searchScope = playerBlock ? playerBlock[1] : srcHtml;

    var embedUrl = findBestIframeUrl(searchScope, BASE_URL + "/");
    if (!embedUrl) {
      var ogVideo = srcHtml.match(/<meta[^>]*property=["']og:video(?::url)?["'][^>]*content=["']([^"']+)["']/i);
      if (ogVideo) {
        embedUrl = resolveStreamUrl(ogVideo[1], BASE_URL + "/");
      }
    }

    if (embedUrl) {
      hostUrl = embedUrl;
    }

    return JSON.stringify({
      url: hostUrl,
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": BASE_URL + "/"
      },
      subtitles: [],
      isEmbed: Boolean(hostUrl),
      embedRegex: DEFAULT_EMBED_REGEX
    });
  } catch (e) {
    return JSON.stringify({
      url: fallbackUrl || "",
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": BASE_URL + "/"
      },
      subtitles: [],
      isEmbed: false
    });
  }
}

function parseEmbedResponse(html, fallbackUrl) {
  try {
    var cleanReferer = fallbackUrl || (BASE_URL + "/");
    var directJson = extractStreamFromPlayerHtml(html, cleanReferer, false);
    var parsed = JSON.parse(directJson);

    if (parsed && parsed.url && !parsed.isEmbed) {
      parsed.headers = parsed.headers || {};
      if (!parsed.headers["User-Agent"]) {
        parsed.headers["User-Agent"] = DEFAULT_USER_AGENT;
      }
      if (!parsed.headers["Referer"]) {
        parsed.headers["Referer"] = BASE_URL + "/";
      }
      return JSON.stringify(parsed);
    }

    return JSON.stringify({
      url: cleanReferer,
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": BASE_URL + "/"
      },
      subtitles: [],
      isEmbed: Boolean(cleanReferer),
      embedRegex: DEFAULT_EMBED_REGEX
    });
  } catch (e) {
    return JSON.stringify({
      url: fallbackUrl || "",
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        "Referer": BASE_URL + "/"
      },
      subtitles: [],
      isEmbed: false
    });
  }
}

// =============================================================================
// NHÓM 5: DANH MỤC PHỤ
// =============================================================================

function parseCategoriesResponse(html) {
  try {
    var list = [];
    var seen = {};
    var regex = /<a[^>]+href=["'](?:https?:\/\/[^\/]+)?(?:\/(?:en|vi|zh|ja|ko))?\/(genres|genre)\/([^"'?#/]+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
    var match;
    while ((match = regex.exec(html)) !== null) {
      var slug = "genres/" + match[2];
      var name = decodeHtmlEntities(match[3]).replace(/\s*\(\d+\)\s*$/, "").trim();
      if (name && !seen[slug]) {
        seen[slug] = true;
        list.push({
          name: name,
          slug: slug
        });
      }
    }
    return JSON.stringify(list);
  } catch (e) {
    return "[]";
  }
}

function parseCountriesResponse(html) {
  return "[]";
}

function parseYearsResponse(html) {
  return "[]";
}
