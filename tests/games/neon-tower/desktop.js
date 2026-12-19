module.exports = async (page, mode, OUT, t) => {
  const g = (f, a) => page.evaluate(f, a);
  const res = [];
  const ok = t.ok;
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  let s = await g(() => window.__K.s);
  ok('Enter starts a game on stage 1', !s.demo && s.stage === 1 && s.lives === 3, { demo: s.demo, stage: s.stage });
  await g(() => { window.__hold = true; const K = window.__K; K.go(1); K.quiet(); K.setScore(0); });
  /* walking */
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(30)); await page.keyboard.up('ArrowRight');
  s = await g(() => window.__K.s);
  ok('right arrow walks right about 1.6 units in half a second', s.P.x > -5.4 + 1.4 && s.P.x < -5.4 + 1.8 && s.P.face === 1, s.P);
  await page.keyboard.down('KeyA'); await g(() => window.__K.step(20)); await page.keyboard.up('KeyA');
  s = await g(() => window.__K.s);
  ok('A walks left and turns you', s.P.face === -1, s.P);
  const y0 = await g(() => { const K = window.__K; K.put(0, 6); K.step(1); return K.s.P.y; });
  ok('you follow the slope of the beam', Math.abs(y0 - 0.4375) < .02, y0);
  /* ladders */
  await g(() => { const K = window.__K; K.put(0, 4.0); });
  await page.keyboard.down('ArrowUp'); await g(() => window.__K.step(6)); 
  s = await g(() => window.__K.s); ok('up at the foot of a ladder starts climbing and snaps to it', s.P.st === 'climb' && Math.abs(s.P.x - 4.2) < .01, s.P);
  await g(() => window.__K.step(70)); await page.keyboard.up('ArrowUp');
  s = await g(() => window.__K.s); ok('climbing all the way puts you on the beam above', s.P.st === 'ground' && s.P.b === 1, s.P);
  await page.keyboard.down('ArrowDown'); await g(() => window.__K.step(80)); await page.keyboard.up('ArrowDown');
  s = await g(() => window.__K.s); ok('down climbs back to the beam below', s.P.st === 'ground' && s.P.b === 0, s.P);
  await g(() => { const K = window.__K; K.put(0, 2.0); });
  await page.keyboard.down('ArrowUp'); await g(() => window.__K.step(10)); await page.keyboard.up('ArrowUp');
  s = await g(() => window.__K.s); ok('up away from a ladder does nothing', s.P.st === 'ground' && s.P.b === 0, s.P);
  /* jumping */
  await g(() => { const K = window.__K; K.put(0, 2.0); });
  await page.keyboard.down('Space'); await g(() => window.__K.step(12));
  s = await g(() => window.__K.s); ok('Space jumps', s.P.st === 'air' && s.P.y > .6, s.P);
  await g(() => window.__K.step(40)); await page.keyboard.up('Space');
  s = await g(() => window.__K.s); ok('you land again after about three quarters of a second', s.P.st === 'ground' && s.P.b === 0, s.P);
  await page.keyboard.down('Space'); await g(() => window.__K.step(60));
  s = await g(() => window.__K.s); ok('holding jump does not jump again', s.P.st === 'ground', s.P);
  await page.keyboard.up('Space');
  /* drums */
  await g(() => { const K = window.__K; K.put(0, -2); K.drum(0, 0, -1); });
  await g(() => window.__K.step(60));
  s = await g(() => window.__K.s); ok('a drum rolling into you costs a life', s.phase === 'dead' && s.P.why === 'drum', s.P);
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.setScore(0); K.put(0, -2); K.drum(0, -.2, -1); });
  await g(() => window.__K.step(33)); await page.keyboard.press('Space'); await g(() => window.__K.step(60));
  s = await g(() => window.__K.s); ok('jumping a drum scores 100 and you survive', s.phase === 'play' && s.score === 100 && s.stats.jumped === 1, { phase: s.phase, score: s.score });
  /* pulse */
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.setScore(0); K.put(0, -2); K.Pr.face = 1; K.drum(0, -.6, -1); });
  await page.keyboard.press('KeyX'); await g(() => window.__K.step(2));
  s = await g(() => window.__K.s); ok('X pulses and smashes the drum in front for 300', s.drums.length === 0 && s.score === 300 && s.P.pulseCD > 2.9, { d: s.drums.length, score: s.score });
  await g(() => { const K = window.__K; K.drum(0, -.9, -1); });
  await page.keyboard.press('KeyX'); await g(() => window.__K.step(2));
  s = await g(() => window.__K.s); ok('the pulse needs to recharge first', s.drums.length === 1, s.drums);
  await g(() => { const K = window.__K; K.quiet(); K.Pr.pulseCD = 0; K.put(0, -2); K.Pr.face = 1; K.drum(0, -3.2, 1); });
  await page.keyboard.press('KeyC'); await g(() => window.__K.step(2));
  s = await g(() => window.__K.s); ok('the pulse misses a drum behind you', s.drums.length === 1, s.drums);
  await g(() => { const K = window.__K; K.quiet(); K.Pr.pulseCD = 0; K.put(0, -2); K.Pr.face = 1; K.drum(0, 1.2, -1); });
  await page.keyboard.press('KeyX'); await g(() => window.__K.step(2));
  s = await g(() => window.__K.s); ok('and a drum out of reach', s.drums.length === 1, s.drums);
  await g(() => { const K = window.__K; K.quiet(); K.step(200); });
  s = await g(() => window.__K.s); ok('the pulse recharges in three seconds', s.P.pulseCD === 0, s.P.pulseCD);
  /* falling */
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.put(1, 6.4); K.Pr.face = 1; });
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(50)); await page.keyboard.up('ArrowRight');
  s = await g(() => window.__K.s); ok('stepping off a beam onto the one just below is safe', s.phase === 'play' && s.P.b === 0, s.P);
  /* drum paths */
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.put(0, -6); K.drum(5, 3, 1); });
  await g(() => window.__K.step(140));
  s = await g(() => window.__K.s); ok('drums roll down the slope and drop onto the beam below', s.drums[0] && s.drums[0].b === 4 && s.drums[0].x < 4.5, s.drums);
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.put(0, 6); const i = K.drum(4, 3, -1); K.drumsRaw[i].tried = new Set(); K.cfgOf; window.__ladP = 1; });
  await g(() => { const K = window.__K; const c = K.s.cfg; K.drumsRaw[0].tried = new Set(); });
  await g(() => { const K = window.__K; /* force a ladder drop */ const d = K.drumsRaw[0]; const old = Math.random; Math.random = () => 0; K.step(40); Math.random = old; });
  s = await g(() => window.__K.s); ok('a drum can drop down a ladder', s.drums[0] && (s.drums[0].st === 'lad' || s.drums[0].b === 3), s.drums);
  await g(() => { const K = window.__K; K.go(1); K.Pr.x = -7; K.Rr.t = .1; K.step(80); });
  s = await g(() => window.__K.s); ok('the robot throws a drum', s.drums.length >= 1 && s.drums[0].b === 5, s.drums);
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.put(0, -6); K.drum(0, -6.8, -1); K.step(40); });
  s = await g(() => window.__K.s); ok('drums leave through the chute at the bottom', s.drums.length === 0, s.drums);
  /* hop drums */
  await g(() => { const K = window.__K; K.go(5); K.quiet(); K.put(0, 6); const i = K.drum(5, 3, 1, true); K.drumsRaw[i].hopT = .05; });
  let maxY = 0; for (let i = 0; i < 20; i++) { const y = await g(() => { window.__K.step(3); const d = window.__K.s.drums[0]; return d ? d.y : 0; }); maxY = Math.max(maxY, y); }
  ok('bouncing drums hop along the beam', maxY > 15.2, maxY);
  /* beacon */
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.setScore(0); K.put(6, 1.2); });
  await page.keyboard.down('ArrowLeft'); await g(() => window.__K.step(40)); await page.keyboard.up('ArrowLeft');
  s = await g(() => window.__K.s); ok('reaching the beacon relights it and pays the bonus', s.phase === 'clear' && s.beacon.lit && s.score === s.bonus && s.score > 2000 && s.stats.relit === 1, { phase: s.phase, score: s.score, bonus: s.bonus });
  await g(() => window.__K.step(300));
  s = await g(() => window.__K.s); ok('then stage 2 (conveyors) begins', s.stage === 2 && s.kind === 1, { stage: s.stage });
  /* bonus countdown */
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.put(0, -6); K.step(60 * 10 + 10); });
  s = await g(() => window.__K.s); ok('the bonus counts down 100 every 2 seconds', s.bonus === 3000 - 500, s.bonus);
  /* belts */
  await g(() => { const K = window.__K; K.go(2); K.quiet(); K.put(1, 0); K.beams[1].v = 1.2; K.beams[1].flipT = 99; K.step(60); });
  s = await g(() => window.__K.s); ok('a belt carries you along', s.P.x > 1.1 && s.P.x < 1.3, s.P);
  await g(() => { const K = window.__K; K.beams[1].flipT = .01; K.step(2); });
  const v = await g(() => window.__K.beams[1].v); ok('belts change direction', v === -1.2, v);
  /* lifts */
  await g(() => { const K = window.__K; K.go(3); K.quiet(); const l = K.lifts[0]; l.x = -1.3; l.dir = 1; l.wait = .6; l.b.x0 = -2.2; l.b.x1 = -.4; K.put(1, -2.6); });
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(18)); await page.keyboard.up('ArrowRight');
  s = await g(() => window.__K.s); ok('you can walk onto a lift', s.P.lift && s.phase === 'play', s.P);
  const x1 = s.P.x; await g(() => window.__K.step(60));
  s = await g(() => window.__K.s); ok('the lift carries you across the gap', s.P.lift && s.P.x > x1 + .9, { x1, x: s.P.x });
  await g(() => window.__K.step(60));
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(30)); await page.keyboard.up('ArrowRight');
  s = await g(() => window.__K.s); ok('and you can step off on the far side', s.P.b === 2 && s.P.st === 'ground', s.P);
  await g(() => { const K = window.__K; K.go(3); K.quiet(); const l = K.lifts[2]; l.x = 1.3; l.dir = -1; l.wait = 99; l.b.x0 = .4; l.b.x1 = 2.2; K.lifts[1].x = 1.3; K.lifts[1].wait = 99; K.lifts[1].b.x0 = .4; K.lifts[1].b.x1 = 2.2; K.lifts[0].x = 1.3; K.lifts[0].wait = 99; K.lifts[0].b.x0 = .4; K.lifts[0].b.x1 = 2.2; K.put(5, -2.6); });
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(70)); await page.keyboard.up('ArrowRight');
  s = await g(() => window.__K.s); ok('walking into an empty gap drops you to your doom', s.phase === 'dead' && s.P.why === 'fall', s.P);
  /* sparks */
  await g(() => { const K = window.__K; K.go(2); K.quiet(); K.put(0, -4); K.spark(0, -1, -1); K.step(160); });
  s = await g(() => window.__K.s); ok('a spark touching you costs a life', s.phase === 'dead' && s.P.why === 'spark', s.P);
  await g(() => { const K = window.__K; K.go(2); K.quiet(); K.setScore(0); K.put(0, -4); K.Pr.face = 1; K.spark(0, -3, -1); });
  await page.keyboard.press('KeyX'); await g(() => window.__K.step(2));
  s = await g(() => window.__K.s); ok('the pulse smashes a spark for 500', s.sparks.length === 0 && s.score === 500, { n: s.sparks.length, score: s.score });
  await g(() => { const K = window.__K; K.go(2); K.Rr.sparkT = .01; K.step(3); });
  s = await g(() => window.__K.s); ok('the robot zaps in sparks away from you', s.sparks.length === 1 && Math.abs(s.sparks[0].y - s.P.y) > 2, s.sparks);
  /* crane */
  await g(() => { const K = window.__K; K.go(4); K.quiet(); K.setScore(0); K.put(1, 4.4); });
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(30)); await page.keyboard.up('ArrowRight');
  s = await g(() => window.__K.s); ok('walking over a bolt pulls it for 200', s.bolts[1] && s.score === 200, { b: s.bolts, score: s.score });
  await g(() => window.__K.step(200));
  s = await g(() => window.__K.s); ok('the crane leans toward the side you pulled', s.CR.tilt > .25 && s.R.x > 1, { tilt: s.CR.tilt, x: s.R.x });
  await g(() => { const K = window.__K; K.Rr.t = .01; K.Rr.volley = 0; K.step(60); });
  s = await g(() => window.__K.s); ok('so its drums land on that side', s.drums.length && s.drums[0].x > 1, s.drums);
  await g(() => { const K = window.__K; K.quiet(); for (const o of K.boltsRaw) if (!o.got) { K.put(K.beams.indexOf(o.b), o.x); K.step(2); } K.step(2); });
  s = await g(() => window.__K.s); ok('pulling every bolt brings the crane down and clears the stage', s.phase === 'clear' && s.CR.fall && s.stats.bolts === 8, { phase: s.phase, CR: s.CR });
  await g(() => window.__K.step(300));
  s = await g(() => window.__K.s); ok('then stage 5 loops back to the slopes', s.stage === 5 && s.kind === 0, s.stage);
  /* lives, extra life, game over */
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.setScore(9950); K.setLives(3); K.put(0, -2); K.Pr.face = 1; K.Pr.pulseCD = 0; K.drum(0, -1.2, -1); });
  await page.keyboard.press('KeyX'); await g(() => window.__K.step(2));
  s = await g(() => window.__K.s); ok('an extra life at 10,000 points', s.lives === 4, s.lives);
  await g(() => { const K = window.__K; K.setScore(19950); K.Pr.pulseCD = 0; K.drum(0, -1.2, -1); });
  await page.keyboard.press('KeyX'); await g(() => window.__K.step(2));
  s = await g(() => window.__K.s); ok('only one extra life', s.lives === 4, s.lives);
  await g(() => { const K = window.__K; K.loseLife('drum'); K.step(130); });
  s = await g(() => window.__K.s); ok('losing a life restarts you at the bottom', s.lives === 3 && s.phase === 'ready' && s.P.b === 0, { lives: s.lives, phase: s.phase });
  await g(() => { const K = window.__K; K.setLives(1); K.setPhase('play'); K.loseLife('drum'); K.step(130); });
  s = await g(() => window.__K.s);
  const over = await g(() => ({ hidden: document.querySelector('#over').hidden, form: !document.querySelector('#saveForm').hidden, bd: document.querySelector('#bd').textContent }));
  ok('losing the last life ends the game with a breakdown', s.phase === 'over' && !over.hidden && /Stage reached/.test(over.bd), over);
  ok('and offers to save the high score', over.form);
  await page.fill('#nameIn', 'tw9'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const board = await g(() => ({ shown: !document.querySelector('#scores').hidden, txt: document.querySelector('#board').textContent, head: document.querySelector('#board th:nth-child(4)') && document.querySelector('#board th:nth-child(4)').textContent }));
  ok('the score is saved with its stage', board.shown && /TW9/.test(board.txt) && board.head === 'Stage', board);
  await page.screenshot({ path: `${OUT}/nt-desktop-scores.png` });
  await page.click('#back'); await page.click('#again'); await page.waitForTimeout(200);
  /* pause, sound, retro, gamepad state */
  await g(() => { window.__hold = true; });
  await page.keyboard.press('KeyP'); s = await g(() => window.__K.s); ok('P pauses', s.paused && !(await g(() => document.querySelector('#pause').hidden)));
  await page.keyboard.press('KeyP'); s = await g(() => window.__K.s); ok('P resumes', !s.paused);
  await page.keyboard.press('KeyM'); ok('M mutes', (await g(() => document.querySelector('#mute').textContent)) === 'Sound off');
  await page.keyboard.press('KeyM');
  const r0 = await g(() => document.querySelector('.retroBtn').textContent); await page.keyboard.press('KeyR'); const r1 = await g(() => document.querySelector('.retroBtn').textContent);
  ok('R toggles the retro screen', r0 !== r1, [r0, r1]); await page.keyboard.press('KeyR');
  await g(() => { const K = window.__K; K.go(1); K.quiet(); K.put(0, -2); K.gpad.x = 1; K.step(30); K.gpad.x = 0; });
  s = await g(() => window.__K.s); ok('controller stick input walks you', s.P.x > -1, s.P);
  /* the demo pilot can clear the first stage */
  const demo = await g(() => { const K = window.__K; K.go(1); K.setLives(9); K.bot(true); let n = 0; while (n < 60 * 90 && K.s.phase !== 'clear') { K.run(60); n += 60; } K.bot(false); return { phase: K.s.phase, T: n / 60, lives: K.s.lives }; });
  ok('the demo pilot climbs stage 1 to the beacon', demo.phase === 'clear', demo);
};
