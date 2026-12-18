(function () {
  'use strict';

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
