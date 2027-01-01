/* ============================================================
   reviews.js — avis des utilisateurs (accueil + formulaire local)
   Aucun envoi de notification / message : stockage local uniquement.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const REVIEWS_KEY = "joudada.reviews";
  const LAST_PROMPT_KEY = "joudada.review_last_prompted_count";
  const GENERATED_KEY = "joudada.generated_fiche_ids";
  const STAR_SVG =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z"/></svg>';

  const DEFAULT_REVIEWS = [
    {
      avatar: "assets/images/avatars/avatar-1.svg",
      rating: 5,
      name: { fr: "Fatima Zahra", en: "Fatima Zahra", ar: "فاطمة الزهراء" },
      role: { fr: "Enseignante primaire", en: "Primary school teacher", ar: "أستاذة التعليم الابتدائي" },
      city: { fr: "Casablanca", en: "Casablanca", ar: "الدار البيضاء" },
      text: {
        fr: "Les joudadas sont prêtes en quelques minutes et bien structurées. Je gagne un temps fou pour préparer mes cours.",
        en: "Lesson plans are ready in minutes and well structured. I save so much time preparing my classes.",
        ar: "الجذاذات جاهزة في دقائق وبشكل منظم. أوفر وقتا كبيرا في تحضير دروسي."
      }
    },
    {
      avatar: "assets/images/avatars/avatar-2.svg",
      rating: 5,
      name: { fr: "Youssef Benali", en: "Youssef Benali", ar: "يوسف بنعلي" },
      role: { fr: "Professeur de maths", en: "Maths teacher", ar: "أستاذ الرياضيات" },
      city: { fr: "Rabat", en: "Rabat", ar: "الرباط" },
      text: {
        fr: "J'utilise Fiches.ma pour mes classes de collège. Le téléchargement Word et PDF est très pratique.",
        en: "I use Fiches.ma for my middle school classes. Downloading in Word and PDF is very handy.",
        ar: "أستعمل Fiches.ma لأقسام الإعدادي. التنزيل بصيغة Word وPDF عملي جدا."
      }
    },
    {
      avatar: "assets/images/avatars/avatar-3.svg",
      rating: 5,
      name: { fr: "Khadija El Amrani", en: "Khadija El Amrani", ar: "خديجة العمراني" },
      role: { fr: "Enseignante de français", en: "French teacher", ar: "أستاذة اللغة الفرنسية" },
      city: { fr: "Marrakech", en: "Marrakech", ar: "مراكش" },
      text: {
        fr: "Les fiches sont claires et adaptées au programme marocain. Mes élèves accrochent beaucoup mieux.",
        en: "The plans are clear and match the Moroccan curriculum. My students are much more engaged.",
        ar: "الجذاذات واضحة ومناسبة للمقرر المغربي. التلاميذ يتفاعلون بشكل أفضل."
      }
    },
    {
      avatar: "assets/images/avatars/avatar-4.svg",
      rating: 5,
      name: { fr: "Mehdi Ait Ali", en: "Mehdi Ait Ali", ar: "مهدي آيت علي" },
      role: { fr: "Professeur de SVT", en: "Biology teacher", ar: "أستاذ علوم الحياة والأرض" },
      city: { fr: "Agadir", en: "Agadir", ar: "أكادير" },
      text: {
        fr: "La génération en arabe et le sens RTL fonctionnent parfaitement. Un vrai gain de temps.",
        en: "Arabic generation and RTL direction work perfectly. A real time saver.",
        ar: "التوليد بالعربية واتجاه RTL يعملان بشكل ممتاز. توفير حقيقي للوقت."
      }
    },
    {
      avatar: "assets/images/avatars/avatar-5.svg",
      rating: 4,
      name: { fr: "Salma Berrada", en: "Salma Berrada", ar: "سلمى برادة" },
      role: { fr: "Enseignante primaire", en: "Primary school teacher", ar: "أستاذة التعليم الابتدائي" },
      city: { fr: "Fès", en: "Fès", ar: "فاس" },
      text: {
        fr: "Interface simple et rapide, et on peut changer le niveau et la matière facilement.",
        en: "Simple and fast interface, and changing grade and subject is easy.",
        ar: "واجهة بسيطة وسريعة، ويمكن تغيير المستوى والمادة بسهولة."
      }
    },
    {
      avatar: "assets/images/avatars/avatar-6.svg",
      rating: 5,
      name: { fr: "Rachid El Mansouri", en: "Rachid El Mansouri", ar: "رشيد المنصوري" },
      role: { fr: "Professeur de physique", en: "Physics teacher", ar: "أستاذ الفيزياء" },
      city: { fr: "Tanger", en: "Tanger", ar: "طنجة" },
      text: {
        fr: "Très utile pour préparer les séances et garder mes fiches organisées. Je recommande.",
        en: "Very useful to prepare lessons and keep my plans organized. I recommend it.",
        ar: "مفيد جدا لتحضير الحصص وتنظيم جذاذاتي. أنصح به."
      }
    }
  ];

  function t(key) {
    return NS.i18n.t(key);
  }

  function esc(value) {
    return NS.escapeHtml(value == null ? "" : value);
  }

  function loc(value, lang) {
    if (!value) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.fr || value.en || "";
  }

  function getOwnReviews() {
    try {
      const arr = JSON.parse(localStorage.getItem(REVIEWS_KEY) || "[]");
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (r) {
        return r && typeof r.text === "string" && r.text.trim();
      });
    } catch (e) {
      return [];
    }
  }

  function saveOwnReview(review) {
    try {
      const own = getOwnReviews();
      const index = own.findIndex(function (r) {
        return r.id === "own-local";
      });
      if (index >= 0) own[index] = review;
      else own.unshift(review);
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(own.slice(0, 3)));
    } catch (e) {}
  }

  function pickAvatar(name) {
    const str = String(name || "Fiches.ma");
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) % 6;
    return "assets/images/avatars/avatar-" + (hash + 1) + ".svg";
  }

  function starsHtml(rating) {
    let html = '<div class="review-stars" aria-hidden="true">';
    for (let i = 1; i <= 5; i++) {
      html += '<span class="review-star' + (i <= rating ? " is-on" : "") + '">' + STAR_SVG + "</span>";
    }
    return html + "</div>";
  }

  function cardHtml(review) {
    return (
      '<article class="review-card' + (review.own ? " is-own" : "") + '">' +
      '<div class="review-card-head">' +
      '<img class="review-avatar" src="' + esc(review.avatar) + '" alt="' + esc(review.name) + '" width="48" height="48" loading="lazy">' +
      '<div class="review-author">' +
      '<strong dir="auto">' + esc(review.name) + "</strong>" +
      '<span dir="auto">' + esc(review.role) + (review.city ? " · " + esc(review.city) : "") + "</span>" +
      "</div>" +
      "</div>" +
      starsHtml(review.rating) +
      '<p class="review-text" dir="auto">' + esc(review.text) + "</p>" +
      (review.own ? '<span class="review-own-badge">' + esc(t("reviews.ownBadge")) + "</span>" : "") +
      "</article>"
    );
  }

  function renderHome() {
    const grid = document.getElementById("reviews-grid");
    if (!grid) return;
    const lang = NS.i18n.locale();
    const own = getOwnReviews().map(function (r) {
      return {
        name: r.name || t("reviews.anonymous"),
        role: t("reviews.ownRole"),
        city: "",
        avatar: String(r.avatar || pickAvatar(r.name)).replace("assets/img/", "assets/images/"),
        rating: Number(r.rating) || 5,
        text: r.text,
        own: true
      };
    });
    const defaults = DEFAULT_REVIEWS.map(function (r) {
      return {
        name: loc(r.name, lang),
        role: loc(r.role, lang),
        city: loc(r.city, lang),
        avatar: r.avatar,
        rating: r.rating,
        text: loc(r.text, lang),
        own: false
      };
    });
    grid.innerHTML = own.concat(defaults).map(cardHtml).join("");
    const cta = document.getElementById("open-review-btn");
    if (cta) cta.textContent = t(getOwnReviews().length ? "reviews.update" : "reviews.cta");
  }

  function closeModal() {
    const modal = document.getElementById("review-modal");
    if (modal) modal.remove();
    document.body.classList.remove("modal-open");
  }

  function openModal() {
    if (document.getElementById("review-modal")) return;
    const existing = getOwnReviews()[0] || null;
    const user = NS.session && NS.session.get ? NS.session.get() : null;
    let rating = existing && existing.rating ? Number(existing.rating) : 5;

    const overlay = document.createElement("div");
    overlay.id = "review-modal";
    overlay.className = "auth-gate review-gate";
    overlay.innerHTML =
      '<div class="auth-gate-card review-modal-card" role="dialog" aria-modal="true" aria-label="' + esc(t("reviews.modalTitle")) + '">' +
      '<button class="review-close" type="button" data-review-close aria-label="Fermer">✕</button>' +
      '<div class="review-modal-icon" aria-hidden="true">' + STAR_SVG + "</div>" +
      "<h2>" + esc(t("reviews.modalTitle")) + "</h2>" +
      '<p class="review-modal-sub">' + esc(t("reviews.modalSubtitle")) + "</p>" +
      '<form id="review-form" class="review-form" novalidate>' +
      '<div class="review-stars-input" role="radiogroup" aria-label="' + esc(t("reviews.ratingRequired")) + '">' +
      [1, 2, 3, 4, 5]
        .map(function (n) {
          return (
            '<button class="review-star-btn' + (n <= rating ? " is-on" : "") + '" type="button" role="radio" ' +
            'aria-checked="' + (n === rating ? "true" : "false") + '" data-star="' + n + '" aria-label="' + n + ' / 5">' +
            STAR_SVG + "</button>"
          );
        })
        .join("") +
      "</div>" +
      '<div class="field">' +
      '<label for="review-name">' + esc(t("reviews.name")) + "</label>" +
      '<input class="input" id="review-name" type="text" maxlength="60" placeholder="' +
      esc(t("reviews.namePlaceholder")) + '" value="' +
      esc(existing ? existing.name : user && user.name ? user.name : "") + '">' +
      "</div>" +
      '<div class="field">' +
      '<label for="review-text">' + esc(t("reviews.text")) + "</label>" +
      '<textarea class="textarea" id="review-text" maxlength="500" required placeholder="' +
      esc(t("reviews.textPlaceholder")) + '">' +
      esc(existing ? existing.text : "") + "</textarea>" +
      "</div>" +
      '<p class="review-form-error hidden" id="review-error"></p>' +
      '<div class="review-form-actions">' +
      '<button class="btn btn-primary" type="submit">' + esc(t("reviews.submit")) + "</button>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-review-close>' + esc(t("reviews.later")) + "</button>" +
      "</div>" +
      "</form>" +
      "</div>";

    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");

    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || (event.target.closest && event.target.closest("[data-review-close]"))) {
        closeModal();
      }
    });
    document.addEventListener("keydown", function onKey(event) {
      if (event.key === "Escape" && document.getElementById("review-modal")) {
        closeModal();
        document.removeEventListener("keydown", onKey);
      }
    });
    Array.prototype.forEach.call(overlay.querySelectorAll(".review-star-btn"), function (btn) {
      btn.addEventListener("click", function () {
        rating = Number(btn.getAttribute("data-star")) || 5;
        Array.prototype.forEach.call(overlay.querySelectorAll(".review-star-btn"), function (b) {
          const n = Number(b.getAttribute("data-star"));
          b.classList.toggle("is-on", n <= rating);
          b.setAttribute("aria-checked", n === rating ? "true" : "false");
        });
      });
    });

    const form = overlay.querySelector("#review-form");
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const text = (overlay.querySelector("#review-text").value || "").trim();
      const nameInput = overlay.querySelector("#review-name");
      const name =
        (nameInput.value || "").trim() ||
        (user && user.name ? user.name : "") ||
        t("reviews.anonymous");
      const err = overlay.querySelector("#review-error");
      if (!rating) {
        err.textContent = t("reviews.ratingRequired");
        err.classList.remove("hidden");
        return;
      }
      if (!text) {
        err.textContent = t("reviews.textRequired");
        err.classList.remove("hidden");
        return;
      }
      saveOwnReview({
        id: "own-local",
        name: name,
        text: text.slice(0, 500),
        rating: rating,
        avatar: existing && existing.avatar ? existing.avatar : pickAvatar(name),
        created_at: new Date().toISOString()
      });
      closeModal();
      renderHome();
      const section = document.getElementById("reviews-section");
      if (section && typeof section.scrollIntoView === "function") {
        setTimeout(function () {
          section.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    });
  }

  function recordGenerated(id) {
    try {
      const raw = JSON.parse(localStorage.getItem(GENERATED_KEY) || "[]");
      const list = Array.isArray(raw) ? raw : [];
      if (id && list.indexOf(id) < 0) list.push(id);
      localStorage.setItem(GENERATED_KEY, JSON.stringify(list.slice(-100)));
      return list.length;
    } catch (e) {
      return 0;
    }
  }

  function initHome() {
    renderHome();
    const cta = document.getElementById("open-review-btn");
    if (cta) cta.addEventListener("click", openModal);
    document.addEventListener("joudada:locale", renderHome);
  }

  function initGenerated() {
    if (document.body.getAttribute("data-page") !== "joudada") return;
    if (!NS.getParam || NS.getParam("created") !== "1") return;
    const id = NS.getParam("id") || "";
    const count = recordGenerated(id);
    if (getOwnReviews().length) return;
    let lastPrompted = 0;
    try {
      lastPrompted = Number(localStorage.getItem(LAST_PROMPT_KEY) || "0") || 0;
    } catch (e) {
      lastPrompted = 0;
    }
    if (count < 2 || count - lastPrompted < 2) return;
    let tries = 0;
    const timer = setInterval(function () {
      tries++;
      if (getOwnReviews().length) {
        clearInterval(timer);
        return;
      }
      const blocking = document.querySelector(".auth-gate, .joudada-modal, #maintenance-screen, .gate-screen, .modal-open");
      if (!blocking && tries >= 2) {
        clearInterval(timer);
        try {
          localStorage.setItem(LAST_PROMPT_KEY, String(count));
        } catch (e) {}
        openModal();
        return;
      }
      if (tries >= 25) clearInterval(timer);
    }, 600);
  }

  NS.ready(function () {
    initHome();
    initGenerated();
  });
})();
