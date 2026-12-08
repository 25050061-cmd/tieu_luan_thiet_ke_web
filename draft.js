// Trang Bản nháp: liệt kê, mở lại (chuyển sang trang Tạo Meme) hoặc xóa bản nháp.
(() => {
  const { $, $$, tick, kb, stamp, dl, mkBtn, showGif, DK, getD } = MC;

  function drawDrafts() {
    const box = $('#drafts'), a = getD();
    box.replaceChildren();
    if (!a.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'Chưa có bản nháp nào. Bấm "Lưu bản nháp" ở trang Tạo Meme.';
      box.append(p);
      return;
    }
    a.forEach(d => {
      const el = document.createElement('div'), im = document.createElement('img'), row = document.createElement('div'), tm = document.createElement('small');
      el.className = 'dr';
      im.src = d.thumb;
      im.alt = 'Bản nháp meme';
      row.className = 'row';
      tm.textContent = ' ' + new Date(d.t).toLocaleString('vi-VN');
      row.append(mkBtn('Mở', async () => {
        try {
          sessionStorage.setItem('memelab_open', String(d.id));
        }
        catch (e) { /* bỏ qua */ }
        location.href = 'index.html';
      }, 'btn s p'), mkBtn('Xóa', () => {
        localStorage.setItem(DK, JSON.stringify(getD().filter(x => x.id !== d.id)));
        drawDrafts();
      }, 'btn s d'));
      el.append(im, tm, row);
      box.append(el);
    });
  }

  drawDrafts();
})();
