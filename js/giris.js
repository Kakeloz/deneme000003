/* Vinçli giriş. Tek kaydırma vinci harekete geçirir, gerisini kendi ağırlığı getirir: savrulur, çarpar, cam kırılır.
   Aşağı kaydırmaya devam etmek hızlandırır, yukarı kaydırmak geri sarar. Video değil, tek tek kare. */
(() => {
  const ADET = 162, CARPMA = 113;            // 0-113 vinç, 114-161 kırılan cam (arkası saydam)
  // [saniye, kare]: geri salınım, savrulma, çarpmada kısa donma, camın düşüşü
  const VURUS = [[0, 0], [.1, 8], [1.1, 56], [2.2, CARPMA], [2.3, 118], [2.52, 122], [3.6, 161]];
  const SON = 3.6, VURMA = 2.2, YAZI = [2.5, 3.25], RAKAM = [3.1, 3.55];   // logo köşede hazır; proje adı düşen camların arasından yükselir
  const EN_HIZLI = 3.2, GERI = 1.5, ESIK = .14;   // kaydırdıkça çıkılan en yüksek hız, geri sarma hızı, geri sarmayı başlatan mesafe (ekran boyu)

  const kok = document.documentElement, giris = document.getElementById('giris'), film = giris.querySelector('.film'), tuval = film.querySelector('canvas'), ctx = tuval.getContext('2d');
  const marka = document.querySelector('.marka'), gec = giris.querySelector('.gec'), proje = giris.querySelector('.ilk-proje');
  const sinirla = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), aralik = (v, [a, b]) => sinirla((v - a) / (b - a));
  const cikis = t => 1 - (1 - t) ** 3;

  // Tekdüze kübik (Fritsch-Carlson): hız geçişleri yumuşak, film hiç geri kaçmaz
  const kareye = (n => {
    const x = VURUS.map(v => v[0]), y = VURUS.map(v => v[1]), d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (!d[i]) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return u => {
      let i = 0; u = sinirla(u, 0, SON); while (i < n - 2 && u > x[i + 1]) i++;
      const h = x[i + 1] - x[i], t = (u - x[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  })(VURUS.length);

  /* ---- kareler: önce ilk kare, sonra seyrekten sıka ---- */
  let kume = null, kareler = [], eski = [], nesil = 0, son = -1, cizilen = null;
  const dikey = matchMedia('(max-aspect-ratio: 4/5)'), TELEFON = false, secim = () => TELEFON && dikey.matches ? 't' : 'm';   // telefon kareleri (kare/t) çizilince true yap
  function yukle() {
    const k = secim(); if (k === kume) return;
    kume = k; eski = kareler; const no = ++nesil, dizi = kareler = new Array(ADET), sira = [], var_ = new Set(), ekle = i => { if (i >= 0 && i < ADET && !var_.has(i)) { var_.add(i); sira.push(i); } };
    [0, CARPMA, 122].forEach(ekle); for (let a = 32; a >= 1; a /= 2) for (let i = 0; i < ADET; i += a) ekle(i);
    const al = i => new Promise((tamam, olmadi) => { const g = new Image(); g.onload = () => tamam(g); g.onerror = olmadi; g.src = `kare/${k}/${String(i).padStart(3, '0')}.webp`; });
    const bir = async i => {   // yalnız indirir; çözme işi filmde birkaç kare önden yapılır, bellek dolmaz
      let g; try { g = await al(i); } catch { try { await new Promise(r => setTimeout(r, 800)); g = await al(i); } catch { return; } }
      if (no !== nesil) return; dizi[i] = g; if (son < 0 || Math.abs(i - son) < 33) ciz(Math.max(0, son), true);
    };
    const isci = async () => { while (sira.length && no === nesil) await bir(sira.shift()); };
    bir(sira.shift()).then(() => { for (let q = 0; q < 6; q++) isci(); });
  }
  const bul = (dizi, i) => { // en yakın hazır kare; saydam cam kareleriyle vinç kareleri birbirine karışmaz
    if (dizi[i]) return dizi[i];
    for (let d = 1; d < ADET; d++) for (const j of [i - d, i + d]) if (dizi[j] && j > CARPMA === i > CARPMA) return dizi[j];
  };
  const yakin = i => bul(kareler, i) || bul(eski, i);   // ekran dönünce yeni küme inene kadar eskisi çizilir
  function olcu() {
    const o = Math.min(devicePixelRatio || 1, 2), en = Math.round(tuval.clientWidth * o), boy = Math.round(tuval.clientHeight * o);
    if (tuval.width !== en || tuval.height !== boy) { tuval.width = en; tuval.height = boy; cizilen = null; }
  }
  function ciz(i, zorla) {
    const g = yakin(i); if (!g || (g === cizilen && !zorla)) return;
    const W = tuval.width, H = tuval.height, s = Math.max(W / g.naturalWidth, H / g.naturalHeight), w = g.naturalWidth * s, h = g.naturalHeight * s;
    const fx = g.naturalWidth > g.naturalHeight ? .5 + .12 * (1 - sinirla(i / 70)) : .56;   // dar pencerede tabela görünür kalsın
    ctx.clearRect(0, 0, W, H); ctx.drawImage(g, sinirla(W / 2 - fx * w, W - w, 0), (H - h) / 2, w, h); cizilen = g; film.classList.add('canli');
  }

  /* ---- sahne (z: filmin saniyesi) ---- */
  function sahne(z) {
    const i = Math.round(kareye(z)), yon = i >= son ? 1 : -1, bitti = z >= SON; if (i !== son) { son = i; ciz(i); for (let q = 1; q < 11; q++) kareler[i + q * yon]?.decode().catch(() => {}); }
    kok.style.setProperty('--ipucu', (1 - aralik(z, [0, .3])).toFixed(3));
    gec.hidden = z > VURMA; film.classList.toggle('bitti', bitti); marka.classList.toggle('gorunur', i > CARPMA); marka.classList.toggle('yerinde', bitti);
    proje.style.setProperty('--yazi', cikis(aralik(z, YAZI)).toFixed(4)); proje.style.setProperty('--rakam', aralik(z, RAKAM).toFixed(3));
  }

  /* ---- hareket: kaydırma iter, film kendi akar; biten uçta sayfa konumu görünmeden yerine oturur ---- */
  let z = 0, yon = 0, hiz = 0, sonY = -1, once = 0, sessiz = 0, sarsinti = 0, parmak = false, dokundu = false;
  const uc = () => Math.round(giris.offsetTop + giris.offsetHeight - innerHeight), git = y => { scrollTo({ top: y, behavior: 'instant' }); sonY = scrollY; };
  for (const o of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(o, () => { dokundu = true; }, { passive: true });
  addEventListener('touchstart', () => { parmak = true; }, { passive: true }); for (const o of ['touchend', 'touchcancel']) addEventListener(o, e => { parmak = e.touches.length > 0; }, { passive: true });

  function dongu(t) {
    requestAnimationFrame(dongu);
    const dt = Math.min(.05, Math.max(0, (t - once) / 1000)), y = Math.max(0, scrollY), son_ = uc(), fark = sonY < 0 ? 0 : y - sonY, onceki = z; once = t;
    if (!dokundu) {   // sayfa yeni açıldı ya da yenilendi: tarayıcı eski yerine götürdüyse oradan başla
      if (y !== sonY) { z = y >= son_ - 2 ? SON : 0; if (!z && y) git(0); else sonY = y; sahne(z); }
      return;
    }
    sonY = y; sessiz = fark ? 0 : sessiz + dt;
    if (fark > 0 && z < SON) yon = 1;
    else if (fark < 0 && z > 0 && (z < SON ? fark < -1 : y < son_ - ESIK * innerHeight)) yon = -1;
    if (yon) {
      const taban = yon > 0 ? 1 : GERI, itme = Math.abs(fark) / innerHeight * 4.5;
      hiz += (taban - hiz) * (1 - Math.exp(-dt * 5)) + (fark * yon > 0 ? itme : 0); hiz = Math.min(EN_HIZLI, hiz);
      if (yon > 0 ? y >= son_ : y <= 0) hiz = Math.max(hiz, 1.6);
      z = sinirla(z + yon * hiz * dt * (hazir(Math.round(kareye(z)) + 4 * yon) ? 1 : .3), 0, SON);
      if (onceki < VURMA && z >= VURMA) sarsinti = 1;
      if (yon > 0 && y > son_) git(son_);                                   // cam düşmeden proje kaçmasın
      if (yon > 0 ? z >= SON : z <= 0) { git(yon > 0 ? Math.max(son_, y) : 0); yon = 0; hiz = 0; }
      sahne(z);
    } else if (z >= SON && y < son_ && sessiz > .3 && !parmak) git(son_);   // küçük bir oynama filmi geri sarmaz
    if (sarsinti) {
      sarsinti = sarsinti < .03 ? 0 : sarsinti * Math.exp(-dt * 11);
      tuval.style.transform = sarsinti ? `translate3d(${(Math.sin(t * .09) * 9 * sarsinti).toFixed(1)}px, ${(Math.cos(t * .117) * 7 * sarsinti).toFixed(1)}px, 0) scale(${(1 + .02 * sarsinti).toFixed(4)})` : '';
    }
  }
  const hazir = i => { for (let q = 0; q < 9; q++) if (kareler[i - q] || kareler[i + q]) return true; return i < 0 || i >= ADET; };
  gec.addEventListener('click', () => { dokundu = true; yon = 0; hiz = 0; z = SON; git(uc()); sahne(z); const b = proje.querySelector('h2'); b.setAttribute('tabindex', '-1'); b.focus({ preventScroll: true }); });
  addEventListener('resize', () => { olcu(); yukle(); ciz(Math.max(0, son), true); if (z >= SON && dokundu && scrollY < uc()) git(uc()); else sonY = scrollY; });
  olcu(); yukle(); requestAnimationFrame(dongu);
  window.__giris = { durum: () => ({ z: +z.toFixed(2), kare: son, hiz: +hiz.toFixed(2), kume, yuklu: kareler.filter(Boolean).length }) };
})();
