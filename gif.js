// Bộ mã hóa GIF viết tay (chuẩn GIF89a): lượng tử hóa màu median-cut, nén LZW, lặp vô hạn. Không dùng thư viện ngoài.
(() => {
  const root = typeof window !== 'undefined' ? window : globalThis, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /** Chọn bảng 256 màu đại diện cho tất cả khung hình bằng thuật toán median-cut trên lược đồ màu 15 bit */
  function palette(frames) {
    const hist = new Uint32Array(32768);
    for (const f of frames) {
      const d = f.data, step = Math.max(1, Math.floor(d.length / 4 / 20000)) * 4;
      for (let i = 0; i < d.length; i += step) {
        hist[(d[i] >> 3 << 10) | (d[i + 1] >> 3 << 5) | (d[i + 2] >> 3)]++;
      }
    }
    const all = [];
    for (let i = 0; i < 32768; i++) {
      if (hist[i]) {
        all.push(i);
      }
    }
    const mk = bins => {
      let r0 = 31, r1 = 0, g0 = 31, g1 = 0, b0 = 31, b1 = 0, n = 0;
      for (const x of bins) {
        const r = x >> 10, g = (x >> 5) & 31, b = x & 31;
        if (r < r0) {
          r0 = r;
        }
        if (r > r1) {
          r1 = r;
        }
        if (g < g0) {
          g0 = g;
        }
        if (g > g1) {
          g1 = g;
        }
        if (b < b0) {
          b0 = b;
        }
        if (b > b1) {
          b1 = b;
        }
        n += hist[x];
      }
      return {
        bins, n, rr: r1 - r0, gr: g1 - g0, br: b1 - b0
      };
    };
    const boxes = [mk(all)];
    while (boxes.length < 256) {
      let bi = -1, best = -1;
      boxes.forEach((b, i) => {
        if (b.bins.length > 1 && b.n > best) {
          best = b.n;
          bi = i;
        }
      });
      if (bi < 0) {
        break;
      }
      const b = boxes[bi], ax = b.rr >= b.gr && b.rr >= b.br ? 10 : b.gr >= b.br ? 5 : 0;
      b.bins.sort((p, q) => ((p >> ax) & 31) - ((q >> ax) & 31));
      let acc = 0, cut = 0;
      for (; cut < b.bins.length - 1; cut++) {
        acc += hist[b.bins[cut]];
        if (acc >= b.n / 2) {
          break;
        }
      }
      cut = Math.min(cut, b.bins.length - 2);
      boxes.splice(bi, 1, mk(b.bins.slice(0, cut + 1)), mk(b.bins.slice(cut + 1)));
    }
    const pal = new Uint8Array(768);
    boxes.forEach((b, i) => {
      let r = 0, g = 0, bl = 0;
      for (const x of b.bins) {
        const c = hist[x];
        r += (x >> 10) * c;
        g += ((x >> 5) & 31) * c;
        bl += (x & 31) * c;
      }
      const n = b.n || 1;
      pal[i * 3] = Math.min(255, Math.round(r / n * 8 + 4));
      pal[i * 3 + 1] = Math.min(255, Math.round(g / n * 8 + 4));
      pal[i * 3 + 2] = Math.min(255, Math.round(bl / n * 8 + 4));
    });
    return pal;
  }

  function indexer(pal) {
    const cache = new Int16Array(32768).fill(-1);
    return (r, g, b) => {
      const k = (r >> 3 << 10) | (g >> 3 << 5) | (b >> 3);
      let v = cache[k];
      if (v < 0) {
        const R = (k >> 10) * 8 + 4, G = ((k >> 5) & 31) * 8 + 4, B = (k & 31) * 8 + 4;
        let best = 1e9;
        for (let i = 0; i < 256; i++) {
          const dr = pal[i * 3] - R, dg = pal[i * 3 + 1] - G, db = pal[i * 3 + 2] - B, d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
          if (d < best) {
            best = d;
            v = i;
          }
        }
        cache[k] = v;
      }
      return v;
    };
  }

  function toIndex(img, w, h, ix, dither) {
    const d = img.data, o = new Uint8Array(w * h);
    let p = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++, p++) {
        const i = p * 4;
        let r = d[i], g = d[i + 1], b = d[i + 2];
        if (dither) {
          const t = (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 1.1;
          r += t;
          g += t;
          b += t;
          r = r < 0 ? 0 : r > 255 ? 255 : r;
          g = g < 0 ? 0 : g > 255 ? 255 : g;
          b = b < 0 ? 0 : b > 255 ? 255 : b;
        }
        o[p] = ix(r | 0, g | 0, b | 0);
      }
    }
    return o;
  }

  /** Nén LZW theo đúng quy tắc của GIF (mã tăng dần 9 đến 12 bit, tự xóa bảng khi đầy) */
  function lzw(idx, minCode, out) {
    const clear = 1 << minCode, eoi = clear + 1, buf = [];
    let nbits = minCode + 1, maxcode = (1 << nbits) - 1, free = eoi + 1, cur = 0, bits = 0, clearFlag = false;
    const dict = new Map();
    const emit = c => {
      cur |= c << bits;
      bits += nbits;
      while (bits >= 8) {
        buf.push(cur & 255);
        cur >>= 8;
        bits -= 8;
      }
      if (clearFlag) {
        nbits = minCode + 1;
        maxcode = (1 << nbits) - 1;
        clearFlag = false;
      }
      else if (free > maxcode && nbits < 12) {
        nbits++;
        maxcode = (1 << nbits) - 1;
      }
    };
    emit(clear);
    let ent = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const c = idx[i], key = (ent << 8) | c, v = dict.get(key);
      if (v !== undefined) {
        ent = v;
        continue;
      }
      emit(ent);
      if (free < 4096) {
        dict.set(key, free++);
      }
      else {
        dict.clear();
        free = clear + 2;
        clearFlag = true;
        emit(clear);
      }
      ent = c;
    }
    emit(ent);
    emit(eoi);
    if (bits > 0) {
      buf.push(cur & 255);
    }
    out.push(minCode);
    for (let i = 0; i < buf.length; i += 255) {
      const n = Math.min(255, buf.length - i);
      out.push(n);
      for (let j = 0; j < n; j++) {
        out.push(buf[i + j]);
      }
    }
    out.push(0);
  }

  /** frames: danh sách ImageData cùng kích thước w x h. delays: ms (một số hoặc mảng). Trả về Blob image/gif */
  async function encode(frames, { w, h, delays = 100, dither = true, loop = 0, onProgress } = {}) {
    const pal = palette(frames), ix = indexer(pal), out = [], w16 = n => out.push(n & 255, (n >> 8) & 255);
    for (const c of 'GIF89a') {
      out.push(c.charCodeAt(0));
    }
    w16(w);
    w16(h);
    out.push(0xF7, 0, 0);
    for (let i = 0; i < 768; i++) {
      out.push(pal[i]);
    }
    out.push(0x21, 0xFF, 0x0B);
    for (const c of 'NETSCAPE2.0') {
      out.push(c.charCodeAt(0));
    }
    out.push(3, 1, loop & 255, (loop >> 8) & 255, 0);
    for (let k = 0; k < frames.length; k++) {
      const dl = Math.max(2, Math.round((Array.isArray(delays) ? delays[k] : delays) / 10));
      out.push(0x21, 0xF9, 4, 0x04, dl & 255, (dl >> 8) & 255, 0, 0, 0x2C);
      w16(0);
      w16(0);
      w16(w);
      w16(h);
      out.push(0);
      lzw(toIndex(frames[k], w, h, ix, dither), 8, out);
      if (onProgress) {
        onProgress((k + 1) / frames.length);
      }
      await new Promise(r => setTimeout(r));
    }
    out.push(0x3B);
    return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  }

  const seek = (v, t) => new Promise(res => {
    if (Math.abs(v.currentTime - t) < .002) {
      return res();
    }
    const ok = () => {
      v.removeEventListener('seeked', ok);
      res();
    };
    v.addEventListener('seeked', ok);
    v.currentTime = t;
    setTimeout(() => {
      v.removeEventListener('seeked', ok);
      res();
    }, 3000);
  });

  /** Lấy các khung hình từ video đã tải (tua từng khung bằng thẻ video) */
  async function fromVideo(video, { start, end, fps, width, onProgress }) {
    const w = width, h = Math.round(width * video.videoHeight / video.videoWidth), c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }), frames = [], n = Math.max(1, Math.floor((end - start) * fps));
    for (let i = 0; i < n; i++) {
      await seek(video, start + i / fps);
      g.drawImage(video, 0, 0, w, h);
      frames.push(g.getImageData(0, 0, w, h));
      if (onProgress) {
        onProgress((i + 1) / n);
      }
    }
    return {
      frames, w, h
    };
  }

  root.GifMaker = {
    encode, fromVideo, palette
  };
})();
