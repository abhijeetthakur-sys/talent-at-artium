/* Artium Originals: artists' photos and stories.

   Names, releases and credits come from releases.js. This file only adds pictures and stories.
   The key is the artist's slug: their name in lowercase with dashes ("Vinisha Vinoth" -> vinisha-vinoth).
   Put their images in img/people/<slug>/ (resized: about 1600px on the long side, JPEG).
   Only use photos and words that are real and cleared: for minors, a parent's OK first.

   Fields (all optional; leave out anything you don't have and that part simply doesn't appear):
     photo         'img/people/<slug>.jpg'  a 4:5 portrait for the roster card (else their newest cover)
     hero          an image for the top of their profile (else `photo`, else their cover)
     journeyTitle  heading for the journey, e.g. 'From first class to first release' (default 'The journey')
     journey       [{ img, caption, avenue }]  their path in real photos, in display order.
                   avenue: 'atdp' | 'unmute' | 'originals' ties a step to that avenue (unMute links to
                   their unMute page; Originals jumps to the studio section)
     studio        { song: '<song id from releases.js>', where: 'The Artium Studios, Mumbai',
                     photos: ['img/...'], videos: ['<YouTube Short or Instagram reel URL>'] }
                   behind the scenes of a release; videos play in their official players
     words         [{ text, by }]  real quotes only, with who said them
     extra         [{ img, caption }]  more photos ("Moments"), always shown whole

   Anyone with journey, studio, words or extra gets a full-page profile (#p/<slug>), reached from
   their roster card, from their songs, and from "From the studio" on the landing (shown only when
   someone has studio photos). Everyone else keeps the simple view.
   Never put dates or years here: the page doesn't show them. */
