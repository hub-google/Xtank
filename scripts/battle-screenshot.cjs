// A software-rendered match continuously submits WebGL frames. Drain the
// already scheduled frame before Chromium reads the compositor surface, and
// hold new animation callbacks until the real viewport PNG has been saved.
// Only the browser test uses this hook; live gameplay/rendering is unchanged.
async function withParkedBattleFrame(page, capture) {
  const restore = await page.evaluateHandle(() => {
    const request = window.requestAnimationFrame;
    const cancel = window.cancelAnimationFrame;
    const parked = new Map();
    let next = -1;
    window.requestAnimationFrame = callback => {
      const id = next--;
      parked.set(id, callback);
      return id;
    };
    window.cancelAnimationFrame = id => {
      if (!parked.delete(id) && id >= 0) cancel.call(window, id);
    };
    const resume = () => {
      window.requestAnimationFrame = request;
      window.cancelAnimationFrame = cancel;
      for (const callback of parked.values()) request.call(window, callback);
    };
    // Register after the current game frame. The game can finish rendering
    // its already queued frame, but cannot enqueue another during capture.
    return new Promise((resolve, reject) => {
      const frame = request.call(window, () => {
        clearTimeout(deadline);
        resolve(resume);
      });
      const deadline = setTimeout(() => {
        cancel.call(window, frame);
        resume();
        reject(Error('Battle viewport did not produce a frame for its screenshot'));
      }, 15000);
    });
  });
  try {
    return await capture();
  } finally {
    try { await restore.evaluate(resume => resume()); }
    finally { await restore.dispose(); }
  }
}

async function captureBattleScreenshot(page, options) {
  return withParkedBattleFrame(page,()=>page.screenshot(options));
}
module.exports = {captureBattleScreenshot,withParkedBattleFrame};
