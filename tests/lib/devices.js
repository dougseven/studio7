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
