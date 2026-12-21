/* ==========================================================================
   个人简历网站 · 交互脚本
   技术要点：数据驱动渲染、IntersectionObserver、事件委托、
            剪贴板 API、弹窗焦点管理、requestAnimationFrame 节流
   ========================================================================== */
(function () {
  "use strict";

  const profile = window.PROFILE || {};
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- 工具函数 ---------------- */
  const escapeHTML = (value) =>
    String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));

  const safeUrl = (value) => {
    const url = String(value == null ? "" : value).trim();
    return /^https?:\/\//i.test(url) ? url : "";
  };

  const isPlaceholder = (value) => {
    const text = String(value == null ? "" : value).trim();
    return !text || /待填写|你的姓名|YOUR NAME/i.test(text);
  };

  const getInitials = (name) => {
    const clean = String(name || "").replace(/\s+/g, "");
    if (isPlaceholder(name)) return "DS";
    if (/[\u4e00-\u9fff]/.test(clean)) return clean.slice(0, 2);
    return clean.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "DS";
  };

  /* ---------------- 数据渲染 ---------------- */
  function applyProfile() {
    $$("[data-profile]").forEach((element) => {
      const key = element.dataset.profile;
      if (!(key in profile)) return;
      const value = profile[key];
      element.textContent = value || "待填写";
    });

    const selfEvaluation = $("#selfEvaluation");
    if (selfEvaluation) {
      selfEvaluation.textContent = profile.selfEvaluation || "自我评价待补充。";
    }

    const name = profile.name || "你的姓名";
    if (!isPlaceholder(name)) {
      document.title = `${name} | 个人简历`;
    }

    // 头像：有照片显示照片，否则显示姓名首字母 / 默认字母徽章
    const photo = $("#avatarPhoto");
    const monogram = $("#avatarMonogram");
    if (monogram) monogram.textContent = getInitials(name);
    if (photo && profile.photo) {
      photo.src = profile.photo;
      photo.alt = `${name}的个人照片`;
      photo.hidden = false;
      if (monogram) monogram.hidden = true;
      photo.addEventListener("error", () => {
        photo.hidden = true;
        if (monogram) monogram.hidden = false;
      }, { once: true });
    }
  }

  function renderCourses() {
    const list = $("#courseList");
    if (!list) return;
    list.innerHTML = (profile.courses || [])
      .map((course) => `<li class="chip">${escapeHTML(course)}</li>`)
      .join("");
  }

  function renderAwards() {
    const grid = $("#awardGrid");
    if (!grid) return;

    const medal = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M8.6 13.4 7 22l5-3 5 3-1.6-8.6"/><path d="m10 9 1.4 1.4L14 7.8"/></svg>';
    const trophy = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v5a4 4 0 0 1-8 0V3zM8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 12v5M8 21h8M9 17h6"/></svg>';

    grid.innerHTML = (profile.awards || []).map((award, index) => `
      <article class="award-card reveal">
        <span class="award-card__ribbon">${escapeHTML(award.level || "")}${award.prize ? ` · ${escapeHTML(award.prize)}` : ""}</span>
        <div class="award-card__icon" aria-hidden="true">${index === 0 ? medal : trophy}</div>
        <p class="award-card__kicker">HONOR ${String(index + 1).padStart(2, "0")}</p>
        <h3>${escapeHTML(award.title || "")}</h3>
        <p class="award-card__summary">${escapeHTML(award.summary || "")}</p>
        <div class="award-tags">
          ${(award.tags || []).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}
        </div>
      </article>
    `).join("");
  }

  function projectVisualMarkup(visual) {
    if (visual === "agent") {
      return `
        <div class="agent-mock" aria-hidden="true">
          <div class="agent-mock__bar"><span></span><span></span><span></span><b>AGENT WORKBENCH</b></div>
          <div class="agent-mock__user">帮我规划一周的 Java 学习计划</div>
          <div class="agent-mock__step">
            <span>01</span>
            <div><small>PLAN</small><p>解析目标 · 生成计划 · 整理输出</p></div>
          </div>
          <div class="agent-mock__step">
            <span>02</span>
            <div><small>TOOL · make_schedule</small><p>7 天学习计划已生成</p></div>
          </div>
          <div class="agent-mock__answer"><small>ANSWER</small>已生成 7 天 Java 学习计划…</div>
          <div class="agent-mock__tags"><span>Plan</span><span>Tool Call</span><span>Trace</span></div>
        </div>
      `;
    }

    if (visual === "snake") {
      return `
        <div class="snake-mock" aria-hidden="true">
          <div class="snake-mock__hud"><span>SCORE <b>12</b></span><span>LEVEL <b>3</b></span></div>
          <div class="snake-mock__board">
            <span class="snake-mock__bubble" style="--x:1;--y:2"></span>
            <span class="snake-mock__bubble" style="--x:7;--y:8"></span>
            <span class="snake-mock__bubble" style="--x:8;--y:4"></span>
            <span class="snake-mock__seg" style="--x:3;--y:5"></span>
            <span class="snake-mock__seg" style="--x:4;--y:5"></span>
            <span class="snake-mock__seg" style="--x:5;--y:5"></span>
            <span class="snake-mock__seg snake-mock__seg--head" style="--x:6;--y:5"></span>
            <span class="snake-mock__food" style="--x:8;--y:2"></span>
          </div>
          <div class="snake-mock__footer">DEEP SEA SNAKE</div>
        </div>
      `;
    }

    return `
      <div class="project-mock" aria-hidden="true">
        <div class="project-mock__bar">
          <span></span><span></span><span></span>
          <b>动物健康数据面板</b>
        </div>
        <div class="project-mock__stats">
          <div><small>疾病知识</small><strong>分类检索</strong></div>
          <div><small>健康管理</small><strong>风险提示</strong></div>
        </div>
        <div class="project-mock__chart">
          <div class="project-mock__chart-head"><span>监测趋势</span><em>示意</em></div>
          <svg viewBox="0 0 300 110" preserveAspectRatio="none">
            <path class="mock-area" d="M0,82 C40,70 52,42 92,56 C132,70 152,22 192,42 C232,62 252,24 300,32 L300,110 L0,110 Z"/>
            <path class="mock-line" d="M0,82 C40,70 52,42 92,56 C132,70 152,22 192,42 C232,62 252,24 300,32"/>
            <circle cx="92" cy="56" r="4"/>
            <circle cx="192" cy="42" r="4"/>
            <circle cx="300" cy="32" r="4"/>
          </svg>
        </div>
        <div class="project-mock__tags"><span>知识库</span><span>咨询</span><span>数据</span></div>
      </div>
    `;
  }

  function renderProjects() {
    const list = $("#projectList");
    if (!list) return;

    list.innerHTML = (profile.projects || []).map((project) => {
      const link = safeUrl(project.link);
      const repo = safeUrl(project.repo);
      return `
      <article class="project-card reveal">
        <div class="project-card__visual">
          <span class="project-card__number" aria-hidden="true">${escapeHTML(project.number || "01")}</span>
          ${projectVisualMarkup(project.visual)}
        </div>
        <div class="project-card__content">
          <div class="tag-row">
            <span class="tag tag--teal">${escapeHTML(project.type || "项目")}</span>
            <span class="tag">${escapeHTML(project.role || "成员")}</span>
            ${(project.tags || []).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}
          </div>
          <h3>${escapeHTML(project.title || "")}</h3>
          <p class="project-card__summary">${escapeHTML(project.summary || "")}</p>
          <ul class="project-points">
            ${(project.responsibilities || []).map((item) => `<li>${escapeHTML(item)}</li>`).join("")}
          </ul>
          <div class="project-links">
            <button class="link-btn" type="button" data-open-project="${escapeHTML(project.id || "")}">
              查看项目详情
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </button>
            ${link ? `<a class="link-btn link-btn--accent" href="${escapeHTML(link)}" target="_blank" rel="noopener">在线体验
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7M21 3l-9 9M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>
            </a>` : ""}
            ${repo ? `<a class="link-btn" href="${escapeHTML(repo)}" target="_blank" rel="noopener">查看源码
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 9-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/></svg>
            </a>` : ""}
          </div>
        </div>
      </article>
    `;
    }).join("");
  }

  function renderCampus() {
    const list = $("#campusList");
    if (!list) return;

    const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/><path d="M8.5 12.5 11 15l4.5-5"/></svg>';

    list.innerHTML = (profile.campus || []).map((item) => `
      <article class="campus-card reveal">
        <div class="campus-card__icon" aria-hidden="true">${icon}</div>
        <div class="campus-card__content">
          <div class="tag-row">
            <span class="tag tag--teal">校园经历</span>
            <span class="tag">${escapeHTML(item.role || "成员")}</span>
          </div>
          <h3>${escapeHTML(item.title || "")}</h3>
          <p>${escapeHTML(item.summary || "")}</p>
          <ul class="campus-points">
            ${(item.responsibilities || []).map((point) => `<li>${escapeHTML(point)}</li>`).join("")}
          </ul>
          <div class="tag-row">
            ${(item.tags || []).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}
          </div>
        </div>
      </article>
    `).join("");
  }

  function renderSkills() {
    const bars = $("#skillBars");
    if (!bars) return;

    bars.innerHTML = (profile.skills || []).map((skill) => {
      const level = Math.max(0, Math.min(100, Number(skill.level) || 0));
      return `
        <div class="skill-row" data-level="${level}">
          <div class="skill-row__head">
            <span>${escapeHTML(skill.name || "")}</span>
            <span>${level}%</span>
          </div>
          <div class="skill-bar"><span class="skill-bar__fill"></span></div>
        </div>
      `;
    }).join("");
  }

  function renderCertificates() {
    const list = $("#certList");
    if (!list) return;

    const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';

    list.innerHTML = (profile.certificates || []).map((certificate) => `
      <li class="cert-item">
        <span class="cert-item__icon" aria-hidden="true">${check}</span>
        <span class="cert-item__text">
          <strong>${escapeHTML(certificate.title || "")}</strong>
          <span>${escapeHTML(certificate.detail || "")}</span>
        </span>
      </li>
    `).join("");
  }

  /* ---------------- 联系方式链接 ---------------- */
  function initContactLinks() {
    $$(".contact-card__value").forEach((element) => {
      element.classList.toggle("is-placeholder", isPlaceholder(element.textContent));
    });

    $$("[data-href]").forEach((element) => {
      const value = element.textContent.trim();
      const type = element.dataset.href;

      if (isPlaceholder(value)) {
        element.setAttribute("href", "#");
        element.classList.add("is-placeholder");
        element.addEventListener("click", (event) => event.preventDefault());
        return;
      }

      element.classList.remove("is-placeholder");
      if (type === "tel") {
        element.setAttribute("href", `tel:${value.replace(/[^\d+]/g, "")}`);
      } else if (type === "mailto") {
        element.setAttribute("href", `mailto:${value}`);
      }
    });

    const githubLink = $("#githubLink");
    if (githubLink) {
      const github = String(profile.github || "").trim();
      if (/^https?:\/\//i.test(github)) {
        githubLink.href = github;
        githubLink.hidden = false;
      } else {
        githubLink.hidden = true;
      }
    }
  }

  /* ---------------- 提示条 / 复制 ---------------- */
  let toastTimer = null;

  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  function legacyCopy(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    let success = false;
    try {
      success = document.execCommand("copy");
    } catch (error) {
      success = false;
    }
    textarea.remove();
    return success;
  }

  async function copyText(text) {
    if (!text) return false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        return legacyCopy(text);
      }
    }
    return legacyCopy(text);
  }

  function initCopyButtons() {
    const buttons = $$("[data-copy]");
    buttons.forEach((button) => {
      const selector = button.dataset.copy;
      const target = selector ? $(selector) : null;
      const value = target ? target.textContent.trim() : "";
      const unavailable = !target || isPlaceholder(value);

      if (unavailable) {
        button.disabled = true;
        button.title = "请先在 assets/js/profile.js 中填写真实信息";
        return;
      }

      button.addEventListener("click", async () => {
        const success = await copyText(value);
        showToast(success ? "已复制到剪贴板" : "复制失败，请手动选择文本");
      });
    });
  }

  /* ---------------- 首屏打字机 ---------------- */
  function initTyping() {
    const element = $("#typedRole");
    if (!element) return;

    const roles = Array.isArray(profile.roles) && profile.roles.length
      ? profile.roles.filter(Boolean)
      : ["数据科学与大数据技术", "校青协志愿者"];

    if (reduceMotion) {
      element.textContent = roles[0];
      return;
    }

    let roleIndex = 0;
    let charIndex = 0;
    let deleting = false;

    const tick = () => {
      const current = roles[roleIndex];
      element.textContent = current.slice(0, charIndex);

      if (!deleting) {
        if (charIndex < current.length) {
          charIndex += 1;
          window.setTimeout(tick, 72);
        } else {
          deleting = true;
          window.setTimeout(tick, 1500);
        }
      } else if (charIndex > 0) {
        charIndex -= 1;
        window.setTimeout(tick, 34);
      } else {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        window.setTimeout(tick, 360);
      }
    };

    tick();
  }

  /* ---------------- 气泡装饰 ---------------- */
  function initBubbles() {
    const container = $("#bubbles");
    if (!container || reduceMotion) return;

    const count = window.innerWidth < 700 ? 8 : 16;
    for (let index = 0; index < count; index += 1) {
      const bubble = document.createElement("span");
      bubble.className = "bubble";
      const size = 8 + Math.random() * 44;
      bubble.style.width = `${size}px`;
      bubble.style.height = `${size}px`;
      bubble.style.left = `${Math.random() * 100}%`;
      bubble.style.animationDuration = `${12 + Math.random() * 16}s`;
      bubble.style.animationDelay = `${-Math.random() * 26}s`;
      bubble.style.opacity = `${0.25 + Math.random() * 0.4}`;
      bubble.style.setProperty("--drift", `${(Math.random() - 0.5) * 120}px`);
      container.appendChild(bubble);
    }
  }

  /* ---------------- 滚动显现 ---------------- */
  function initReveal() {
    const items = $$(".reveal");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        instance.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    items.forEach((item) => observer.observe(item));
  }

  /* ---------------- 技能条 ---------------- */
  function initSkillBars() {
    const rows = $$(".skill-row");
    if (!rows.length) return;

    const fill = (row) => {
      const level = Math.max(0, Math.min(100, Number(row.dataset.level) || 0));
      const bar = row.querySelector(".skill-bar__fill");
      if (bar) bar.style.width = `${level}%`;
    };

    if (reduceMotion || !("IntersectionObserver" in window)) {
      rows.forEach(fill);
      return;
    }

    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        fill(entry.target);
        instance.unobserve(entry.target);
      });
    }, { threshold: 0.55 });

    rows.forEach((row) => observer.observe(row));
  }

  /* ---------------- 头像倾斜 ---------------- */
  function initTilt() {
    if (reduceMotion || !window.matchMedia) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const element = $("[data-tilt]");
    if (!element) return;

    const reset = () => {
      element.style.setProperty("--rx", "0deg");
      element.style.setProperty("--ry", "0deg");
    };

    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      element.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
      element.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
    });

    element.addEventListener("pointerleave", reset);
  }

  /* ---------------- 导航 / 滚动进度 ---------------- */
  function initScrollUI() {
    const header = $("#siteHeader");
    const progress = $("#scrollProgress");
    const toTop = $("#toTop");
    const sections = $$("main section[id]");
    const navLinks = $$(".nav__link");
    let ticking = false;

    const update = () => {
      const scrollY = window.scrollY || window.pageYOffset;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const percent = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;

      if (header) header.classList.toggle("is-scrolled", scrollY > 30);
      if (progress) progress.style.width = `${Math.min(100, Math.max(0, percent))}%`;
      if (toTop) toTop.classList.toggle("is-visible", scrollY > 640);

      const probe = scrollY + 130;
      let currentId = "home";
      sections.forEach((section) => {
        const top = section.getBoundingClientRect().top + scrollY;
        if (top <= probe && section.id) currentId = section.id;
      });

      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${currentId}`;
        link.classList.toggle("is-active", isActive);
        if (isActive) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });

      ticking = false;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  function initMobileNav() {
    const header = $("#siteHeader");
    const toggle = $("#navToggle");
    const list = $("#navList");
    if (!header || !toggle || !list) return;

    const setOpen = (open) => {
      header.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
      document.body.classList.toggle("nav-open", open);
    };

    toggle.addEventListener("click", () => setOpen(!header.classList.contains("is-open")));

    list.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && header.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860 && header.classList.contains("is-open")) setOpen(false);
    });
  }

  /* ---------------- 项目弹窗 ---------------- */
  function initModal() {
    const modal = $("#projectModal");
    if (!modal) return;

    const title = $("#modalTitle");
    const summary = $("#modalSummary");
    const meta = $("#modalMeta");
    const points = $("#modalPoints");
    const note = $("#modalNote");
    const modalLinks = $("#modalLinks");
    let lastFocused = null;
    let closeTimer = null;

    const open = (projectId) => {
      const project = (profile.projects || []).find((item) => item.id === projectId);
      if (!project) return;

      title.textContent = project.title || "项目详情";
      summary.textContent = project.summary || "";
      meta.innerHTML = [
        project.type ? `<span class="tag tag--teal">${escapeHTML(project.type)}</span>` : "",
        project.role ? `<span class="tag">${escapeHTML(project.role)}</span>` : "",
        ...(project.tags || []).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`)
      ].join("");
      points.innerHTML = (project.responsibilities || [])
        .map((item) => `<li>${escapeHTML(item)}</li>`)
        .join("");

      const link = safeUrl(project.link);
      const repo = safeUrl(project.repo);
      if (modalLinks) {
        modalLinks.innerHTML = [
          link ? `<a class="btn btn--primary" href="${escapeHTML(link)}" target="_blank" rel="noopener">在线体验</a>` : "",
          repo ? `<a class="btn btn--ghost" href="${escapeHTML(repo)}" target="_blank" rel="noopener">查看源码</a>` : ""
        ].join("");
        modalLinks.hidden = !link && !repo;
      }

      note.textContent = project.note || "";
      note.hidden = !project.note;

      lastFocused = document.activeElement;
      window.clearTimeout(closeTimer);
      modal.hidden = false;
      window.requestAnimationFrame(() => modal.classList.add("is-open"));
      document.body.classList.add("modal-open");

      const closeButton = $(".modal__close", modal);
      if (closeButton) window.setTimeout(() => closeButton.focus(), 80);
    };

    const close = () => {
      modal.classList.remove("is-open");
      document.body.classList.remove("modal-open");
      closeTimer = window.setTimeout(() => {
        modal.hidden = true;
      }, 320);
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    document.addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-open-project]");
      if (openButton) {
        open(openButton.dataset.openProject);
        return;
      }
      if (event.target.closest("[data-close-modal]")) close();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || modal.hidden) return;
      close();
    });

    modal.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const focusable = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
        .filter((element) => !element.disabled && element.offsetParent !== null);
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------------- 打印 / 其他 ---------------- */
  function initMisc() {
    const printButton = $("#printResume");
    if (printButton) {
      printButton.addEventListener("click", () => window.print());
    }

    const year = $("#footerYear");
    if (year) year.textContent = String(new Date().getFullYear());

    const qr = $("#siteQr");
    if (qr) {
      qr.addEventListener("error", () => {
        const card = qr.closest(".qr-card");
        if (card) card.hidden = true;
      }, { once: true });
    }
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    applyProfile();
    renderCourses();
    renderAwards();
    renderProjects();
    renderCampus();
    renderSkills();
    renderCertificates();
    initContactLinks();
    initCopyButtons();
    initTyping();
    initBubbles();
    initReveal();
    initSkillBars();
    initTilt();
    initScrollUI();
    initMobileNav();
    initModal();
    initMisc();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
