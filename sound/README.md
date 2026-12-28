# Live Sound Helper

A phone web app that listens to the room through the phone mic and shows:
- a dB meter (A-weighted, approximate: a phone mic is not a calibrated sound level meter) with a max reading and a too-loud limit
- a live spectrum (RTA) in the same 28 third-octave bands as the Qu-16 and SQ GEQ
- one plain mix tip at a time (boom, mud, boxy, harsh, buried vocal, dull, feedback ringing, too loud), worded for the chosen desk
- a desk guide: quick reference for where settings live on that desk
- venue notes saved on the phone

Desks so far: Allen & Heath Qu-16, Allen & Heath SQ-5 / SQ-6 / SQ-7.

Files: index.html (screen), app.js (mic and screen logic), analysis.js (sound analysis), desks.js (desk tips and guide), presets.js (starting points and line-ups).
It needs a normal https web address (for example GitHub Pages) so Safari allows the microphone.
