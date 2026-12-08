// Trang Video → GIF: cắt đoạn video rồi lấy từng khung hình thành GIF.
(() => {
  const { $, $$, tick, kb, stamp, dl, mkBtn, showGif, DK, getD } = MC;

  // ----- Video -> GIF -----
  const vid = $('#vid');

  let vUrl = null;

  $('#vFile').onchange = e => {
    const f = e.target.files[0];
    if (!f) {
      return;
    }
    if (vUrl) {
      URL.revokeObjectURL(vUrl);
    }
    vUrl = URL.createObjectURL(f);
    vid.hidden = false;
    vid.muted = true;
    vid.onloadedmetadata = async () => {
      if (!isFinite(vid.duration)) {
        vid.currentTime = 1e101;
        await new Promise(r => vid.addEventListener('timeupdate', r, { once: true }));
        vid.currentTime = 0;
      }
      const d = vid.duration;
      $('#vStart').value = 0;
      $('#vEnd').value = Math.min(3, d).toFixed(1);
      $('#vInfo').textContent = `Video dài ${d.toFixed(1)} giây, ${vid.videoWidth}×${vid.videoHeight}px.`;
    };
    vid.onerror = () => {
      $('#vInfo').textContent = 'Trình duyệt không đọc được video này. Hãy thử định dạng MP4 hoặc WebM.';
    };
    vid.src = vUrl;
    e.target.value = '';
  };

  $('#vSetS').onclick = () => {
    $('#vStart').value = vid.currentTime.toFixed(1);
  };

  $('#vSetE').onclick = () => {
    $('#vEnd').value = vid.currentTime.toFixed(1);
  };

  $('#vMk').onclick = async () => {
    if (!vid.src || !vid.videoWidth) {
      MC.toast('Hãy chọn video trước.');
      return;
    }
    const st = +$('#vStart').value, en = +$('#vEnd').value, fps = +$('#vFps').value, w = +$('#vW').value;
    if (!(en > st)) {
      MC.toast('Thời điểm kết thúc phải lớn hơn bắt đầu.');
      return;
    }
    if (en - st > 20) {
      MC.toast('Đoạn dài quá 20 giây, hãy cắt ngắn lại.');
      return;
    }
    const b = $('#vMk'), pr = $('#vProg');
    b.disabled = true;
    pr.hidden = false;
    pr.value = 0;
    vid.pause();
    try {
      const r = await GifMaker.fromVideo(vid, {
        start: st, end: Math.min(en, vid.duration || en), fps, width: w, onProgress: p => {
          pr.value = p * 50;
        }
      });
      const blob = await GifMaker.encode(r.frames, {
        w: r.w, h: r.h, delays: 1000 / fps, onProgress: p => {
          pr.value = 50 + p * 50;
        }
      });
      showGif($('#vOut'), blob, `video-${stamp()}.gif`);
    }
    catch (e) {
      MC.toast('Lỗi tạo GIF: ' + e.message);
    }
    finally {
      b.disabled = false;
      pr.hidden = true;
    }
  };
})();
