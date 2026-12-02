// =============================================================================
// BẢN CẬP NHẬT XỬ LÝ PHÁT VIDEO (ES5) — THAY CHO PHẦN PARSE DETAIL / STREAM
// =============================================================================

function isAdUrl(url) {
  if (!url) return true;
  var lower = url.toLowerCase();

  if (lower.indexOf("javascript:") === 0 || lower.indexOf("data:") === 0 || lower.indexOf("blob:") === 0) {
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
  var cleaned = rawUrl
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&")
    .replace(/&amp;/g, "&")
    .trim();

  if (cleaned.indexOf("//") === 0) {
    cleaned = "https:" + cleaned;
  } else if (cleaned.indexOf("/") === 0 && refererUrl) {
    var originMatch = refererUrl.match(/^(https?:\/\/[^\/]+)/i);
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
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\");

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
  var expanded = html;
  var evalRegex = /eval\s*\(\s*function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k\s*,\s*e\s*,\s*[dr]\s*\)[\s\S]*?<\/script>/gi;
  var m;
  while ((m = evalRegex.exec(html)) !== null) {
    var unpacked = unpackDeanEdwards(m[0]);
    if (unpacked) {
      expanded += "\n" + unpacked;
    }
  }
  return expanded;
}

function findMediaByExt(sourceText, extPattern, refererUrl) {
  var patterns = [
    new RegExp('["\']((?:https?:\\/\\/|\\/\\/|\\/)[^"\'\\s<>]+' + extPattern + '(?:\\?[^"\'\\s<>]*)?)["\']', "gi"),
    new RegExp('(?:file|source|src|url|hls|mp4)\\s*[:=]\\s*["\']([^"\'\\s<>]+' + extPattern + '(?:\\?[^"\'\\s<>]*)?)["\']', "gi")
  ];

  for (var p = 0; p < patterns.length; p++) {
    var regex = patterns[p];
    var match;
    while ((match = regex.exec(sourceText)) !== null) {
      var resolved = resolveStreamUrl(match[1], refererUrl);
      if (resolved) {
        return resolved;
      }
    }
  }
  return "";
}

function extractStreamFromPlayerHtml(html, refererUrl) {
  var cleanReferer = (!refererUrl || isAdUrl(refererUrl)) ? "https://putarin.xyz/" : refererUrl;
  var originMatch = cleanReferer.match(/^(https?:\/\/[^\/]+)/i);
  var origin = originMatch ? originMatch[1] : "https://putarin.xyz";

  var searchableHtml = expandPackedScripts(html || "");

  var m3u8Url = findMediaByExt(searchableHtml, "\\.m3u8", cleanReferer);
  if (m3u8Url) {
    return JSON.stringify({
      url: m3u8Url,
      isEmbed: false,
      mimeType: "application/x-mpegURL",
      headers: {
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
        "Referer": cleanReferer,
        "Origin": origin
      },
      subtitles: []
    });
  }

  var innerIframe = searchableHtml.match(/<iframe[^>]*src=["']([^"']+)["']/i);
  if (innerIframe) {
    var nestedUrl = resolveStreamUrl(innerIframe[1], cleanReferer);
    if (nestedUrl && nestedUrl !== cleanReferer) {
      return JSON.stringify({
        url: nestedUrl,
        isEmbed: true,
        headers: {
          "Referer": cleanReferer
        }
      });
    }
  }

  return JSON.stringify({
    url: "",
    isEmbed: false,
    subtitles: []
  });
}

function parseDetailResponse(html) {
  var iframeMatch = (html || "").match(/<div[^>]*class="pemutar"[^>]*>[\s\S]*?<iframe[^>]*src=["']([^"']+)["']/i) ||
    (html || "").match(/<meta[^>]*property="og:video:url"[^>]*content=["']([^"']+)["']/i);

  if (iframeMatch) {
    var embedUrl = resolveStreamUrl(iframeMatch[1], BASE_URL + "/");
    if (embedUrl) {
      return JSON.stringify({
        url: embedUrl,
        isEmbed: true,
        headers: {
          "Referer": BASE_URL + "/"
        }
      });
    }
  }

  return extractStreamFromPlayerHtml(html, "https://putarin.xyz/");
}

function parseEmbedResponse(html, sourceUrl) {
  return extractStreamFromPlayerHtml(html, sourceUrl || "https://putarin.xyz/");
}
