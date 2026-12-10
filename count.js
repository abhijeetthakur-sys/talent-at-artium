/* Talent at Artium: visit and click counting, for every avenue.
   Loaded by avenues.js, so portal, ATDP, unMute, Originals and The Stage are all counted without
   touching each page. Uses GoatCounter (goatcounter.com): no cookies, no personal data, no consent
   banner needed. The dashboard is at https://artium-talent.goatcounter.com (set ENDPOINT below if the
   account name ever changes).

   What is counted:
     visits         every page, per site (host + path, so "/" on unMute and "/" on the portal stay apart)
     switch/a-to-b  a click that moves between avenues (data-avenue-link)
     switcher/open  the "Talent at Artium" button
     out/<host>     any click that leaves Artium's sites: streaming platforms, YouTube, newsletters,
                    the "Book a free class" page
     play/<song>    a song played on Originals
     anything with  data-count="name" on it, or TAA.count('name') from a script (plays, card opens)
   Nothing is counted on localhost, so testing doesn't pollute the numbers. */
(function () {
  var ENDPOINT = 'https://artium-talent.goatcounter.com/count';
  var OWN = /(^|\.)(talent-at-artium|artiumunmute|artium-stage|artium-newsletters)\.vercel\.app$/;
  var me = document.querySelector('script[data-avenue]');
  var here = (me && me.getAttribute('data-avenue')) || 'site';
  var queue = [], ready = false;

  window.goatcounter = window.goatcounter || {};
  window.goatcounter.endpoint = ENDPOINT;
  window.goatcounter.path = function (p) { return location.host.replace(/^www\./, '') + p; };

  var s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.setAttribute('data-goatcounter', ENDPOINT);
  s.onload = function () { ready = true; queue.splice(0).forEach(send); };
  document.head.appendChild(s);

  function send(name) {
    var gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: here + '/' + name, title: name, event: true });
  }
  function count(name) { if (!name) return; ready ? send(name) : queue.push(name); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('a,button,[data-count],[data-avenue-link],[data-taa-open]');
    if (!t) return;
    var named = t.closest('[data-count]');
    if (named) { count(named.getAttribute('data-count')); return; }
    var pl = t.closest('[data-play],[data-playall]');   // Originals song players
    if (pl) { count('play/' + (pl.getAttribute('data-play') || 'all-' + pl.getAttribute('data-playall'))); return; }
    var go = t.closest('[data-avenue-link]');
    if (go) { count('switch/' + here + '-to-' + go.getAttribute('data-avenue-link')); return; }
    if (t.closest('[data-taa-open]')) { count('switcher/open'); return; }
    var a = t.closest('a[href]');
    if (a) {
      try {
        var u = new URL(a.href, location.href);
        if (/^https?:$/.test(u.protocol) && u.host !== location.host && !OWN.test(u.hostname)) count('out/' + u.hostname.replace(/^www\./, ''));
      } catch (err) {}
    }
  }, true);

  window.TAA = window.TAA || {};
  window.TAA.count = count;
})();
