/* ==========================================================================
   WHUPT · Research Shelf
   纯原生 JS：从 data/*.js 读取数据，渲染列表、搜索、深浅色、知识地图。
   不依赖任何 CDN / 第三方脚本，file:// 直接打开也能工作。
   ========================================================================== */
(function () {
  "use strict";

  var data = window.WHUPT_DATA;
  var iconMap = window.WHUPT_ICONS || {};
  var topicData = window.WHUPT_TOPICS || { topics: [] };
  var THEME_KEY = "whupt-theme";

  var root = document.documentElement;
  var themeToggle = document.getElementById("themeToggle");
  var themeMeta = document.getElementById("themeColor");
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  /* ---------------- 主题 ---------------- */
  function readStoredTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (error) { return null; }
  }

  function forcedTheme() {
    try {
      var value = new URLSearchParams(location.search).get("theme");
      return value === "dark" || value === "light" ? value : null;
    } catch (error) { return null; }
  }

  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (themeToggle) {
      var dark = theme === "dark";
      themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
      themeToggle.setAttribute("aria-label", dark ? "切换到浅色模式" : "切换到深色模式");
      themeToggle.title = dark ? "切换到浅色模式（快捷键 D）" : "切换到深色模式（快捷键 D）";
    }
    if (themeMeta) {
      themeMeta.setAttribute("content", theme === "dark" ? "#0d1017" : "#f5f6fa");
    }
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (error) { /* 隐私模式下忽略 */ }
    }
  }

  applyTheme(root.getAttribute("data-theme") || (media && media.matches ? "dark" : "light"), false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
    });
  }

  if (media && media.addEventListener) {
    media.addEventListener("change", function (event) {
      if (!readStoredTheme() && !forcedTheme()) {
        applyTheme(event.matches ? "dark" : "light", false);
      }
    });
  }

  /* ---------------- 数据与工具 ---------------- */
  if (!data || !Array.isArray(data.categories) || !Array.isArray(data.resources)) {
    var failed = document.getElementById("sections");
    if (failed) {
      failed.innerHTML = '<div class="empty" style="display:block">资料数据加载失败：请检查 data/resources.js 是否存在语法错误。</div>';
    }
    return;
  }

  var categories = data.categories;
  var resources = data.resources;
  var topics = topicData && Array.isArray(topicData.topics) ? topicData.topics : [];
  var categoryById = {};
  var resourceById = {};
  var categoryCounts = {};
  var activeCategory = "all";

  categories.forEach(function (category) { categoryById[category.id] = category; });
  resources.forEach(function (resource) {
    resourceById[resource.id] = resource;
    categoryCounts[resource.category] = (categoryCounts[resource.category] || 0) + 1;
  });

  var STATUS = {
    todo: { label: "待补充", order: 0 },
    doing: { label: "整理中", order: 1 },
    done: { label: "已归档", order: 2 }
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function normalizeText(value) {
    return String(value || "")
      .toLocaleLowerCase()
      .normalize("NFKC")
      .replace(/[\s\-_./:：，,。·()[\]{}]+/g, "");
  }

  function hostOf(href) {
    try {
      return new URL(href, location.href).hostname.toLowerCase().replace(/^www\./, "");
    } catch (error) {
      return "";
    }
  }

  function extensionOf(path) {
    var match = String(path || "").match(/\.([a-z0-9]{1,5})(?:[?#].*)?$/i);
    return match ? match[1].toLowerCase() : "";
  }

  function monogramFor(value) {
    var parts = String(value || "").split(".").filter(Boolean);
    var first = parts.length ? parts[0] : "web";
    return first.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "WEB";
  }

  function pad2(number) {
    return number < 10 ? "0" + number : String(number);
  }

  function hrefOf(resource) {
    if (resource.url) {
      try { new URL(resource.url); return resource.url; } catch (error) { return ""; }
    }
    return resource.file || "";
  }

  function iconOf(resource, href) {
    if (resource.icon) return resource.icon;
    if (!resource.url) return "";
    return iconMap[hostOf(href)] || "";
  }

  /* ---------------- 渲染导航 ---------------- */
  function renderNav() {
    if (!nav) return;
    var html = '<button class="nav-btn active" type="button" data-target="all">全部资料 <span class="nav-count">ALL</span></button>';

    categories.forEach(function (category) {
      html += '<button class="nav-btn" type="button" data-target="' + escapeHtml(category.id) + '">' +
        escapeHtml(category.name) +
        ' <span class="nav-count" data-count-for="' + escapeHtml(category.id) + '">' + (categoryCounts[category.id] || 0) + '</span>' +
      '</button>';
    });

    var todoCount = topics.filter(function (topic) { return topic.status === "todo"; }).length;
    if (topics.length) {
      html += '<div class="nav-sep" aria-hidden="true"></div>';
      html += '<a class="nav-btn" href="#topics" title="' + todoCount + ' 项待补充">研究要点 <span class="nav-count">' + todoCount + '</span></a>';
    }

    nav.innerHTML = html;
  }

  /* ---------------- 渲染资料 ---------------- */
  function resourceHtml(resource) {
    var href = hrefOf(resource);
    if (!href) return "";

    var isLocal = !resource.url;
    var host = isLocal ? "" : hostOf(href);
    var extension = extensionOf(resource.file || href);
    var metaText = isLocal ? (resource.note || "本地文件") : host;
    var flag = isLocal ? (extension ? extension.toUpperCase() : "FILE") : "";
    var iconSrc = iconOf(resource, href);
    var fallback = isLocal
      ? (extension ? extension.toUpperCase().slice(0, 3) : "FILE")
      : monogramFor(host);

    var iconHtml = iconSrc
      ? '<img src="' + escapeHtml(iconSrc) + '" alt="" width="24" height="24" loading="lazy" decoding="async" data-fallback="' + escapeHtml(fallback) + '">'
      : '<span class="monogram">' + escapeHtml(fallback) + '</span>';

    var category = categoryById[resource.category];
    var haystack = normalizeText([
      resource.title,
      host,
      resource.file || "",
      (resource.tags || []).join(" "),
      resource.note || "",
      category ? category.name : "",
      resource.id
    ].join(" "));

    return '<a class="resource" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer"' +
      ' data-id="' + escapeHtml(resource.id) + '" data-search="' + escapeHtml(haystack) + '">' +
      '<span class="resource-icon" aria-hidden="true">' + iconHtml + '</span>' +
      '<span class="resource-copy">' +
        '<span class="resource-title" title="' + escapeHtml(resource.title) + '">' + escapeHtml(resource.title) + '</span>' +
        '<span class="resource-meta"><span class="resource-host" title="' + escapeHtml(resource.note || href) + '">' + escapeHtml(metaText) + '</span>' +
          (flag ? '<span class="resource-flag">' + escapeHtml(flag) + '</span>' : '') +
        '</span>' +
      '</span>' +
      '<span class="open-mark" aria-hidden="true">↗</span>' +
    '</a>';
  }

  function renderResources() {
    var sectionsHtml = "";

    categories.forEach(function (category, index) {
      var items = resources.filter(function (resource) { return resource.category === category.id; });
      var eyebrow = category.eyebrow || "COLLECTION " + pad2(index + 1);
      var cards = items.map(resourceHtml).join("");

      sectionsHtml += '<section class="section" id="cat-' + escapeHtml(category.id) + '" data-section="' + escapeHtml(category.id) + '">' +
        '<div class="section-head">' +
          '<div><span class="eyebrow">' + escapeHtml(eyebrow) + '</span><h2>' + escapeHtml(category.name) + '</h2></div>' +
          '<span class="count" data-section-count="' + escapeHtml(category.id) + '">' + pad2(items.length) + ' 项</span>' +
        '</div>' +
        '<div class="resource-list">' + (cards || '<p class="topics-intro">这个分类还没有资料。</p>') + '</div>' +
      '</section>';
    });

    var target = document.getElementById("sections");
    if (target) target.innerHTML = sectionsHtml;

    var images = document.querySelectorAll(".resource-icon img");
    Array.prototype.forEach.call(images, function (image) {
      image.addEventListener("error", function () {
        var span = document.createElement("span");
        span.className = "monogram";
        span.textContent = image.getAttribute("data-fallback") || "WEB";
        if (image.parentNode) image.parentNode.replaceChild(span, image);
      });
    });
  }

  /* ---------------- 渲染知识地图 ---------------- */
  function topicHtml(topic) {
    var status = STATUS[topic.status] || STATUS.todo;
    var related = (topic.related || []).map(function (id) { return resourceById[id]; }).filter(Boolean).slice(0, 4);
    var relatedHtml = related.map(function (resource) {
      var href = hrefOf(resource);
      if (!href) return "";
      var label = resource.title.length > 18 ? resource.title.slice(0, 18) + "…" : resource.title;
      return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(resource.title) + '">' + escapeHtml(label) + '</a>';
    }).join("");

    return '<article class="topic" data-status="' + escapeHtml(topic.status) + '">' +
      '<div class="topic-top">' +
        '<span class="status status-' + escapeHtml(topic.status) + '">' + status.label + '</span>' +
        '<span class="level">差异度 ' + escapeHtml(topic.level || "—") + '</span>' +
      '</div>' +
      '<h3>' + escapeHtml(topic.title) + '</h3>' +
      '<p><span class="label">包括：</span>' + escapeHtml(topic.scope) + '</p>' +
      '<p><span class="label">与现有资料的区别：</span>' + escapeHtml(topic.difference) + '</p>' +
      (relatedHtml ? '<div class="topic-related">' + relatedHtml + '</div>' : '') +
    '</article>';
  }

  function renderTopics() {
    var section = document.getElementById("topics");
    if (!section) return;
    if (!topics.length) {
      section.hidden = true;
      return;
    }

    var order = { todo: 0, doing: 1, done: 2 };
    var sorted = topics.slice().sort(function (a, b) {
      return (order[a.status] == null ? 0 : order[a.status]) - (order[b.status] == null ? 0 : order[b.status]);
    });
    var counts = { all: topics.length, todo: 0, doing: 0, done: 0 };
    sorted.forEach(function (topic) { if (counts[topic.status] != null) counts[topic.status] += 1; });

    var filters = [
      { key: "all", label: "全部" },
      { key: "todo", label: "待补充" },
      { key: "doing", label: "整理中" },
      { key: "done", label: "已归档" }
    ].filter(function (item) { return item.key === "all" || counts[item.key] > 0; }).map(function (item) {
      return '<button class="topic-filter' + (item.key === "all" ? " active" : "") + '" type="button" data-status="' + item.key + '">' +
        item.label + ' <span>' + counts[item.key] + '</span></button>';
    }).join("");

    section.hidden = false;
    section.innerHTML =
      '<div class="section-head">' +
        '<div><span class="eyebrow">KNOWLEDGE MAP</span><h2>研究要点 · 待补充</h2></div>' +
        '<span class="count">' + counts.todo + ' 项待补充</span>' +
      '</div>' +
      '<p class="topics-intro">由新资料与现有条目对比后提炼。状态「待补充」表示方向已确认、内容尚未整理；每张卡片都标注了它涵盖什么，以及与现有资料的差异度。</p>' +
      '<div class="topic-filters" role="group" aria-label="按状态筛选研究要点">' + filters + '</div>' +
      '<div class="topic-grid">' + sorted.map(topicHtml).join("") + '</div>';
  }

  /* ---------------- 技术点筛选 ---------------- */
  function setupTopicFilters() {
    if (!topicsSection) return;
    topicsSection.addEventListener("click", function (event) {
      var button = event.target.closest ? event.target.closest(".topic-filter") : null;
      if (!button) return;
      var status = button.getAttribute("data-status");
      var buttons = topicsSection.querySelectorAll(".topic-filter");
      Array.prototype.forEach.call(buttons, function (item) {
        item.classList.toggle("active", item === button);
      });
      var cards = topicsSection.querySelectorAll(".topic");
      Array.prototype.forEach.call(cards, function (card) {
        card.hidden = status !== "all" && card.getAttribute("data-status") !== status;
      });
    });
  }

  /* ---------------- 搜索与导航 ---------------- */
  var search = document.getElementById("search");
  var resultCount = document.getElementById("resultCount");
  var empty = document.getElementById("empty");
  var emptyText = document.getElementById("emptyText");
  var nav = document.getElementById("nav");
  var topicsSection = document.getElementById("topics");

  var navLockUntil = 0;
  var hashApplied = false;

  function updateNav() {
    if (!nav) return;
    var buttons = nav.querySelectorAll(".nav-btn");
    Array.prototype.forEach.call(buttons, function (button) {
      var target = button.getAttribute("data-target");
      if (!target && button.getAttribute("href") === "#topics") target = "topics";
      button.classList.toggle("active", target !== null && target === activeCategory);
    });
  }

  function revealActiveNav() {
    if (!nav || !window.matchMedia || !window.matchMedia("(max-width: 760px)").matches) return;
    var active = nav.querySelector(".nav-btn.active");
    if (!active) return;
    var navBox = nav.getBoundingClientRect();
    var buttonBox = active.getBoundingClientRect();
    if (buttonBox.left < navBox.left || buttonBox.right > navBox.right) {
      nav.scrollLeft += (buttonBox.left - navBox.left) - (nav.clientWidth - buttonBox.width) / 2;
    }
  }

  function setActiveNav(target, reveal) {
    var changed = target !== activeCategory;
    activeCategory = target;
    if (changed) updateNav();
    if (reveal) revealActiveNav();
  }

  function targetFromHash() {
    var raw = location.hash.slice(1);
    try { raw = decodeURIComponent(raw); } catch (error) { /* 保留原始值 */ }
    if (raw === "topics") return "topics";
    if (raw.indexOf("cat-") === 0) return raw.slice(4);
    return "";
  }

  function clearHash() {
    if (!location.hash) return;
    try {
      history.replaceState(history.state, "", location.pathname + location.search);
    } catch (error) { /* file:// 等环境忽略 */ }
  }

  function scrollToTarget(target, smooth) {
    if (target === "all") {
      navLockUntil = smooth ? Date.now() + 800 : 0;
      window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
      setActiveNav("all", true);
      return;
    }

    var element = target === "topics" ? topicsSection : document.getElementById("cat-" + target);
    if (!element || element.hidden) return;

    var top = element.getBoundingClientRect().top + window.scrollY - 18;
    if (smooth) {
      navLockUntil = Date.now() + 800;
      window.scrollTo({ top: top, behavior: "smooth" });
    } else {
      var previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, top);
      root.style.scrollBehavior = previousBehavior;
    }
    setActiveNav(target, true);
  }

  function applyHash(smooth) {
    var target = targetFromHash();
    if (!target) return false;
    scrollToTarget(target, smooth);
    return true;
  }

  function filterItems() {
    if (!search) return;
    var raw = search.value.trim();
    var tokens = raw.split(/\s+/).map(normalizeText).filter(Boolean);
    var total = 0;
    var visibleSections = 0;

    categories.forEach(function (category) {
      var section = document.getElementById("cat-" + category.id);
      if (!section) return;
      var links = section.querySelectorAll(".resource");
      var shown = 0;

      Array.prototype.forEach.call(links, function (link) {
        var haystack = link.getAttribute("data-search") || "";
        var match = tokens.every(function (token) { return haystack.indexOf(token) !== -1; });
        link.hidden = !match;
        if (match) shown += 1;
      });

      section.hidden = shown === 0;
      if (shown > 0) visibleSections += 1;
      total += shown;

      var badge = section.querySelector("[data-section-count]");
      if (badge) badge.textContent = pad2(shown) + " 项";

      var navBadge = nav ? nav.querySelector('[data-count-for="' + category.id + '"]') : null;
      if (navBadge) navBadge.textContent = String(tokens.length ? shown : (categoryCounts[category.id] || 0));
    });

    if (resultCount) {
      resultCount.textContent = raw
        ? "找到 " + total + " 项资料"
        : "共 " + resources.length + " 项资料 · " + visibleSections + " 个分类";
    }

    if (empty) empty.style.display = total ? "none" : "block";
    if (emptyText) {
      emptyText.textContent = raw
        ? "没有找到匹配的资料。"
        : "资料库暂时为空，请检查 data/resources.js。";
    }

    if (topicsSection) topicsSection.hidden = Boolean(tokens.length) || !topics.length;

    updateNav();
  }

  if (search) {
    search.addEventListener("input", function () {
      activeCategory = "all";
      clearHash();
      filterItems();
    });
  }

  if (nav) {
    nav.addEventListener("click", function (event) {
      var topicLink = event.target.closest ? event.target.closest('a.nav-btn[href="#topics"]') : null;
      if (topicLink) {
        event.preventDefault();
        var previousScroll = window.scrollY;
        if (search) search.value = "";
        setActiveNav("topics");
        filterItems();
        if (location.hash !== "#topics") {
          try {
            history.pushState({ scrollY: previousScroll }, "", "#topics");
          } catch (error) { /* 忽略 */ }
        }
        scrollToTarget("topics", true);
        return;
      }

      var button = event.target.closest ? event.target.closest(".nav-btn[data-target]") : null;
      if (!button) return;
      var target = button.getAttribute("data-target");
      if (search) search.value = "";
      setActiveNav(target);
      filterItems();
      clearHash();
      scrollToTarget(target, true);
    });
  }

  var scrollTicking = false;
  window.addEventListener("scroll", function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      scrollTicking = false;
      if (Date.now() < navLockUntil) return;
      if (search && search.value.trim()) {
        setActiveNav("all");
        return;
      }

      var offset = window.scrollY + 160;
      var current = "all";
      categories.forEach(function (category) {
        var section = document.getElementById("cat-" + category.id);
        if (section && !section.hidden) {
          var top = section.getBoundingClientRect().top + window.scrollY;
          if (top <= offset) current = category.id;
        }
      });
      if (topicsSection && !topicsSection.hidden) {
        var topicsTop = topicsSection.getBoundingClientRect().top + window.scrollY;
        if (topicsTop <= offset) current = "topics";
      }

      setActiveNav(current);
      if (hashApplied) {
        var hashed = targetFromHash();
        if (hashed && hashed !== current) clearHash();
      }
    });
  }, { passive: true });

  function handleHistory() {
    var target = targetFromHash();
    if (target) {
      scrollToTarget(target, false);
      hashApplied = true;
      return;
    }
    if (location.hash) return; // 其他锚点（如跳到正文 #content）交给浏览器
    var state = history.state;
    if (state && typeof state.scrollY === "number") {
      var previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, state.scrollY);
      root.style.scrollBehavior = previousBehavior;
    } else {
      window.scrollTo({ top: 0, behavior: "auto" });
      setActiveNav("all");
    }
  }
  window.addEventListener("popstate", handleHistory);
  window.addEventListener("hashchange", handleHistory);

  var clearButton = document.getElementById("clear");
  if (clearButton) {
    clearButton.addEventListener("click", function () {
      if (search) {
        search.value = "";
        filterItems();
        search.focus();
      }
    });
  }

  document.addEventListener("keydown", function (event) {
    var tag = event.target && event.target.tagName;
    var typing = tag === "INPUT" || tag === "TEXTAREA" || (event.target && event.target.isContentEditable);

    if (event.key === "/" && !typing) {
      event.preventDefault();
      if (search) search.focus();
      return;
    }
    if ((event.key === "d" || event.key === "D") && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
      if (themeToggle) themeToggle.click();
      return;
    }
    if (event.key === "Escape" && document.activeElement === search && search) {
      if (search.value) {
        search.value = "";
        activeCategory = "all";
        filterItems();
      } else {
        search.blur();
      }
    }
  });

  /* ---------------- 页脚统计 ---------------- */
  var footCount = document.getElementById("footCount");
  if (footCount) footCount.textContent = String(resources.length);
  var footUpdated = document.getElementById("footUpdated");
  if (footUpdated) footUpdated.textContent = data.updated || "—";
  var sideUpdated = document.getElementById("sideUpdated");
  if (sideUpdated) sideUpdated.textContent = "更新于 " + (data.updated || "—");

  /* ---------------- 启动 ---------------- */
  renderNav();
  renderResources();
  renderTopics();
  setupTopicFilters();
  filterItems();

  // 数据渲染完成后再按 hash 定位；load/pageshow 再校正一次，
  // 避免浏览器先按旧布局滚动、内容撑开后又回到首页。
  window.requestAnimationFrame(function () {
    applyHash(false);
    hashApplied = true;
  });
  window.addEventListener("load", function () {
    if (targetFromHash()) applyHash(false);
  });
  window.addEventListener("pageshow", function () {
    if (targetFromHash()) applyHash(false);
  });
})();
