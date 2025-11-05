const $ = (sel) => document.querySelector(sel);
const aliceOut = $('#aliceOut');
const bobOut = $('#bobOut');
const loadAliceBtn = $('#loadAlice');
const runBobBtn = $('#runBob');

function pretty(obj) {
  return JSON.stringify(obj, null, 2);
}

if (loadAliceBtn && aliceOut) {
  loadAliceBtn.addEventListener('click', async () => {
    loadAliceBtn.disabled = true;
    try {
      const res = await fetch('/api/alice');
      const data = await res.json();
      aliceOut.textContent = pretty(data);
    } catch (err) {
      aliceOut.textContent = `Error: ${String(err)}`;
    } finally {
      loadAliceBtn.disabled = false;
    }
  });
}

if (runBobBtn && bobOut) {
  runBobBtn.addEventListener('click', async () => {
    runBobBtn.disabled = true;
    const pick = /** @type {HTMLSelectElement} */ (document.getElementById('pick')).value;
    const prediction = /** @type {HTMLSelectElement} */ (document.getElementById('prediction')).value;
    try {
      const res = await fetch('/api/bob', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pick, prediction })
      });
      const data = await res.json();
      bobOut.textContent = pretty(data);
    } catch (err) {
      bobOut.textContent = `Error: ${String(err)}`;
    } finally {
      runBobBtn.disabled = false;
    }
  });
}
