/* MAJSTER SVETA – pictorial signposts; decorative only, no student data changed. */
(function (global) {
  'use strict';
  function enhance(root) {
    if (!root || !root.querySelectorAll) return;
    function put(selector, art, variant) {
      root.querySelectorAll(selector).forEach(el => {
        if (el.querySelector(':scope > .ms-mini-preview')) return;
        const img = document.createElement('img');
        img.className = 'ms-mini-preview'; img.src = 'previews/' + art + '.svg';
        img.alt = ''; img.setAttribute('aria-hidden', 'true');
        img.loading = 'lazy'; img.decoding = 'async';
        el.append(img); el.classList.add('ms-preview-link', variant);
      });
    }
    put('.season-plan > summary','calendar','ms-preview-summary');
    put('.shift-spot [data-ms-action="plan-edit"]','add','ms-preview-action');
    put('.shift-spot [data-ms-action="go"][data-value="dictionary"]','glossary','ms-preview-action');
    put('.skill-shelf > details:first-child > summary','progress','ms-preview-summary');
    put('.skill-shelf > details:nth-child(2) > summary','favourites','ms-preview-summary');
    put('.ms-pocket-tool[data-value="dictionary"]','glossary','ms-preview-pocket');
    put('.ms-pocket-tool[data-value="planner"]','calendar','ms-preview-pocket');
    put('.ms-pocket-tool[data-value="career"]','progress','ms-preview-pocket');
    put('.ms-pocket-tool[data-value="profile"]','progress','ms-preview-pocket');
    put('.ms-skill-library > summary','progress','ms-preview-summary');
    put('.menu-program > summary','progress','ms-preview-summary');
    put('.ms-practice-help > details:first-child > summary','progress','ms-preview-help');
    put('.ms-practice-help > details:nth-child(2) > summary','favourites','ms-preview-help');
  }
  global.MartinLinkPreviews = {enhance};
})(window);