/* Optional reading size, stored on this browser. */
(function () {
  'use strict';
  var key = 'netlab-reading-size';
  var control = document.querySelector('.reading-size-control');
  if (!control) return;
  function applySize(size) {
    if (['normal', 'large', 'extra'].indexOf(size) === -1) size = 'normal';
    document.documentElement.dataset.readingSize = size;
    var input = control.querySelector('input[value="' + size + '"]');
    if (input) input.checked = true;
  }
  var saved = 'normal';
  try { saved = localStorage.getItem(key) || saved; } catch (error) {}
  applySize(saved);
  control.addEventListener('change', function (event) {
    if (event.target.name !== 'reading-size') return;
    applySize(event.target.value);
    try { localStorage.setItem(key, event.target.value); } catch (error) {}
    control.open = false;
    control.querySelector('summary').focus();
  });
  document.addEventListener('click', function (event) {
    if (control.open && !control.contains(event.target)) control.open = false;
  });
  control.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && control.open) {
      event.preventDefault();
      event.stopPropagation();
      control.open = false;
      control.querySelector('summary').focus();
    }
  });
}());
