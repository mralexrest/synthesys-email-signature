/* Synthesys signature renderer (canvas). Coordinates are design px on a
   550 x 275 signature. scale 1 draws that size natively; scale 2 is the
   optional high-DPI export. */
(function () {
  var C = {
    navy: '#00002E', royal: '#2464DF', sky: '#7EC2F3', lightGray: '#E6F1FD',
    cloud: '#F8F9FC', lime: '#D7DF23', ink: '#1A1A1A', title: '#242424'
  };
  var W = 550, H = 275;
  // Canva page is 2500x1250 at 600 dpi. Solid navy starts on row 852;
  // 187.5 keeps the 2x canvas edge on a whole pixel (no white seam).
  var BAND_Y = 187.5, BAND_H = H - BAND_Y;
  var DEFAULT_TITLE = 'Global Product Manager, EEG';
  var BASE = (document.currentScript && document.currentScript.src)
    ? document.currentScript.src.replace(/[^\/]*$/, '') : '/';

  var imgCache = {};
  function loadImg(name) {
    if (!imgCache[name]) {
      imgCache[name] = new Promise(function (res, rej) {
        var i = new Image();
        i.onload = function () { res(i); };
        i.onerror = function () { rej(new Error('Could not load ' + name)); };
        i.src = BASE + 'assets/' + name;
      });
    }
    return imgCache[name];
  }
  function loadFonts() {
    var specs = ['400 20px "Josefin Sans"', '400 20px Urbanist', '600 20px Urbanist', '700 20px Urbanist', 'italic 700 20px Urbanist'];
    return Promise.all(specs.map(function (s) { return document.fonts.load(s, 'Aa'); }));
  }
  function assets() {
    return Promise.all([
      loadFonts(), loadImg('logo-navy.svg'), loadImg('icon-phone.svg'),
      loadImg('icon-globe.svg'), loadImg('icon-mail-glyph.svg'),
      loadImg('lifelines-logo.png'), loadImg('neurovative-logo.png'),
      loadImg('band-synthesys.png'), loadImg('band-lifelines.png'), loadImg('band-neurovative.png')
    ]).then(function (r) {
      return { logo: r[1], phone: r[2], globe: r[3], mail: r[4], lifelines: r[5], neurovative: r[6],
        bandSynthesys: r[7], bandLifelines: r[8], bandNeurovative: r[9] };
    });
  }

  function setFont(ctx, weight, size, family) {
    ctx.font = weight + ' ' + size + 'px ' + family;
  }
  function spaced(ctx, text, spacing) {
    // width of text with letter spacing
    if ('letterSpacing' in ctx) { ctx.letterSpacing = spacing + 'px'; var w = ctx.measureText(text).width; return w - spacing; }
    var t = 0; for (var i = 0; i < text.length; i++) t += ctx.measureText(text[i]).width + spacing; return t - spacing;
  }
  // draw text (left/center aligned) with letter spacing; shrinks to fit maxW
  function drawText(ctx, text, x, y, o) {
    var size = o.size, maxW = o.maxW || 1e9, sp = o.spacing || 0, fam = o.family, wt = o.weight;
    setFont(ctx, wt, size, fam);
    var w = spaced(ctx, text, sp);
    if (w > maxW) { var k = maxW / w; size = size * Math.max(k, 0.55); sp = sp * k; setFont(ctx, wt, size, fam); w = spaced(ctx, text, sp); }
    ctx.fillStyle = o.color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    var sx = o.center ? x - w / 2 : x;
    if ('letterSpacing' in ctx) { ctx.letterSpacing = sp + 'px'; ctx.fillText(text, sx, y); ctx.letterSpacing = '0px'; }
    else { var cx = sx; for (var i = 0; i < text.length; i++) { ctx.fillText(text[i], cx, y); cx += ctx.measureText(text[i]).width + sp; } }
    return w;
  }

  function bandTagline(brand) {
    return brand === 'lifelines'
      ? 'Hardware \u00B7 Software \u00B7 Monitoring \u00B7 Education \u00B7 Clinical Trial Support'
      : 'Hardware \u00B7 Software \u00B7 Monitoring \u00B7 Education \u00B7 Support';
  }
  function bandImage(A, brand) {
    if (!A) return null;
    if (brand === 'lifelines') return A.bandLifelines;
    if (brand === 'neurovative') return A.bandNeurovative;
    return A.bandSynthesys;
  }
  var resampleCache = {};
  function resampled(img, tw, th) {
    var key = (img.src || '') + '@' + tw + 'x' + th;
    if (resampleCache[key]) return resampleCache[key];
    var src = img;
    var cw = img.naturalWidth || img.width;
    var ch = img.naturalHeight || img.height;
    while (cw > tw * 2 && ch > th * 2) {
      var nw = Math.max(tw, Math.round(cw / 2));
      var nh = Math.max(th, Math.round(ch / 2));
      var step = document.createElement('canvas');
      step.width = nw; step.height = nh;
      var sctx = step.getContext('2d');
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(src, 0, 0, nw, nh);
      src = step; cw = nw; ch = nh;
    }
    var out = document.createElement('canvas');
    out.width = tw; out.height = th;
    var octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(src, 0, 0, tw, th);
    resampleCache[key] = out;
    return out;
  }
  function drawBitmap(ctx, img, x, y, w, h, scale) {
    if (!img) return;
    var tw = Math.max(1, Math.round(w * scale));
    var th = Math.max(1, Math.round(h * scale));
    if (/\.svg(\?|$)/i.test(img.src || '')) { ctx.drawImage(img, x, y, w, h); return; }
    ctx.drawImage(resampled(img, tw, th), x, y, w, h);
  }
  function drawBand(ctx, brand, A, scale) {
    var img = bandImage(A, brand);
    if (!img) return;
    ctx.fillStyle = C.navy;
    ctx.fillRect(0, 0, W, BAND_H);
    drawBitmap(ctx, img, 0, 0, W, BAND_H, scale || 1);
  }

  function drawIcon(ctx, A, kind, cx, cy, d) {
    d = d || 16.5; var x = cx - d / 2, y = cy - d / 2;
    if (kind === 'phone') { ctx.drawImage(A.phone, x, y, d, d); return; }
    if (kind === 'globe') { ctx.drawImage(A.globe, x, y, d, d); return; }
    ctx.fillStyle = C.royal; ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, 6.2832); ctx.fill();
    var mw = 9.4, mh = mw * 275.1 / 398.2; ctx.drawImage(A.mail, cx - mw / 2, cy - mh / 2, mw, mh);
  }

  function clean(v) { return (v || '').replace(/\s+/g, ' ').trim(); }

  // Co-brand lockups are measured from the 2500x1250 references (scale 2500/550).
  var COBRAND = {
    lifelines: { key: 'lifelines', x: 18.1, y: 39.1, w: 160.8, h: 160.8 * 210 / 342, divX: 196 },
    neurovative: { key: 'neurovative', x: 21.3, y: 48.2, w: 152.5, h: 152.5 * 395 / 672, divX: 194.5 }
  };
  function contactRows(f) {
    var rows = [];
    function addPhone(phone, label) {
      var number = clean(phone);
      if (!number) return;
      rows.push({ kind: 'phone', number: number, label: clean(label) });
    }
    addPhone(f.phone, f.phoneLabel);
    addPhone(f.phone2, f.phone2Label);
    if (clean(f.email)) rows.push({ kind: 'mail', number: clean(f.email), label: '' });
    rows.push({ kind: 'globe', number: 'synthesyshealth.com', label: '' });
    return rows;
  }
  function drawTop(ctx, A, f, scale) {
    scale = scale || 1;
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, BAND_Y);
    var brand = (f && f.brand) || 'synthesys';
    var cobrand = COBRAND[brand];
    if (cobrand && A[cobrand.key]) {
      drawBitmap(ctx, A[cobrand.key], cobrand.x, cobrand.y, cobrand.w, cobrand.h, scale);
      ctx.fillStyle = C.sky; ctx.fillRect(cobrand.divX, 21, 1.4, BAND_Y - 21);
    } else {
      var lw = 186, lh = lw * 1350 / 1817.3;
      drawBitmap(ctx, A.logo, 3.8, 24.6, lw, lh, scale);
      ctx.fillStyle = C.sky; ctx.fillRect(189, 22, 2, BAND_Y - 22);
    }
    var name = clean(f.name).toUpperCase(), creds = clean(f.credentials).toUpperCase(), title = clean(f.title).toUpperCase();
    var nameY = 46.5, credsY = 0, titleY = 0, contactBase;
    // Name + title, with no credentials, keeps the original baselines.
    if (title && !creds) {
      titleY = 70.2;
      contactBase = 105;
    } else {
      var y = nameY;
      if (creds) { credsY = name ? nameY + 20 : nameY; y = credsY; }
      if (title) { titleY = y + 16; y = titleY; }
      contactBase = y + 28;
    }
    if (name) drawText(ctx, name, 212, nameY, { size: 22.6, weight: 400, family: '"Josefin Sans"', color: C.royal, spacing: 0.6, maxW: 328 });
    if (creds) drawText(ctx, creds, 211.5, credsY, { size: 11, weight: 'italic 700', family: 'Urbanist', color: C.title, spacing: 2.05, maxW: 328 });
    if (title) drawText(ctx, title, 211.5, titleY, { size: 12, weight: '700', family: 'Urbanist', color: C.title, spacing: 2.05, maxW: 328 });
    var rows = contactRows(f);
    var anchor = title ? titleY : creds ? credsY : nameY;
    var first = (!creds && title && rows.length <= 3) ? 105 : anchor + (title || creds ? 24 : 28);
    var pitch = rows.length >= 4 ? 20 : 22;
    var maxLast = BAND_Y - 14;
    if (rows.length > 1 && first + (rows.length - 1) * pitch > maxLast) pitch = (maxLast - first) / (rows.length - 1);
    var iconD = pitch < 20 ? 14 : 16.5;
    rows.forEach(function (r, i) {
      var base = first + i * pitch;
      drawIcon(ctx, A, r.kind, 223, base - 4, iconD);
      var x = 244.5;
      if (r.label) {
        var lw = drawText(ctx, r.label, x, base, { size: 11, weight: 400, family: 'Urbanist', color: C.ink, maxW: 90 });
        x += lw + 7;
      }
      drawText(ctx, r.number, x, base, { size: 13.7, weight: 400, family: 'Urbanist', color: C.ink, maxW: Math.max(80, 540 - x) });
    });
  }

  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

  function renderSignature(A, fields, scale, canvas) {
    scale = scale || 1; canvas = canvas || makeCanvas(W * scale, H * scale);
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    var ctx = canvas.getContext('2d'); ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    drawTop(ctx, A, fields, scale);
    ctx.save(); ctx.translate(0, BAND_Y); ctx.beginPath(); ctx.rect(0, 0, W, BAND_H); ctx.clip(); drawBand(ctx, fields && fields.brand, A, scale); ctx.restore();
    return canvas;
  }
  function renderBanner(A, scale) {
    scale = scale || 2; var c = makeCanvas(W * scale, BAND_H * scale); var ctx = c.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.imageSmoothingQuality = 'high'; drawBand(ctx, 'synthesys', A, scale); return c;
  }
  function renderLogo(A, scale) {
    scale = scale || 2; var lw = 186, lh = Math.round(lw * 1350 / 1817.3);
    var c = makeCanvas(lw * scale, lh * scale); var ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(A.logo, 0, 0, c.width, c.height); return c;
  }
  function renderIcon(A, kind, scale) {
    scale = scale || 2; var s = 16; var c = makeCanvas(s * scale, s * scale); var ctx = c.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.imageSmoothingQuality = 'high';
    var d = 16; if (kind === 'mail') { ctx.fillStyle = C.royal; ctx.beginPath(); ctx.arc(8, 8, 8, 0, 6.2832); ctx.fill();
      var mw = 9, mh = mw * 275.1 / 398.2; ctx.drawImage(A.mail, 8 - mw / 2, 8 - mh / 2, mw, mh); }
    else ctx.drawImage(kind === 'phone' ? A.phone : A.globe, 0, 0, d, d);
    return c;
  }

  window.SigRender = { C: C, W: W, H: H, BAND_Y: BAND_Y, BAND_H: BAND_H, DEFAULT_TITLE: DEFAULT_TITLE, assets: assets,
    renderSignature: renderSignature, renderBanner: renderBanner, renderLogo: renderLogo, renderIcon: renderIcon, clean: clean, bandTagline: bandTagline };
})();
