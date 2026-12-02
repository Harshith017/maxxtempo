/* Editing a food's fat also changes its saturated fat; saturated fat can be typed; never above fat. */
const { chromium } = require('playwright'); const fs = require('fs');
const stub = fs.readFileSync(__dirname + '/stub3.js', 'utf8'); const seed = JSON.parse(fs.readFileSync(__dirname + '/seed.json', 'utf8'));
const out = []; const ok = (n, p, i = '') => out.push(`${p ? 'PASS' : 'FAIL'}  ${n}${i ? '  — ' + i : ''}`);
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport:{ width:390, height:844 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(`(() => { const d=new Date(), pad=n=>String(n).padStart(2,'0'), t=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
    window.__SEED__=${JSON.stringify(seed)}.concat([{collection:'days', id:t, data:{date:t, water:[], exercises:[], foods:[
      {id:'gc', name:'Grilled Chicken', quantity:'200 g', grams:200, meal:'', time:'13:00', kcal:330, protein:60, carbs:0, fat:16, fiber:0, sugar:0, micros:{sat_fat_g:4.4}, confidence:'high', source:'my-food'}]}}]);
    try{localStorage.setItem('fl:folds','["d-food"]')}catch{} })();`);
  await p.route(/functions\/v1\//, r => r.fulfill({ status:200, contentType:'application/json', headers:{ 'access-control-allow-origin':'*' }, body:'{"ok":true,"ready":true,"usage":{"count":0,"cap":30},"passkeys":[],"connected":false}' }));
  await p.route(/^https:\/\/(?!cdn\.jsdelivr)(?!.*functions\/v1)/, r => r.abort());
  await p.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, r => r.fulfill({ contentType:'application/javascript', body:stub }));
  await p.route(/localhost:8765\/(index\.html)?(\?.*)?$/, async r => { const res = await fetch('http://localhost:8765/index.html');
    r.fulfill({ status:200, contentType:'text/html', body:(await res.text()).replace(/ integrity="sha384-[^"]*"/g, '') }); });
  await p.goto('http://localhost:8765/', { waitUntil:'load' }); await p.waitForTimeout(2500);
  const edit = async () => { await p.click('[aria-label="What I ate"] [data-action=editFood]'); await p.waitForTimeout(400); };
  await edit();
  ok('Edit shows saturated fat', await p.inputValue('#ef_sf') === '4.4', await p.inputValue('#ef_sf'));
  await p.fill('#ef_f', '4'); await p.click('#editForm button[type=submit]'); await p.waitForTimeout(600);
  await edit();
  ok('Lowering fat 16→4 lowers saturated fat 4.4→1.1', await p.inputValue('#ef_sf') === '1.1', await p.inputValue('#ef_sf'));
  await p.fill('#ef_sf', '9'); await p.click('#editForm button[type=submit]'); await p.waitForTimeout(600);
  await edit();
  ok('Typed saturated fat is kept but never above fat', await p.inputValue('#ef_sf') === '4', await p.inputValue('#ef_sf'));
  await p.fill('#ef_sf', '0.9'); await p.click('#editForm button[type=submit]'); await p.waitForTimeout(600);
  await edit();
  ok('Typed saturated fat saved', await p.inputValue('#ef_sf') === '0.9', await p.inputValue('#ef_sf'));
  ok('No page errors', !errs.length, errs.join(' | '));
  console.log(out.join('\n')); await b.close();
})();
