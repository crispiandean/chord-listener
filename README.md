# Gig Bag (tuner, harmony trainer, ear trainer, chord detector, chord library, scales, fretboard trainer, metronome, looper and jam)

Cris named the combined app Gig Bag on 27 Dec 2026: Tune, Harmony and Chords, switched with modes.js. Page titles read "Gig Bag · Tune" and so on, and a page added to the home screen is named Gig Bag. Web addresses are unchanged.

Front page: https://crispiandean.github.io/chord-listener/gigbag/ (gigbag/index.html) opens Gig Bag; add that one to the home screen. It runs the tools (Tuner, Harmony, Ear Trainer, Chord Detector, Chord Library, Scales, Fretboard Trainer, Metronome, Looper, Jam) inside itself (#tuner, #harmony, #ear, #chords, #shapes, #scales, #fretboard, #metronome, #looper, #jam), so the mic is asked for once per opening and shared: window.GigBagMic (get, read, stop, active, wake, context, analyser, drop). A button at the top shows when the mic is listening and turns it off. Tools opened on their own still ask for the mic themselves, and their switch links into the front page. Every tool page shows "Gig Bag" at the top, linking back to it. The icon is gigbag/apple-touch-icon.png.

## Scales and Fretboard Trainer (added 28 Dec 2026)

- scales/ shows 11 scales and 7 arpeggios for guitar or bass, over the whole neck or one position at a time, with Play along at the Metronome's saved tempo. scales/neck-core.js holds the positions and the neck drawing.
- fretboard/ has Explore (tap a shape, get its name), Train (name, find, beat the clock, play into the mic, thirds and fifths, triads, scale gaps) and Progress. fretboard/fret-core.js names the chords and makes the questions.
- Links between tools: #9:minpent:2 opens Scales at A minor pentatonic, position 2 (add :bass for bass).

## Chord Detector (was Chord Listener)

Cris renamed Chords to Chord Detector and Chord shapes to Chord Library on 27 Dec 2026. Web addresses and saved data keys are unchanged. On a phone the front page shows two tiles across so every tool fits on one screen.

Cris's own chord listener (first version, 15 Dec 2026).

- Live page (Claude artifact): https://claude.ai/artifact/KAZz5q2U2y8hTZMKUNNLHH
- chord-listener.html is the whole app in one file. core.js is the detection code on its own (also inside the HTML).

## What it does
- Hears major, minor, 7, m7 and maj7 chords; shows the likely key (and its relative major/minor).
- Spelling: sharps everywhere except Bb and Eb.
- Builds a chart split into sections; repeated progressions get "(repeat)" / "(repeat, x3)", shown as a bold :|.
- Tap any chord to fix it by ear: sus, add, 6, 9, dim, aug, slash bass, or type it.
- Save chart -> stored in the artifact's database collection "charts" (each doc carries a ready-made `songFinder` entry).
- Copy for Song Finder -> a JSON entry in master/songs.json format (acts "O", with a "Not confirmed:" note so it lands on the Still-to-check list).

## Getting charts into Crispy's Song Finder
Ask Claude: "add my new listener charts to the Song Finder". Claude reads the `charts` collection
(db_list on artifact slug 931a845c-d4b9-46ba-85f2-555d810cfb54), adds each `songFinder` entry to master/songs.json,
rebuilds and republishes the Song Finder, then sets the chart's status to "added".

## Mic vs recordings
Claude's artifact viewer blocks the microphone. Inside the artifact, record the song with Voice Memos and use
"Open a recording". For true live listening, host chord-listener.html on its own https address and set LIVE_URL in it.
Screen recordings of Apple Music come out silent (DRM), so record the speaker instead.

## Live link
https://crispiandean.github.io/chord-listener/ (GitHub Pages, this repo's main branch). Open it in Safari on the phone and allow the microphone.
Charts saved here stay on the phone; use "Copy for Song Finder" and paste into Claude, or open the Claude artifact to save to the shared list.

