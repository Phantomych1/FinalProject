// === APPLY SAVED THEME IMMEDIATELY (no white flash) ===
(function () {
  const theme = localStorage.getItem("theme");
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
    document.body.classList.add("dark");
  }
  document.documentElement.classList.add("ready");
})();

$(document).ready(function () {

  /* --- ACTIVE PAGE HIGHLIGHT --- */
  let current = window.location.pathname.split("/").pop();
  if (!current || current === "/" || current === "index" || current === "index/") {
    current = "index.html";
  }

  $(".navbar-nav .link").each(function () {
    const href = $(this).attr("href");
    if (href && href.split("/").pop() === current) {
      $(".navbar-nav .link").removeClass("actv");
      $(this).addClass("actv");
    }
  });

  /* --- INITIAL ANIMATION --- */
  $(".hdr, .wrap, .ftr").css({ opacity: 0, transform: "translateY(20px)" });

  $(".hdr").animate({ opacity: 1, top: 0 }, 200);
  setTimeout(() => $(".wrap").animate({ opacity: 1, top: 0 }, 200), 100);
  setTimeout(() => $(".ftr").animate({ opacity: 1, top: 0 }, 200), 150);

  /* --- SCROLL FADE-IN ANIMATION --- */
  $(".blk, .ask, .card").css({ opacity: 0, position: "relative", top: "20px" });

  if ($(document).height() <= $(window).height() + 50) {
    $(".blk, .ask, .card").css({ opacity: 1, top: 0 });
  }

  function fadeInOnScroll() {
    $(".blk, .ask, .card").each(function () {
      const elemTop = $(this).offset().top;
      const winBottom = $(window).scrollTop() + $(window).height();
      if (elemTop < winBottom - 50 && $(this).css("opacity") == 0) {
        $(this).animate({ opacity: 1, top: 0 }, 250);
      }
    });
  }

  fadeInOnScroll();
  $(window).on("scroll", fadeInOnScroll);

  /* --- FAQ (Help page) SLIDE TOGGLE --- */
  $(".ask").on("click", function () {
    const ans = $(this).next(".ans");
    $(".ans").not(ans).slideUp(200);
    ans.stop(true, true).slideToggle(200);
  });

  /* --- FOOTER SLIDE-IN WHEN VISIBLE --- */
  $(window).on("scroll", function () {
    const footer = $(".ftr");
    const trigger = $(document).height() - $(window).height() - 100;
    if ($(window).scrollTop() > trigger) {
      footer.addClass("visible");
    }
  });

  /* --- AUTO YEAR IN FOOTER --- */
  const year = new Date().getFullYear();
  $(".copy").text(`© ${year} MSG. Powered by Nuraly Zhandossov.`);

  /* --- THEME TOGGLE --- */
  const $themeToggle = $("#theme-toggle");
  const $themeIcon = $themeToggle.find("i").first();

  function updateThemeIcon() {
    if ($("body").hasClass("dark")) {
      $themeIcon.removeClass("fa-moon").addClass("fa-sun");
      $themeToggle.attr("aria-label", "Switch to light theme");
    } else {
      $themeIcon.removeClass("fa-sun").addClass("fa-moon");
      $themeToggle.attr("aria-label", "Switch to dark theme");
    }
  }

  if ($themeToggle.length) {
    updateThemeIcon();
  }

  if ($themeToggle.length) {
    $themeToggle.on("click", function () {
      $("html, body").toggleClass("dark");
      const isDark = $("body").hasClass("dark");
      
      if (isDark) {
        localStorage.setItem("theme", "dark");
      } else {
        localStorage.setItem("theme", "light");
      }
      updateThemeIcon();
    });
  }

  /* === WEATHER WIDGET (Open-Meteo - Free API) === */
  const WEATHER_CACHE = "msg_latest_weather";
  const $weatherWidget = $("#weather-widget");
  const $weatherLoading = $weatherWidget.find(".weather-loading");
  const $weatherInfo = $weatherWidget.find(".weather-info");
  const $weatherTemp = $weatherWidget.find(".weather-temp");
  const $weatherDesc = $weatherWidget.find(".weather-desc");
  const $weatherLocation = $weatherWidget.find(".weather-location");
  const $weatherError = $weatherWidget.find(".weather-error");

  function codeToDesc(code) {
    const map = {
      0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
      45: "Fog", 48: "Depositing rime fog",
      51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
      56: "Light freezing drizzle", 57: "Dense freezing drizzle",
      61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
      66: "Light freezing rain", 67: "Heavy freezing rain",
      71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow",
      80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
      95: "Thunderstorm", 96: "Thunderstorm with slight hail", 99: "Thunderstorm with heavy hail"
    };
    return map[code] || "Unknown";
  }

  function renderWeather(data, coordsLabel) {
    if (!data || !data.current_weather) return;
    const cw = data.current_weather;
    $weatherTemp.text(`${cw.temperature}°C`);
    $weatherDesc.text(`${codeToDesc(cw.weathercode)} • Wind ${cw.windspeed} km/h`);
    $weatherLocation.text(coordsLabel || "");
    $weatherLoading.hide();
    $weatherError.hide();
    $weatherInfo.fadeIn(240);
  }

  function fetchWeather(force = false) {
    $weatherInfo.hide();
    $weatherLoading.show();
    $weatherError.hide();

    const cached = localStorage.getItem(WEATHER_CACHE);
    if (cached && !force) {
      try {
        const parsed = JSON.parse(cached);
        const cacheTime = new Date(parsed.timestamp).getTime();
        const now = new Date().getTime();
        // Cache for 30 minutes
        if (now - cacheTime < 30 * 60 * 1000) {
          renderWeather(parsed.data, parsed.label);
          return;
        }
      } catch (e) {
        localStorage.removeItem(WEATHER_CACHE);
      }
    }

    getCoords().then(({lat, lon, label}) => {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
      fetch(url)
        .then(res => {
          if (!res.ok) throw new Error("Network response was not ok");
          return res.json();
        })
        .then(d => {
          const cacheObj = { 
            data: d, 
            label, 
            timestamp: new Date().toISOString() 
          };
          localStorage.setItem(WEATHER_CACHE, JSON.stringify(cacheObj));
          renderWeather(d, label);
        })
        .catch(err => {
          $weatherLoading.hide();
          $weatherError.text("Could not load weather.").show();
          if (cached) {
            try {
              const obj = JSON.parse(cached);
              renderWeather(obj.data, obj.label);
              $weatherError.text("Showing cached weather (offline).").show();
            } catch (_) {}
          }
          console.error("Weather fetch error:", err);
        });
    }).catch(err => {
      $weatherLoading.hide();
      $weatherError.text("Location unavailable. Using default location.").show();
      // Fallback to Astana, Kazakhstan
      const url = `https://api.open-meteo.com/v1/forecast?latitude=51.1694&longitude=71.4491&current_weather=true`;
      fetch(url)
        .then(res => res.json())
        .then(d => {
          renderWeather(d, "Astana, Kazakhstan (default)");
        })
        .catch(() => {
          $weatherError.text("Weather service unavailable.").show();
        });
      console.error("Geolocation error:", err);
    });
  }

  function getCoords() {
    return new Promise((resolve, reject) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
          const lat = pos.coords.latitude.toFixed(4);
          const lon = pos.coords.longitude.toFixed(4);
          resolve({ lat, lon, label: `Your location` });
        }, () => {
          reject(new Error("Geolocation denied"));
        }, { timeout: 5000 });
      } else {
        reject(new Error("Geolocation not supported"));
      }
    });
  }

  $("#refresh-weather").on("click", function () { 
    $(this).prop("disabled", true);
    fetchWeather(true);
    setTimeout(() => $(this).prop("disabled", false), 2000);
  });

  $("#save-weather").on("click", function () {
    const temp = $weatherTemp.text();
    const desc = $weatherDesc.text();
    const loc = $weatherLocation.text();
    if (!temp) return alert("No weather to save.");
    let favs = JSON.parse(localStorage.getItem("msg_favorite_weather") || "[]");
    favs.unshift({ temp, desc, loc, date: new Date().toLocaleString() });
    localStorage.setItem("msg_favorite_weather", JSON.stringify(favs.slice(0, 50)));
    $(this).html('<i class="fas fa-check"></i> Saved').prop("disabled", true);
    setTimeout(() => $(this).html('<i class="fas fa-heart"></i> Save').prop("disabled", false), 1500);
  });

  $("#copy-weather").on("click", function () {
    const text = `${$weatherTemp.text()} — ${$weatherDesc.text()} (${$weatherLocation.text()})`;
    navigator.clipboard.writeText(text).then(() => {
      $(this).html('<i class="fas fa-check"></i> Copied!').prop("disabled", true);
      setTimeout(() => $(this).html('<i class="fas fa-copy"></i> Copy').prop("disabled", false), 1500);
    }).catch(() => {
      alert("Could not copy to clipboard");
    });
  });

  if ($weatherWidget.length) fetchWeather();

  /* === QUOTE WIDGET (API Ninjas) === */
  const QUOTE_CACHE = "msg_daily_quote";
  const $quoteWidget = $("#quote-widget");
  const $quoteLoading = $quoteWidget.find(".quote-loading");
  const $quoteText = $quoteWidget.find(".quote-text");
  const $quoteAuthor = $quoteWidget.find(".quote-author");
  const $quoteError = $quoteWidget.find(".quote-error");

  function renderQuote(quote, author) {
    $quoteText.text(`"${quote}"`);
    $quoteAuthor.text(`— ${author}`);
    $quoteLoading.hide();
    $quoteError.hide();
    $quoteWidget.find(".quote").fadeIn(300);
  }

  function fetchQuote(force = false) {
    $quoteWidget.find(".quote").hide();
    $quoteLoading.show();
    $quoteError.hide();

    const cached = localStorage.getItem(QUOTE_CACHE);
    if (cached && !force) {
      try {
        const parsed = JSON.parse(cached);
        const cacheDate = new Date(parsed.date).toDateString();
        const today = new Date().toDateString();
        if (cacheDate === today) {
          renderQuote(parsed.quote, parsed.author);
          return;
        }
      } catch (e) {
        localStorage.removeItem(QUOTE_CACHE);
      }
    }

    // Using Quotable API (free, no key needed)
    fetch("https://api.quotable.io/random?tags=inspirational|motivational")
      .then(res => {
        if (!res.ok) throw new Error("Network error");
        return res.json();
      })
      .then(data => {
        const cacheObj = {
          quote: data.content,
          author: data.author,
          date: new Date().toISOString()
        };
        localStorage.setItem(QUOTE_CACHE, JSON.stringify(cacheObj));
        renderQuote(data.content, data.author);
      })
      .catch(err => {
        $quoteLoading.hide();
        $quoteError.text("Could not load quote.").show();
        if (cached) {
          try {
            const obj = JSON.parse(cached);
            renderQuote(obj.quote, obj.author);
            $quoteError.text("Showing cached quote (offline).").show();
          } catch (_) {}
        }
        console.error("Quote fetch error:", err);
      });
  }

  $("#refresh-quote").on("click", function () {
    $(this).prop("disabled", true);
    fetchQuote(true);
    setTimeout(() => $(this).prop("disabled", false), 2000);
  });

  $("#save-quote").on("click", function () {
    const quote = $quoteText.text();
    const author = $quoteAuthor.text();
    if (!quote) return alert("No quote to save.");
    let favs = JSON.parse(localStorage.getItem("msg_favorite_quotes") || "[]");
    favs.unshift({ quote, author, date: new Date().toLocaleString() });
    localStorage.setItem("msg_favorite_quotes", JSON.stringify(favs.slice(0, 50)));
    $(this).html('<i class="fas fa-check"></i> Saved').prop("disabled", true);
    setTimeout(() => $(this).html('<i class="fas fa-heart"></i> Save').prop("disabled", false), 1500);
  });

  $("#copy-quote").on("click", function () {
    const text = `${$quoteText.text()} ${$quoteAuthor.text()}`;
    navigator.clipboard.writeText(text).then(() => {
      $(this).html('<i class="fas fa-check"></i> Copied!').prop("disabled", true);
      setTimeout(() => $(this).html('<i class="fas fa-copy"></i> Copy').prop("disabled", false), 1500);
    }).catch(() => {
      alert("Could not copy to clipboard");
    });
  });

  if ($quoteWidget.length) fetchQuote();

  /* === ADVANCED FORM VALIDATION (Contact Page) === */
  const $form = $("#form");
  const $nameInput = $("#name");
  const $emailInput = $("#email");
  const $msgInput = $("#msg");
  const $successMsg = $(".msg.ok");

  function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }

  function showError($input) {
    $input.addClass("error");
    $input.closest(".grp").find(".err").fadeIn(200);
  }

  function hideError($input) {
    $input.removeClass("error");
    $input.closest(".grp").find(".err").fadeOut(200);
  }

  // Real-time validation
  $nameInput.on("input", function () {
    if ($(this).val().trim().length >= 2) {
      hideError($(this));
    }
  });

  $emailInput.on("input", function () {
    if (validateEmail($(this).val().trim())) {
      hideError($(this));
    }
  });

  $msgInput.on("input", function () {
    if ($(this).val().trim().length >= 10) {
      hideError($(this));
    }
  });

  if ($form.length) {
    $form.on("submit", function (e) {
      e.preventDefault();
      
      let isValid = true;
      $successMsg.hide();

      // Validate name
      if ($nameInput.val().trim().length < 2) {
        showError($nameInput);
        isValid = false;
      } else {
        hideError($nameInput);
      }

      // Validate email
      if (!validateEmail($emailInput.val().trim())) {
        showError($emailInput);
        isValid = false;
      } else {
        hideError($emailInput);
      }

      // Validate message
      if ($msgInput.val().trim().length < 10) {
        showError($msgInput);
        $msgInput.closest(".grp").find(".err").text("Message must be at least 10 characters");
        isValid = false;
      } else {
        hideError($msgInput);
      }

      if (isValid) {
        // Save to local storage
        const formData = {
          name: $nameInput.val().trim(),
          email: $emailInput.val().trim(),
          message: $msgInput.val().trim(),
          timestamp: new Date().toLocaleString()
        };
        
        let submissions = JSON.parse(localStorage.getItem("msg_form_submissions") || "[]");
        submissions.unshift(formData);
        localStorage.setItem("msg_form_submissions", JSON.stringify(submissions.slice(0, 100)));

        // Show success
        $successMsg.fadeIn(300);
        $form[0].reset();
        
        // Hide success after 3 seconds
        setTimeout(() => {
          $successMsg.fadeOut(300);
        }, 3000);
      }
    });
  }

  /* === VIEW FAVORITES (optional enhancement) === */
  $("#view-favorites").on("click", function () {
    const weather = JSON.parse(localStorage.getItem("msg_favorite_weather") || "[]");
    const quotes = JSON.parse(localStorage.getItem("msg_favorite_quotes") || "[]");
    const submissions = JSON.parse(localStorage.getItem("msg_form_submissions") || "[]");
    
    let content = `<h3>Saved Weather (${weather.length})</h3>`;
    weather.slice(0, 5).forEach(w => {
      content += `<p>${w.temp} - ${w.desc} (${w.date})</p>`;
    });
    
    content += `<h3>Saved Quotes (${quotes.length})</h3>`;
    quotes.slice(0, 3).forEach(q => {
      content += `<p>${q.quote} ${q.author} (${q.date})</p>`;
    });

    alert(content || "No favorites saved yet!");
  });

});