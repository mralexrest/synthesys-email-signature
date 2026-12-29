/* Synthesys signature renderer (canvas). Secondary PNG export of the
   600 px-wide rich-text layout. scale 1 draws that size natively. */
(function () {
  var C = {
    navy: '#00002E', royal: '#2464DF', sky: '#7EC2F3', white: '#FFFFFF', ink: '#00002E'
  };
  var W = 600;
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
  function assets() {
    return Promise.all([
      loadImg('synthesys-logo.png'), loadImg('icon-phone.png'), loadImg('icon-email.png'), loadImg('icon-web.png'),
      loadImg('lifelines-logo.png'), loadImg('neurovative-logo.png')
    ]).then(function (r) {
      return { logo: r[0], phone: r[1], email: r[2], web: r[3], lifelines: r[4], neurovative: r[5] };
    });
  }

  function clean(v) { return (v || '').replace(/\s+/g, ' ').trim(); }
  function bandTagline(brand) {
    return brand === 'lifelines'
      ? 'Hardware \u00B7 Software \u00B7 Monitoring \u00B7 Education \u00B7 Clinical Trial Support'
      : 'Hardware \u00B7 Software \u00B7 Monitoring \u00B7 Education \u00B7 Support';
  }
  function logoSpec(brand) {
    if (brand === 'lifelines') return { key: 'lifelines', w: 157, h: 96 };
    if (brand === 'neurovative') return { key: 'neurovative', w: 153, h: 90 };
    return { key: 'logo', w: 150, h: 110 };
  }
  function phoneLine(f) {
    var parts = [];
    function add(number, label) {
      number = clean(number);
      if (!number) return;
      parts.push((clean(label) ? clean(label) + ' ' : '') + number);
    }
    add(f.phone, f.phoneLabel);
    add(f.phone2, f.phone2Label);
    return parts.join(' | ');
  }
  function layoutHeight(f) {
    var h = 28;
    h += 26;
    if (clean(f.credentials)) h += 16;
    h += clean(f.title) ? 22 : 10;
    if (phoneLine(f)) h += 24;
    h += 24 + 24;
    if (clean(f.bookingUrl)) h += 28;
    h = Math.max(h, 150);
    return h + 92;
  }

  function setFont(ctx, weight, size) {
    ctx.font = weight + ' ' + size + 'px Aptos, Calibri, Arial, Helvetica, sans-serif';
  }
  function drawText(ctx, text, x, y, o) {
    setFont(ctx, o.weight || '400', o.size);
    ctx.fillStyle = o.color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = o.align || 'left';
    if ('letterSpacing' in ctx) ctx.letterSpacing = (o.spacing || 0) + 'px';
    var maxW = o.maxW || 1e9;
    var w = ctx.measureText(text).width;
    if (w > maxW) {
      var size = o.size * Math.max(maxW / w, 0.7);
      setFont(ctx, o.weight || '400', size);
      w = ctx.measureText(text).width;
    }
    ctx.fillText(text, x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return w;
  }

  function renderSignature(A, fields, scale, canvas) {
    fields = fields || {};
    scale = scale || 1;
    var H = layoutHeight(fields);
    canvas = canvas || document.createElement('canvas');
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, W, H);

    var brand = fields.brand || 'synthesys';
    var logo = logoSpec(brand);
    var topH = H - 92;
    if (A && A[logo.key]) {
      var lx = 10 + (170 - logo.w) / 2;
      var ly = Math.max(12, (topH - logo.h) / 2);
      ctx.drawImage(A[logo.key], lx, ly, logo.w, logo.h);
    }
    ctx.fillStyle = C.sky; ctx.fillRect(188, 12, 2, topH - 24);

    var x = 212, y = 36;
    var name = (clean(fields.name) || 'First Last').toUpperCase();
    drawText(ctx, name, x, y, { size: 22, color: C.royal, spacing: 1, maxW: 370 });
    if (clean(fields.credentials)) {
      y += 16;
      drawText(ctx, clean(fields.credentials).toUpperCase(), x, y, { size: 11, weight: '700', color: C.navy, spacing: 1, maxW: 370 });
    }
    if (clean(fields.title)) {
      y += 20;
      drawText(ctx, clean(fields.title).toUpperCase(), x, y, { size: 12, weight: '700', color: C.navy, spacing: 1.5, maxW: 370 });
    }
    y += 22;
    function row(icon, text) {
      if (A && icon) ctx.drawImage(icon, x, y - 13, 16, 16);
      drawText(ctx, text, x + 24, y, { size: 14, color: C.ink, maxW: 350 });
      y += 24;
    }
    var phones = phoneLine(fields);
    if (phones) row(A && A.phone, phones);
    row(A && A.email, clean(fields.email) || 'first.last@synthesyshealth.com');
    row(A && A.web, 'synthesyshealth.com');
    if (clean(fields.bookingUrl)) {
      drawText(ctx, clean(fields.bookingLabel) || 'Book time to meet with me', x, y + 4, { size: 14, weight: '700', color: C.royal, maxW: 370 });
    }

    ctx.fillStyle = C.navy; ctx.fillRect(0, topH, W, 92);
    drawText(ctx, 'Scalable EEG Solutions Built Around You', W / 2, topH + 24, { size: 17, color: C.sky, align: 'center' });
    drawText(ctx, bandTagline(brand), W / 2, topH + 44, { size: 13, color: C.white, align: 'center', maxW: 576 });
    ctx.strokeStyle = C.white; ctx.lineWidth = 1;
    ctx.strokeRect(12.5, topH + 54.5, W - 25, 26);
    drawText(ctx, 'Services provided by Neurovative & ANS | Equipment manufactured by Lifelines Neuro', W / 2, topH + 72, { size: 13, color: C.white, align: 'center', maxW: 560 });
    return canvas;
  }

  window.SigRender = { C: C, W: W, assets: assets, renderSignature: renderSignature, clean: clean, bandTagline: bandTagline };
})();
