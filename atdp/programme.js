/* The ATDP lanes, their mentors, and the year so far. Hand-kept.
   Show the gist only: never the full module list, session numbers or what is coming next
   (the curriculum is Artium's own). Lanes that have stopped are left out (Social Media, 2026).
   Bios and quotes come from the mentors' Inner Room Sessions newsletters; quotes are word for word.
   `story` links to one of their sessions on The Stage.
   months: one line per month of sessions, from the Inner Room Sessions tracker sheet. Add a month
   after its sessions run; `with` lists the mentor ids who taught that month. */
window.ATDP_PROGRAMME = {
  mentors: [
    {
      id: 'rachel',
      name: 'Rachel Dohling',
      first: 'Rachel',
      lane: 'The Nuances of Western Vocals',
      photo: 'img/portal/atdp-rachel.jpg', w: 640, h: 960,
      gist: 'How the voice really works: placement, tone, the mix, and staying steady when the nerves hit.',
      bio: 'A vocalist with a rare command of the Western tradition and Artium’s Category Manager for Western Vocals. Her lane rests on one belief: great singing isn’t guesswork. It is knowing your own anatomy.',
      quote: 'There’s nothing like watching that lightbulb moment when a student realizes a beautiful tone isn’t an abstract trick; it is just pure coordination between breath and muscle.',
      story: 'https://artium-newsletters.vercel.app/inner-room-rachel-session04.html'
    },
    {
      id: 'jd',
      name: 'Jaydeep Bagwadkar',
      first: 'JD',
      lane: 'Song Performance Lab',
      photo: 'img/portal/atdp-jaydeep.jpg', w: 960, h: 960,
      gist: 'Everything around the song: choosing it, marking it, its scale and tempo, and singing to a track.',
      bio: 'A vocal coach and music educator who has trained artists for commercial platforms and mentored on several reality shows. Students call him JD.',
      quote: 'Discipline is the true rhythm of every musician. Before you perform for the world, learn to count your own musical bars with honesty, accuracy, and patience, because great performances are built long before the spotlight arrives.',
      story: 'https://artium-newsletters.vercel.app/inner-room-jd-session04'
    },
    {
      id: 'sidhi',
      name: 'Sidhi Krishnamoorthy',
      first: 'Sidhi',
      lane: 'The Carnatic Grooming Series',
      photo: 'img/portal/atdp-sidhi.jpg', w: 828, h: 960,
      gist: 'A voice built from the ground up: alignment, pitch, breath, range and clarity.',
      bio: 'A Carnatic vocalist who teaches with depth and discipline. She once opened a session by singing a wrong note on purpose, and let the room feel why pitch matters before she said a word about it.',
      quote: 'Sruti Maata, Laya Pita. Lyrical mistakes can be forgiven. But not Sruti mistakes. When Sruti becomes natural, emotion travels directly to the listener.',
      story: 'https://artium-newsletters.vercel.app/inner-room-sidhi-session02.html'
    }
  ],
  months: [
    { month: 'February', year: 2026, with: ['jd', 'rachel'], line: 'The first sessions. Shaping sound with the mouth, and writing a song out before singing it.' },
    { month: 'March', year: 2026, with: ['sidhi', 'rachel'], line: 'Voice awareness and alignment, and finding colour in the voice.' },
    { month: 'April', year: 2026, with: ['jd', 'rachel'], line: 'Scales and the tanpura, the chest–mix voice, and a guest workshop on seeing sound with Subhankar Banerjee.' },
    { month: 'May', year: 2026, with: ['sidhi', 'jd', 'rachel'], line: 'Pitch that doesn’t drift, tempo you can count, and how a note begins.' },
    { month: 'June', year: 2026, with: ['sidhi', 'rachel', 'jd'], line: 'Breath and phrasing, vibrato, and learning to watch a performance like a performer.' },
    { month: 'July', year: 2026, with: ['sidhi', 'rachel', 'jd'], line: 'Range, singing under adrenaline, and the essentials of recording.' },
    { month: 'October', year: 2026, with: ['sidhi', 'rachel'], line: 'Speed and clarity, and giving a phrase its shape.' },
    { month: 'December', year: 2026, with: ['sidhi', 'rachel', 'jd'], line: 'Gamakas, listening across genres, and the habits of a daily riyaz.' }
  ]
};
