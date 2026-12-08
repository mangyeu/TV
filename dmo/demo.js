// =============================================================================
// VAAPP Plugin: 123AV (https://123av.lol) — Bản hoàn chỉnh ES5 (Tối ưu HQ)
// =============================================================================

var BASE_URL = "https://123av.lol";
var DEFAULT_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var DEFAULT_EMBED_REGEX = "['\"](https?:\\/\\/[^\\s'\"]+(?:master|index|playlist|1080p?|720p?)[^\\s'\"]*\\.m3u8[^'\"]*|https?:\\/\\/[^\\s'\"]+\\.(?:m3u8|mp4)[^'\"]*)['\"]";

// =============================================================================
// NHÓM 1: CẤU HÌNH (Config & Metadata)
// =============================================================================

function getManifest() {
  return JSON.stringify({
    "id": "123av_lol",
    "name": "123AV",
    "version": "1.1.0",
    "baseUrl": BASE_URL,
    "iconUrl": "https://123av.lol/wp-content/themes/av123/assets/favicon.png",
    "isEnabled": true,
    "isAdult": true,
    "type": "VIDEO",
    "layoutType": "HORIZONTAL",
    "playerType": "embedtoexoplay"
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
  if (String(slug || "").indexOf("http") === 0) {
    return slug;
  }
  var cleanSlug = String(slug || "").replace(/^\/+|\/+$/g, "").replace(/^v\//, "");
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

// =============================================================================
// NHÓM 3: PARSER DANH SÁCH & CHI TIẾT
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

    if (
      (/class="[^"]*next[^"]*"[^>]*href=/i.test(html) || /rel="next"/i.test(html)) &&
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

    var embedUrl = findBestIframeUrl(html, BASE_URL + "/");
    if (!embedUrl) {
      var ogVideo = html.match(/<meta[^>]*property="og:video(?::url)?"[^>]*content=["']([^"']+)["']/i);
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

// =============================================================================
// NHÓM 4: XỬ LÝ PHÁT VIDEO & TRÍCH XUẤT STREAM (ES5 - ƯU TIÊN CHẤT LƯỢNG CAO)
// =============================================================================

function isAdUrl(url) {
  if (!url) return true;
  var lower = String(url).toLowerCase();

  if (lower.indexOf("putarin.xyz") !== -1) {
    return false;
  }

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

function getOriginFromUrl(url, fallbackOrigin) {
  var m = String(url || "").match(/^(https?:\/\/[^\/]+)/i);
  return m ? m[1] : (fallbackOrigin || "https://putarin.xyz");
}

function buildPlaybackHeaders(refererUrl, originUrl) {
  var ref = refererUrl || (BASE_URL + "/");
  var ori = originUrl || getOriginFromUrl(ref, BASE_URL);
  return {
    "User-Agent": DEFAULT_USER_AGENT,
    "Referer": ref,
    "Origin": ori
  };
}

function safeDecodeUriComponent(str) {
  try {
    return decodeURIComponent(str);
  } catch (e) {
    return str;
  }
}

function resolveStreamUrl(rawUrl, refererUrl) {
  if (!rawUrl) return "";
  var cleaned = String(rawUrl)
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&")
    .replace(/\\x26/g, "&")
    .replace(/&amp;/g, "&")
    .replace(/^["']+|["']+$/g, "")
    .trim();

  if (cleaned.indexOf("http%3A") === 0 || cleaned.indexOf("https%3A") === 0) {
    cleaned = safeDecodeUriComponent(cleaned);
  }

  if (cleaned.indexOf("//") === 0) {
    cleaned = "https:" + cleaned;
  } else if (cleaned.indexOf("/") === 0 && refererUrl) {
    var origin = getOriginFromUrl(refererUrl, "");
    if (origin) {
      cleaned = origin + cleaned;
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

      if (chr1 >= 0 && chr1 <= 255) output += String.fromCharCode(chr1);
      if (enc3 !== 64 && enc3 !== -1 && chr2 >= 0 && chr2 <= 255) {
        output += String.fromCharCode(chr2);
      }
      if (enc4 !== 64 && enc4 !== -1 && chr3 >= 0 && chr3 <= 255) {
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

function detectQualityLabel(url) {
  var lower = String(url || "").toLowerCase();
  if (lower.indexOf("2160") !== -1 || lower.indexOf("4k") !== -1) return "4K";
  if (lower.indexOf("1080") !== -1) return "1080p";
  if (lower.indexOf("720") !== -1) return "720p";
  if (lower.indexOf("480") !== -1) return "480p";
  if (lower.indexOf("master") !== -1 || lower.indexOf("playlist") !== -1) return "AUTO/HD";
  return "HD";
}

function scoreMediaCandidate(url) {
  var lower = String(url || "").toLowerCase();
  var score = 0;

  if (
    lower.indexOf("master.m3u8") !== -1 ||
    lower.indexOf("playlist.m3u8") !== -1 ||
    lower.indexOf("index.m3u8") !== -1
  ) {
    score += 140;
  } else if (lower.indexOf("master") !== -1 || lower.indexOf("playlist") !== -1) {
    score += 105;
  }

  if (lower.indexOf("2160") !== -1 || lower.indexOf("4k") !== -1) {
    score += 120;
  } else if (lower.indexOf("1080") !== -1) {
    score += 100;
  } else if (lower.indexOf("720") !== -1) {
    score += 80;
  } else if (lower.indexOf("480") !== -1) {
    score += 40;
  } else if (lower.indexOf("360") !== -1 || lower.indexOf("240") !== -1) {
    score += 10;
  }

  if (lower.indexOf(".m3u8") !== -1) {
    score += 25;
  } else if (lower.indexOf(".mp4") !== -1) {
    score += 20;
  }

  if (/\.ts(?:$|\?)/i.test(lower) || /\.m4s(?:$|\?)/i.test(lower)) {
    score -= 90;
  }

  if (
    lower.indexOf("preview") !== -1 ||
    lower.indexOf("sample") !== -1 ||
    lower.indexOf("thumb") !== -1 ||
    lower.indexOf("poster") !== -1 ||
    lower.indexOf(".jpg") !== -1 ||
    lower.indexOf(".png") !== -1
  ) {
    score -= 140;
  }

  return score;
}

function collectMediaCandidates(sourceText, extPattern, refererUrl) {
  var patterns = [
    new RegExp('(?:file|source|src|url|hls|mp4|stream|link|data-src|data-url)\\s*[:=]\\s*["\']([^"\'\\s<>]+' + extPattern + '(?:\\?[^"\'\\s<>]*)?)["\']', "gi"),
    new RegExp('["\']((?:https?:\\/\\/|\\/\\/|\\/)[^"\'\\s<>]+' + extPattern + '(?:\\?[^"\'\\s<>]*)?)["\']', "gi")
  ];

  var list = [];
  var seen = {};

  for (var p = 0; p < patterns.length; p++) {
    var regex = patterns[p];
    regex.lastIndex = 0;
    var match;
    while ((match = regex.exec(sourceText)) !== null) {
      var resolved = resolveStreamUrl(match[1], refererUrl);
      if (resolved && !seen[resolved]) {
        seen[resolved] = true;
        list.push({
          url: resolved,
          quality: detectQualityLabel(resolved),
          score: scoreMediaCandidate(resolved)
        });
      }
    }
  }

  list.sort(function (a, b) {
    return b.score - a.score;
  });

  return list;
}

function findMediaByExt(sourceText, extPattern, refererUrl) {
  var candidates = collectMediaCandidates(sourceText, extPattern, refererUrl);
  return candidates.length > 0 ? candidates[0].url : "";
}

function findBestIframeUrl(html, refererUrl) {
  var putarinEmbedMatch = String(html || "").match(/https?:\/\/(?:www\.)?putarin\.xyz\/e\/[A-Za-z0-9_-]+/i);
  if (putarinEmbedMatch) {
    var putarinUrl = resolveStreamUrl(putarinEmbedMatch[0], refererUrl);
    if (putarinUrl) return putarinUrl;
  }

  var patterns = [
    /<iframe[^>]+(?:src|data-src|data-lazy-src)=["']([^"']+)["'][^>]*>/gi,
    /(?:data-embed|data-url|data-src|embedUrl|iframeSrc)\s*[:=]\s*["']([^"']+)["']/gi
  ];

  for (var p = 0; p < patterns.length; p++) {
    var regex = patterns[p];
    regex.lastIndex = 0;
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

function extractPxConfigFromHtml(html, sourceUrl) {
  var src = String(html || "");
  var baseOrigin = getOriginFromUrl(sourceUrl, "https://putarin.xyz");

  var pxBlockMatch = src.match(/window\.__PX\s*=\s*(\{[\s\S]*?\})\s*;?/i);
  var nMatch = src.match(/["']?n["']?\s*:\s*["']([^"']+)["']/i);
  var dMatch = src.match(/["']?d["']?\s*:\s*["']([^"']+)["']/i);
  var vMatch = src.match(/["']?v["']?\s*:\s*["']([^"']+)["']/i);
  var pxJsMatch = src.match(/src=["']((?:https?:\/\/[^"']+)?\/assets\/px\.js[^"']*)["']/i);

  var nVal = nMatch ? nMatch[1] : "";
  var dVal = dMatch ? dMatch[1] : "";
  var vVal = vMatch ? vMatch[1] : "";
  var pkUrl = nVal ? (baseOrigin + "/api/pk?n=" + encodeURIComponent(nVal)) : "";
  var pxScriptUrl = "";
  if (pxJsMatch) {
    pxScriptUrl = resolveStreamUrl(pxJsMatch[1], baseOrigin + "/") || (baseOrigin + pxJsMatch[1]);
  }

  return {
    hasPx: Boolean(pxBlockMatch || nVal || dVal || pxScriptUrl),
    n: nVal,
    d: dVal,
    v: vVal,
    pkUrl: pkUrl,
    pxScriptUrl: pxScriptUrl
  };
}

function containsMediaHint(str) {
  if (!str) return false;
  var s = String(str).toLowerCase();
  return (
    s.indexOf("http") !== -1 ||
    s.indexOf(".m3u8") !== -1 ||
    s.indexOf(".mp4") !== -1 ||
    s.indexOf("file") !== -1 ||
    s.indexOf("src") !== -1 ||
    s.indexOf("url") !== -1
  );
}

function decodePxPayload(pxObj, pkValue) {
  if (!pxObj || !pxObj.d) return "";
  var rawD = String(pxObj.d).trim();
  var key = String(pkValue || "").trim();

  if (containsMediaHint(rawD)) {
    return rawD.replace(/\\\//g, "/");
  }

  var reversed = rawD.split("").reverse().join("");
  var b64Rev = decodeBase64Es5(reversed);
  if (containsMediaHint(b64Rev)) {
    return b64Rev;
  }

  var b64Decoded = decodeBase64Es5(rawD);
  if (containsMediaHint(b64Decoded)) {
    return b64Decoded;
  }

  if (key) {
    if (b64Decoded) {
      var xorB64 = "";
      for (var i = 0; i < b64Decoded.length; i++) {
        xorB64 += String.fromCharCode(b64Decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length));
      }
      if (containsMediaHint(xorB64)) {
        return xorB64;
      }
    }

    var xorRaw = "";
    for (var j = 0; j < rawD.length; j++) {
      xorRaw += String.fromCharCode(rawD.charCodeAt(j) ^ key.charCodeAt(j % key.length));
    }
    if (containsMediaHint(xorRaw)) {
      return xorRaw;
    }
  }

  return "";
}

function extractStreamFromPlayerHtml(html, refererUrl, allowEmbedFallback, pkValue) {
  var cleanReferer = (!refererUrl || isAdUrl(refererUrl)) ? "https://putarin.xyz/" : refererUrl;
  var origin = getOriginFromUrl(cleanReferer, "https://putarin.xyz");
  var headers = buildPlaybackHeaders(cleanReferer, origin);

  var searchableHtml = expandPackedScripts(html || "");
  var pxInfo = extractPxConfigFromHtml(searchableHtml, cleanReferer);

  if (pxInfo.hasPx) {
    var decodedText = decodePxPayload(pxInfo, pkValue);
    if (decodedText) {
      searchableHtml += "\n" + decodedText;
    }
  }

  var hlsCandidates = collectMediaCandidates(searchableHtml, "\\.m3u8", cleanReferer);
  if (hlsCandidates.length > 0) {
    return JSON.stringify({
      url: hlsCandidates[0].url,
      quality: hlsCandidates[0].quality,
      candidates: hlsCandidates,
      isEmbed: false,
      mimeType: "application/x-mpegURL",
      headers: headers,
      subtitles: []
    });
  }

  var mp4Candidates = collectMediaCandidates(searchableHtml, "\\.mp4", cleanReferer);
  if (mp4Candidates.length > 0) {
    return JSON.stringify({
      url: mp4Candidates[0].url,
      quality: mp4Candidates[0].quality,
      candidates: mp4Candidates,
      isEmbed: false,
      mimeType: "video/mp4",
      headers: headers,
      subtitles: []
    });
  }

  var nestedUrl = findBestIframeUrl(searchableHtml, cleanReferer);
  if (nestedUrl) {
    return JSON.stringify({
      url: nestedUrl,
      headers: buildPlaybackHeaders(BASE_URL + "/", BASE_URL),
      subtitles: [],
      isEmbed: true,
      embedRegex: DEFAULT_EMBED_REGEX,
      pkUrl: pxInfo.pkUrl || ""
    });
  }

  if (allowEmbedFallback && cleanReferer && cleanReferer.indexOf("http") === 0 && !isAdUrl(cleanReferer)) {
    return JSON.stringify({
      url: cleanReferer,
      headers: buildPlaybackHeaders(BASE_URL + "/", BASE_URL),
      subtitles: [],
      isEmbed: true,
      embedRegex: DEFAULT_EMBED_REGEX,
      pkUrl: pxInfo.pkUrl || ""
    });
  }

  return JSON.stringify({
    url: "",
    headers: buildPlaybackHeaders(BASE_URL + "/", BASE_URL),
    subtitles: [],
    isEmbed: false,
    pkUrl: pxInfo.pkUrl || ""
  });
}

function parseDetailResponse(html, fallbackUrl) {
  try {
    var srcHtml = String(html || "");
    var hostUrl = fallbackUrl || "";

    var pemutarBlock = srcHtml.match(/<div[^>]*class="[^"]*pemutar[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    var searchScope = pemutarBlock ? pemutarBlock[1] : srcHtml;

    var embedUrl = findBestIframeUrl(searchScope, BASE_URL + "/");
    if (!embedUrl) {
      var ogVideo = srcHtml.match(/<meta[^>]*property="og:video(?::url)?"[^>]*content=["']([^"']+)["']/i);
      if (ogVideo) {
        embedUrl = resolveStreamUrl(ogVideo[1], BASE_URL + "/");
      }
    }

    if (embedUrl) {
      hostUrl = embedUrl;
    }

    return JSON.stringify({
      url: hostUrl,
      headers: buildPlaybackHeaders(BASE_URL + "/", BASE_URL),
      subtitles: [],
      isEmbed: Boolean(hostUrl),
      embedRegex: DEFAULT_EMBED_REGEX
    });
  } catch (e) {
    return JSON.stringify({
      url: fallbackUrl || "",
      headers: buildPlaybackHeaders(BASE_URL + "/", BASE_URL),
      subtitles: [],
      isEmbed: false
    });
  }
}

function parseEmbedResponse(html, fallbackUrl, pkValue) {
  try {
    var cleanReferer = fallbackUrl || "https://putarin.xyz/";
    var directJson = extractStreamFromPlayerHtml(html, cleanReferer, false, pkValue || "");
    var parsed = JSON.parse(directJson);

    if (parsed && parsed.url && !parsed.isEmbed) {
      parsed.headers = parsed.headers || buildPlaybackHeaders(cleanReferer, getOriginFromUrl(cleanReferer, "https://putarin.xyz"));
      if (!parsed.headers["User-Agent"]) {
        parsed.headers["User-Agent"] = DEFAULT_USER_AGENT;
      }
      if (!parsed.headers["Referer"]) {
        parsed.headers["Referer"] = cleanReferer;
      }
      return JSON.stringify(parsed);
    }

    return JSON.stringify({
      url: cleanReferer,
      headers: buildPlaybackHeaders(BASE_URL + "/", BASE_URL),
      subtitles: [],
      isEmbed: Boolean(cleanReferer),
      embedRegex: DEFAULT_EMBED_REGEX,
      pkUrl: (parsed && parsed.pkUrl) ? parsed.pkUrl : ""
    });
  } catch (e) {
    return JSON.stringify({
      url: fallbackUrl || "",
      headers: buildPlaybackHeaders(BASE_URL + "/", BASE_URL),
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
