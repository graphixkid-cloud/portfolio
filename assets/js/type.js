/* No lone last words (Rick's widows & orphans guideline).
 * CSS text-wrap: pretty/balance does most of the work in Chrome and Safari; this backs it up everywhere
 * (Firefox, short paragraphs, long quotes) by joining the last two words of each text block with a
 * non-breaking space, so a final line always holds at least two words. Skips pairs too long to keep
 * together on a phone. */
(function () {
  var NBSP = ' ';
  var blocks = document.querySelectorAll('main p, main li, main dd, main figcaption, main h1, main h2, main h3, main h4, footer p');
  Array.prototype.forEach.call(blocks, function (el) {
    if (el.closest('.ask-root')) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node, last = null;
    while ((node = walker.nextNode())) if (/\S/.test(node.data)) last = node;
    if (!last) return;
    var m = last.data.match(/(\S+)\s+(\S+)\s*$/);
    if (!m || (m[1] + m[2]).length > 22) return;
    var at = last.data.lastIndexOf(m[1]) + m[1].length;
    last.data = last.data.slice(0, at) + last.data.slice(at).replace(/^\s+/, NBSP);
  });
})();
