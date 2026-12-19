(function () {
  'use strict';

  var header = document.querySelector('[data-site-header]');
  var menuToggle = document.querySelector('[data-nav-toggle]');
  var siteMenu = document.querySelector('[data-site-menu]');
  var navLabel = document.querySelector('[data-nav-label]');
  if (header && menuToggle && siteMenu) {
    var closeMenu = function (restoreFocus) {
      if (!header.classList.contains('menu-open')) return;
      header.classList.remove('menu-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
      if (navLabel) navLabel.textContent = 'Menu';
      if (restoreFocus) menuToggle.focus();
    };
    var openMenu = function () {
      header.classList.add('menu-open');
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', 'Fermer le menu');
      if (navLabel) navLabel.textContent = 'Fermer';
    };
    menuToggle.addEventListener('click', function () {
      if (header.classList.contains('menu-open')) closeMenu(false);
      else openMenu();
    });
    siteMenu.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (link) closeMenu(false);
    });
    document.addEventListener('click', function (event) {
      if (header.classList.contains('menu-open') && !header.contains(event.target)) closeMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu(true);
    });
    var desktopQuery = window.matchMedia('(min-width: 861px)');
    var onViewportChange = function (event) { if (event.matches) closeMenu(false); };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onViewportChange);
    else if (desktopQuery.addListener) desktopQuery.addListener(onViewportChange);
  }

  var searchForm = document.querySelector('[data-destination-search]');
  if (searchForm) {
    var searchInput = searchForm.querySelector('#destination-search');
    var searchPanel = searchForm.querySelector('[data-search-suggestions]');
    var destinations = [];
    try { destinations = JSON.parse(searchForm.getAttribute('data-destinations') || '[]'); } catch (e) { destinations = []; }
    var searchItems = [];
    var activeSearchIndex = -1;
    var normalizeSearch = function (value) {
      return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    };
    var closeSearch = function () {
      searchPanel.hidden = true;
      searchPanel.textContent = '';
      searchItems = [];
      activeSearchIndex = -1;
      searchInput.setAttribute('aria-expanded', 'false');
      searchInput.removeAttribute('aria-activedescendant');
    };
    var setActiveSearch = function (index) {
      if (!searchItems.length) return;
      activeSearchIndex = index;
      searchItems.forEach(function (item, i) {
        item.setAttribute('aria-selected', i === activeSearchIndex ? 'true' : 'false');
        if (i === activeSearchIndex && item.scrollIntoView) item.scrollIntoView({ block: 'nearest' });
      });
      searchInput.setAttribute('aria-activedescendant', searchItems[activeSearchIndex].id);
    };
    var renderSearch = function () {
      var query = searchInput.value.trim();
      if (!query) { closeSearch(); return; }
      var needle = normalizeSearch(query);
      var matches = destinations.map(function (dest, order) {
        var name = normalizeSearch(dest.name);
        var nameEn = normalizeSearch(dest.nameEn);
        var slug = normalizeSearch(dest.slug);
        var code = normalizeSearch(dest.code);
        var region = normalizeSearch(dest.region);
        var score = -1;
        if (name.indexOf(needle) === 0 || nameEn.indexOf(needle) === 0 || slug.indexOf(needle) === 0 || code === needle) score = 0;
        else if (name.indexOf(needle) !== -1 || nameEn.indexOf(needle) !== -1 || slug.indexOf(needle) !== -1 || region.indexOf(needle) !== -1) score = 1;
        return { dest: dest, order: order, score: score };
      }).filter(function (entry) { return entry.score >= 0; })
        .sort(function (a, b) { return a.score - b.score || a.order - b.order; });

      searchPanel.textContent = '';
      searchItems = [];
      activeSearchIndex = -1;
      searchInput.removeAttribute('aria-activedescendant');

      var heading = document.createElement('p');
      heading.className = 'suggestion-heading';
      heading.textContent = 'Destinations';
      searchPanel.appendChild(heading);

      if (!matches.length) {
        var empty = document.createElement('p');
        empty.className = 'suggestion-empty';
        empty.textContent = 'Aucune destination pour « ' + query + ' ». Essayez un pays ou une région.';
        searchPanel.appendChild(empty);
      } else {
        matches.slice(0, 12).forEach(function (entry, index) {
          var dest = entry.dest;
          var link = document.createElement('a');
          link.className = 'suggestion-item';
          link.href = '/esim/' + encodeURIComponent(dest.slug);
          link.id = 'destination-option-' + index;
          link.setAttribute('role', 'option');
          link.setAttribute('aria-selected', 'false');
          link.tabIndex = -1;

          var flag = document.createElement('span');
          flag.className = 'suggestion-flag';
          flag.setAttribute('aria-hidden', 'true');
          flag.textContent = dest.code || '?';

          var body = document.createElement('span');
          body.className = 'suggestion-body';
          var name = document.createElement('span');
          name.className = 'suggestion-name';
          name.textContent = dest.name;
          var meta = document.createElement('span');
          meta.className = 'suggestion-meta';
          var parts = [];
          if (dest.from) parts.push('Dès ' + dest.from);
          if (dest.region) parts.push(dest.region);
          if (dest.packages) parts.push(dest.packages + (dest.packages > 1 ? ' offres' : ' offre'));
          meta.textContent = parts.join(' · ') || 'Voir les offres';
          body.appendChild(name);
          body.appendChild(meta);

          var arrow = document.createElement('span');
          arrow.className = 'suggestion-arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.textContent = '›';

          link.appendChild(flag);
          link.appendChild(body);
          link.appendChild(arrow);
          searchPanel.appendChild(link);
          searchItems.push(link);
        });
      }

      var all = document.createElement('a');
      all.className = 'suggestion-all';
      all.href = '/destinations?q=' + encodeURIComponent(query);
      all.textContent = matches.length ? 'Voir toutes les destinations' : 'Ouvrir la recherche complète';
      searchPanel.appendChild(all);
      searchPanel.hidden = false;
      searchInput.setAttribute('aria-expanded', 'true');
    };

    searchInput.addEventListener('input', renderSearch);
    searchInput.addEventListener('focus', function () {
      if (searchInput.value.trim()) renderSearch();
    });
    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        if (searchPanel.hidden) renderSearch();
        if (!searchPanel.hidden && searchItems.length) {
          event.preventDefault();
          setActiveSearch(activeSearchIndex < 0 ? 0 : (activeSearchIndex + 1) % searchItems.length);
        }
      } else if (event.key === 'ArrowUp') {
        if (!searchPanel.hidden && searchItems.length) {
          event.preventDefault();
          setActiveSearch(activeSearchIndex <= 0 ? searchItems.length - 1 : activeSearchIndex - 1);
        }
      } else if (event.key === 'Enter') {
        if (!searchPanel.hidden && activeSearchIndex >= 0 && searchItems[activeSearchIndex]) {
          event.preventDefault();
          window.location.href = searchItems[activeSearchIndex].href;
        }
      } else if (event.key === 'Escape') {
        if (!searchPanel.hidden) {
          event.preventDefault();
          closeSearch();
        }
      }
    });
    // Garde le focus dans le champ lorsqu'on clique une suggestion (navigation immédiate).
    searchPanel.addEventListener('mousedown', function (event) { event.preventDefault(); });
    searchPanel.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) closeSearch();
    });
    searchForm.addEventListener('focusout', function () {
      window.setTimeout(function () {
        if (!searchForm.contains(document.activeElement)) closeSearch();
      }, 120);
    });
    document.addEventListener('click', function (event) {
      if (!searchPanel.hidden && !searchForm.contains(event.target)) closeSearch();
    });
  }

  var packageForm = document.querySelector('[data-package-form]');
  if (packageForm) {
    var planInputs = Array.prototype.slice.call(packageForm.querySelectorAll('[data-plan-input]'));
    var summaryData = document.querySelector('[data-summary-data]');
    var summaryValidity = document.querySelector('[data-summary-validity]');
    var summaryPerGo = document.querySelector('[data-summary-per-go]');
    var mobileSummaryPlan = document.querySelector('[data-mobile-summary-plan]');
    var summaryDemo = document.querySelector('[data-summary-demo]');

    var updateSelectedPlan = function (input) {
      if (!input) return;
      var data = input.getAttribute('data-data') || '';
      var validity = input.getAttribute('data-validity') || '';
      var price = input.getAttribute('data-price') || '';
      var perGo = input.getAttribute('data-per-go') || '';
      planInputs.forEach(function (planInput) {
        var option = planInput.closest('[data-plan-option]');
        if (option) option.classList.toggle('is-selected', planInput === input);
      });
      if (summaryData) summaryData.textContent = data;
      if (summaryValidity) summaryValidity.textContent = validity;
      if (mobileSummaryPlan) mobileSummaryPlan.textContent = data + ' · ' + validity;
      document.querySelectorAll('[data-summary-price]').forEach(function (element) { element.textContent = price; });
      if (summaryPerGo) {
        summaryPerGo.textContent = perGo;
        summaryPerGo.hidden = !perGo;
      }
      if (summaryDemo) summaryDemo.hidden = input.getAttribute('data-demo') !== '1';
    };

    planInputs.forEach(function (input) {
      input.addEventListener('change', function () { updateSelectedPlan(input); });
    });
    updateSelectedPlan(packageForm.querySelector('[data-plan-input]:checked') || planInputs[0]);
  }

  document.querySelectorAll('[data-copy-target]').forEach(function (button) {
    button.addEventListener('click', function () {
      var target = document.getElementById(button.getAttribute('data-copy-target'));
      if (!target) return;
      var text = target.textContent || '';
      var done = function () {
        var previous = button.textContent;
        button.textContent = 'Copié';
        window.setTimeout(function () { button.textContent = previous; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      } else {
        var range = document.createRange();
        range.selectNodeContents(target);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      }
    });
  });

  document.querySelectorAll('form[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      if (!window.confirm(form.getAttribute('data-confirm') || 'Confirmer cette action ?')) {
        event.preventDefault();
      }
    });
  });

  var statusPanel = document.querySelector('[data-order-poll]');
  if (statusPanel) {
    var token = statusPanel.getAttribute('data-order-poll');
    var currentStatus = statusPanel.getAttribute('data-order-status');
    if (token) {
      var attempts = 0;
      var maxAttempts = 60;
      var poll = function () {
        attempts += 1;
        if (attempts > maxAttempts) return;
        window.setTimeout(function () {
          fetch('/api/orders/' + encodeURIComponent(token) + '/status', { headers: { Accept: 'application/json' } })
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (data) {
              if (data && data.status && data.status !== currentStatus) {
                window.location.reload();
                return;
              }
              poll();
            })
            .catch(function () { poll(); });
        }, 3000);
      };
      poll();
    }
  }
})();
