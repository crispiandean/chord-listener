# Gig Bag (Chord Listener, tuner and harmony trainer)

Cris named the combined app Gig Bag on 27 Dec 2026: Tune, Harmony and Chords, switched with modes.js. Page titles read "Gig Bag · Tune" and so on, and a page added to the home screen is named Gig Bag. Web addresses are unchanged.

Front page: https://crispiandean.github.io/chord-listener/gigbag/ (gigbag/index.html) opens Gig Bag; add that one to the home screen. It runs the four tools (Tuner, Harmony, Chords, Metronome) inside itself (#tuner, #harmony, #chords, #metronome), so the mic is asked for once per opening and shared: window.GigBagMic (get, read, stop, active). A button at the top shows when the mic is listening and turns it off. Tools opened on their own still ask for the mic themselves, and their switch links into the front page. Every tool page shows "Gig Bag" at the top, linking back to it. The icon is gigbag/apple-touch-icon.png.

## Chord Listener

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
modes.js puts one switch at the top of every page: Tune (tuner/), Harmony (tuner/harmony.html) and Chords (this Chord Listener page).
Each page keeps its own address, so old home screen shortcuts still work. Each page asks for the microphone itself, so Safari may ask again when you switch.

## Metronome
metronome/: tempo 40-240 with buttons, slider or tap tempo, 1-7 beats in a bar with an accented first beat, start/stop. Settings save on the phone.

## Chord shapes
shapes/: a chord dictionary. Pick a root and chord type (15 types) and see every shape up the neck as diagrams, with root notes marked and a Play button. shapes-core.js holds the shapes as movable patterns (CAGED style) and checks each one note by note (all notes in the chord, the needed notes there, root lowest). Chords has a "See the ... shape" button that opens the chord it hears here (shapes/#C%23m7).
