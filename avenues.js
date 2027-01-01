/* =====================================================================
   Talent at Artium: the avenue switcher.
   One file, loaded by every avenue (portal, ATDP, unMute, Originals, The Stage):

     <script src="https://<portal>/avenues.js" data-avenue="unmute"></script>

   Put it in <head> (not deferred) so the arrival cover is up before the page paints.
   Options on the script tag:
     data-avenue     which avenue this page belongs to (talent, atdp, unmute, originals, stage)
     data-pill       "off" to hide the floating pill (e.g. when the page has its own button
                     that calls TAA.open()); "mobile" to show it on phones only
     data-corner     where the pill floats: "bl" (default), "br", "tl", "tr"
     data-hide       avenues to leave out of this site's menu and pill, comma-separated
                     (e.g. data-hide="atdp"). The current site is never hidden. Default: none.
     data-outside    "off" to leave out the Outside button (every avenue has one: it walks the
                     visitor back out of this avenue's room to the Talent building)
     data-outside-at where it sits: "bl" (default), "br", "tl", "tr" (a page whose own
                     controls live bottom left can move it)
     data-arrive-to  a CSS selector for the page's own hero logo. On arrival from another
                     avenue, the logo on the cover moves onto it and the cover dissolves, so the
                     hand-off is one continuous logo. Without it, the cover lifts away.

   Any link on the page with data-avenue-link="<key>" gets the transition too. Add data-avenue-deep to land on the
   link's own address (an artist, a song) instead of the avenue's front page.
   window.TAA = { avenues, byKey, current, go(key, event), open(), close(), outside(event) }
   Names, colours, logos and links live only here: change an avenue once, every site follows.

   Leaving: a ring of the destination's colour sweeps out from the click, its ground follows,
   and the screen settles on the destination's real logo, in its own colours.
   Arriving (?via=<from>): the same ground and logo cover the page, then hand over to it.
   ===================================================================== */
