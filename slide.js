// Trang GIF từ ảnh: ghép nhiều ảnh thành GIF, chuyển cảnh, chú thích.
(() => {
  const { $, $$, tick, kb, stamp, dl, mkBtn, showGif, DK, getD } = MC;

  // ----- GIF từ nhiều ảnh -----
  const SL = { frames: [], timer: 0 };

  function fitDraw(g, img, w, h, mode, bg) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = mode === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
  }

  function mvF(i, d) {
    const j = i + d;
    if (j < 0 || j >= SL.frames.length) {
      return;
    }
    [SL.frames[i], SL.frames[j]] = [SL.frames[j], SL.frames[i]];
    drawFrames();
  }

  function drawFrames() {
    const ul = $('#slList');
    ul.replaceChildren();
    if (!SL.frames.length) {
      const li = document.createElement('li');
      li.textContent = 'Chưa có ảnh nào.';
      ul.append(li);
      return;
    }
    SL.frames.forEach((f, i) => {
      const li = document.createElement('li'), c = document.createElement('canvas'), g = document.createElement('div'), nm = document.createElement('div'), d = document.createElement('input');
      c.width = 64;
      c.height = 48;
      fitDraw(c.getContext('2d'), f.img, 64, 48, 'cover', '#000');
      nm.className = 'hint';
      nm.textContent = `${i + 1}. ${f.name}`;
      d.type = 'number';
      d.min = 40;
      d.max = 10000;
      d.step = 10;
      d.value = f.delay;
      d.setAttribute('aria-label', `Thời gian hiển thị khung ${i + 1} (ms)`);
      d.oninput = () => {
        f.delay = Math.max(40, +d.value || 500);
      };
      g.className = 'grow';
      g.append(nm, d, ' ms');
      li.append(c, g, mkBtn('▲', () => mvF(i, -1), 'btn s', 'Chuyển ảnh lên'), mkBtn('▼', () => mvF(i, 1), 'btn s', 'Chuyển ảnh xuống'), mkBtn('🗑', () => {
        SL.frames.splice(i, 1);
        drawFrames();
      }, 'btn s', 'Xóa ảnh này'));
      ul.append(li);
    });
  }

  $('#slFiles').onchange = async (e) => {
    for (const f of e.target.files) {
      try {
        SL.frames.push({
          img: await MC.readImg(f), delay: +$('#slDef').value, name: f.name
        });
      }
      catch (er) {
        MC.toast(f.name + ': không đọc được ảnh');
      }
    }
    e.target.value = '';
    drawFrames();
  };

  $('#slApply').onclick = () => {
    SL.frames.forEach(f => {
      f.delay = +$('#slDef').value;
    });
    drawFrames();
  };

  function caption(g, t, w, h) {
    g.font = `${Math.round(w / 12)}px Impact,"Arial Black",sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.lineJoin = 'round';
    g.lineWidth = Math.round(w / 60);
    g.strokeStyle = '#000';
    g.fillStyle = '#fff';
    g.strokeText(t.toUpperCase(), w / 2, h - w * .03, w * .94);
    g.fillText(t.toUpperCase(), w / 2, h - w * .03, w * .94);
  }

  function slBuild(width) {
    const w = width || +$('#slW').value, h = Math.round(w / (+$('#slAsp').value)), fit = $('#slFit').value, bg = $('#slBg').value, cap = $('#slCap').value.trim(), tr = +$('#slTr').value, c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    const base = SL.frames.map(f => {
      fitDraw(g, f.img, w, h, fit, bg);
      if (cap) {
        caption(g, cap, w, h);
      }
      return g.getImageData(0, 0, w, h);
    }), frames = [], delays = [];
    base.forEach((im, i) => {
      frames.push(im);
      delays.push(SL.frames[i].delay);
      if (tr && base.length > 1) {
        const nx = base[(i + 1) % base.length];
        for (let k = 1; k <= tr; k++) {
          const a = k / (tr + 1), d = new Uint8ClampedArray(im.data.length);
          for (let p = 0; p < d.length; p += 4) {
            d[p] = im.data[p] * (1 - a) + nx.data[p] * a;
            d[p + 1] = im.data[p + 1] * (1 - a) + nx.data[p + 1] * a;
            d[p + 2] = im.data[p + 2] * (1 - a) + nx.data[p + 2] * a;
            d[p + 3] = 255;
          }
          frames.push(new ImageData(d, w, h));
          delays.push(70);
        }
      }
    });
    return {
      frames, delays, w, h
    };
  }

  function slStop() {
    clearTimeout(SL.timer);
    SL.timer = 0;
    $('#slPrev').textContent = '▶ Xem thử';
  }

  $('#slPrev').onclick = () => {
    if (SL.timer) {
      slStop();
      return;
    }
    if (SL.frames.length < 2) {
      MC.toast('Cần ít nhất 2 ảnh để xem thử.');
      return;
    }
    const { frames, delays, w, h } = slBuild(360), cv = $('#slCv');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    let i = 0;
    $('#slPrev').textContent = '⏸ Dừng';
    const step = () => {
      g.putImageData(frames[i], 0, 0);
      const d = delays[i];
      i = (i + 1) % frames.length;
      SL.timer = setTimeout(step, d);
    };
    step();
  };

  $('#slMk').onclick = async () => {
    if (SL.frames.length < 2) {
      MC.toast('Cần ít nhất 2 ảnh để tạo GIF.');
      return;
    }
    slStop();
    const b = $('#slMk'), pr = $('#slProg');
    b.disabled = true;
    pr.hidden = false;
    pr.value = 0;
    try {
      await tick();
      const { frames, delays, w, h } = slBuild();
      pr.value = 30;
      const blob = await GifMaker.encode(frames, {
        w, h, delays, onProgress: p => {
          pr.value = 30 + p * 70;
        }
      });
      showGif($('#slOut'), blob, `anh-${stamp()}.gif`);
    }
    catch (e) {
      MC.toast('Lỗi tạo GIF: ' + e.message);
    }
    finally {
      b.disabled = false;
      pr.hidden = true;
    }
  };

  drawFrames();
})();
