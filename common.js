// Phần dùng chung cho mọi trang của MemeLab: hàm tiện ích, thông báo, tải file, hiện kết quả GIF, bản nháp.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], MC = window.MC = { $, $$ };

  MC.toast = m => {
    const t = $('#toast');
    t.textContent = m;
    t.classList.add('on');
    clearTimeout(MC._tt);
    MC._tt = setTimeout(() => t.classList.remove('on'), 2800);
  };

  MC.tick = () => new Promise(r => setTimeout(r));
  MC.kb = b => b > 1048576 ? (b / 1048576).toFixed(2) + ' MB' : Math.round(b / 1024) + ' KB';
  MC.stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');

  MC.dl = (blob, name) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  MC.mkBtn = (t, f, c = 'btn s', label) => {
    const b = document.createElement('button');
    if (label) {
      b.setAttribute('aria-label', label);
    }
    b.className = c;
    b.textContent = t;
    b.onclick = f;
    return b;
  };

  MC.readImg = f => new Promise((res, rej) => {
    const u = URL.createObjectURL(f), i = new Image();
    i.onload = () => {
      URL.revokeObjectURL(u);
      res(i);
    };
    i.onerror = () => rej(new Error('Không đọc được ảnh này'));
    i.src = u;
  });

  // ----- bản nháp (lưu trong localStorage) -----
  MC.DK = 'memelab_drafts';
  MC.getD = () => {
    try {
      return JSON.parse(localStorage.getItem(MC.DK) || '[]');
    }
    catch (e) {
      return [];
    }
  };

  // ----- hiển thị kết quả GIF -----
  MC.showGif = (out, blob, name) => {
    out.replaceChildren();
    const u = URL.createObjectURL(blob), im = document.createElement('img'), a = document.createElement('a');
    im.src = u;
    im.alt = 'GIF vừa tạo';
    a.className = 'btn p';
    a.href = u;
    a.download = name;
    a.textContent = '⬇ Tải GIF (' + MC.kb(blob.size) + ')';
    out.append(im, a);
    MC.toast('Đã tạo xong GIF ' + MC.kb(blob.size));
  };
})();