## Live Sound Helper (separate app, added 28 Dec 2026)
Cris's live sound listening app, kept apart from Gig Bag: https://crispiandean.github.io/chord-listener/sound/ (open in Safari, allow the microphone, add to the home screen).
- Phone-mic dB(A) meter (rough, not calibrated) with max hold and a too-loud limit, a 28-band spectrum (RTA) that shades mud, boom, harshness and feedback, and one tip at a time worded for the chosen desk.
- Desks: Allen & Heath Qu-16 and SQ (from Allen & Heath's guides), Yamaha DM3 and Behringer XR18 / Midas MR18 (beta). Each has a quick reference with its iPad app.
- Presets: starting points per source (vocals, guitars, bass, drum setups, e-kit, cajon, BeatBuddy) and band line-ups. Venue notes save on the phone (localStorage keys start lsh.).
- sound/analysis.js is the sound analysis, sound/desks.js the desk words, sound/presets.js the starting points. See sound/README.md.

## Stage tuner
A separate guitar and bass tuner lives in tuner/: https://crispiandean.github.io/chord-listener/tuner/ (open in Safari and allow the microphone).

## Harmony trainer
Practise singing a third above or a third below a melody: tuner/harmony.html, linked from the tuner's header.
Live link: https://crispiandean.github.io/chord-listener/tuner/harmony.html (open in Safari, allow the microphone, headphones help).

- Songs are sections with a key, tempo, chords ("F G C:2") and a tapped-in melody. The app works out the third above or below inside the key; any harmony note can be moved by hand.
- Steps: Learn (your part alone), Together (part plus melody), Fade (your part gets quieter each loop), On your own (melody only).
- Find my note plays your next note, then the melody note, then both.
- Pitch reading uses the same YIN method as the tuner, tuned for voice, and ignores which octave you sing in. It shares the tuner's A reference.
- harmony-core.js holds the music logic (thirds, chords, timing) with no page code.
- Built-in songs: a C major scale warm-up, Amazing Grace (public-domain tune NEW BRITAIN, in G, 3/4) and Have You Ever Seen the Rain (chords only; tap the melody in).
- Songs save on the phone (localStorage key harmony.songs.v1). Settings > Save backup file downloads them as JSON.

## Switching tools
modes.js puts one switch at the top of every page: Tuner (tuner/), Harmony (tuner/harmony.html), Chord Detector (this page), Chord Library (shapes/) and Metronome (metronome/).
Each page keeps its own address, so old home screen shortcuts still work. Each page asks for the microphone itself, so Safari may ask again when you switch.

## Metronome
metronome/: tempo 40-240 with buttons, slider or tap tempo, 1-7 beats in a bar with an accented first beat, start/stop. Settings save on the phone.

## Chord Library
shapes/: a chord dictionary. Pick a root and chord type (15 types) and see every shape up the neck as diagrams, with root notes marked and a Play button. shapes-core.js holds the shapes as movable patterns (CAGED style) and checks each one note by note (all notes in the chord, the needed notes there, root lowest). Chord Detector has a "See ... in Chord Library" button that opens the chord it hears here (shapes/#C%23m7).

## Ear Trainer
ear/: drills that build the note-finding Harmony needs, with the answers sung into the mic (added 27 Dec 2026 after Cris asked for something like a pitch trainer). Five drills of 10 questions: Match (sing back a note), Hear (is the second note a third above or below, big or small), Sing (hear the key and a note, sing the third above or below, then hear both together), Hold (hold the third for 3 seconds against a held melody note; headphones help) and Song (the thirds from a Harmony song, moved into your voice range). Find it plays the answer; a question answered after Find it counts as a miss. Scores per day are kept in localStorage ear.scores. ear-core.js holds the drill logic and uses tuner/harmony-core.js for keys and thirds. Harmony has a "Warm up on this song's thirds" button that opens ear/#warmup:<song id>. Shares the tuner's A reference and Harmony's tolerance setting.

## Shared mic on iPhone (fix, 27 Dec 2026)
Cris found Tuner and Chord Detector not hearing anything inside the front page on his iPhone. Likely cause: the front page made its audio after waiting for the mic permission, and iPhones only start audio straight from a tap, so it could stay asleep. Now the audio is made and woken in the tap itself, any tap inside a tool wakes it again (modes.js), the tuner says "Tap the screen to start listening" if it is asleep, and Chord Detector listens through the front page's audio (GigBagMic.analyser) instead of passing the mic stream into its own frame. Not yet confirmed on a real iPhone.

## CAGED system (added 28 Dec 2026)
Cris asked for the CAGED system, linked with the fretboard tools. scales/caged-core.js places the five major-chord shapes (C x32010, A x02220, G 320003, E 022100, D xx0232, the same shapes Chord Library draws) for any root up to fret 17, lowest first, and gives the major scale, major pentatonic or arpeggio box around each (the shape plus one fret below). A script checks every shape for all 12 roots: chord notes only, root lowest, the five in C-A-G-E-D order with no gap between them, and every box holding the whole scale within five frets.
- Chord Library: for a major chord, "See all five CAGED shapes" shows them on one neck, coloured by shape; each major card has "See in CAGED". #C:caged:3 opens the fourth placed shape.
- Scales: "CAGED shapes" beside "Numbered" for the major scale, major pentatonic and major arpeggio on guitar, with the chord notes ringed. #0:major:4:guitar:caged.
- Fretboard Trainer: four CAGED drills (name the shape and chord, find a shape's root, tap the next shape up, all five shapes against the clock, best time per chord in fret.cagedBest). Guitar only.

## Looper (added 29 Dec 2026)
- looper/ records a part and loops it: 1, 2, 4 or 8 bars at the Metronome's saved tempo and beats (metronome.bpm, metronome.bpb), or a free length ended with Finish loop (up to a minute). One bar of count-in clicks, which can be turned off; the click can be on or off while looping.
- Add a layer records one pass over the loop, starting at the top of the next loop. Up to 8 layers, each with a volume and Mute, plus Undo, Redo, Clear (two taps), Play and Stop. Tempo and length are locked until the loop is cleared.
- Timing: looper/rec-worklet.js passes the mic's samples with the audio frame they arrived on, so each recording is cut to exact loop frames. Inside Gig Bag it records from the shared mic (through an analyser, which passes the sound on) on the front page's audio; on its own page it asks for the mic itself. Falls back to a ScriptProcessor where AudioWorklet is missing.
- Line-up test: the phone hears you late, so recordings are moved back by a measured delay (looper.latency, in ms). The speaker test plays eight clicks and times them through the mic (no headphones). The headphones test counts in four clicks, then times muted strums on the next eight. Fine-tune in 5 ms steps. Before a test it guesses from the browser's own latency figures plus 15 ms.
- Use wired headphones when layering, or the speaker's sound is recorded into each layer. loop-core.js holds the sums (loop length, offsets, the delay measure) for testing.
- The modebar now has five tools to a row.
- Not tried on a real iPhone: how late it hears, and whether the speaker plays quieter while the mic is on.

## More CAGED in Scales (added 29 Dec 2026)
- Minor pentatonic, blues, minor and the minor arpeggio now get CAGED shapes too, from their relative major (C minor uses E♭ major's shapes; caged-core.js KINDS minor/minpent/blues/marp, REL = 3). No chord rings for these, since the major chord shape isn't their chord; orange is still the minor root.
- A C A G E D strip and one line about the shape picked: its frets, where its roots sit, and which shapes are next up and just below. Tap a letter to jump to the nearest one.
- In CAGED mode the neck has coloured bands above it for each shape (neck-core.js neckSVG option bands); tap one to open that shape.

## Fretboard Trainer gaps and Jam (added 29 Dec 2026)
- Fretboard Trainer: Intervals: tap them (tap the exact note a named interval above the orange root, any string), Intervals: name them (two notes within a four-fret reach, 12 buttons m2 to P8), Arpeggio gaps (arpeggios only; Scale gaps is now scales only).
- Step by step tab: 13 steps for guitar, 12 for bass (fret-core.js PATH): notes string by string, find notes, sharps and flats, every string, thirds and fifths, both interval drills, triads, scale gaps, arpeggio gaps. 8 of 10 passes a step; best scores in fret.path. A step uses its own strings and frets and puts yours back after.
- Progress has "Practise the notes you're still learning" (notes tried but not yet right twice in a row). Name the note and Find the note already brought missed notes back more often.
- jam/: common chord progressions in any major or minor key (jam-core.js PROGS): I–IV–V, I–V–vi–IV, I–vi–IV–V, vi–IV–I–V, I–IV–vi–V, I–vi–ii–V, ii–V–I, I–♭VII–IV, 12-bar blues; minor i–iv–v, i–iv–V, i–VI–III–VII, i–VII–VI–VII, i–VII–VI–V, iiø–V–i, minor 12-bar blues. One box a bar with numerals, tap to hear, Shapes opens Chord Library, the seven chords in the key, and scales to solo with (opens Scales). Hear the chords plays them once at the Metronome's tempo. No backing yet. #7:major:1-5-6-4 opens G major I–V–vi–IV.

## Tidy-up and practice features (added 1 Jan 2027)
- Front page in groups: Tune (Tuner, Chord Detector), Learn (Chord Library, Scales, Fretboard Trainer, Ear Trainer, Harmony), Play (Jam, Metronome, Looper, Song Finder to come). modes.js GROUPS; the switch at the top of a tool shows a Home button and the tools in that tool's group, on one row. Web addresses are unchanged.
- Today's practice on the front page: a 15 or 20 minute routine (tune up, Fretboard step by step, chord changes, strumming or speed builder on alternate days, Scales, Ear Trainer or Harmony). Start opens each tool in turn with a bar at the top (time left, Next, Stop). Minutes per day (gigbag.log), a 7-day strip and a streak, kept on this device. "Carry on with" the last tool used (gigbag.last).
- Jam tabs: Progressions, Strum (8 patterns as arrows that light up with a click at the Metronome's tempo, one chord a bar from your progression, one-bar count-in, Hear one bar), Chord changes (one-minute drill between two chords with diagrams and a Changed button, best per pair in jam.changes; #changes:G:C opens a pair; Chord Library has "Practise changing X to Y", a fourth up).
- Metronome tabs: Click, Speed builder (start, goal and step per exercise, Clean steps up, top clean tempo kept in metronome.speed; Scales has "Build speed on this"; optional mic check), Timing check (one bar of count-in, then 4 or 8 bars; the mic times each note against the beat, taking off the Looper's line-up delay, and says rushing, dragging or on the beat, with a dot chart). Without headphones the click stops after the count-in so the mic doesn't hear it. metronome/timing-core.js holds the sums.
- Fretboard Trainer opens a tab from the address: #path, #progress, #train, #explore.
