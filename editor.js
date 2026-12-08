// Lõi trình chỉnh sửa meme: canvas, lớp chữ/nhãn dán, bộ lọc, vẽ tay, hoàn tác, hiệu ứng chuyển động, mẫu nền do mình tự vẽ.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], ML = window.ML = { $, $$ };

  ML.toast = m => {
    const t = $('#toast');
    t.textContent = m;
    t.classList.add('on');
    clearTimeout(ML._tt);
    ML._tt = setTimeout(() => t.classList.remove('on'), 2800);
  };

  const cv = $('#cv'), cx = cv.getContext('2d'), HASF = 'filter' in CanvasRenderingContext2D.prototype;

  const FONTS = {
    'Impact (meme)': 'Impact,"Arial Black","Haettenschweiler",sans-serif', 'Arial đậm': '"Arial Black",Arial,sans-serif', 'Comic': '"Comic Sans MS","Comic Neue",cursive', 'Georgia': 'Georgia,"Times New Roman",serif', 'Courier': '"Courier New",monospace', 'Viết tay': '"Brush Script MT","Segoe Script",cursive'
  };

  const EMF = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif', F0 = {
    b: 100, c: 100, s: 100, blur: 0, gray: 0, sepia: 0, hue: 0
  };

  const S = ML.S = {
    w: 800, h: 800, color: '#1e293b', img: null, layers: [], sel: null, f: { ...F0 }, strokes: [], bgAnim: 'none', pen: false
  }, imgs = [];

  let uid = 1, hist = [], hi = -1;

  const sel = () => S.layers.find(l => l.id === S.sel) || null;

  ML.sel = sel;

  // ---------- lớp ----------
  ML.mkText = (text, o = {}) => ({
    id: uid++, type: 'text', text, x: S.w / 2, y: S.h / 2, size: Math.round(S.w / 10), font: 'Impact (meme)', color: '#ffffff', stroke: '#000000', sw: 6, align: 'center', upper: true, bold: false, shadow: false, rot: 0, op: 1, anim: 'none', amp: 50, ...o
  });

  ML.mkEmoji = e => ({
    id: uid++, type: 'emoji', text: e, x: S.w / 2, y: S.h / 2, size: Math.round(S.w / 6), rot: 0, op: 1, anim: 'none', amp: 50
  });

  ML.addLayer = L => {
    S.layers.push(L);
    S.sel = L.id;
    commit();
    syncUI();
    render();
  };

  // ---------- vẽ ----------
  function wrap(c, txt, maxW) {
    const out = [];
    for (const para of String(txt).split('\n')) {
      let line = '';
      for (const w of para.split(' ')) {
        const t = line ? line + ' ' + w : w;
        if (c.measureText(t).width > maxW && line) {
          out.push(line);
          line = w;
        }
        else {
          line = t;
        }
      }
      out.push(line);
    }
    return out;
  }

  function anim(L, t) {
    const a = L.anim || 'none', A = (L.amp || 50) / 50, r = {
      dx: 0, dy: 0, sc: 1, rot: 0, op: 1, hue: null, txt: L.text
    };
    if (t == null || a === 'none') {
      return r;
    }
    const T = 2 * Math.PI * t;
    if (a === 'shake') {
      r.dx = Math.sin(T * 7) * S.w * .008 * A;
      r.dy = Math.cos(T * 9) * S.w * .006 * A;
    }
    else if (a === 'bounce') {
      r.dy = -Math.abs(Math.sin(T)) * S.h * .07 * A;
    }
    else if (a === 'pulse') {
      r.sc = 1 + .18 * A * Math.sin(T);
    }
    else if (a === 'wobble') {
      r.rot = Math.sin(T) * .28 * A;
    }
    else if (a === 'rainbow') {
      r.hue = t * 360;
    }
    else if (a === 'marquee') {
      r.dx = (.5 - t) * (S.w + (L._w || S.w * .5)) * A * 1.05;
    }
    else if (a === 'blink') {
      r.op = Math.sin(T * 2) > 0 ? 1 : .12;
    }
    else if (a === 'type') {
      r.txt = L.text.slice(0, Math.ceil(L.text.length * Math.min(1, t * 1.5)));
    }
    return r;
  }

  function drawLayer(c, L, t) {
    const a = anim(L, t);
    c.save();
    c.translate(L.x + a.dx, L.y + a.dy);
    c.rotate(L.rot + a.rot);
    c.scale(a.sc, a.sc);
    c.globalAlpha = L.op * a.op;
    if (L.type === 'emoji') {
      c.font = `${L.size}px ${EMF}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(L.text, 0, 0);
      L._w = L.size * 1.25;
      L._h = L.size * 1.25;
    }
    else {
      c.font = `${L.bold ? 'bold ' : ''}${L.size}px ${FONTS[L.font] || FONTS['Impact (meme)']}`;
      const txt = L.upper ? a.txt.toUpperCase() : a.txt, lines = wrap(c, txt, S.w * .94), lh = L.size * 1.14;
      c.textAlign = L.align;
      c.textBaseline = 'middle';
      const widest = Math.max(1, ...lines.map(s => c.measureText(s).width));
      L._w = widest;
      L._h = lines.length * lh;
      lines.forEach((s, i) => {
        const y = (i - (lines.length - 1) / 2) * lh, x = L.align === 'left' ? -widest / 2 : L.align === 'right' ? widest / 2 : 0;
        if (L.shadow) {
          c.shadowColor = 'rgba(0,0,0,.75)';
          c.shadowBlur = L.size * .14;
          c.shadowOffsetY = L.size * .05;
        }
        if (L.sw > 0) {
          c.lineJoin = 'round';
          c.lineWidth = L.sw * L.size / 36;
          c.strokeStyle = L.stroke;
          c.strokeText(s, x, y);
        }
        c.shadowColor = 'transparent';
        c.fillStyle = a.hue != null ? `hsl(${a.hue},95%,62%)` : L.color;
        c.fillText(s, x, y);
      });
    }
    c.restore();
  }

  const fstr = h => HASF ? `brightness(${S.f.b}%) contrast(${S.f.c}%) saturate(${S.f.s}%) blur(${S.f.blur}px) grayscale(${S.f.gray}%) sepia(${S.f.sepia}%) hue-rotate(${(S.f.hue + (h || 0)) % 360}deg)` : 'none';

  /** Vẽ toàn bộ meme lên c. t = null: đứng yên; t trong [0,1): pha của hiệu ứng chuyển động. scale: tỉ lệ xuất ảnh */
  ML.draw = (c, t, scale = 1) => {
    const { w, h } = S, T = t == null ? 0 : 2 * Math.PI * t;
    let z = 1, dx = 0, dy = 0, hue = 0;
    if (t != null) {
      if (S.bgAnim === 'zoom') {
        z = 1.04 + .1 * Math.sin(T);
      }
      else if (S.bgAnim === 'shake') {
        dx = Math.sin(T * 8) * w * .012;
        dy = Math.cos(T * 10) * h * .012;
        z = 1.04;
      }
      else if (S.bgAnim === 'hue') {
        hue = t * 360;
      }
      else if (S.bgAnim === 'pan') {
        z = 1.14;
        dx = Math.sin(T) * w * .06;
      }
    }
    c.save();
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, w, h);
    c.save();
    c.filter = fstr(hue);
    c.translate(w / 2 + dx, h / 2 + dy);
    c.scale(z, z);
    c.translate(-w / 2, -h / 2);
    c.fillStyle = S.color;
    c.fillRect(0, 0, w, h);
    if (S.img) {
      const iw = S.img.naturalWidth || S.img.width, ih = S.img.naturalHeight || S.img.height, k = Math.max(w / iw, h / ih);
      c.drawImage(S.img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
    }
    c.restore();
    c.filter = 'none';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const s of S.strokes) {
      c.strokeStyle = s.color;
      c.lineWidth = s.size;
      c.beginPath();
      s.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
      if (s.pts.length === 1) {
        c.lineTo(s.pts[0][0] + .1, s.pts[0][1]);
      }
      c.stroke();
    }
    for (const L of S.layers) {
      drawLayer(c, L, t);
    }
    c.restore();
  };

  const dpx = () => cv.width / Math.max(1, cv.clientWidth);

  function overlay() {
    const L = sel();
    if (!L || S.pen) {
      return;
    }
    const W = L._w || 50, H = L._h || 50, p = 8 * dpx(), d = dpx();
    cx.save();
    cx.translate(L.x, L.y);
    cx.rotate(L.rot);
    cx.strokeStyle = '#ff5d8f';
    cx.lineWidth = 2 * d;
    cx.setLineDash([6 * d, 4 * d]);
    cx.strokeRect(-W / 2 - p, -H / 2 - p, W + 2 * p, H + 2 * p);
    cx.setLineDash([]);
    cx.fillStyle = '#fff';
    const hs = 7 * d;
    cx.fillRect(W / 2 + p - hs, H / 2 + p - hs, hs * 2, hs * 2);
    cx.strokeRect(W / 2 + p - hs, H / 2 + p - hs, hs * 2, hs * 2);
    cx.beginPath();
    cx.moveTo(0, -H / 2 - p);
    cx.lineTo(0, -H / 2 - p - 24 * d);
    cx.stroke();
    cx.beginPath();
    cx.arc(0, -H / 2 - p - 24 * d, hs, 0, 6.3);
    cx.fill();
    cx.stroke();
    cx.restore();
  }

  const A = ML.anim = {
    on: false, phase: 0, raf: 0, t0: 0, period: 1200
  };

  const render = ML.render = () => {
    ML.draw(cx, A.on ? A.phase : null, 1);
    if (!A.on) {
      overlay();
    }
  };

  ML.playAnim = on => {
    A.on = on;
    cancelAnimationFrame(A.raf);
    if (on) {
      A.t0 = performance.now();
      const f = ts => {
        A.phase = ((ts - A.t0) % A.period) / A.period;
        render();
        A.raf = requestAnimationFrame(f);
      };
      A.raf = requestAnimationFrame(f);
    }
    else {
      render();
    }
    $('#playAnim').textContent = on ? '⏸ Dừng xem' : '▶ Xem chuyển động';
    $('#playAnim').setAttribute('aria-pressed', on);
  };

  /** Trả về ImageData của một khung hình GIF rộng `width` px tại pha t */
  let tc = null;

  ML.frame = (width, t) => {
    const h = Math.round(width * S.h / S.w);
    if (!tc) {
      tc = document.createElement('canvas');
      tc.getContext('2d', { willReadFrequently: true });
    }
    tc.width = width;
    tc.height = h;
    const c = tc.getContext('2d', { willReadFrequently: true });
    ML.draw(c, t, width / S.w);
    return c.getImageData(0, 0, width, h);
  };

  ML.png = (type = 'image/png', q = .92, scale = 1) => new Promise(res => {
    const c = document.createElement('canvas');
    c.width = Math.round(S.w * scale);
    c.height = Math.round(S.h * scale);
    ML.draw(c.getContext('2d'), null, scale);
    if (type === 'image/jpeg') {
      const d = document.createElement('canvas');
      d.width = c.width;
      d.height = c.height;
      const g = d.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, d.width, d.height);
      g.drawImage(c, 0, 0);
      d.toBlob(res, type, q);
    }
    else {
      c.toBlob(res, type, q);
    }
  });

  // ---------- lịch sử ----------
  const snap = () => JSON.stringify({
    w: S.w, h: S.h, color: S.color, layers: S.layers.map(l => ({
      ...l, _w: 0, _h: 0
    })), f: S.f, strokes: S.strokes, bgAnim: S.bgAnim, sel: S.sel, img: imgs.indexOf(S.img)
  });

  function updBtns() {
    $('#undo').disabled = hi <= 0;
    $('#redo').disabled = hi >= hist.length - 1;
  }

  function commit() {
    hist = hist.slice(0, hi + 1);
    hist.push(snap());
    if (hist.length > 60) {
      hist.shift();
    }
    hi = hist.length - 1;
    updBtns();
  }

  ML.commit = commit;

  function restore(js) {
    const o = JSON.parse(js);
    Object.assign(S, {
      w: o.w, h: o.h, color: o.color, layers: o.layers, f: o.f, strokes: o.strokes, bgAnim: o.bgAnim, sel: o.sel, img: o.img >= 0 ? imgs[o.img] : null
    });
    size();
    syncUI();
    render();
  }

  ML.undo = () => {
    if (hi > 0) {
      restore(hist[--hi]);
      updBtns();
    }
  };

  ML.redo = () => {
    if (hi < hist.length - 1) {
      restore(hist[++hi]);
      updBtns();
    }
  };

  function size() {
    cv.width = S.w;
    cv.height = S.h;
    $('#info').textContent = `${S.w}×${S.h}px`;
  }

  // ---------- ảnh nền ----------
  const readImg = f => new Promise((res, rej) => {
    const u = URL.createObjectURL(f), i = new Image();
    i.onload = () => {
      URL.revokeObjectURL(u);
      res(i);
    };
    i.onerror = () => rej(new Error('Không đọc được ảnh này'));
    i.src = u;
  });

  ML.readImg = readImg;

  function fitCanvas(nat) {
    const v = $('#aspect').value, ow = S.w, oh = S.h;
    let w, h;
    const cap = 1080;
    if (v === 'orig' && nat) {
      const k = Math.min(1, cap / Math.max(nat.w, nat.h));
      w = Math.round(nat.w * k);
      h = Math.round(nat.h * k);
    }
    else if (v === 'orig') {
      w = S.w;
      h = S.h;
    }
    else {
      const r = +v;
      if (r >= 1) {
        w = cap;
        h = Math.round(cap / r);
      }
      else {
        h = cap;
        w = Math.round(cap * r);
      }
    }
    const kx = w / ow, ky = h / oh;
    S.layers.forEach(l => {
      l.x *= kx;
      l.y *= ky;
      l.size = Math.round(l.size * kx);
    });
    S.strokes.forEach(s => {
      s.size *= kx;
      s.pts.forEach(p => {
        p[0] *= kx;
        p[1] *= ky;
      });
    });
    S.w = w;
    S.h = h;
    size();
  }

  ML.setImage = (img, nat) => {
    if (imgs.indexOf(img) < 0) {
      imgs.push(img);
    }
    S.img = img;
    fitCanvas(nat || { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height });
    commit();
    render();
  };

  ML.loadFile = async (f) => {
    try {
      const img = await readImg(f);
      ML.setImage(img);
      ML.toast('Đã tải ảnh nền');
    }
    catch (e) {
      ML.toast(e.message);
    }
  };

  $('#aspect').onchange = () => {
    const n = S.img ? { w: S.img.naturalWidth || S.img.width, h: S.img.naturalHeight || S.img.height } : null;
    fitCanvas(n);
    commit();
    render();
  };

  $('#bgColor').oninput = e => {
    S.color = e.target.value;
    render();
  };

  $('#bgColor').onchange = commit;

  // ---------- mẫu nền tự vẽ ----------
  const rnd = (() => {
    let s = 7;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  })();

  const TPL = [
    {
      n: 'Hoàng hôn', w: 900, h: 900, d: (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#3b1d6e');
        g.addColorStop(.5, '#ff6a88');
        g.addColorStop(1, '#ffc371');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff3c4';
        c.beginPath();
        c.arc(w * .68, h * .55, h * .11, 0, 6.3);
        c.fill();
        c.fillStyle = '#4a1f5c';
        c.beginPath();
        c.moveTo(0, h);
        c.lineTo(0, h * .75);
        c.quadraticCurveTo(w * .3, h * .58, w * .55, h * .78);
        c.quadraticCurveTo(w * .8, h * .62, w, h * .8);
        c.lineTo(w, h);
        c.fill();
        c.fillStyle = '#2a1038';
        c.beginPath();
        c.moveTo(0, h);
        c.lineTo(0, h * .88);
        c.quadraticCurveTo(w * .4, h * .78, w * .7, h * .9);
        c.lineTo(w, h * .86);
        c.lineTo(w, h);
        c.fill();
      }
    },
    {
      n: 'Vũ trụ', w: 900, h: 900, d: (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#05051a');
        g.addColorStop(1, '#2d0f55');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff';
        for (let i = 0; i < 140; i++) {
          c.globalAlpha = .3 + rnd() * .7;
          c.beginPath();
          c.arc(rnd() * w, rnd() * h, rnd() * 2.2 + .4, 0, 6.3);
          c.fill();
        }
        c.globalAlpha = 1;
        const p = c.createRadialGradient(w * .62, h * .58, 10, w * .62, h * .58, h * .2);
        p.addColorStop(0, '#ffd27a');
        p.addColorStop(1, '#d9467a');
        c.fillStyle = p;
        c.beginPath();
        c.arc(w * .62, h * .58, h * .2, 0, 6.3);
        c.fill();
        c.strokeStyle = 'rgba(180,220,255,.8)';
        c.lineWidth = 10;
        c.beginPath();
        c.ellipse(w * .62, h * .58, h * .32, h * .07, -.35, 0, 6.3);
        c.stroke();
      }
    },
    {
      n: 'Trước / Sau', w: 900, h: 1100, d: (c, w, h) => {
        c.fillStyle = '#fff';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fde68a';
        c.fillRect(8, 8, w * .42, h / 2 - 12);
        c.fillStyle = '#bbf7d0';
        c.fillRect(8, h / 2 + 4, w * .42, h / 2 - 12);
        c.strokeStyle = '#111';
        c.lineWidth = 8;
        c.strokeRect(4, 4, w - 8, h / 2 - 8);
        c.strokeRect(4, h / 2 + 4, w - 8, h / 2 - 8);
        c.font = '230px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('😩', w * .21 + 4, h * .25);
        c.fillText('😎', w * .21 + 4, h * .75);
      }
    },
    {
      n: 'Bốn ô truyện', w: 1000, h: 1000, d: (c, w, h) => {
        const cols = ['#fecaca', '#bfdbfe', '#bbf7d0', '#fde68a'], em = ['🤔', '😮', '💡', '🎉'];
        c.fillStyle = '#111';
        c.fillRect(0, 0, w, h);
        em.forEach((e, i) => {
          const x = (i % 2) * w / 2 + 8, y = Math.floor(i / 2) * h / 2 + 8;
          c.fillStyle = cols[i];
          c.fillRect(x, y, w / 2 - 16, h / 2 - 16);
          c.font = '200px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(e, x + (w / 2 - 16) / 2, y + (h / 2 - 16) / 2);
        });
      }
    },
    {
      n: 'Bảng đen', w: 1000, h: 700, d: (c, w, h) => {
        c.fillStyle = '#8b5a2b';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#1f3b2d';
        c.fillRect(26, 26, w - 52, h - 52);
        c.fillStyle = 'rgba(255,255,255,.04)';
        for (let i = 0; i < 60; i++) {
          c.fillRect(rnd() * w, rnd() * h, rnd() * 120, 3);
        }
        c.strokeStyle = '#d6c7a1';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(80, h - 70);
        c.lineTo(w - 80, h - 70);
        c.stroke();
      }
    },
    {
      n: 'Caro nhẹ', w: 900, h: 900, d: (c, w, h) => {
        const s = 90;
        for (let y = 0; y < h / s; y++) {
          for (let x = 0; x < w / s; x++) {
            c.fillStyle = (x + y) % 2 ? '#fbcfe8' : '#c7d2fe';
            c.fillRect(x * s, y * s, s, s);
          }
        }
      }
    },
    {
      n: 'Neon', w: 900, h: 900, d: (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#7c3aed');
        g.addColorStop(.55, '#ec4899');
        g.addColorStop(1, '#22d3ee');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(255,255,255,.18)';
        c.lineWidth = 2;
        for (let i = 0; i < w; i += 60) {
          c.beginPath();
          c.moveTo(i, 0);
          c.lineTo(i, h);
          c.stroke();
          c.beginPath();
          c.moveTo(0, i);
          c.lineTo(w, i);
          c.stroke();
        }
      }
    },
    {
      n: 'Trống', w: 900, h: 900, d: (c, w, h) => {
        c.fillStyle = '#fff';
        c.fillRect(0, 0, w, h);
      }
    }
  ];

  TPL.forEach(t => {
    const big = document.createElement('canvas');
    big.width = t.w;
    big.height = t.h;
    t.d(big.getContext('2d'), t.w, t.h);
    t.c = big;
    const b = document.createElement('button'), th = document.createElement('canvas');
    th.width = th.height = 72;
    const g = th.getContext('2d'), k = Math.max(72 / t.w, 72 / t.h);
    g.drawImage(big, (72 - t.w * k) / 2, (72 - t.h * k) / 2, t.w * k, t.h * k);
    b.append(th);
    b.title = t.n;
    b.setAttribute('aria-label', 'Mẫu ' + t.n);
    b.onclick = () => {
      $('#aspect').value = 'orig';
      ML.setImage(big, { w: t.w, h: t.h });
      ML.toast('Mẫu: ' + t.n);
    };
    $('#tpls').append(b);
  });

  // ---------- giao diện ----------
  const EMO = '😂 🤣 😎 🥲 😭 🤯 🥳 😡 🤔 🙄 😱 💀 🔥 💯 👍 👎 👀 🙏 💪 ❤️ ⭐ ✨ 🎉 💡 ❓ ❗ 💩 🤡 🧠 🚀 🐱 🐶 🐸 🍕 ☕ 🎮'.split(' ');

  EMO.forEach(e => {
    const b = document.createElement('button');
    b.textContent = e;
    b.setAttribute('aria-label', 'Nhãn dán ' + e);
    b.onclick = () => ML.addLayer(ML.mkEmoji(e));
    $('#emos').append(b);
  });

  Object.keys(FONTS).forEach(k => $('#pFont').add(new Option(k, k)));

  [['b', 'Độ sáng', 0, 200], ['c', 'Tương phản', 0, 200], ['s', 'Bão hòa', 0, 300], ['blur', 'Làm mờ', 0, 10], ['gray', 'Đen trắng', 0, 100], ['sepia', 'Nâu cổ điển', 0, 100], ['hue', 'Đổi tông màu', 0, 360]].forEach(([k, t, mn, mx]) => {
    const o = document.createElement('output'), i = document.createElement('input'), l = document.createElement('label');
    i.type = 'range';
    i.min = mn;
    i.max = mx;
    i.value = S.f[k];
    i.id = 'f_' + k;
    o.textContent = S.f[k];
    i.oninput = () => {
      S.f[k] = +i.value;
      o.textContent = i.value;
      render();
    };
    i.onchange = commit;
    l.append(t, o, i);
    $('#filters').append(l);
  });

  if (!HASF) {
    $('#filters').textContent = 'Trình duyệt này chưa hỗ trợ bộ lọc ảnh (thường gặp trên Safari). Hãy dùng Chrome hoặc Edge.';
  }

  $('#fReset').onclick = () => {
    S.f = { ...F0 };
    syncUI();
    commit();
    render();
  };

  function syncFilters() {
    Object.keys(F0).forEach(k => {
      const i = $('#f_' + k);
      if (i) {
        i.value = S.f[k];
        i.nextElementSibling;
        i.parentNode.querySelector('output').textContent = S.f[k];
      }
    });
  }

  function syncProps() {
    const L = sel(), p = $('#props');
    p.hidden = !L;
    $('#noSel').hidden = !!L;
    if (!L) {
      return;
    }
    const em = L.type === 'emoji';
    ['pFont', 'pAlign', 'pColor', 'pStroke', 'pSw'].forEach(id => {
      $('#' + id).closest('label').hidden = em;
    });
    $('.row.chk').hidden = em;
    $('#pText').value = L.text;
    $('#pText').rows = em ? 1 : 2;
    const set = (id, v, o, f) => {
      $('#' + id).value = v;
      if (o) {
        $('#' + o).textContent = f ? f(v) : v;
      }
    };
    set('pSize', L.size, 'oSize');
    set('pRot', Math.round(L.rot * 180 / Math.PI), 'oRot', v => v + '°');
    set('pOp', Math.round(L.op * 100), 'oOp', v => v + '%');
    set('pAnim', L.anim);
    set('pAmp', L.amp);
    if (!em) {
      set('pFont', L.font);
      set('pAlign', L.align);
      set('pColor', L.color);
      set('pStroke', L.stroke);
      set('pSw', L.sw, 'oSw');
      $('#pUpper').checked = L.upper;
      $('#pBold').checked = L.bold;
      $('#pShadow').checked = L.shadow;
    }
  }

  function renderLayers() {
    const ul = $('#layers');
    ul.replaceChildren();
    [...S.layers].reverse().forEach(L => {
      const li = document.createElement('li'), sp = document.createElement('span');
      li.className = L.id === S.sel ? 'on' : '';
      sp.textContent = (L.type === 'emoji' ? L.text + ' nhãn dán' : '🔤 ' + (L.text || '(trống)').replace(/\n/g, ' '));
      li.append(sp);
      li.onclick = () => {
        S.sel = L.id;
        syncUI();
        render();
      };
      ul.append(li);
    });
    if (!S.layers.length) {
      const li = document.createElement('li');
      li.textContent = 'Chưa có lớp nào';
      li.style.cursor = 'default';
      ul.append(li);
    }
  }

  function syncUI() {
    syncProps();
    renderLayers();
    syncFilters();
    $('#bgAnim').value = S.bgAnim;
    $('#bgColor').value = S.color;
    $('#penBtn').setAttribute('aria-pressed', S.pen);
    $('#penBtn').classList.toggle('on', S.pen);
    cv.style.cursor = S.pen ? 'crosshair' : 'default';
  }

  ML.syncUI = syncUI;

  const bind = (id, key, conv, out, fmt) => {
    const el = $('#' + id);
    el.addEventListener('input', () => {
      const L = sel();
      if (!L) {
        return;
      }
      L[key] = conv(el.type === 'checkbox' ? el.checked : el.value);
      if (out) {
        $('#' + out).textContent = fmt ? fmt(el.value) : el.value;
      }
      render();
      renderLayers();
    });
    el.addEventListener('change', commit);
  };

  bind('pText', 'text', v => v);

  bind('pFont', 'font', v => v);

  bind('pAlign', 'align', v => v);

  bind('pSize', 'size', v => +v, 'oSize');

  bind('pColor', 'color', v => v);

  bind('pStroke', 'stroke', v => v);

  bind('pSw', 'sw', v => +v, 'oSw');

  bind('pRot', 'rot', v => v * Math.PI / 180, 'oRot', v => v + '°');

  bind('pOp', 'op', v => v / 100, 'oOp', v => v + '%');

  bind('pUpper', 'upper', v => v);

  bind('pBold', 'bold', v => v);

  bind('pShadow', 'shadow', v => v);

  bind('pAnim', 'anim', v => v);

  bind('pAmp', 'amp', v => +v);

  $('#bgAnim').onchange = e => {
    S.bgAnim = e.target.value;
    commit();
    render();
  };

  $('#lDup').onclick = () => {
    const L = sel();
    if (L) {
      ML.addLayer({
        ...L, id: uid++, x: L.x + S.w * .04, y: L.y + S.w * .04
      });
    }
  };

  $('#lDel').onclick = delSel;

  function delSel() {
    const L = sel();
    if (!L) {
      return;
    }
    S.layers = S.layers.filter(l => l !== L);
    S.sel = null;
    commit();
    syncUI();
    render();
  }

  const mv = d => {
    const i = S.layers.findIndex(l => l.id === S.sel), j = i + d;
    if (i < 0 || j < 0 || j >= S.layers.length) {
      return;
    }
    [S.layers[i], S.layers[j]] = [S.layers[j], S.layers[i]];
    commit();
    renderLayers();
    render();
  };

  $('#lUp').onclick = () => mv(1);

  $('#lDown').onclick = () => mv(-1);

  $('#addText').onclick = () => ML.addLayer(ML.mkText('Nhập chữ ở đây'));

  $('#addClassic').onclick = () => {
    const a = ML.mkText('Chữ ở trên', { y: S.h * .11 }), b = ML.mkText('Chữ ở dưới', { y: S.h * .89 });
    S.layers.push(a);
    S.layers.push(b);
    S.sel = a.id;
    commit();
    syncUI();
    render();
  };

  $('#undo').onclick = ML.undo;

  $('#redo').onclick = ML.redo;

  $('#playAnim').onclick = () => ML.playAnim(!A.on);

  $('#penBtn').onclick = () => {
    S.pen = !S.pen;
    if (S.pen) {
      S.sel = null;
    }
    syncUI();
    render();
  };

  $('#penUndo').onclick = () => {
    S.strokes.pop();
    commit();
    render();
  };

  $('#penClear').onclick = () => {
    S.strokes = [];
    commit();
    render();
  };

  // ---------- chuột và cảm ứng ----------
  const pt = e => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
  };

  let drag = null;

  function hit(p) {
    for (let i = S.layers.length - 1; i >= 0; i--) {
      const L = S.layers[i], c = Math.cos(-L.rot), s = Math.sin(-L.rot), dx = p.x - L.x, dy = p.y - L.y, x = dx * c - dy * s, y = dx * s + dy * c, pd = 10 * dpx();
      if (Math.abs(x) <= (L._w || 40) / 2 + pd && Math.abs(y) <= (L._h || 40) / 2 + pd) {
        return L;
      }
    }
    return null;
  }

  const PW = $('#cwrap');

  PW.addEventListener('pointerdown', e => {
    if (e.target.closest('.drop')) {
      return;
    }
    if (A.on) {
      ML.playAnim(false);
    }
    PW.setPointerCapture(e.pointerId);
    const p = pt(e);
    if (S.pen) {
      S.strokes.push({
        color: $('#penColor').value, size: +$('#penSize').value * S.w / 800, pts: [[p.x, p.y]]
      });
      drag = { mode: 'pen' };
      render();
      return;
    }
    const L = sel();
    if (L) {
      const d = dpx(), hs = 15 * d, W = L._w, H = L._h, pd = 8 * d, c = Math.cos(L.rot), s = Math.sin(L.rot), loc = (a, b) => ({ x: L.x + a * c - b * s, y: L.y + a * s + b * c }), hSc = loc(W / 2 + pd, H / 2 + pd), hRot = loc(0, -H / 2 - pd - 24 * d);
      if (Math.hypot(p.x - hSc.x, p.y - hSc.y) < hs) {
        drag = {
          mode: 'scale', L, d0: Math.hypot(p.x - L.x, p.y - L.y), s0: L.size
        };
        return;
      }
      if (Math.hypot(p.x - hRot.x, p.y - hRot.y) < hs) {
        drag = { mode: 'rot', L };
        return;
      }
    }
    const h = hit(p);
    S.sel = h ? h.id : null;
    if (h) {
      drag = {
        mode: 'move', L: h, dx: p.x - h.x, dy: p.y - h.y
      };
    }
    syncUI();
    render();
  });

  PW.addEventListener('pointermove', e => {
    if (!drag) {
      return;
    }
    const p = pt(e), L = drag.L;
    if (drag.mode === 'pen') {
      S.strokes[S.strokes.length - 1].pts.push([p.x, p.y]);
    }
    else if (drag.mode === 'move') {
      L.x = p.x - drag.dx;
      L.y = p.y - drag.dy;
    }
    else if (drag.mode === 'scale') {
      L.size = Math.max(10, Math.min(400, Math.round(drag.s0 * Math.hypot(p.x - L.x, p.y - L.y) / Math.max(1, drag.d0))));
    }
    else if (drag.mode === 'rot') {
      L.rot = Math.atan2(p.y - L.y, p.x - L.x) + Math.PI / 2;
    }
    if (drag.mode !== 'pen') {
      syncProps();
    }
    render();
  });

  const endDrag = () => {
    if (drag) {
      drag = null;
      commit();
    }
  };

  PW.addEventListener('pointerup', endDrag);

  PW.addEventListener('pointercancel', endDrag);

  document.addEventListener('keydown', e => {
    if (!$('#tab-meme').classList.contains('on')) {
      return;
    }
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') {
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      ML.undo();
    }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      ML.redo();
    }
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (sel()) {
        e.preventDefault();
        delSel();
      }
    }
    else if (e.key.startsWith('Arrow') && sel()) {
      e.preventDefault();
      const L = sel(), k = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft') {
        L.x -= k;
      }
      if (e.key === 'ArrowRight') {
        L.x += k;
      }
      if (e.key === 'ArrowUp') {
        L.y -= k;
      }
      if (e.key === 'ArrowDown') {
        L.y += k;
      }
      render();
    }
  });

  // kéo thả, dán ảnh, chọn tệp
  const wrapEl = $('#cwrap');

  ['dragenter', 'dragover'].forEach(n => wrapEl.addEventListener(n, e => {
    e.preventDefault();
    wrapEl.classList.add('over');
  }));

  ['dragleave', 'drop'].forEach(n => wrapEl.addEventListener(n, e => {
    e.preventDefault();
    wrapEl.classList.remove('over');
  }));

  wrapEl.addEventListener('drop', e => {
    const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/'));
    if (f) {
      ML.loadFile(f);
    }
  });

  document.addEventListener('paste', e => {
    if (!$('#tab-meme').classList.contains('on')) {
      return;
    }
    const f = [...(e.clipboardData ? e.clipboardData.files : [])].find(x => x.type.startsWith('image/'));
    if (f) {
      e.preventDefault();
      ML.loadFile(f);
    }
  });

  $('#fileBg').onchange = e => {
    if (e.target.files[0]) {
      ML.loadFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  // ---------- bản nháp ----------
  ML.serialize = () => {
    const o = {
      v: 1, w: S.w, h: S.h, color: S.color, layers: S.layers.map(l => ({
        ...l, _w: 0, _h: 0
      })), f: S.f, strokes: S.strokes, bgAnim: S.bgAnim, img: null
    };
    if (S.img) {
      const iw = S.img.naturalWidth || S.img.width, ih = S.img.naturalHeight || S.img.height, k = Math.min(1, 900 / Math.max(iw, ih)), c = document.createElement('canvas');
      c.width = Math.round(iw * k);
      c.height = Math.round(ih * k);
      c.getContext('2d').drawImage(S.img, 0, 0, c.width, c.height);
      o.img = c.toDataURL('image/jpeg', .82);
    }
    return o;
  };

  ML.thumb = () => {
    const c = document.createElement('canvas'), k = 240 / Math.max(S.w, S.h);
    c.width = Math.round(S.w * k);
    c.height = Math.round(S.h * k);
    ML.draw(c.getContext('2d'), null, k);
    return c.toDataURL('image/jpeg', .75);
  };

  ML.load = async (o) => {
    let img = null;
    if (o.img) {
      img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = o.img;
      });
    }
    if (img && imgs.indexOf(img) < 0) {
      imgs.push(img);
    }
    uid = Math.max(uid, ...o.layers.map(l => l.id), 0) + 1;
    Object.assign(S, {
      w: o.w, h: o.h, color: o.color, layers: o.layers, f: { ...F0, ...o.f }, strokes: o.strokes || [], bgAnim: o.bgAnim || 'none', sel: null, img, pen: false
    });
    size();
    commit();
    syncUI();
    render();
  };

  size();

  commit();

  syncUI();

  render();

  // khung chữ mặc định để người dùng thấy ngay
  ML.setImage(TPL[0].c, { w: TPL[0].w, h: TPL[0].h });

  ML.addLayer(ML.mkText('Khi code chạy được từ lần đầu', { y: S.h * .14, size: 68 }));

  S.sel = null;

  syncUI();

  render();
})();
