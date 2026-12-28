// Live Sound Helper: starting points per source and band line-ups.
// These are common rules of thumb for live sound, to get close fast. Always adjust by ear.
(function (root) {
  'use strict';

  // eq: [freq Hz, gain dB, shape]  shape: 'bell' (medium width), 'narrow', 'wide', 'shelf'
  const SOURCES = {
    malevox:  { name: 'Male vocal', hpf: 100, eq: [[250, -2, 'wide'], [3000, 2, 'bell'], [10000, 2, 'shelf']],
                comp: { ratio: '3:1', attack: '5 to 10 ms', release: '100 to 150 ms', gr: '3 to 6 dB' },
                note: 'Cut 250 only if it sounds boomy close up (proximity effect). Set gain first, then the fader.' },
    femvox:   { name: 'Female vocal', hpf: 140, eq: [[400, -2, 'wide'], [3500, 1, 'bell'], [10000, 2, 'shelf']],
                comp: { ratio: '3:1', attack: '5 to 10 ms', release: '100 to 150 ms', gr: '3 to 6 dB' },
                note: 'A higher HPF is fine. If it gets piercing on loud notes, cut 2.5 to 4k a little instead of boosting.' },
    bv:       { name: 'Backing vocal', hpf: 150, eq: [[300, -3, 'wide'], [3000, 1, 'bell']],
                comp: { ratio: '4:1', attack: '5 to 10 ms', release: '100 ms', gr: '4 to 6 dB' },
                note: 'Sit it a few dB under the lead. A higher HPF keeps it out of the way.' },
    acoustic: { name: 'Acoustic guitar (DI)', hpf: 90, eq: [[220, -3, 'bell'], [1500, -2, 'narrow'], [5000, 2, 'bell']],
                comp: { ratio: '2:1', attack: '25 ms', release: '150 ms', gr: '1 to 3 dB' },
                note: 'The 1.5k cut tames piezo quack. If it feeds back, find the boomy note around 100 to 250 and cut it narrow.' },
    elecgtr:  { name: 'Electric guitar (amp mic)', hpf: 90, eq: [[350, -2, 'wide'], [2500, 2, 'bell'], [9000, -3, 'shelf']],
                comp: { ratio: 'off or 2:1', attack: '20 ms', release: '150 ms', gr: '0 to 2 dB' },
                note: 'The amp already shapes the tone. Turn the amp down on stage before boosting it in the PA.' },
    bass:     { name: 'Bass (DI)', hpf: 35, eq: [[250, -2, 'wide'], [800, 2, 'bell']],
                comp: { ratio: '4:1', attack: '20 to 30 ms', release: '150 to 200 ms', gr: '3 to 6 dB' },
                note: 'The 800 lift helps it read on small speakers. Leave the deep lows to the kick and bass only.' },
    kick:     { name: 'Kick drum', hpf: 35, eq: [[70, 3, 'bell'], [350, -4, 'wide'], [3500, 3, 'bell']],
                comp: { ratio: '4:1', attack: '10 to 20 ms', release: '100 ms', gr: '3 to 5 dB' },
                gate: 'Gate optional: fast attack, short hold, depth around 20 dB.',
                note: '3.5k is the beater click. Cut 350 for less cardboard.' },
    snare:    { name: 'Snare', hpf: 90, eq: [[200, 2, 'bell'], [800, -2, 'narrow'], [5000, 2, 'bell']],
                comp: { ratio: '3:1', attack: '10 ms', release: '100 ms', gr: '2 to 4 dB' },
                gate: 'Gate optional, light depth (10 to 15 dB) so ghost notes survive.',
                note: 'Cut 800 if it rings. 200 for body, 5k for crack.' },
    toms:     { name: 'Toms', hpf: 70, eq: [[400, -4, 'wide'], [4000, 2, 'bell']],
                comp: { ratio: '3:1', attack: '10 ms', release: '150 ms', gr: '2 to 4 dB' },
                gate: 'Gate helps on toms: open on hits, close between.',
                note: 'Floor tom can have a lower HPF (around 50).' },
    hihat:    { name: 'Hi-hat', hpf: 300, eq: [[600, -3, 'wide'], [10000, 1, 'shelf']],
                comp: { ratio: 'off', attack: '', release: '', gr: '' },
                note: 'Often loud enough on its own in a pub. Keep the fader low and use it for detail.' },
    oh:       { name: 'Overheads', hpf: 200, eq: [[400, -2, 'wide'], [10000, 2, 'shelf']],
                comp: { ratio: 'off', attack: '', release: '', gr: '' },
                note: 'In a small pub, overheads may barely need to be up. Use them for cymbals only.' },
    keys:     { name: 'Keys (DI)', hpf: 80, eq: [[300, -2, 'wide'], [3000, 1, 'bell']],
                comp: { ratio: '2:1', attack: '20 ms', release: '150 ms', gr: '1 to 2 dB' },
                note: 'Raise the HPF to 120 or more if the bass player covers the low end.' },
    horn:     { name: 'Sax or brass', hpf: 110, eq: [[300, -2, 'wide'], [2500, -2, 'bell']],
                comp: { ratio: '2:1', attack: '15 ms', release: '120 ms', gr: '2 to 3 dB' },
                note: 'Cut 2.5k only if it bites.' },
    ekit:     { name: 'Electronic kit (DI)', hpf: 30, eq: [[400, -2, 'wide']],
                comp: { ratio: '2:1', attack: '20 ms', release: '150 ms', gr: '1 to 3 dB' },
                note: 'Usually two channels: the module\'s L and R outs as a stereo pair, panned left and right (or link them). One channel works if only mono is available. Get the drummer to set the module volume near max so you are not adding gain and noise. The kit sounds are already EQ\'d, so start flat and cut only what clashes.' },
    cajon:    { name: 'Cajon', hpf: 50, eq: [[90, 3, 'bell'], [400, -3, 'wide'], [4000, 2, 'bell']],
                comp: { ratio: '3:1', attack: '10 ms', release: '100 ms', gr: '2 to 4 dB' },
                note: 'With a mic in the port, 90 is the low thump and 4k is the snare slap. With a mic on the front, raise the HPF to about 80.' },
    track:    { name: 'Drum machine / BeatBuddy / backing track', hpf: 30, eq: [],
                comp: { ratio: 'off', attack: '', release: '', gr: '' },
                note: 'One mono channel is the usual setup (a BeatBuddy is normally one output). Use a stereo pair only if the unit is wired with both outs. It is already mixed, so set the level against the live parts and leave EQ flat.' },
  };

  // Drum setups replace whatever drum sources are ticked.
  const DRUM_KEYS = ['kick', 'snare', 'toms', 'hihat', 'oh', 'ekit', 'cajon', 'track'];
  const DRUMS = [
    { name: 'Full kit', keys: ['kick', 'snare', 'toms', 'hihat', 'oh'] },
    { name: 'Small kit (3 mics)', keys: ['kick', 'snare', 'oh'] },
    { name: 'Electronic kit', keys: ['ekit'] },
    { name: 'Cajon', keys: ['cajon'] },
    { name: 'Drum machine', keys: ['track'] },
    { name: 'No drums', keys: [] },
  ];

  const LINEUPS = [
    { name: 'Solo acoustic', ch: [['Vocal', 'malevox'], ['Acoustic', 'acoustic']] },
    { name: 'Acoustic duo with drum machine', ch: [['Vocal 1', 'malevox'], ['Vocal 2', 'femvox'], ['Acoustic 1', 'acoustic'], ['Acoustic 2', 'acoustic'], ['Drum machine', 'track']] },
    { name: 'Acoustic trio', ch: [['Lead vocal', 'malevox'], ['Backing vocal', 'bv'], ['Acoustic', 'acoustic'], ['Bass', 'bass']] },
    { name: 'Rock 4-piece', ch: [['Lead vocal', 'malevox'], ['Backing vocal', 'bv'], ['Guitar', 'elecgtr'], ['Bass', 'bass'], ['Kick', 'kick'], ['Snare', 'snare'], ['Toms', 'toms'], ['Hi-hat', 'hihat'], ['Overheads', 'oh']] },
    { name: 'Covers 5-piece with keys', ch: [['Lead vocal', 'malevox'], ['Backing vocal 1', 'bv'], ['Backing vocal 2', 'bv'], ['Guitar', 'elecgtr'], ['Keys', 'keys'], ['Bass', 'bass'], ['Kick', 'kick'], ['Snare', 'snare'], ['Overheads', 'oh']] },
    { name: 'Jam night', ch: [['Lead vocal', 'malevox'], ['Backing vocal 1', 'bv'], ['Backing vocal 2', 'bv'], ['Guitar 1', 'elecgtr'], ['Guitar 2', 'elecgtr'], ['Acoustic', 'acoustic'], ['Keys', 'keys'], ['Bass', 'bass'], ['Kick', 'kick'], ['Snare', 'snare'], ['Toms', 'toms'], ['Overheads', 'oh']] },
  ];

  const api = { SOURCES, LINEUPS, DRUMS, DRUM_KEYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LSP = api;
})(typeof window !== 'undefined' ? window : globalThis);
