// =============================================================================
// VAAPP Plugin: nJAVTV (https://njavtv.com) — Bản sửa Poster & Stream ES5
// =============================================================================

var BASE_URL = "https://njavtv.com";
var DEFAULT_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var DEFAULT_EMBED_REGEX = "['\"](https?:\\/\\/[^\\s'\"]+(?:master|index|playlist|1080p?|720p?)[^\\s'\"]*\\.m3u8[^'\"]*|https?:\\/\\/[^\\s'\"]+\\.(?:m3u8|mp4)[^'\"]*)['\"]";

// =============================================================================
// NHÓM 1: CẤU HÌNH
// =============================================================================

function getManifest() {
  return JSON.stringify({
    "id": "njavtv_com",
    "name": "nJAVTV",
    "version": "1.0.1",
    "baseUrl": BASE_URL,
    "iconUrl": BASE_URL + "/assets/site1/images/favicon.png",
    "isEnabled": true,
    "isAdult": true,
    "type": "VIDEO",
    "layoutType": "HORIZONTAL",
    "playerType": "embedtoexoplay"
  });
}

function getHomeSections() {
  return JSON.stringify([
    { slug: "recent-update", title: "Recent Update", type: "Grid", path: "" },
    { slug: "new-release", title: "New Release", type: "Grid", path: "" },
    { slug: "censored", title: "Censored", type: "Grid", path: "" },
    { slug: "uncensored", title: "Uncensored", type: "Grid", path: "" },
    { slug: "uncensored-leaked", title: "Uncensored Leaked", type: "Grid", path: "" }
  ]);
}

function getPrimaryCategories() {
  return JSON.stringify([
    { name: "Recent Update", slug: "recent-update" },
    { name: "New Release", slug: "new-release" },
    { name: "Censored", slug: "censored" },
    { name: "Uncensored", slug: "uncensored" },
    { name: "Uncensored Leaked", slug: "uncensored-leaked" },
    { name: "Amateur", slug: "amateur" },
    { name: "English Subtitle", slug: "english-subtitle" },
    { name: "Genres", slug: "genre" },
    { name: "Actresses", slug: "actor" }
  ]);
}

function getFilterConfig() {
  return JSON.stringify({
    sort: [],
    category: []
  });
}

// =============================================================================
// NHÓM 2: SINH URL
// =============================================================================

function getUrlList(slug, filtersJson) {
  var filters = JSON.parse(filtersJson || "{}");
  var page = parseInt(filters.page, 10) || 1;
  var cleanSlug = String(slug || "recent-update").replace(/^\/+|\/+$/g, "");
  var url = BASE_URL + "/" + cleanSlug + "/";

  if (page > 1) {
    url += "page/" + page + "/";
  }
  return url;
}

function getUrlSearch(keyword, filtersJson) {
  var filters = JSON.parse(filtersJson || "{}");
  var page = parseInt(filters.page, 10) || 1;
  var q = encodeURIComponent(keyword || "");
  var url = BASE_URL + "/search?q=" + q;

  if (page > 1) {
    url += "&page=" + page;
  }
  return url;
}

function getUrlDetail(slug) {
  if (String(slug || "").indexOf("http") === 0) {
    return slug;
  }
  var cleanSlug = String(slug || "")
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:[a-z]{2}\/)?xvideos\//i, "");
  return BASE_URL + "/xvideos/" + cleanSlug;
}

