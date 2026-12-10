/* The ATDP lanes, their mentors and the sessions taught so far.
   Hand-kept. After a session is taught, change its `false` to `true` and the page updates.
   Lanes that have stopped are left out (the Social Media lane stopped in 2026).
   Bios and quotes come from the mentors' Inner Room Sessions newsletters; quotes are word for word.
   `story` links to one of their sessions on The Stage. */
window.ATDP_PROGRAMME = {
  mentors: [
    {
      id: 'rachel',
      name: 'Rachel Dohling',
      first: 'Rachel',
      lane: 'The Nuances of Western Vocals',
      photo: 'img/portal/atdp-rachel.jpg', w: 640, h: 960,
      laneLine: 'Tone, control, and what happens to a voice under stage nerves.',
      bio: 'A vocalist with a rare command of the Western tradition and Artium’s Category Manager for Western Vocals. Her lane rests on one belief: great singing isn’t guesswork. It is knowing your own anatomy.',
      quote: 'There’s nothing like watching that lightbulb moment when a student realizes a beautiful tone isn’t an abstract trick; it is just pure coordination between breath and muscle.',
      story: 'https://artium-newsletters.vercel.app/inner-room-rachel-session04.html',
      topics: [
        ['Mouth Placement', 'Changing your sound on purpose: a free jaw, and vowel shapes.', true],
        ['Resonance and Tone Focus', 'Forward versus swallowed sound. Finding ring without nasal strain.', true],
        ['The Chest–Mix Voice', 'Finding the mix, smoothing the breaks, intensity without shouting.', true],
        ['Vocal Onsets', 'Breath and cord closure. Three ways to start a note, and choosing one on purpose.', true],
        ['Vibrato Control', 'Width, delayed entry, straight tone versus vibrato, and no jaw movement.', true],
        ['Singing Under Adrenaline', 'Why pitch and support collapse on stage, and how to reset mid-song.', true],
        ['Improvisation', 'Decoration versus storytelling. Small note cells, call and response.', true],
        ['Phrase Architecture', 'Songs as arcs, not lines. Tension and release, on purpose.', false],
        ['Listening Across Genres', 'How phrasing and tone change from one genre to the next.', false],
        ['Larynx Placement', 'Neutral, raised, lowered: tone colour and high-note strategy.', false],
        ['Singing for the Microphone', 'Acoustic versus amplified. Distance as a way to tell the story.', false],
        ['Managing Vocal Fatigue', 'A tired voice versus a damaged one, and why pushing slows recovery.', false]
      ]
    },
    {
      id: 'jd',
      name: 'Jaydeep Bagwadkar',
      first: 'JD',
      lane: 'Song Performance Lab',
      photo: 'img/portal/atdp-jaydeep.jpg', w: 960, h: 960,
      laneLine: 'Everything around the song, from picking it to singing it in a studio.',
      bio: 'A vocal coach and music educator who has trained artists for commercial platforms and mentored on several reality shows. Students call him JD.',
      quote: 'Discipline is the true rhythm of every musician. Before you perform for the world, learn to count your own musical bars with honesty, accuracy, and patience, because great performances are built long before the spotlight arrives.',
      story: 'https://artium-newsletters.vercel.app/inner-room-jd-session04',
      topics: [
        ['Song Selection', 'Choosing by your range, preparing from scratch, good picks and bad ones.', true],
        ['Writing and Marking the Song', 'Writing the lyrics out, marking what matters, meaning and language.', true],
        ['Scales and Tanpura', 'Finding a song’s original scale, choosing yours, and practising with the tanpura.', true],
        ['Tempo and Tempo Bars', 'Finding a song’s tempo and counting the bars through every interlude.', true],
        ['Watching Like a Performer', 'What to actually watch for in a song video or a film.', true],
        ['Track Work', 'Singing to a track: editing it, changing its scale and tempo.', true],
        ['Music Apps Masterclass', 'The everyday app kit a working singer needs.', true],
        ['Riyaz Techniques', 'How to practise so that it compounds.', false],
        ['Microphone Training', 'Different microphones, and how each one sounds and looks.', false],
        ['Professional Scenarios', 'Live singing, studio sessions, auditions and reality shows.', false],
        ['Listening and Music Appreciation', 'Learning to hear what great recordings are doing.', false]
      ]
    },
    {
      id: 'siddhi',
      name: 'Siddhi Krishnamoorthy',
      first: 'Siddhi',
      lane: 'The Carnatic Grooming Series',
      photo: 'img/portal/atdp-sidhi.jpg', w: 828, h: 960,
      laneLine: 'A voice built from the ground up in Carnatic practice, carried all the way to film music.',
      bio: 'A Carnatic vocalist who teaches with depth and discipline. She once opened a session by singing a wrong note on purpose, and let the room feel why pitch matters before she said a word about it.',
      quote: 'Sruti Maata, Laya Pita. Lyrical mistakes can be forgiven. But not Sruti mistakes. When Sruti becomes natural, emotion travels directly to the listener.',
      story: 'https://artium-newsletters.vercel.app/inner-room-sidhi-session02.html',
      topics: [
        ['Voice Awareness and Alignment', 'Posture, jaw, soft palate and breath, anchored in sarali svaras.', true],
        ['Sruti: Absolute Control', 'Ending pitch drift. Long holds against the tanpura, then without it.', true],
        ['Breath and Phrase', 'Planning a phrase and breathing silently, anchored in dhatu svaras.', true],
        ['Range Expansion', 'Balancing chest and head, smooth register shifts, no pushing.', true],
        ['Speed and Clarity', 'Staying clean at speed, through alankaras in four speeds.', true],
        ['Gamaka Fundamentals', 'Kampita, spurita, nokku: gamakas as a repeatable physical action.', false],
        ['Sahitya and Diction', 'Clear words without losing the music, through slow kritis.', false],
        ['Endurance on Stage', 'Thirty to forty minutes of continuous singing, and recovering after.', false],
        ['Style and Aesthetics', 'Bani, ornament, and finding your own voice rather than an imitation.', false],
        ['Self-Directed Practice', 'Hearing your own flaws and designing your own practice.', false],
        ['Film Music: Words Lead', 'Pitch that stays invisible but correct. Soft attack, no melodrama.', false],
        ['Film Music: Mic and Phrasing', 'Mic distance, dynamics and phrase endings.', false]
      ]
    }
  ]
};
