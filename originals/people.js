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
  'bhavya-tumuluru': { photo: 'img/people/bhavya-tumuluru.jpg' }    // unMute Hyderabad
};
