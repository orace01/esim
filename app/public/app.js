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