window.ORIGINALS_PEOPLE = {
  // Profiles built from each artist's own story on The Stage (artium-newsletters.vercel.app). `gallery` is an ordered list
  // of {img, caption}; `words` are first-person quotes from that story. Add studio / BTS photos here as they are shot.
  'kaushiki-guha-thakurta': {
    photo: 'img/people/kaushiki-guha-thakurta.jpg',
    gallery: [
      { img: 'img/people/kaushiki-guha-thakurta/sessions.jpg',    caption: 'The harmonium and the notebook, inside the Jo Radhe Ka Prem sessions' },
      { img: 'img/people/kaushiki-guha-thakurta/performance.jpg', caption: 'Kaushiki Guha Thakurta in performance' }
    ],
    studio: { song: 'jo-radhe-ka-prem', photos: ['img/people/kaushiki-guha-thakurta/sessions.jpg'] },
    words: [{ text: 'This song came from a simple thought: that while we worship Rama, Krishna, Radha or Sita through different stories, the love that binds them is the same. I wanted the music to reflect that feeling of oneness.', by: 'Kaushiki Guha Thakurta' }]
  },
  'kaustubh-bagchi': {
    gallery: [
      { img: 'img/people/kaustubh-bagchi/live.jpg',          caption: 'Kaustubh Bagchi performing live' },
      { img: 'img/people/kaustubh-bagchi/concert.jpg',       caption: 'Kaustubh Bagchi performing live' },
      { img: 'img/people/kaustubh-bagchi/with-his-guru.jpg', caption: 'Kaustubh performing alongside his Guru, Pt. Anol Chatterjee' }
    ],
    words: [{ text: 'Teaching constantly reminds me to stay accountable to my own learning. Releasing music reminds me what it feels like to be vulnerable: to put your work out into the world.', by: 'Kaustubh Bagchi' }]
  },
  'mikhil-george': {
    gallery: [
      { img: 'img/people/mikhil-george/portrait.jpg',    caption: 'Mikhil George' },
      { img: 'img/people/mikhil-george/music-video.jpg', caption: 'From the music video, directed and filmed by Antony Josseph' },
      { img: 'img/people/mikhil-george/kerala.jpg',      caption: 'Music video shoot on the coast of Kerala' },
      { img: 'img/people/mikhil-george/beach.jpg',       caption: 'Music video shoot, Jesus You Are The One' }
    ],
    words: [{ text: 'I don\u2019t claim this to be mine but from the hands of God who penned it through me.', by: 'Mikhil George' }]
  },
  'paramita-roy': {
    photo: 'img/people/paramita-roy.jpg',
    gallery: [
      { img: 'img/people/paramita-roy/chorus.jpg',          caption: 'Recording the chorus, A P Music Studio, Kolkata' },
      { img: 'img/people/paramita-roy/tracking-vocals.jpg', caption: 'Paramita Roy, tracking vocals' }
    ],
    studio: { song: 'hari-hari-naam-japo-re', where: 'A P Music Studio, Kolkata', photos: ['img/people/paramita-roy/chorus.jpg', 'img/people/paramita-roy/tracking-vocals.jpg'] },
    words: [{ text: 'It doesn\u2019t feel like I\u2019m simply performing a bhajan to an audience; it feels more like I\u2019m speaking to someone directly and sharing a spiritual thought with them.', by: 'Paramita Roy' }]
  },
  'vyshnavi-moola': {
    photo: 'img/people/vyshnavi-moola.jpg',
    gallery: [
      { img: 'img/people/vyshnavi-moola/portrait.jpg', caption: 'Vyshnavi Moola' },
      { img: 'img/people/vyshnavi-moola/studio.jpg',   caption: 'The Artium Studios' }
    ]
  },
  // Pilot profile (all from her story on The Stage: artium-newsletters.vercel.app/vinisha-vaanil-megame.html).
  // She is under 16: these photos were already published in that newsletter; get a parent's OK before adding new ones.
  'vinisha-vinoth': {
    photo: 'img/people/vinisha-vinoth.jpg',   // unMute Chennai
    hero: 'img/people/vinisha-vinoth/portrait.jpg',
    journeyTitle: 'From first class to first release',
    // her path, shown in this order (reorder freely): each step is a real photo with a short caption; `avenue` ties it to ATDP / unMute / Originals
    journey: [
      { img: 'img/people/vinisha-vinoth/first-class.jpg',    caption: 'Her first Artium class' },
      { img: 'img/people/vinisha-vinoth/superstar.jpg',      caption: 'Winner, Artium Superstar 2026: Popular and Film Music (South), Under 16' },
      { img: 'img/people/vinisha-vinoth/unmute-chennai.jpg', caption: 'Live at unMute Chennai', avenue: 'unmute' },
      { img: 'img/people/vinisha-vinoth/studio-first.jpg',   caption: 'First time in the studio', avenue: 'originals' },
      { img: 'img/people/vinisha-vinoth/studio-mic.jpg',     caption: 'Recording Vaanil Megame', avenue: 'originals' }
    ],
    // behind the scenes of a release (song id from releases.js)
    studio: {
      song: 'vaanil-megame',
      where: 'The Artium Studios, Mumbai',
      photos: ['img/people/vinisha-vinoth/studio-first.jpg', 'img/people/vinisha-vinoth/studio-mic.jpg'],
      videos: []   // YouTube Shorts / Instagram reel links, played in their official players
    },
    // words: only real quotes, with who said them
    words: [
      { text: 'This release is not a milestone we handed her; she genuinely earned it.', by: 'Talent Development Department, Artium Academy' }
    ],
    extra: [
      { img: 'img/people/vinisha-vinoth/parents.jpg', caption: 'With her parents, who were there through every class and every early morning' },
      { img: 'img/people/vinisha-vinoth/portrait.jpg', caption: '' }
    ]
  },
  'bhavya-tumuluru': {
    photo: 'img/people/bhavya-tumuluru.jpg',   // unMute Hyderabad
    gallery: [
      { img: 'img/people/bhavya-tumuluru/unmute-hyderabad.jpg', caption: 'Bhavya Tumuluru with Kolipaka Veeraswamy, live at unMute Hyderabad' },
      { img: 'img/people/bhavya-tumuluru/live.jpg',            caption: 'Bhavya Tumuluru singing Bhavayami Padumente, unMute Hyderabad' }
    ],
    words: [{ text: 'Finishing this challenging classical piece at the end of my performance gave me a sense of satisfaction and made me feel like a complete musician.', by: 'Bhavya Tumuluru' }]
  }    // unMute Hyderabad
};
