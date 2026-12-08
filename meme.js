// Trang Tạo Meme: xuất ảnh tĩnh, lưu bản nháp, tạo GIF từ meme, mở bản nháp được chọn ở trang Bản nháp.
(() => {
  const { S } = ML;
  const { $, $$, tick, kb, stamp, dl, mkBtn, showGif, DK, getD } = MC;

  // ----- xuất ảnh tĩnh -----
  $('#dlPng').onclick = async () => {
    dl(await ML.png(), `meme-${stamp()}.png`);
    $('#expMsg').textContent = `Đã tải PNG ${S.w}×${S.h}px.`;
  };

  $('#dlJpg').onclick = async () => {
    dl(await ML.png('image/jpeg', .92), `meme-${stamp()}.jpg`);
    $('#expMsg').textContent = `Đã tải JPG ${S.w}×${S.h}px.`;
  };

  $('#cpImg').onclick = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': ML.png() })]);
      ML.toast('Đã sao chép ảnh vào clipboard');
    }
    catch (e) {
      ML.toast('Trình duyệt không cho sao chép ảnh, hãy dùng nút Tải PNG.');
    }
  };

  $('#shImg').onclick = async () => {
    const f = new File([await ML.png()], 'meme.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try {
        await navigator.share({ files: [f], title: 'Meme của tôi' });
      }
      catch (e) {
      }
    }
    else {
      ML.toast('Thiết bị này chưa hỗ trợ chia sẻ trực tiếp, hãy tải ảnh về rồi gửi.');
    }
  };

  $('#saveDraft').onclick = () => {
    try {
      const a = getD();
      a.unshift({
        id: Date.now(), t: Date.now(), thumb: ML.thumb(), data: ML.serialize()
      });
      if (a.length > 10) {
        a.length = 10;
      }
      localStorage.setItem(DK, JSON.stringify(a));
      ML.toast(`Đã lưu bản nháp (${a.length}/10)`);
    }
    catch (e) {
      ML.toast('Bộ nhớ trình duyệt đã đầy, hãy xóa bớt bản nháp.');
    }
  };

  // ----- GIF từ meme -----
  $('#playAnim').addEventListener('click', () => {
    ML.anim.period = (+$('#gFrames').value) * (+$('#gDelay').value);
  });

  $('#mkGif').onclick = async () => {
    if (S.bgAnim === 'none' && !S.layers.some(l => l.anim && l.anim !== 'none')) {
      ML.toast('Hãy chọn hiệu ứng cho chữ/nhãn dán (bảng bên phải) hoặc cho nền trước nhé.');
      return;
    }
    ML.playAnim(false);
    S.sel = null;
    ML.syncUI();
    ML.render();
    const n = +$('#gFrames').value, delay = +$('#gDelay').value, w = +$('#gWidth').value, b = $('#mkGif'), pr = $('#gProg');
    b.disabled = true;
    pr.hidden = false;
    pr.value = 0;
    try {
      const fr = [];
      for (let i = 0; i < n; i++) {
        fr.push(ML.frame(w, i / n));
        if (i % 3 === 2) {
          pr.value = i / n * 40;
          await tick();
        }
      }
      const blob = await GifMaker.encode(fr, {
        w, h: fr[0].height, delays: delay, onProgress: p => {
          pr.value = 40 + p * 60;
        }
      });
      showGif($('#gOut'), blob, `meme-${stamp()}.gif`);
    }
    catch (e) {
      ML.toast('Lỗi tạo GIF: ' + e.message);
    }
    finally {
      b.disabled = false;
      pr.hidden = true;
    }
  };

  // ----- mở bản nháp được chọn ở trang Bản nháp -----
  try {
    const openId = sessionStorage.getItem('memelab_open');
    if (openId) {
      sessionStorage.removeItem('memelab_open');
      const d = getD().find(x => String(x.id) === openId);
      if (d) {
        ML.load(d.data).then(() => ML.toast('Đã mở bản nháp'));
      }
    }
  }
  catch (e) { /* trình duyệt chặn sessionStorage thì bỏ qua */ }
})();
