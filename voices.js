/* =====================================================================
   Talent at Artium: voices. Real words from Artium's artists, floating
   and fading in the background of every avenue.

   Every quote here must be real, said by the person named, and cleared to
   publish. Never write a stand-in. Sources are noted on each line.

     avenue   which avenue it belongs to (atdp, unmute, originals). The portal shows all.
     where    shown under the name

   Use on a page:
     <script src="<portal>/voices.js"></script>
     TAA.voices.mount(document.querySelector('.voices'), { avenue: 'unmute' });
   The layer places each quote where it does not cover anything marked
   data-solid (put that on the things people need to read or click).
   ===================================================================== */
(function () {
  var VOICES = [
    // unMute Hyderabad, from the unMute site (data.js, artist quotes)
    { avenue: 'unmute', name: 'Chinmayee Madha',    where: 'unMute Hyderabad', quote: 'The venue and the song started to have a conversation with me.' },
    { avenue: 'unmute', name: 'Bhavya Tumuluru',    where: 'unMute Hyderabad', quote: 'Finishing this challenging classical piece at the end of my performance gave me a sense of satisfaction and made me feel like a complete musician.' },
    { avenue: 'unmute', name: 'P.T. Gayathri',      where: 'unMute Hyderabad', quote: 'I imagine a peacock, I imagine Lord Krishna. And the raga itself is Vrindavani.' },
    { avenue: 'unmute', name: 'Akshita Pola',       where: 'unMute Hyderabad', quote: 'I want to show them the power of Carnatic music.' },
    { avenue: 'unmute', name: 'Inaya Sharma',       where: 'unMute Hyderabad', quote: 'A song looks very easy, but if you dive deep into the song, then you will know that the song is hard.' },
    { avenue: 'unmute', name: 'Anvitha Gantasala',  where: 'unMute Hyderabad', quote: 'I just tried to own it, and stay in full josh.' },
    { avenue: 'unmute', name: 'Alyna Shaikh',       where: 'unMute Hyderabad', quote: 'The unMute version gave me the freedom to express the emotions in my own way.' },
    // unMute London
    { avenue: 'unmute', name: 'Thanika Varunkumar', where: 'unMute London',    quote: 'In rehearsal I was stuck worrying about the audience and voice glitches. On stage I remembered, the goal isn’t perfection.' },
    // unMute Mumbai
    { avenue: 'unmute', name: 'Abhijeet Thakur and Shrey Jadav', where: 'unMute Mumbai', quote: 'We weren’t going to put this out. It was just for the room. But some things are too good to stay inside a room.' }
    // ATDP and Originals voices go here once collected (see CONTENT-NEEDED.md).
  ];

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CSS = '' +
    '.taa-voices{position:absolute;inset:0;overflow:hidden;pointer-events:none}' +
    '.taa-voice{position:absolute;max-width:min(22ch,70vw);color:var(--voice-ink,#F4ECDF);opacity:0;filter:blur(8px);transform:translateY(14px);' +
      'transition:opacity 1.6s ease,filter 1.8s ease,transform 11s linear}' +
    '.taa-voice.in{opacity:var(--voice-alpha,.62);filter:blur(0);transform:translateY(-16px)}' +
    '.taa-voice.out{opacity:0;filter:blur(6px);transition:opacity 1.4s ease,filter 1.4s ease,transform 11s linear}' +
    '.taa-voice q{display:block;font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-size:clamp(17px,1.55vw,23px);line-height:1.32;quotes:"\\201C" "\\201D"}' +
    '.taa-voice span{display:block;margin-top:10px;font-family:Archivo,system-ui,sans-serif;font-size:12px;letter-spacing:.01em;opacity:.7}' +
    '.taa-voice span b{font-weight:600}' +
    '@media (prefers-reduced-motion:reduce){.taa-voice,.taa-voice.in,.taa-voice.out{transform:none;filter:none;transition:opacity 1.2s ease}}';

  function injectCSS() {
    if (document.getElementById('taa-voices-css')) return;
    var s = document.createElement('style'); s.id = 'taa-voices-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function overlaps(a, b, pad) {
    return !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
  }

  /* mount(el, { avenue, max, every, life, avoid }) returns { stop, start } */
  function mount(el, opts) {
    opts = opts || {};
    injectCSS();
    el.classList.add('taa-voices');
    var list = VOICES.filter(function (v) { return !opts.avenue || opts.avenue === 'all' || v.avenue === opts.avenue; });
    if (!list.length) return { stop: function () {}, start: function () {} };
    var max = opts.max || 2, every = opts.every || 4200, life = opts.life || 9500;
    var avoid = opts.avoid || '[data-solid]';
    var order = list.slice().sort(function () { return Math.random() - 0.5; });
    var idx = 0, live = [], timer = null, running = false;

    function spawn() {
      if (!running || document.hidden || live.length >= max) return;
      var v = order[idx++ % order.length];
      if (live.some(function (l) { return l.v === v; })) return;
      var node = document.createElement('figure');
      node.className = 'taa-voice';
      node.setAttribute('aria-hidden', 'true'); // decoration: screen readers get the content elsewhere
      node.innerHTML = '<q></q><span><b></b>, </span>';
      node.querySelector('q').textContent = v.quote;
      node.querySelector('b').textContent = v.name;
      node.querySelector('span').appendChild(document.createTextNode(v.where));
      node.style.visibility = 'hidden';
      el.appendChild(node);

      var box = el.getBoundingClientRect();
      var w = node.offsetWidth, h = node.offsetHeight;
      var solids = [].slice.call(document.querySelectorAll(avoid)).map(function (s) { return s.getBoundingClientRect(); })
        .concat(live.map(function (l) { return l.node.getBoundingClientRect(); }));
      var spot = null;
      for (var t = 0; t < 40 && !spot; t++) {
        var x = 16 + Math.random() * Math.max(0, box.width - w - 32);
        var y = 16 + Math.random() * Math.max(0, box.height - h - 40);
        var r = { left: box.left + x, top: box.top + y - 16, right: box.left + x + w, bottom: box.top + y + h + 16 };
        if (r.bottom > innerHeight - 76 || r.top < 0) continue;   // keep clear of the avenue pill
        if (!solids.some(function (s) { return overlaps(r, s, 18); })) spot = { x: x, y: y };
      }
      if (!spot) { node.remove(); return; }   // no free room right now: try again on the next tick
      node.style.left = spot.x + 'px'; node.style.top = spot.y + 'px';
      node.style.visibility = '';
      var item = { v: v, node: node };
      live.push(item);
      requestAnimationFrame(function () { requestAnimationFrame(function () { node.classList.add('in'); }); });
      setTimeout(function () {
        node.classList.add('out');
        setTimeout(function () { node.remove(); live = live.filter(function (l) { return l !== item; }); }, 1500);
      }, reduce ? life * 1.4 : life);
    }

    function start() {
      if (running) return;
      running = true;
      setTimeout(spawn, 300);
      setTimeout(spawn, 2300);
      timer = setInterval(spawn, every);
    }
    function stop() {
      running = false; clearInterval(timer);
      live.forEach(function (l) { l.node.classList.add('out'); });
    }
    if (opts.autostart !== false) start();
    return { stop: stop, start: start };
  }

  window.TAA = window.TAA || {};
  window.TAA.voices = { list: VOICES, mount: mount };
})();
