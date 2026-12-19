/* The four screens every test runs on. Phones and tablets are Chromium's
   emulation of them: right size, touch input, mobile browser. */
const { devices } = require('playwright');

module.exports = {
  desktop: { viewport: { width: 1280, height: 800 } },
  iphone: devices['iPhone 13'],
  iphoneL: devices['iPhone 13 landscape'],
  ipad: devices['iPad (gen 7) landscape'],
};
module.exports.TOUCH = ['iphone', 'iphoneL', 'ipad'];
module.exports.ALL = ['desktop', 'iphone', 'iphoneL', 'ipad'];

/* The same screen, drawn at 1x pixel density. Layout, touch and the mobile
   browser are unchanged (they work in CSS pixels); only fewer pixels are drawn.
   For tests that check layout and navigation across many 3D games: with no
   graphics card, an iPad's 2x screen takes ~330 ms a frame to draw, and a tap
   has to wait for a frame, which can run past time limits on a slow machine. */
module.exports.at1x = d => ({ ...d, deviceScaleFactor: 1 });