function getUrlCategories() { return BASE_URL + "/genre/"; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HÀM HỖ TRỢ PARSE & TÁCH KHỐI HTML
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

function extractBalancedDivs(html, classToken) {
  var src = String(html || "");
  var blocks = [];
  var lowerSrc = src.toLowerCase();
  var searchPos = 0;

  while (searchPos < src.length) {
    var divStart = lowerSrc.indexOf("<div", searchPos);
    if (divStart === -1) break;

    var openTagEnd = src.indexOf(">", divStart);
    if (openTagEnd === -1) break;

    var openTag = src.slice(divStart, openTagEnd + 1);
    var classMatch = openTag.match(/\bclass=["']([^"']*)["']/i);
    var clsList = classMatch ? (" " + classMatch[1].toLowerCase() + " ") : "";

    if (clsList.indexOf(" " + classToken.toLowerCase() + " ") !== -1) {
      var depth = 1;
      var cursor = openTagEnd + 1;

      while (cursor < src.length && depth > 0) {
        var nextOpen = lowerSrc.indexOf("<div", cursor);
        var nextClose = lowerSrc.indexOf("</div", cursor);

        if (nextClose === -1) {
          cursor = src.length;
          break;
        }

        if (nextOpen !== -1 && nextOpen < nextClose) {
          depth++;
          cursor = nextOpen + 4;
        } else {
          depth--;
          var closeEnd = src.indexOf(">", nextClose);
          cursor = closeEnd !== -1 ? (closeEnd + 1) : (nextClose + 6);
        }
      }

      blocks.push(src.slice(divStart, cursor));
      searchPos = cursor;
    } else {
      searchPos = openTagEnd + 1;
    }
  }

  return blocks;
}

// =============================================================================
// NHÓM 3: PARSER DANH SÁCH & CHI TIẾT
// =============================================================================

function parseListResponse(html) {
  try {
    var items = [];
    var seen = {};
    var cards = extractBalancedDivs(html, "box-item");

    for (var i = 0; i < cards.length; i++) {
      var cardHtml = cards[i];
      var linkMatch = cardHtml.match(/href=["'](?:https?:\/\/[^\/"']+)?(?:\/[a-z]{2})?\/(?:xvideos|vv)\/([^\/"'?#]+)\/?["']/i);
      if (!linkMatch) continue;

      var id = linkMatch[1];
      if (seen[id]) continue;
      seen[id] = true;

      var imgMatch = cardHtml.match(/\bdata-src=["']([^"']+)["']/i) ||
        cardHtml.match(/\bdata-poster=["']([^"']+)["']/i) ||
        cardHtml.match(/<img[^>]*\bsrc=["'](?!data:image)([^"']+)["']/i);
      var posterUrl = imgMatch ? resolveStreamUrl(imgMatch[1], BASE_URL + "/") : "";

      var previewMatch = cardHtml.match(/Preview\(\s*['"]([^'"]+\.mp4[^'"]*)['"]\s*\)/i);
      var previewUrl = previewMatch ? resolveStreamUrl(previewMatch[1], BASE_URL + "/") : "";

      var titleMatch = cardHtml.match(/class=["'][^"']*\bdetail\b[^"']*["'][^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/i) ||
        cardHtml.match(/\balt=["']([^"']+)["']/i) ||
        cardHtml.match(/\btitle=["']([^"']+)["']/i);
      var title = titleMatch ? decodeHtmlEntities(titleMatch[1]) : id.toUpperCase();

      var durMatch = cardHtml.match(/<div[^>]*class=["'][^"']*\bduration\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
      var duration = durMatch ? decodeHtmlEntities(durMatch[1]) : "";

      items.push({
        id: id,
        title: title,
        posterUrl: posterUrl,
        backdropUrl: posterUrl,
        previewUrl: previewUrl,
        quality: "HD",
        duration: duration
      });
    }

    var currentPage = 1;
    var currentMatch = html.match(/aria-current=["']page["'][^>]*>(\d+)</i) ||
      html.match(/class=["'][^"']*\b(?:page-link\s+active|current|active)\b[^"']*["'][^>]*>\s*(\d+)\s*</i);
    if (currentMatch) {
      currentPage = parseInt(currentMatch[1], 10) || 1;
    }

    var totalPages = currentPage;
    var pageRegex = /[?&]page=(\d+)|\/page\/(\d+)\//g;
    var pMatch;
    while ((pMatch = pageRegex.exec(html)) !== null) {
      var pNum = parseInt(pMatch[1] || pMatch[2], 10);
      if (pNum > totalPages) totalPages = pNum;
    }

    if (
      (/rel=["']next["']/i.test(html) || /class=["'][^"']*next[^"']*["'][^>]*href=/i.test(html)) &&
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

function extractJsonLdVideo(html) {
  try {
    var ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    var m;
    while ((m = ldRegex.exec(html)) !== null) {
      var raw = String(m[1] || "").trim();
      if (!raw) continue;
      var obj = JSON.parse(raw);
      if (obj && obj["@type"] === "VideoObject") {
        return obj;
      }
      if (Array.isArray(obj)) {
        for (var i = 0; i < obj.length; i++) {
          if (obj[i] && obj[i]["@type"] === "VideoObject") {
            return obj[i];
          }
        }
      }
    }
  } catch (e) {}
  return null;
}

function parseMovieDetail(html) {
  try {
    var ld = extractJsonLdVideo(html);

    var canonMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["'][^"']*\/xvideos\/([^\/"'?#]+)\/?["']/i);
    var id = canonMatch ? canonMatch[1] : "";
    if (!id && ld && ld.url) {
      var ldIdMatch = String(ld.url).match(/\/xvideos\/([^\/"'?#]+)\/?/i);
      if (ldIdMatch) id = ldIdMatch[1];
    }

    var h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    var title = h1Match ? decodeHtmlEntities(h1Match[1]) : (ld && ld.name ? decodeHtmlEntities(ld.name) : id.toUpperCase());

    var posterMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<div[^>]*id=["']player["'][^>]*data-poster=["']([^"']+)["']/i);
    var posterUrl = posterMatch ? resolveStreamUrl(posterMatch[1], BASE_URL + "/") : "";
    if (!posterUrl && ld && ld.thumbnailUrl) {
      var thumb = Array.isArray(ld.thumbnailUrl) ? ld.thumbnailUrl[0] : ld.thumbnailUrl;
      posterUrl = resolveStreamUrl(thumb, BASE_URL + "/");
    }

    var descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    var description = descMatch ? decodeHtmlEntities(descMatch[1]) : (ld && ld.description ? decodeHtmlEntities(ld.description) : "");

    var durationMatch = html.match(/<span>Runtime:<\/span>\s*<span>([^<]+)<\/span>/i);
    var duration = durationMatch ? decodeHtmlEntities(durationMatch[1]) : (ld && ld.duration ? String(ld.duration) : "");

    var releaseMatch = html.match(/<span>Release date:<\/span>\s*<span>([^<]+)<\/span>/i);
    var year = 2026;
    var dateSource = releaseMatch ? releaseMatch[1] : (ld && ld.uploadDate ? String(ld.uploadDate) : "");
    if (dateSource) {
      var yearDigits = dateSource.match(/\b(19\d{2}|20\d{2})\b/);
      if (yearDigits) year = parseInt(yearDigits[1], 10);
    }

    var makerMatch = html.match(/<span>Makes:<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/i);
    var director = makerMatch ? decodeHtmlEntities(makerMatch[1]) : (ld && ld.productionCompany && ld.productionCompany.name ? decodeHtmlEntities(ld.productionCompany.name) : "");

    var casts = [];
    var actorBlock = html.match(/<span>Actresses:<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/i);
    if (actorBlock) {
      var actorRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
      var aMatch;
      while ((aMatch = actorRegex.exec(actorBlock[1])) !== null) {
        var actorName = decodeHtmlEntities(aMatch[1]);
        if (actorName) casts.push(actorName);
      }
    } else if (ld && Array.isArray(ld.actor)) {
      for (var a = 0; a < ld.actor.length; a++) {
        if (ld.actor[a] && ld.actor[a].name) {
          casts.push(decodeHtmlEntities(ld.actor[a].name));
        }
      }
    }

    var genres = [];
    var genreBlock = html.match(/<span>Genres:<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/i);
    if (genreBlock) {
      var genreRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
      var gMatch;
      while ((gMatch = genreRegex.exec(genreBlock[1])) !== null) {
        var gName = decodeHtmlEntities(gMatch[1]);
        if (gName) genres.push(gName);
      }
    } else if (ld && Array.isArray(ld.genre)) {
      for (var g = 0; g < ld.genre.length; g++) {
        genres.push(decodeHtmlEntities(ld.genre[g]));
      }
    }

    var embedUrl = findBestIframeUrl(html, BASE_URL + "/");
    if (!embedUrl && ld && ld.embedUrl) {
      embedUrl = resolveStreamUrl(ld.embedUrl, BASE_URL + "/");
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
          name: "Server 1 (Embed)",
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
    "rmhfrtnd.com",
    "stripchats.io",
    "vitting.org",
    "namebrain.org",
    "ethnicexpressions.org",
    "nresystems.com",
    "show-sb.com",
    "cloudpiko.com",
    "theporndude.com",
    "doubleclick.net",
    "googlesyndication.com",
    "googletagmanager.com",
    "google-analytics.com",
    "cloudflareinsights.com",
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
    "/pixel/",
    "vast.xml",
    "vpaid",
    "blank.mp4",
    "empty.mp4",
    "preroll.mp4",
    "midroll.mp4",
    "postroll.mp4"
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

  if (lower.indexOf("/preview/") !== -1 || lower.indexOf("preview.mp4") !== -1 || lower.indexOf("sample") !== -1) {
    score -= 120;
  }

  return score;
}

function findMediaByExt(sourceText, extPattern, refererUrl) {
  var patterns = [
    new RegExp('(?:file|source|src|url|hls|mp4|stream|link|data-src|data-url)\\s*[:=]\\s*["\']([^"\'\\s<>]+' + extPattern + '(?:\\?[^"\'\\s<>]*)?)["\']', "gi"),
    new RegExp('["\']((?:https?:\\/\\/|\\/\\/|\\/)[^"\'\\s<>]+' + extPattern + '(?:\\?[^"\'\\s<>]*)?)["\']', "gi")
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
  var src = String(html || "");

  var vvMatch = src.match(/(?:https?:\/\/[^\/"'<>\s]+)?\/vv\/[A-Za-z0-9_-]+(?:\?[^"'<>\s]+)?/i);
  if (vvMatch) {
    var vvResolved = resolveStreamUrl(vvMatch[0], refererUrl || (BASE_URL + "/"));
    if (vvResolved) return vvResolved;
  }

  var patterns = [
    /<iframe[^>]+(?:src|data-src|data-lazy-src)=["']([^"']+)["'][^>]*>/gi,
    /(?:embedUrl|data-embed|data-url|data-src|iframeSrc)\s*[:=]\s*["']([^"']+)["']/gi
  ];

  for (var p = 0; p < patterns.length; p++) {
    var regex = patterns[p];
    var match;
    while ((match = regex.exec(src)) !== null) {
      var resolved = resolveStreamUrl(match[1], refererUrl || (BASE_URL + "/"));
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

  var vodVarMatch = searchableHtml.match(/\b(?:var|let|const)\s+vod_url\s*=\s*["']([^"']+)["']/i);
  if (vodVarMatch) {
    searchableHtml += '\n"vod_url":"' + vodVarMatch[1] + '"\n';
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

    var playerBlock = srcHtml.match(/<div[^>]*id=["']player["'][^>]*>([\s\S]*?)<\/div>/i);
    var searchScope = playerBlock ? playerBlock[1] : srcHtml;

    var embedUrl = findBestIframeUrl(searchScope, BASE_URL + "/") || findBestIframeUrl(srcHtml, BASE_URL + "/");
    if (!embedUrl) {
      var ld = extractJsonLdVideo(srcHtml);
      if (ld && ld.embedUrl) {
        embedUrl = resolveStreamUrl(ld.embedUrl, BASE_URL + "/");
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
    var regex = /href=["'](?:https?:\/\/[^\/"']+)?(?:\/[a-z]{2})?\/genre\/([^\/"'?#]+)\/?["'][^>]*>([^<]+)</gi;
    var match;
    while ((match = regex.exec(html)) !== null) {
      var slug = "genre/" + match[1];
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
