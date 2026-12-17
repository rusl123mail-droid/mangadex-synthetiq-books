/* MangaDex source module for Synthetiq Books.
 * Uses the public MangaDex API. Credits MangaDex and chapter scanlation groups.
 * No login, cookies, scraping, DRM bypass, or bulk downloading.
 */
(function () {
  "use strict";

  var API = "https://api.mangadex.org";
  var ROMANCE_TAG = "423e2eae-a7a2-4a8b-ac03-a8351462d71d";
  var LIMIT = 20;

  function requestJSON(url) {
    return fetchv2(url, {
      "Accept": "application/json",
      "User-Agent": "SynthetiqBooks-MangaDex-Module/1.0"
    }, "GET", null, {
      followRedirects: true,
      maxBytesHint: 2000000,
      responseClass: "json"
    }).then(function (response) {
      if (!response || !response.ok) {
        throw new Error("MangaDex request failed (" + (response ? response.status : "no response") + ").");
      }
      return response.json();
    });
  }

  function enc(value) {
    return encodeURIComponent(String(value));
  }

  function relTitle(manga) {
    var titles = manga && manga.attributes && manga.attributes.title || {};
    return titles.en || titles["ja-ro"] || titles.ja || Object.keys(titles).map(function (k) { return titles[k]; })[0] || "Untitled";
  }

  function coverUrl(manga) {
    var rels = manga.relationships || [];
    var cover = rels.find(function (r) { return r.type === "cover_art"; });
    if (!cover || !cover.attributes || !cover.attributes.fileName) return undefined;
    return "https://uploads.mangadex.org/covers/" + manga.id + "/" + enc(cover.attributes.fileName) + ".256.jpg";
  }

  function tagsOf(manga) {
    return (manga.attributes && manga.attributes.tags || []).map(function (tag) {
      return tag.attributes && tag.attributes.name && (tag.attributes.name.en || Object.values(tag.attributes.name)[0]);
    }).filter(Boolean);
  }

  function mangaItem(manga) {
    return {
      id: manga.id,
      title: relTitle(manga),
      href: "https://mangadex.org/title/" + manga.id,
      image: coverUrl(manga)
    };
  }

  function searchResults(query, page) {
    page = Math.max(1, Number(page) || 1);
    var params = [
      "limit=" + LIMIT,
      "offset=" + ((page - 1) * LIMIT),
      "includes[]=" + enc("cover_art"),
      "availableTranslatedLanguage[]=" + enc("en"),
      "contentRating[]=" + enc("safe"),
      "contentRating[]=" + enc("suggestive"),
      "order[relevance]=" + enc("desc")
    ];
    var q = String(query || "").trim();
    if (q === "__feed:popular") {
      params.push("order[followedCount]=desc");
      params.push("includedTags[]=" + ROMANCE_TAG);
    } else if (q === "__feed:latest") {
      params.push("order[latestUploadedChapter]=desc");
      params.push("includedTags[]=" + ROMANCE_TAG);
    } else {
      if (q) params.push("title=" + enc(q));
      params.push("includedTags[]=" + ROMANCE_TAG);
    }
    return requestJSON(API + "/manga?" + params.join("&")).then(function (data) {
      var items = (data.data || []).map(mangaItem);
      var total = data.total || 0;
      return { items: items, hasMore: page * LIMIT < total };
    });
  }

  function extractDetails(id) {
    return requestJSON(API + "/manga/" + enc(id) + "?includes[]=cover_art&includes[]=author&includes[]=artist").then(function (data) {
      var manga = data.data;
      if (!manga) throw new Error("MangaDex did not return this title.");
      var attrs = manga.attributes || {};
      var rels = manga.relationships || [];
      var people = rels.filter(function (r) { return r.type === "author" || r.type === "artist"; })
        .map(function (r) { return r.attributes && r.attributes.name; }).filter(Boolean);
      return {
        id: manga.id,
        title: relTitle(manga),
        href: "https://mangadex.org/title/" + manga.id,
        cover: coverUrl(manga),
        description: (attrs.description && (attrs.description.en || Object.values(attrs.description)[0])) || "",
        author: people.join(", "),
        status: attrs.status || "",
        genres: tagsOf(manga)
      };
    });
  }

  function extractChapters(id) {
    var params = [
      "limit=100",
      "offset=0",
      "translatedLanguage[]=en",
      "order[volume]=asc",
      "order[chapter]=asc",
      "includes[]=scanlation_group",
      "includes[]=user"
    ];
    function load(offset, collected, total) {
      var url = API + "/manga/" + enc(id) + "/feed?" +
        params.concat(["offset=" + offset]).join("&");
      return requestJSON(url).then(function (data) {
        var batch = data.data || [];
        var all = collected.concat(batch);
        var count = typeof data.total === "number" ? data.total : total;
        if (batch.length === 100 && all.length < count && offset < 5000) {
          return load(offset + 100, all, count);
        }
        return all.map(function (chapter) {
          var a = chapter.attributes || {};
          var num = a.chapter || "";
          var title = a.title || "";
          var label = "Chapter " + (num || "?") + (title ? " — " + title : "");
          return {
            id: chapter.id,
            title: label,
            href: "https://mangadex.org/chapter/" + chapter.id,
            number: num,
            releaseDate: a.publishAt || a.createdAt || "",
            language: "en"
          };
        });
      });
    }
    return load(0, [], 0);
  }

  function extractImages(chapterId) {
    return requestJSON(API + "/at-home/server/" + enc(chapterId)).then(function (data) {
      if (!data || !data.baseUrl || !data.chapter) throw new Error("MangaDex did not provide chapter image data.");
      var chapter = data.chapter;
      var files = chapter.data || [];
      var base = data.baseUrl.replace(/\/$/, "");
      var hash = chapter.hash;
      return files.map(function (file) {
        return base + "/data/" + enc(hash) + "/" + file.split("/").map(enc).join("/");
      });
    });
  }

  function discoveryHome() {
    return Promise.all([
      searchResults("__feed:popular", 1),
      searchResults("__feed:latest", 1)
    ]).then(function (results) {
      return {
        sections: [
          { id: "popular", title: "Popular English Romance", items: results[0].items },
          { id: "latest", title: "Recently Updated Romance", items: results[1].items }
        ]
      };
    });
  }

  function discoveryFeed(feedId, page) {
    if (feedId === "popular") return searchResults("__feed:popular", page || 1);
    if (feedId === "latest") return searchResults("__feed:latest", page || 1);
    return searchResults("", page || 1);
  }

  var moduleAPI = {
    searchResults: searchResults,
    extractDetails: extractDetails,
    extractChapters: extractChapters,
    extractImages: extractImages,
    discoveryHome: discoveryHome,
    discoveryFeed: discoveryFeed
  };

  globalThis.SynthetiqModule = moduleAPI;
  Object.keys(moduleAPI).forEach(function (key) {
    globalThis[key] = moduleAPI[key];
  });
}());
