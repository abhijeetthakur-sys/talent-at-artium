/* =====================================================================
   The Talent building: where everything sits.

   Everything is measured on one 1600 x 900 canvas (16:9), the size the
   photos in building/img/ are shown at. A corner is [x, y] on that
   canvas; a four-corner shape `q` goes top-left, top-right, bottom-right,
   bottom-left, so a sign or a frame can sit in perspective.

   The photos were made in Gemini (prompts: PROMPTS.md). If a photo is
   replaced, re-measure its boxes here. Names, colours and URLs of the
   avenues still come from avenues.js (window.TAA).
   ===================================================================== */

export const W = 1600, H = 900;

/* ---------------- outside: the campus on the lake ---------------- */
export const OUTSIDE = {
  photos: {                      // one camera, four times of day
    morning:   'img/outside-morning.jpg',
    afternoon: 'img/outside-afternoon.jpg',
    evening:   'img/outside-evening.jpg',
    night:     'img/outside-night.jpg'
  },
  // the water's edge: everything below this line is lake (it ripples)
  lake: [[0, 728], [260, 728], [520, 724], [800, 722], [1000, 718], [1100, 708], [1200, 692], [1300, 668], [1400, 640], [1470, 628], [1600, 626], [1600, 900], [0, 900]],
  // the rooftop board on the reading pavilion: the crest and TALENT
  roof: { q: [[908, 339], [1021, 339], [1021, 377], [908, 377]] },
  rooms: {
    // sign: the blank board on the pavilion (q); the unMute board stands on the hall roof, in the photo
    // window: the glass that lights up and that the camera dives into
    // water: where the sign's light would fall on the lake, if it can be seen (a soft streak, x is its centre)
    atdp:      { sign: { q: [[337, 508], [417, 497], [417, 531], [337, 545]] }, window: { x: 198, y: 500, w: 117, h: 97 } },
    unmute:    { sign: { q: [[723, 465], [876, 465], [876, 507], [723, 507]] }, window: { x: 582, y: 532, w: 436, h: 150 } },
    originals: { sign: { q: [[1191, 507], [1283, 521], [1283, 560], [1191, 540]] }, window: { x: 1310, y: 515, w: 120, h: 100 }, water: { x: 1237, y: 792, w: 110, h: 70 } },
    stage:     { sign: { q: [[821, 419], [891, 419], [891, 448], [821, 448]] }, window: { x: 902, y: 412, w: 198, h: 68 } }
  }
};

/* The order of the rooms in the dock. */
export const ORDER = ['atdp', 'unmute', 'originals', 'stage'];


/* ---------------- inside each room ----------------
   sign: the blank board on the back wall, where the neon logo goes.
   wall: where the room's ways in are lettered on the wall, under the sign (x, y, w, h).
   In brick rooms they are painted on, and take the brick's texture and light; `glass`
   letters them in white vinyl on glass instead (the studio's booth window).
   infront: shapes from the room photo that stand in front of a frame (the
   microphones in the practice and live rooms), redrawn over the lettering.
   `go` in an option is a path inside that avenue's site; leave it out for its home. */
export const ROOMS = {
  atdp: {
    name: 'The practice rooms',
    photo: 'img/room-atdp.jpg',
    sign: [[656, 177], [944, 177], [944, 266], [656, 266]],
    wall: { x: 540, y: 290, w: 520, h: 140 },
    infront: [[[722, 428], [730, 424], [738, 426], [742, 434], [739, 442], [722, 456], [712, 466], [708, 490], [706, 520], [694, 520], [697, 480], [700, 462], [712, 448]]],
    options: [
      { label: 'Enter ATDP', sub: 'The programme, its learners and mentors' },
      { label: 'Meet the mentors', sub: 'Who guides the sessions', go: '#path' },
      { label: 'What happens in the room', sub: 'The lanes, and the year so far', go: '#room' },
      { label: 'Watch them on stage', sub: 'ATDP learners at unMute', go: '#watch' }
    ]
  },
  unmute: {
    name: 'The live room',
    photo: 'img/room-unmute.jpg',
    sign: [[672, 183], [929, 183], [929, 260], [672, 260]],
    wall: { x: 550, y: 288, w: 500, h: 165 },
    infront: [[[796, 389], [804, 389], [804, 410], [802.5, 410], [802.5, 520], [797, 520], [797, 410], [796, 410]], [[789, 468], [794, 468], [794, 520], [789, 520]]],
    search: 'unmute',
    options: [
      { label: 'Enter unMute', sub: 'Every show, every city' },
      { label: 'Watch the performances', sub: 'Songs from the stage', go: '#watch' },
      { label: 'Meet the artists', sub: 'Everyone on the lineup so far', go: 'artists/index.html' },
      { label: 'Every edition', sub: 'From the first show to the next', go: '#editions' }
    ]
  },
  originals: {
    name: 'The recording studio',
    photo: 'img/room-originals.jpg',
    sign: [[658, 150], [943, 150], [943, 256], [658, 256]],
    wall: { x: 780, y: 340, w: 205, h: 165, glass: true },
    search: 'originals',
    options: [
      { label: 'Enter Originals', sub: 'Artium’s own label' },
      { label: 'Explore the songs', sub: 'Every release, on record', go: 'records/' },
      { label: 'Meet the artists', sub: 'The voices on the label', go: '#artists' }
    ]
  },
  stage: {
    name: 'The newsletter room',
    photo: 'img/room-stage.jpg',
    sign: [[610, 123], [990, 123], [990, 248], [610, 248]],
    wall: { x: 560, y: 275, w: 480, h: 190 },
    options: [
      { label: 'Enter The Stage', sub: 'The stories behind every session, show and release' },
      { label: 'Read the newsletters', sub: 'Every issue, newest first', go: '#newsletters' },
      { label: 'The series', sub: 'Inner Room, unMute Live, Originals', go: '#series' },
      { label: 'Watch the videos', sub: 'Performances and sessions', go: 'videos.html' }
    ]
  }
};
