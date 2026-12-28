// Live Sound Helper: desk words. Each desk has tips (worded for that desk) and a quick reference.
// Sources are Allen & Heath's own guides (listed in each desk's "sources").
// {f} = frequency named in the tip, {band} = nearest GEQ band, {db} = level, {limit} = user's limit.
(function (root) {
  'use strict';

  const QU16 = {
    id: 'qu16',
    name: 'Allen & Heath Qu-16',
    short: 'Qu-16',
    app: 'Qu-Pad (iPad)',
    eqBands: [[150, 'LF'], [1000, 'LM'], [6000, 'HM'], [1e9, 'HF']],
    where: {
      hpf: 'HPF knob on the SuperStrip',
      peq: 'PEQ knobs on the SuperStrip (Gain, Freq, Width per band)',
      comp: 'Sel, Processing, COMP: Thres, Ratio, Attack, Release',
      gate: 'Sel, Processing, GATE: Threshold, Depth, Attack, Hold, Release',
    },
    tips: {
      boom: 'Low end is building up. Raise the HPF on vocal, guitar and keys channels (Sel, then the HPF knob) so only bass and kick carry the lows.',
      mud: 'Muddy around {f}. Cut 2 to 3 dB with the LM band on guitar or keys, or pull {band} down a touch on the LR GEQ (GEQ Fader Flip).',
      boxy: 'Boxy around {f}. A gentle LM or HM cut on the guitar or vocal usually opens it up.',
      harsh: 'Harsh around {f}. Ease the HM band on the loudest vocal or guitar, or dip {band} 2 dB on the LR GEQ.',
      vocal: 'Vocal is getting lost. Push the vocal fader up 2 to 3 dB, or cut HM around 2k on the guitars to make room.',
      dull: 'Sounding dull. Lift HF a little on the vocal, or check nothing has its HF turned right down.',
      feedback: 'Ringing near {f}. Pull the {band} fader down 3 to 6 dB on the GEQ of the mix that rings: LR for the mains, or that wedge\'s Mix. Press GEQ Fader Flip to get the GEQ on the faders.',
      loud: 'About {db} dB here, over your {limit} limit. Bring the LR master fader down 2 to 3 dB.',
    },
    reference: [
      { title: 'Channel processing', text: 'Press the channel\'s Sel key, then Processing on the screen. The SuperStrip knobs give one control each: Gain, HPF, PEQ, Gate and Comp.' },
      { title: 'Gain', text: 'Preamp Gain knob on the SuperStrip. Set it so the loudest normal playing reads into the yellow on the meter.' },
      { title: 'HPF (low cut)', text: 'HPF knob on the SuperStrip, 20 Hz to 2 kHz, 12 dB per octave. Start around 100 Hz on vocals and guitars, lower on bass and kick.' },
      { title: 'PEQ', text: '4 bands: LF, LM, HM, HF. Each has Gain, Freq and Width. LM for mud (200 to 500 Hz), HM for harshness (2 to 5 kHz).' },
      { title: 'Gate', text: 'Sel, Processing, then the GATE block: In, Depth, Threshold, Hold, Attack, Release.' },
      { title: 'Compressor', text: 'Sel, Processing, then the COMP block (after PEQ). Thres, Ratio, Attack, Release, switched with In.' },
      { title: 'GEQ on a mix', text: 'Select LR or a mono Mix with its Mix key, then press GEQ Fader Flip. The faders become the GEQ bands. Press it again to go back.' },
      { title: 'RTA', text: 'Home screen, RTA tab. Shows 31 third-octave bands. Good for finding a ringing note.' },
      { title: 'Wedge mixes', text: 'Press a Mix key (Mix 1 to 10): the 16 faders become that mix\'s sends. Hold Pre Fade and press Sel to set pre or post. Press LR to go back to the main mix.' },
      { title: 'Main mix', text: 'Press the LR key in the master strip: the master fader is the LR master.' },
      { title: 'Scenes', text: 'Scenes key beside the screen. Turn the screen rotary to pick one, Name to label it, then Store or Recall and confirm.' },
      { title: 'FX', text: 'FX key beside the screen, then FX1 to FX4. Fn opens the Library to recall an effect. FX1 and FX2 sends are on the Mix Select keys. FX returns are on the top layer.' },
      { title: 'Mute groups', text: '4 groups. Masters on the Home screen or SoftKeys 1 to 4. Assign channels in Routing, Mute Grp Assign tab.' },
      { title: 'PAFL (listen)', text: 'PAFL key on each strip. Options in Setup, Audio Setup, PAFL.' },
      { title: 'Copy and reset', text: 'Hold Copy and press a Sel key, then hold Paste and press another. Hold Reset and press Sel to clear a channel.' },
      { title: 'iPad app', text: 'Qu-Pad (Allen & Heath) controls the desk over Wi-Fi so you can walk the room: pick a channel, then its processing. Mixing Station (third-party) also supports Qu desks.' },
    ],
    sources: [
      { name: 'Qu-16 User Guide (Allen & Heath)', url: 'https://www.adorama.com/col/productManuals/AHQU16C.pdf' },
      { name: 'Qu-16 product page', url: 'https://www.allen-heath.com/hardware/qu/qu-classic/qu-16/' },
      { name: 'Mixing Station (App Store)', url: 'https://apps.apple.com/us/app/mixing-station/id1438352631' },
    ],
  };

  const SQ = {
    id: 'sq',
    name: 'Allen & Heath SQ-5 / SQ-6 / SQ-7',
    short: 'SQ',
    app: 'SQ MixPad (iPad)',
    eqBands: [[150, 'low band'], [1000, 'low-mid band'], [6000, 'high-mid band'], [1e9, 'high band']],
    where: {
      hpf: 'HPF In key and Freq knob',
      peq: 'PEQ (4 bands: Gain, Freq, Width), on the EQ knobs or the PEQ block',
      comp: 'Compressor block: Threshold, Ratio, Attack, Release',
      gate: 'Gate block: Threshold, Depth, Attack, Hold, Release',
    },
    tips: {
      boom: 'Low end is building up. Raise the HPF on vocal, guitar and keys channels (Sel, then HPF In and the Freq knob) so only bass and kick carry the lows.',
      mud: 'Muddy around {f}. Cut 2 to 3 dB with a low-mid PEQ band on guitar or keys, or pull {band} down a touch on the LR GEQ (Fader Flip).',
      boxy: 'Boxy around {f}. A gentle mid PEQ cut on the guitar or vocal usually opens it up.',
      harsh: 'Harsh around {f}. Ease a high-mid PEQ band on the loudest vocal or guitar, or dip {band} 2 dB on the LR GEQ.',
      vocal: 'Vocal is getting lost. Push the vocal fader up 2 to 3 dB, or cut around 2k on the guitars\' PEQ to make room.',
      dull: 'Sounding dull. Lift HF a little on the vocal PEQ, or check nothing has its HF turned right down.',
      feedback: 'Ringing near {f}. Pull the {band} fader down 3 to 6 dB on the GEQ of the mix that rings: LR for the mains, or that wedge\'s Mix. Select the mix and press Fader Flip.',
      loud: 'About {db} dB here, over your {limit} limit. Bring the LR master fader down 2 to 3 dB.',
    },
    reference: [
      { title: 'Channel processing', text: 'Press the channel\'s Sel key, then the Processing key. Touch a block (Preamp, HPF, Gate, Insert, PEQ, Compressor) to open it. The knobs around the screen light up when active.' },
      { title: 'Gain', text: 'Preamp block: 48V, Pad, Gain (0 to +60 dB), Trim, Pol. Delay is in the Preamp screen too.' },
      { title: 'HPF (low cut)', text: 'Dedicated HPF In key and Freq knob. 20 Hz to 2 kHz, slope 12, 18 or 24 dB per octave.' },
      { title: 'PEQ', text: '4 bands, each with Gain, Freq and Width. LF and HF can be shelf or filter. The EQ knobs on the surface match the 4 bands.' },
      { title: 'Gate', text: 'Gate block: In, Threshold, Depth, Attack, Hold, Release, side chain filter.' },
      { title: 'Compressor', text: 'Compressor block: In, Ratio, Threshold, Gain, RMS or Peak, Attack, Release, Soft Knee, Parallel Path.' },
      { title: 'GEQ on a mix', text: '28 bands, 31 Hz to 16 kHz, plus or minus 12 dB, on outputs only. Select the mix, then press Fader Flip to put the GEQ on the faders. Press again to exit.' },
      { title: 'RTA', text: 'On any PEQ: press the RTA button, then RTA On. In GEQ Fader Flip, the meters can show the RTA and the loudest (prominent) band, handy for feedback.' },
      { title: 'Wedge mixes', text: 'Press a blue Mix key: its sends go on the faders and its master on the master strip. Select LR to go back to the main mix.' },
      { title: 'Main mix', text: 'Select LR: the master strip is the LR master and the faders are channel levels.' },
      { title: 'Scenes', text: 'Use the Scene list on the screen. Copy, Paste and Reset work in the Scene list too. SoftKeys can be set to recall scenes.' },
      { title: 'FX', text: 'Press a blue FX key to put that FX send on the faders. FX returns have PEQ only.' },
      { title: 'PAFL (listen)', text: 'PAFL key on each strip. The main meter shows LR or the PAFL signal.' },
      { title: 'Copy and reset', text: 'Copy, Paste and Reset keys work with Sel keys and processing blocks.' },
      { title: 'iPad app', text: 'SQ MixPad (Allen & Heath) controls the desk over Wi-Fi so you can walk the room. SQ4You gives a performer their own mix on a phone. Mixing Station (third-party) also supports SQ.' },
    ],
    sources: [
      { name: 'SQ Working with Processing (Allen & Heath support)', url: 'https://support.allen-heath.com/hc/en-gb/articles/4402943261201-SQ-Working-with-Processing' },
      { name: 'SQ Processing (Allen & Heath support)', url: 'https://support.allen-heath.com/hc/en-gb/articles/45946563062929-SQ-Processing' },
      { name: 'SQ-5 / SQ-6 / SQ-7 Getting Started Guide', url: 'https://support.allen-heath.com/hc/articles/41332471203985-SQ-5-SQ-6-SQ-7-Getting-Started-Guide' },
      { name: 'Mixing Station (App Store)', url: 'https://apps.apple.com/us/app/mixing-station/id1438352631' },
    ],
  };


  const DM3 = {
    id: 'dm3',
    name: 'Yamaha DM3 (beta)',
    beta: 'Beta: built from parts of Yamaha\'s manual. Some steps are not spelled out there, so check on the desk.',
    short: 'DM3',
    app: 'DM3 StageMix (iPad)',
    eqBands: [[150, 'low band'], [1000, 'low-mid band'], [6000, 'high-mid band'], [1e9, 'high band']],
    where: {
      hpf: 'press the channel\'s [SEL] key, then its HPF on the screen; turn with the [TOUCH AND TURN] knob',
      peq: 'EQ screen (manual mode, not 1-knob mode)',
      comp: 'DYN2 (COMP) screen: threshold, ratio, attack, release',
      gate: 'DYN1 (GATE/DUCKING) screen',
    },
    tips: {
      boom: 'Low end is building up. Raise the HPF on vocal, guitar and keys channels ([SEL], then HPF) so only bass and kick carry the lows.',
      mud: 'Muddy around {f}. Cut 2 to 3 dB in the low mids on the guitar or keys EQ screen, or pull {band} down a touch on the STEREO GEQ.',
      boxy: 'Boxy around {f}. A gentle mid cut on the guitar or vocal EQ screen usually opens it up.',
      harsh: 'Harsh around {f}. Ease the upper mids on the loudest vocal or guitar, or dip {band} 2 dB on the STEREO GEQ.',
      vocal: 'Vocal is getting lost. Push the vocal fader up 2 to 3 dB, or cut around 2k on the guitars\' EQ to make room.',
      dull: 'Sounding dull. Lift the highs a little on the vocal EQ, or check nothing has its top end turned right down.',
      feedback: 'Ringing near {f}. Pull the {band} band down 3 to 6 dB on the GEQ of the output that rings: STEREO for the mains, or that wedge\'s MIX bus.',
      loud: 'About {db} dB here, over your {limit} limit. Bring the [MAIN] (STEREO) fader down 2 to 3 dB.',
    },
    reference: [
      { title: 'Select a channel', text: 'Press its [SEL] key. Adjust what is selected on screen with the [TOUCH AND TURN] knob. [HOME] goes back to the HOME screen.' },
      { title: 'Fader banks', text: '[FADER BANK] keys: INPUT 1-8, INPUT 9-16, FX/MON, OUTPUT, CUSTOM 1, CUSTOM 2.' },
      { title: 'HPF (low cut)', text: 'On the selected channel\'s HPF screen ("Configuring the HPF" in the Reference Manual).' },
      { title: 'EQ', text: 'EQ screen. Manual mode gives every band; 1-knob mode is a single quick control. Switch with the mode button at the top. Pinch a handle to change its width (Q). The EQ screen can show an RTA.' },
      { title: 'Gate', text: 'DYN1 (GATE/DUCKING) screen.' },
      { title: 'Compressor', text: 'DYN2 (COMP) screen, manual or 1-knob mode.' },
      { title: 'GEQ on an output', text: 'On the output\'s GEQ ("Using GEQ" and "Using faders to adjust GEQ" in the Reference Manual), so you can pull bands down on the faders.' },
      { title: 'Wedge mixes', text: 'SENDS ON FADER: the faders become sends to the selected MIX bus and the [ON] keys switch each send.' },
      { title: 'Main mix', text: 'The [MAIN] section works the STEREO channel.' },
      { title: 'Scenes', text: 'SCENE screen: pick a number, then Store (you can name it) or Recall. Recall Safe can keep chosen settings from changing.' },
      { title: 'FX', text: 'FX 1 and FX 2 on FX BUS 1-2. Set the type on the FX and EFFECT TYPE screens.' },
      { title: 'Mute groups', text: 'SETUP, MUTE GROUP ASSIGN screen.' },
      { title: 'CUE (listen)', text: '[CUE] key on each channel. MONITOR screen sets PFL, AFL or POST PAN, and Mix CUE or Last CUE.' },
      { title: 'iPad app', text: 'DM3 StageMix (Yamaha) for wireless control. Mixing Station (third-party) also supports DM3.' },
    ],
    sources: [
      { name: 'DM3 Reference Manual (Yamaha)', url: 'https://manual.yamaha.com/pa/mixers/dm3/rm/en-US/' },
      { name: 'DM3 StageMix (Yamaha)', url: 'https://usa.yamaha.com/products/proaudio/software/dm3_stagemix/index.html' },
      { name: 'Mixing Station (App Store)', url: 'https://apps.apple.com/us/app/mixing-station/id1438352631' },
    ],
  };

  const XAIR = {
    id: 'xair',
    name: 'Behringer XR18 / Midas MR18 (beta)',
    beta: 'Beta: built from the X AIR manual. The MR18 uses the same layout under Midas names, so check in your app.',
    short: 'XR18 / MR18',
    app: 'X AIR, M AIR or MX-Mix (iPad)',
    eqBands: [[150, 'band 1 (low)'], [1000, 'band 2 (low-mid)'], [6000, 'band 3 (high-mid)'], [1e9, 'band 4 (high)']],
    where: {
      hpf: 'channel Input screen: HPF switch and HPF Freq knob',
      peq: 'Channel EQ (4 bands)',
      comp: 'Dynamics tab: threshold, ratio, attack, release',
      gate: 'Gate tab',
    },
    tips: {
      boom: 'Low end is building up. Raise the HPF on vocal, guitar and keys channels (Input screen, HPF Freq) so only bass and kick carry the lows.',
      mud: 'Muddy around {f}. Cut 2 to 3 dB with a low-mid band in Channel EQ on guitar or keys, or pull {band} down on the Main LR graphic EQ.',
      boxy: 'Boxy around {f}. A gentle mid cut in Channel EQ on the guitar or vocal usually opens it up.',
      harsh: 'Harsh around {f}. Ease a high-mid band in Channel EQ on the loudest vocal or guitar, or dip {band} 2 dB on the Main LR graphic EQ.',
      vocal: 'Vocal is getting lost. Push the vocal fader up 2 to 3 dB, or cut around 2k on the guitars to make room.',
      dull: 'Sounding dull. Lift the top band a little on the vocal Channel EQ.',
      feedback: 'Ringing near {f}. Pull the {band} band down 3 to 6 dB on the EQ of the bus that rings: Main LR, or that wedge\'s Aux. Switch that bus EQ to GEQ, and use RTA to spot the band.',
      loud: 'About {db} dB here, over your {limit} limit. Bring the Main LR fader down 2 to 3 dB.',
    },
    reference: [
      { title: 'It is app-only', text: 'The XR18 and MR18 have no faders on the box. You mix on a tablet, phone or computer over Wi-Fi.' },
      { title: 'Channel screens (X AIR iPad)', text: 'Tabs: Input, Sends, Gate, Dynamics, Channel EQ, Insert, Presets.' },
      { title: 'HPF (low cut)', text: 'Input screen: HPF switch and HPF Freq knob. Called Low Cut in the Android and PC apps.' },
      { title: 'EQ', text: 'Channels have a 4-band EQ. Main LR and buses have a 6-band PEQ that can switch to GEQ or TEQ (PEQ/GEQ/TEQ buttons).' },
      { title: 'RTA', text: 'RTA button on the EQ page.' },
      { title: 'Gate and compressor', text: 'Gate and Dynamics tabs on the channel.' },
      { title: 'Wedge mixes', text: 'Set the Fader Bank to an Aux: the faders become that Aux\'s sends. Or use the channel\'s Sends tab.' },
      { title: 'Main mix', text: 'The Main fader bank (Main LR).' },
      { title: 'Snapshots', text: 'Shows page in the iPad app (Snapshots in the Android app).' },
      { title: 'Apps', text: 'Behringer X AIR and Midas M AIR apps, and the newer MX-Mix app (Behringer and Midas) which lists XR18 and MR18. X AIR EDIT and M-Air Edit for computers. Mixing Station lists X Air too.' },
    ],
    sources: [
      { name: 'X AIR user manual (Behringer)', url: 'https://www.adorama.com/col/productManuals/BEXR16.pdf' },
      { name: 'MX-Mix (App Store)', url: 'https://apps.apple.com/app/id1612663928' },
      { name: 'Midas MR series quick start (Sweetwater)', url: 'https://www.sweetwater.com/sweetcare/articles/midas-mr-series-quickstart-guide/' },
      { name: 'Mixing Station (App Store)', url: 'https://apps.apple.com/us/app/mixing-station/id1438352631' },
    ],
  };

  const api = { DESKS: [QU16, SQ, DM3, XAIR] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LSD = api;
})(typeof window !== 'undefined' ? window : globalThis);