(function () {
  var me = document.currentScript;
  var BASE = me && me.src ? me.src.replace(/avenues\.js(\?.*)?$/, '') : '/';

  /* visit and click counting (count.js, GoatCounter), loaded from the portal so every avenue is counted */
  try { var cs = document.createElement('script'); cs.async = true; cs.src = BASE + 'count.js'; document.head.appendChild(cs); } catch (err) {}

  /* The unMute logo is inline (not a file) so it can appear on the unMute site's first frame:
     the portal and unMute are on different domains, and browsers don't share their caches. */
  var UNMUTE_SVG = '<svg aria-hidden="true" focusable="false" viewBox="0 0 645 229" fill="none" xmlns="http://www.w3.org/2000/svg"> <rect class="bar" x="71" y="144.479" width="29" height="5" rx="2.5" fill="#4B28E3"/> <rect class="bar" x="71" y="136.479" width="29" height="5" rx="2.5" fill="#762ECE"/> <rect class="bar" x="71" y="128.479" width="29" height="5" rx="2.5" fill="#B43DB3"/> <rect class="bar" x="71" y="120.479" width="29" height="5" rx="2.5" fill="#C658BF"/> <rect class="bar" x="71" y="112.479" width="29" height="5" rx="2.5" fill="#D379D4"/> <path d="M278.74 74.8469C291.725 74.8469 302.026 78.78 309.643 86.6461C317.384 94.5123 321.255 105.438 321.255 119.422V180.479H289.415V123.73C289.415 116.987 287.605 111.805 283.984 108.185C280.488 104.439 275.618 102.566 269.375 102.566C263.132 102.566 258.2 104.439 254.58 108.185C251.083 111.805 249.335 116.987 249.335 123.73V180.479H217.496V123.73C217.496 116.987 215.686 111.805 212.065 108.185C208.569 104.439 203.699 102.566 197.456 102.566C191.213 102.566 186.281 104.439 182.66 108.185C179.164 111.805 177.416 116.987 177.416 123.73V180.479H145.389V75.9706H177.416V89.0809C180.662 84.7108 184.908 81.2772 190.152 78.78C195.396 76.1579 201.327 74.8469 207.944 74.8469C215.81 74.8469 222.803 76.5325 228.921 79.9037C235.164 83.2749 240.033 88.082 243.529 94.325C247.15 88.5815 252.082 83.8992 258.325 80.2783C264.568 76.6573 271.373 74.8469 278.74 74.8469Z" fill="currentColor"/> <path d="M446.85 75.9706V180.479H414.824V166.244C411.577 170.864 407.145 174.61 401.526 177.482C396.032 180.229 389.914 181.602 383.172 181.602C375.181 181.602 368.126 179.854 362.008 176.358C355.89 172.737 351.145 167.556 347.774 160.813C344.403 154.071 342.717 146.142 342.717 137.027V75.9706H374.556V132.72C374.556 139.712 376.367 145.143 379.988 149.014C383.609 152.884 388.478 154.82 394.596 154.82C400.839 154.82 405.771 152.884 409.392 149.014C413.013 145.143 414.824 139.712 414.824 132.72V75.9706H446.85Z" fill="currentColor"/> <path d="M528.102 153.321V180.479H511.808C500.196 180.479 491.144 177.669 484.651 172.05C478.158 166.307 474.912 157.005 474.912 144.144V102.566H462.176V75.9706H474.912V50.4991H506.938V75.9706H527.915V102.566H506.938V144.519C506.938 147.64 507.688 149.888 509.186 151.261C510.684 152.635 513.181 153.321 516.677 153.321H528.102Z" fill="currentColor"/> <path d="M644.456 126.539C644.456 129.536 644.269 132.657 643.894 135.903H571.413C571.912 142.396 573.973 147.391 577.594 150.887C581.339 154.258 585.897 155.944 591.266 155.944C599.257 155.944 604.813 152.572 607.935 145.83H642.021C640.273 152.697 637.089 158.878 632.47 164.372C627.975 169.865 622.294 174.173 615.426 177.295C608.559 180.416 600.88 181.977 592.39 181.977C582.151 181.977 573.036 179.792 565.045 175.422C557.054 171.052 550.811 164.809 546.316 156.693C541.821 148.577 539.574 139.087 539.574 128.225C539.574 117.362 541.759 107.872 546.129 99.7565C550.624 91.6405 556.867 85.3975 564.858 81.0274C572.849 76.6573 582.026 74.4723 592.39 74.4723C602.503 74.4723 611.493 76.5949 619.359 80.8402C627.225 85.0854 633.344 91.1411 637.714 99.0073C642.209 106.873 644.456 116.051 644.456 126.539ZM611.68 118.111C611.68 112.617 609.807 108.247 606.062 105.001C602.316 101.754 597.634 100.131 592.015 100.131C586.646 100.131 582.089 101.692 578.343 104.813C574.722 107.935 572.474 112.367 571.6 118.111H611.68Z" fill="currentColor"/> <path d="M29.1007 107.55V179.025C29.1007 186.173 30.8592 191.675 34.3762 195.532C37.8932 199.39 43.0554 201.319 49.8625 201.319C56.6697 201.319 61.8885 199.39 65.519 195.532C69.1495 191.675 70.9647 186.173 70.9647 179.025V152.249H100.065V178.855C100.065 189.519 97.7963 198.539 93.2582 205.913C88.7201 213.288 82.5937 218.847 74.8789 222.591C67.2775 226.335 58.7686 228.207 49.352 228.207C39.9354 228.207 31.4832 226.392 23.9953 222.761C16.6208 219.017 10.778 213.458 6.46681 206.084C2.1556 198.596 0 189.519 0 178.855V107.55H29.1007Z" fill="currentColor"/> <path d="M96.2134 75.8271C107.708 75.8271 116.857 79.5805 123.66 87.0872C130.58 94.4766 134.04 104.681 134.04 117.7V179.979H104.131V121.747C104.131 115.179 102.43 110.076 99.0285 106.44C95.627 102.804 91.0526 100.986 85.3053 100.986C79.558 100.986 74.9836 102.804 71.5821 106.44C68.1807 110.076 66.4799 115.179 66.4799 121.747V175.056H36.3945V76.8828H66.4799V89.9022C69.5295 85.5624 73.6347 82.1609 78.7956 79.6978C83.9564 77.1174 89.7624 75.8271 96.2134 75.8271Z" fill="currentColor"/> <circle cx="51.3953" cy="175.915" r="15.0008" fill="currentColor"/> <path d="M49.117 53.037C47.3657 53.037 45.709 52.8003 44.147 52.327C42.585 51.8537 41.1887 51.1673 39.958 50.268C38.7273 49.3213 37.7333 48.1617 36.976 46.789C36.266 45.369 35.911 43.7123 35.911 41.819C35.911 39.405 36.3843 37.4407 37.331 35.926C38.2777 34.364 39.5557 33.1807 41.165 32.376C42.8217 31.5713 44.6913 31.027 46.774 30.743C48.8567 30.4117 51.034 30.246 53.306 30.246H60.619C60.619 28.5893 60.3587 27.1693 59.838 25.986C59.3173 24.7553 58.489 23.785 57.353 23.075C56.2643 22.365 54.8443 22.01 53.093 22.01C51.957 22.01 50.892 22.152 49.898 22.436C48.9513 22.6727 48.123 23.075 47.413 23.643C46.7503 24.1637 46.277 24.85 45.993 25.702H37.118C37.4493 23.7613 38.112 22.1047 39.106 20.732C40.1473 19.312 41.4017 18.1523 42.869 17.253C44.3837 16.3537 46.0403 15.691 47.839 15.265C49.6377 14.7917 51.46 14.555 53.306 14.555C58.7493 14.555 62.7017 16.117 65.163 19.241C67.6717 22.365 68.926 26.7433 68.926 32.376V52.54H61.258L61.045 47.712C59.9563 49.3213 58.6547 50.5047 57.14 51.262C55.6253 52.0193 54.158 52.4927 52.738 52.682C51.318 52.9187 50.111 53.037 49.117 53.037ZM50.821 46.008C52.7143 46.008 54.3947 45.653 55.862 44.943C57.3293 44.233 58.489 43.239 59.341 41.961C60.2403 40.683 60.69 39.2157 60.69 37.559V36.352H53.874C52.738 36.352 51.602 36.3993 50.466 36.494C49.3773 36.5413 48.3833 36.7307 47.484 37.062C46.5847 37.346 45.851 37.7957 45.283 38.411C44.7623 39.0263 44.502 39.902 44.502 41.038C44.502 42.174 44.786 43.097 45.354 43.807C45.9693 44.517 46.7503 45.0613 47.697 45.44C48.691 45.8187 49.7323 46.008 50.821 46.008Z" fill="currentColor"/> <path d="M77.1958 52.54V15.123H85.0768L85.5738 20.022C86.5205 18.602 87.5855 17.5133 88.7688 16.756C89.9995 15.9513 91.3012 15.3833 92.6738 15.052C94.0938 14.7207 95.5138 14.555 96.9338 14.555C97.4545 14.555 97.9278 14.555 98.3538 14.555C98.8272 14.555 99.2058 14.5787 99.4898 14.626V22.862H97.2178C94.7565 22.862 92.6738 23.3353 90.9698 24.282C89.2658 25.2287 87.9878 26.5777 87.1358 28.329C86.2838 30.0803 85.8578 32.234 85.8578 34.79V52.54H77.1958Z" fill="currentColor"/> <path d="M123.063 52.54C120.034 52.54 117.525 52.1377 115.537 51.333C113.596 50.5283 112.129 49.2267 111.135 47.428C110.188 45.6293 109.715 43.2153 109.715 40.186V22.791H103.964V15.123H109.715V4.686H118.377V15.123H127.11V22.791H118.377V39.05C118.377 40.9433 118.708 42.387 119.371 43.381C120.034 44.375 121.525 44.872 123.844 44.872H126.826V52.54H123.063Z" fill="currentColor"/> <path d="M132.873 52.54V15.123H141.535V52.54H132.873ZM137.204 10.792C135.547 10.792 134.222 10.295 133.228 9.301C132.234 8.307 131.737 7.00533 131.737 5.396C131.737 3.834 132.257 2.556 133.299 1.562C134.34 0.520666 135.642 0 137.204 0C138.718 0 140.02 0.496999 141.109 1.491C142.197 2.485 142.742 3.78667 142.742 5.396C142.742 7.00533 142.221 8.307 141.18 9.301C140.138 10.295 138.813 10.792 137.204 10.792Z" fill="currentColor"/> <path d="M166.472 53.037C161.076 53.037 156.935 51.6407 154.047 48.848C151.207 46.0553 149.787 41.7953 149.787 36.068V15.123H158.449V35.5C158.449 37.488 158.71 39.2157 159.23 40.683C159.798 42.1503 160.674 43.2863 161.857 44.091C163.088 44.8483 164.626 45.227 166.472 45.227C168.46 45.227 170.022 44.8247 171.158 44.02C172.342 43.168 173.17 42.0083 173.643 40.541C174.117 39.0737 174.353 37.3933 174.353 35.5V15.123H183.015V36.068C183.015 41.9373 181.548 46.2447 178.613 48.99C175.726 51.688 171.679 53.037 166.472 53.037Z" fill="currentColor"/> <path d="M191.253 52.54V15.123H199.205L199.773 19.383C200.72 18.105 201.738 17.1347 202.826 16.472C203.962 15.762 205.122 15.265 206.305 14.981C207.536 14.697 208.696 14.555 209.784 14.555C212.151 14.555 214.163 15.0283 215.819 15.975C217.523 16.9217 218.849 18.3417 219.795 20.235C220.742 18.9097 221.807 17.8447 222.99 17.04C224.174 16.188 225.428 15.5727 226.753 15.194C228.079 14.768 229.475 14.555 230.942 14.555C233.83 14.555 236.149 15.1703 237.9 16.401C239.652 17.5843 240.93 19.241 241.734 21.371C242.539 23.4537 242.941 25.844 242.941 28.542V52.54H234.279V31.311C234.279 30.3643 234.232 29.3703 234.137 28.329C234.043 27.2877 233.782 26.3173 233.356 25.418C232.978 24.5187 232.41 23.785 231.652 23.217C230.895 22.649 229.83 22.365 228.457 22.365C227.085 22.365 225.949 22.6727 225.049 23.288C224.197 23.856 223.487 24.637 222.919 25.631C222.399 26.5777 222.02 27.6427 221.783 28.826C221.594 29.962 221.499 31.098 221.499 32.234V52.54H212.837V31.24C212.837 30.3407 212.766 29.394 212.624 28.4C212.53 27.3587 212.293 26.3883 211.914 25.489C211.583 24.5423 211.015 23.785 210.21 23.217C209.453 22.649 208.388 22.365 207.015 22.365C205.027 22.365 203.513 22.9093 202.471 23.998C201.477 25.0867 200.791 26.412 200.412 27.974C200.081 29.536 199.915 31.027 199.915 32.447V52.54H191.253Z" fill="currentColor"/> </svg>';

  var AVENUES = [
    { key: 'talent',    name: 'Talent at Artium', verb: 'Start here', line: 'The Talent building: every avenue under one roof.',            url: BASE + 'building/',                                   color: '#F4ECDF', ink: '#170C14',
      ground: '#050306', logo: BASE + 'img/brand/artium-crest.svg', logoSize: 'height:min(26vh,190px)', label: 'Talent at Artium' },
    { key: 'atdp',      name: 'ATDP',             verb: 'Train',      line: 'Invitation-only grooming for Artium’s most promising learners.', room: 'the practice rooms', url: BASE + 'atdp/',                        color: '#E8A33D', ink: '#170C14',
      ground: '#170C14', logo: BASE + 'img/brand/atdp-mark.png', logoSize: 'width:min(62vw,420px)', label: 'Artium Talent Programme' },
    { key: 'unmute',    name: 'unMute',           verb: 'Perform',    line: 'One evening, one city, Artium’s learners on a real stage.',  room: 'the live room', url: 'https://artiumunmute.vercel.app/',    color: '#E00073', ink: '#FFFFFF',
      ground: '#16120F', svg: UNMUTE_SVG, logoSize: 'width:min(84vw,760px)', label: 'artium unMute' },
    { key: 'originals', name: 'Originals',        verb: 'Release',    line: 'Artium’s own label. Real releases, on every platform.',       room: 'the recording studio', url: BASE + 'originals/',                   color: '#4C6FFF', ink: '#FFFFFF',
      ground: '#170C14', logo: BASE + 'img/brand/originals-logo-white.png', logoSize: 'width:min(72vw,520px)', label: 'Artium Originals' },
    { key: 'stage',     name: 'The Stage',        verb: 'Read',       line: 'The stories behind every session, show and release.',          room: 'the newsletter room', url: 'https://artium-stage.vercel.app/',    color: '#9B82F4', ink: '#170C14' }
  ];
  var byKey = {};
  AVENUES.forEach(function (a) { byKey[a.key] = a; });

  function guessCurrent() {
    var h = location.hostname;
    if (/unmute/i.test(h)) return 'unmute';
    if (/stage/i.test(h)) return 'stage';
    if (/\/atdp\//.test(location.pathname)) return 'atdp';
    if (/\/originals\//.test(location.pathname)) return 'originals';
    return 'talent';
  }
  var current = (me && me.getAttribute('data-avenue')) || guessCurrent();
  var arriveTo = me && me.getAttribute('data-arrive-to');
  var hidden = ((me && me.getAttribute('data-hide')) || '').toLowerCase().split(/[\s,]+/).filter(Boolean);
  function listed(a) { return a.key === current || hidden.indexOf(a.key) < 0; }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DISPLAY = "'Archivo', system-ui, -apple-system, sans-serif";
  var EASE = 'cubic-bezier(.76,0,.24,1)', OUT = 'cubic-bezier(.16,1,.3,1)';

  /* ---- fonts: the switcher speaks Archivo on every site ---- */
  if (!document.querySelector('link[data-taa-font]')) {
    var lf = document.createElement('link');
    lf.rel = 'stylesheet'; lf.setAttribute('data-taa-font', '');
    lf.href = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap';
    document.head.appendChild(lf);
  }

  /* an avenue's mark: its real logo in its own colours, or its name if it has none */
  function mark(a) {
    var m = document.createElement('div');
    m.setAttribute('role', 'img'); m.setAttribute('aria-label', a.label || a.name);
    if (a.svg || a.logo) {
      m.style.cssText = a.logoSize + ';color:#fff;line-height:0;will-change:transform,opacity';
      if (a.svg) { m.innerHTML = a.svg; var s = m.firstChild; s.style.cssText = 'display:block;width:100%;height:auto;overflow:visible'; }
      else { var im = new Image(); im.src = a.logo; im.alt = ''; im.decoding = 'sync'; im.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain'; m.appendChild(im); }
    } else {
      m.textContent = a.name;
      m.style.cssText = 'font-family:' + DISPLAY + ';font-weight:800;font-stretch:125%;text-transform:uppercase;letter-spacing:-.01em;font-size:clamp(44px,11vw,180px);line-height:.9;text-align:center;color:' + a.ink;
    }
    return m;
  }
  function hasMark(a) { return !!(a.svg || a.logo); }

  /* ---- arrival: cover the page in this avenue's ground and logo, then hand over ---- */
  var params = new URLSearchParams(location.search);
  var via = params.get('via');
  if (via && byKey[current] && !reduce) {
    var here = byKey[current];
    var html = document.documentElement;
    html.classList.add('taa-arriving', 'taa-arrived'); // taa-arrived stays, so page CSS can skip its own entrance
    var cover = document.createElement('div');
    cover.setAttribute('aria-hidden', 'true');
    cover.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;pointer-events:none;' +
      'background:' + (hasMark(here) ? here.ground : here.color) + ';clip-path:inset(0 0 0 0)';
    var logo = mark(here);
    cover.appendChild(logo);
    html.appendChild(cover); // into <html> itself: there is no <body> yet, and this paints with the first frame
    var lifted = false;
    // back out to the building: it plays its own pull-back from the room's window, so the cover just fades into it
    var quick = params.has('from');
    var lift = function () {
      if (lifted) return; lifted = true;
      if (quick) {
        logo.style.transition = 'opacity .3s ease'; logo.style.opacity = '0';
        cover.style.transition = 'opacity .6s ease .1s'; cover.style.opacity = '0';
        setTimeout(done, 750);
        return;
      }
      var target = arriveTo && document.querySelector(arriveTo);
      var tr = target && target.getBoundingClientRect();
      if (tr && tr.width > 0) {
        // one logo: the cover's moves onto the page's own, then the cover dissolves around it
        var lr = logo.getBoundingClientRect();
        var k = tr.width / lr.width;
        logo.style.transformOrigin = '0 0';
        logo.style.transition = 'transform .9s ' + OUT;
        logo.style.transform = 'translate(' + (tr.left - lr.left) + 'px,' + (tr.top - lr.top) + 'px) scale(' + k + ')';
        cover.style.transition = 'background-color .7s ease .35s';
        cover.style.backgroundColor = 'transparent';
        setTimeout(function () { logo.style.transition = 'opacity .45s ease'; logo.style.opacity = '0'; }, 950);
        setTimeout(done, 1450);
      } else {
        // the curtain lifts and carries the logo up with it
        logo.style.transition = 'opacity .55s ease .15s,transform .95s ' + EASE;
        logo.style.opacity = '0'; logo.style.transform = 'translateY(-22vh)';
        cover.style.transition = 'clip-path .95s ' + EASE;
        cover.style.clipPath = 'inset(0 0 100% 0)';
        setTimeout(done, 1000);
      }
    };
    var done = function () { cover.remove(); html.classList.remove('taa-arriving'); html.style.background = ''; };
    var arriveReady = function () {
      // wait for the logo image (if any) and the fonts, but never long
      var waits = [];
      var im = logo.querySelector('img');
      if (im && im.decode) waits.push(im.decode().catch(function () {}));
      if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
      var go = function () { setTimeout(lift, 160); };
      if (window.Promise && waits.length) Promise.race([Promise.all(waits), new Promise(function (r) { setTimeout(r, 600); })]).then(go); else go();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arriveReady); else arriveReady();
    // never hold the cover up for a slow font or script: the page is there underneath
    setTimeout(function () { if (document.body) lift(); else document.addEventListener('DOMContentLoaded', lift); }, quick ? 500 : 1000);
    params.delete('via'); // keep the address clean
    var q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
  }

  /* ---- leaving: the destination's colour sweeps out, its ground follows, its logo settles ---- */
  var leaving = false, flood = null;
  function go(key, fromEvent, deep) {
    var a = byKey[key];
    if (!a || leaving) return;
    var dest = a.url + (a.url.indexOf('?') < 0 ? '?' : '&') + 'via=' + encodeURIComponent(current);
    // back to the building: it opens at this avenue's window and pulls back, so the visitor sees where they were
    if (key === 'talent' && byKey[current] && current !== 'talent') dest += '&from=' + encodeURIComponent(current);
    if (deep) {   // a link into the middle of an avenue (an artist or a song): same hand-off, different landing
      try { var du = new URL(deep, location.href); du.searchParams.set('via', current); dest = du.toString(); } catch (err) {}
    }
    if (key === current) { close(); return; }
    if (reduce) { location.href = dest; return; }
    leaving = true;
    var x = fromEvent && fromEvent.clientX != null ? fromEvent.clientX : innerWidth / 2;
    var y = fromEvent && fromEvent.clientY != null ? fromEvent.clientY : innerHeight / 2;
    var r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 2;
    var at = x + 'px ' + y + 'px';
    var wrap = document.createElement('div');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none';
    var ring = document.createElement('div');
    ring.style.cssText = 'position:absolute;inset:0;background:' + a.color + ';clip-path:circle(0px at ' + at + ');transition:clip-path .8s ' + EASE;
    wrap.appendChild(ring);
    var m = mark(a);
    var stage;
    if (hasMark(a)) {
      stage = document.createElement('div');
      stage.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:' + a.ground +
        ';clip-path:circle(0px at ' + at + ');transition:clip-path .8s ' + EASE + ' .17s';
      wrap.appendChild(stage);
    } else {
      stage = document.createElement('div');
      stage.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center';
      wrap.appendChild(stage);
    }
    m.style.opacity = '0'; m.style.transform = 'scale(.94)';
    m.style.transition = 'opacity .45s ease .66s,transform .5s ' + OUT + ' .6s'; // after the ground has nearly covered, settled before the page swaps
    stage.appendChild(m);
    document.body.appendChild(wrap);
    flood = wrap;
    void wrap.offsetWidth; // commit the start state before animating
    requestAnimationFrame(function () {
      ring.style.clipPath = 'circle(' + r + 'px at ' + at + ')';
      if (hasMark(a)) stage.style.clipPath = 'circle(' + r + 'px at ' + at + ')';
      m.style.opacity = '1'; m.style.transform = 'none';
    });
    // the ground matches the destination's first frame, so the browser's own swap is invisible
    document.documentElement.style.background = hasMark(a) ? a.ground : a.color;
    setTimeout(function () { location.href = dest; }, 1100);
  }
  // coming back with the browser's back button restores this page from cache: clear the flood
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    if (flood) { flood.remove(); flood = null; }
    leaving = false;
    document.documentElement.style.background = '';
  });

  /* ---- the pill and the menu, in a shadow root so no site's CSS can reach in ---- */
  var host, root, menu, pill, lastFocus;
  var CSS = '' +
    ':host{all:initial}' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    'button,a{font:inherit;color:inherit;cursor:pointer}' +
    '.pill{position:fixed;z-index:2147483600;display:flex;align-items:center;gap:10px;padding:9px 16px 9px 10px;border-radius:999px;border:1px solid rgba(244,236,223,.22);' +
      'background:rgba(23,12,20,.72);backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);color:#F4ECDF;' +
      'font-family:' + DISPLAY + ';font-size:12.5px;font-weight:600;letter-spacing:.01em;box-shadow:0 10px 30px -12px rgba(0,0,0,.6);transition:transform .35s cubic-bezier(.2,.75,.15,1),border-color .3s}' +
    '.pill:hover{transform:translateY(-2px);border-color:rgba(244,236,223,.45)}' +
    '.pill:focus-visible{outline:2px solid #F4ECDF;outline-offset:3px}' +
    '.pill.bl{left:18px;bottom:18px}.pill.br{right:18px;bottom:18px}.pill.tl{left:18px;top:18px}.pill.tr{right:18px;top:18px}' +
    '.corner{position:fixed;left:18px;bottom:18px;z-index:2147483600;display:flex;gap:8px;align-items:center}' +
    '.corner.br{left:auto;right:18px}.corner.tl{bottom:auto;top:18px}.corner.tr{left:auto;right:18px;bottom:auto;top:18px}' +
    '.corner .pill{position:static}' +
    '.out{display:flex;align-items:center;gap:8px;padding:9px 16px 9px 11px;border-radius:999px;border:1px solid rgba(244,236,223,.22);text-decoration:none;' +
      'background:rgba(23,12,20,.72);backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);color:#F4ECDF;' +
      'font-family:' + DISPLAY + ';font-size:12.5px;font-weight:600;letter-spacing:.01em;box-shadow:0 10px 30px -12px rgba(0,0,0,.6);transition:transform .35s cubic-bezier(.2,.75,.15,1),border-color .3s}' +
    '.out:hover{transform:translateY(-2px);border-color:rgba(244,236,223,.45)}' +
    '.out:focus-visible{outline:2px solid #F4ECDF;outline-offset:3px}' +
    '.out svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
    '@media print{.corner,.out{display:none}}' +
    '.back{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:6px clamp(20px,4vw,56px) 0}' +
    '.bk{display:flex;align-items:center;gap:14px;padding:16px 18px;border-radius:16px;border:1px solid rgba(244,236,223,.16);text-decoration:none;transition:background .3s,border-color .3s,transform .35s cubic-bezier(.2,.75,.15,1)}' +
    '.bk:hover,.bk:focus-visible{background:rgba(244,236,223,.07);border-color:rgba(244,236,223,.42);transform:translateY(-2px);outline:none}' +
    '.bk svg{width:26px;height:26px;flex:none;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;opacity:.85}' +
    '.bk b{display:block;font-weight:700;font-size:clamp(15px,1.3vw,18px)}.bk b::first-letter{text-transform:uppercase}' +
    '.bk small{display:block;font-size:12.5px;opacity:.62;margin-top:3px}' +
    '@media (max-width:640px){.back{grid-template-columns:1fr;gap:8px}.bk{padding:12px 14px}}' +
    '.dots{display:flex;gap:3px}.dots i{width:6px;height:6px;border-radius:50%;display:block}' +
    '.menu{position:fixed;inset:0;z-index:2147483640;background:#170C14;color:#F4ECDF;font-family:' + DISPLAY + ';display:flex;flex-direction:column;' +
      'clip-path:inset(0 0 100% 0);visibility:hidden;transition:clip-path .7s cubic-bezier(.76,0,.24,1),visibility 0s .7s;cursor:auto}' +
    '.menu.open{clip-path:inset(0);visibility:visible;transition:clip-path .7s cubic-bezier(.76,0,.24,1)}' +
    '.top{display:flex;justify-content:space-between;align-items:center;padding:22px clamp(20px,4vw,56px)}' +
    '.home{display:inline-flex;align-items:center;gap:10px;font-weight:800;font-stretch:125%;text-transform:uppercase;font-size:13px;letter-spacing:.02em;text-decoration:none}' +
    '.home img{height:26px;width:auto;display:block}' +
    '.x{background:none;border:1px solid rgba(244,236,223,.25);border-radius:999px;padding:8px 16px;font-size:12.5px;font-weight:600;min-height:40px}' +
    '.x:hover{border-color:#F4ECDF}' +
    'ul{list-style:none;flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 clamp(20px,4vw,56px) 6vh}' +
    'li{border-top:1px solid rgba(244,236,223,.12)}li:last-child{border-bottom:1px solid rgba(244,236,223,.12)}' +
    '.row{position:relative;display:grid;grid-template-columns:minmax(90px,150px) minmax(0,1fr) minmax(0,300px);align-items:center;gap:20px;padding:clamp(12px,2.2vh,22px) 0;text-decoration:none;overflow:hidden;isolation:isolate}' +
    '.row::before{content:"";position:absolute;inset:0;background:var(--c);transform:scaleX(0);transform-origin:left;transition:transform .55s cubic-bezier(.76,0,.24,1);z-index:-1}' +
    '.row:hover::before,.row:focus-visible::before{transform:scaleX(1)}' +
    '.row:hover,.row:focus-visible{color:var(--ink);outline:none}' +
    '.verb{font-family:Archivo,system-ui,sans-serif;font-weight:400;font-size:clamp(12.9px,1.2vw,16.3px);opacity:.75;padding-left:4px}' +
    '.name{font-weight:800;font-stretch:125%;text-transform:uppercase;font-size:clamp(24px,4vw,58px);line-height:.95;white-space:nowrap;letter-spacing:-.01em;transition:font-stretch .5s}' +
    '.row:hover .name{font-stretch:112%}' +
    '.line{font-size:clamp(13px,1.05vw,15px);line-height:1.45;opacity:.72;max-width:36ch}' +
    '.here{font-size:11.5px;font-weight:600;border:1px solid currentColor;border-radius:999px;padding:3px 9px;margin-left:12px;vertical-align:middle;letter-spacing:.02em;opacity:.8}' +
    '.menu li{opacity:0;transform:translateY(18px);transition:opacity .4s,transform .6s cubic-bezier(.2,.75,.15,1)}' +
    '.menu.open li{opacity:1;transform:none}' +
    '@media (max-width:640px){.row{grid-template-columns:1fr;gap:4px}.line{display:none}.verb{padding:0}}' +
    '@media (min-width:860px){.pill.m{display:none}}' +
    '@media (prefers-reduced-motion:reduce){.menu,.menu.open,.row::before,.menu li{transition:none!important}}';

  function build() {
    if (host) return;
    host = document.createElement('div');
    host.id = 'taa-avenues';
    root = host.attachShadow({ mode: 'open' });
    var corner = (me && me.getAttribute('data-corner')) || 'bl';
    var pillMode = (me && me.getAttribute('data-pill')) || 'on';
    var showPill = pillMode !== 'off';
    // one way home everywhere: the Talent at Artium entry (a site's own header button, or this pill), whose menu
    // leads back into this avenue's room or out to the building. There is no separate Outside button any more.
    var outAt = me && me.getAttribute('data-outside-at');
    if (outAt && (me.getAttribute('data-outside') || 'on') !== 'off' && !showPill) { showPill = true; corner = outAt; }
    var showOut = false;
    var OUT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l-6 6 6 6"/><path d="M4 12h9"/><path d="M15 20V9.5l3.5-3 3.5 3V20"/></svg>';
    var dots = AVENUES.filter(function (a) { return a.key !== 'talent' && listed(a); }).map(function (a) { return '<i style="background:' + a.color + '"></i>'; }).join('');
    var rows = AVENUES.filter(function (a) { return listed(a) && !(a.key === 'talent' && current !== 'talent' && byKey[current] && byKey[current].room); }).map(function (a, i) {   // the building is already the way back, above
      return '<li style="transition-delay:' + (0.18 + i * 0.05) + 's"><a class="row" href="' + a.url + '" data-k="' + a.key + '" style="--c:' + a.color + ';--ink:' + a.ink + '">' +
        '<span class="verb">' + a.verb + '</span>' +
        '<span class="name">' + a.name + (a.key === current ? '<span class="here">You’re here</span>' : '') + '</span>' +
        '<span class="line">' + a.line + '</span></a></li>';
    }).join('');
    var here = byKey[current], BUILDING = byKey.talent.url;
    var DOOR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21"/><path d="M4 21h16"/><circle cx="14.5" cy="12.5" r=".9" fill="currentColor"/></svg>';
    var BLDG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M10 21v-5h4v5"/></svg>';
    var backHtml = here && here.room && current !== 'talent' ? '<div class="back">' +
      '<a class="bk" href="' + BUILDING + '#' + current + '" data-room="' + current + '">' + DOOR_SVG + '<span><b>Back to ' + here.room + '</b><small>Inside the Talent building</small></span></a>' +
      '<a class="bk" href="' + BUILDING + '?from=' + current + '" data-k="talent">' + BLDG_SVG + '<span><b>Out to the building</b><small>Every room, from outside</small></span></a></div>' : '';
    var pillHtml = showPill ? '<button class="pill ' + corner + (pillMode === 'mobile' ? ' m' : '') + '" aria-haspopup="dialog" aria-label="Open Talent at Artium menu"><span class="dots">' + dots + '</span>Talent at Artium</button>' : '';
    var outHtml = showOut ? '<a class="out" href="' + byKey.talent.url + '?from=' + current + '" data-k="talent" aria-label="Outside, back to the Talent building">' + OUT_SVG + 'Outside</a>' : '';
    // the Outside button sits bottom left (or data-outside-at); a pill in the same corner joins it there
    var cornerHtml = showOut ? '<div class="corner ' + outAt + '">' + outHtml + (showPill && corner === outAt ? pillHtml : '') + '</div>' + (showPill && corner !== outAt ? pillHtml : '') : pillHtml;
    root.innerHTML = '<style>' + CSS + '</style>' + cornerHtml +
      '<div class="menu" role="dialog" aria-modal="true" aria-label="Talent at Artium" aria-hidden="true">' +
        '<div class="top"><a class="home" href="' + byKey.talent.url + '" data-k="talent"><img src="' + byKey.talent.logo + '" alt="">Talent at Artium</a><button class="x">Close</button></div>' +
        backHtml + '<ul>' + rows + '</ul></div>';
    document.body.appendChild(host);
    menu = root.querySelector('.menu');
    pill = root.querySelector('.pill');
    if (pill) { pill.addEventListener('click', open); document.documentElement.classList.add('taa-pill'); }
    root.querySelector('.x').addEventListener('click', close);
    root.querySelectorAll('[data-room]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); go('talent', e, el.href); });
    });
    root.querySelectorAll('[data-k]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); go(el.getAttribute('data-k'), e); });
    });
    menu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {   // keep focus inside the menu
        var f = [].slice.call(menu.querySelectorAll('a,button'));
        var i = f.indexOf(root.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  function open() {
    build();
    lastFocus = document.activeElement;
    menu.classList.add('open'); menu.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    setTimeout(function () { root.querySelector('.x').focus({ preventScroll: true }); }, 60);
  }
  function close() {
    if (!menu) return;
    menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function wireLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-avenue-link]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      go(a.getAttribute('data-avenue-link'), e, a.hasAttribute('data-avenue-deep') ? a.href : null);
    });
  }

  function ready() { build(); wireLinks(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

  window.TAA = window.TAA || {};
  window.TAA.avenues = AVENUES;
  window.TAA.byKey = byKey;
  window.TAA.current = current;
  window.TAA.go = go;
  window.TAA.open = open;
  window.TAA.close = close;
  window.TAA.outside = function (e) { go('talent', e); };
})();
