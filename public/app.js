import { AsYouType, parsePhoneNumberFromString, getCountries, getCountryCallingCode, validatePhoneNumberLength } from './vendor/libphonenumber-js-1.13.18.min.js';

(function () {
  var R = window.SigRender, A = null;
  var $ = function (id) { return document.getElementById(id); };
  var els = {
    name: $('name'), credentials: $('credentials'), title: $('title'), email: $('email'), domain: $('emailDomain'),
    phone: $('phone'), country: $('phoneCountry'), phoneLabel: $('phoneLabel'),
    phone2: $('phone2'), country2: $('phone2Country'), phone2Label: $('phone2Label'),
    bookingUrl: $('bookingUrl'), bookingLabel: $('bookingLabel')
  };
  var DOMAINS = ['synthesyshealth.com', 'lifelinesneuro.com', 'anseeg.com', 'neurovativediagnostics.com'];
  var phoneState = {
    phone: { national: '', e164: '' },
    phone2: { national: '', e164: '' }
  };
  var brand = 'synthesys';
  var status = $('status'), timer;
  var ASSET_BASE = 'https://info.synthesyshealth.com/hubfs/synthesys-email-signatures';
  var FONT = 'Aptos, Calibri, Arial, Helvetica, sans-serif';
  var TABLE_RESET = 'border:0;border-style:none;border-width:0;border-color:transparent;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;';
  var CELL_RESET = 'border:0;border-style:none;border-width:0;border-color:transparent;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;';
  var DISCLAIMER = 'Services provided by Neurovative &amp; ANS | Equipment manufactured by Lifelines Neuro';
  var LIFELINES_NOTICE = 'This e-mail contains information from Lifelines Neuro Company, which may be privileged or confidential. The information is intended for use only by the individual(s) or entity named above. If you are not the intended recipient, be aware that any disclosure, copying, distribution or use of the contents of this information is strictly prohibited. If you have received this electronic message in error, please notify the sender. All reasonable precautions have been taken to ensure that no viruses are present in this e-mail. Lifelines Neuro Company cannot accept responsibility for loss or damage arising from the use of this message or attachments and we recommend that you undertake your own virus checking procedures as appropriate.';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function callingCode(country) { return String(getCountryCallingCode(country)); }
  function clampNational(country, digits) {
    var max = Math.max(4, 15 - callingCode(country).length);
    var d = String(digits || '').slice(0, max);
    while (d.length && validatePhoneNumberLength(d, country) === 'TOO_LONG') d = d.slice(0, -1);
    return d;
  }
  function preferInternational(display, national, country) {
    var parsed = national ? parsePhoneNumberFromString(national, country) : null;
    if (!parsed) return { display: display, e164: '' };
    var canonical = parsed.formatInternational();
    var chosen = display;
    if (canonical && parsed.isValid() && canonical.replace(/\D/g, '') === String(display).replace(/\D/g, '') && canonical.split(' ').length >= String(display).split(' ').length) chosen = canonical;
    return { display: chosen, e164: parsed.number };
  }
  function formatPhoneInput(country, raw) {
    var trimmed = String(raw || '').trim();
    if (trimmed.charAt(0) === '+') {
      var ayt = new AsYouType();
      var display = ayt.input(trimmed);
      var num = ayt.getNumber();
      var digits = trimmed.replace(/\D/g, '');
      var detected = num && num.country;
      var foreign = digits.length > 0 && digits.indexOf(callingCode(country)) !== 0 && !(detected && callingCode(detected) === callingCode(country));
      if (!detected && foreign) return { country: country, national: '', display: display, e164: '' };
      var next = detected || country;
      var national = clampNational(next, (num && num.nationalNumber) || '');
      if (next === 'US') {
        var displayUS = national ? new AsYouType('US').input(national) : display;
        var parsedUSPlus = national ? parsePhoneNumberFromString(national, 'US') : null;
        return { country: 'US', national: national, display: national ? displayUS : display, e164: (parsedUSPlus && parsedUSPlus.number) || '' };
      }
      if (!national) return { country: next, national: '', display: display, e164: '' };
      if (national !== (num && num.nationalNumber)) display = new AsYouType().input('+' + callingCode(next) + national);
      var intl = preferInternational(display, national, next);
      return { country: next, national: national, display: intl.display, e164: intl.e164 || ('+' + callingCode(next) + national) };
    }
    var digits = trimmed.replace(/\D/g, '');
    if (country === 'US') {
      var nationalUS = digits;
      if (nationalUS.length > 10 && nationalUS.charAt(0) === '1') nationalUS = nationalUS.slice(1);
      nationalUS = clampNational('US', nationalUS.slice(0, 10));
      var displayUS = nationalUS ? new AsYouType('US').input(nationalUS) : '';
      var parsedUS = nationalUS ? parsePhoneNumberFromString(nationalUS, 'US') : null;
      return { country: 'US', national: nationalUS, display: displayUS, e164: (parsedUS && parsedUS.number) || (nationalUS ? '+1' + nationalUS : '') };
    }
    var stripped = digits.replace(/^0/, '');
    if (!stripped) return { country: country, national: '', display: digits === '0' ? '+' + callingCode(country) : '', e164: '' };
    stripped = clampNational(country, stripped);
    var displayIntl = new AsYouType().input('+' + callingCode(country) + stripped);
    var intlNat = preferInternational(displayIntl, stripped, country);
    var parsedNat = parsePhoneNumberFromString(stripped, country);
    return { country: country, national: (parsedNat && parsedNat.nationalNumber) || stripped, display: intlNat.display, e164: intlNat.e164 || ('+' + callingCode(country) + stripped) };
  }
  function phonePlaceholder(country) {
    return country === 'US' ? '(555) 123-4567' : '+' + callingCode(country) + ' ';
  }
  function fillCountries() {
    var names = (typeof Intl !== 'undefined' && Intl.DisplayNames) ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
    var items = [];
    getCountries().forEach(function (code) {
      var calling;
      try { calling = callingCode(code); } catch (e) { return; }
      var name = code;
      if (names) { try { name = names.of(code) || code; } catch (e2) { name = code; } }
      items.push({ code: code, label: name + ' +' + calling });
    });
    items.sort(function (a, b) { return a.label.localeCompare(b.label, 'en'); });
    var html = items.map(function (item) {
      return '<option value="' + item.code + '">' + item.label.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</option>';
    }).join('');
    [els.country, els.country2].forEach(function (sel) { sel.innerHTML = html; sel.value = 'US'; });
    els.phone.placeholder = phonePlaceholder('US');
    els.phone2.placeholder = phonePlaceholder('US');
  }
  function phoneSlot(which) {
    var second = which === 'phone2';
    return { which: which, input: second ? els.phone2 : els.phone, country: second ? els.country2 : els.country, state: phoneState[which] };
  }
  function emailAddress() {
    var local = els.email.value.replace(/\s+/g, '');
    if (!local) return '';
    return local + '@' + els.domain.value;
  }
  function bookingHref(raw) {
    var v = R.clean(raw);
    if (!v) return '';
    if (/^https?:\/\//i.test(v)) return v;
    return 'https://' + v.replace(/^\/+/, '');
  }
  function fields() {
    return {
      name: els.name.value, credentials: els.credentials.value, title: els.title.value, email: emailAddress(), brand: brand,
      phone: phoneState.phone.national ? els.phone.value : '', tel: phoneState.phone.national ? phoneState.phone.e164 : '', phoneLabel: els.phoneLabel.value,
      phone2: phoneState.phone2.national ? els.phone2.value : '', tel2: phoneState.phone2.national ? phoneState.phone2.e164 : '', phone2Label: els.phone2Label.value,
      bookingUrl: bookingHref(els.bookingUrl.value), bookingLabel: R.clean(els.bookingLabel.value) || 'Book time to meet with me'
    };
  }
  function rememberPhone(slot, result) {
    if (result.country !== slot.country.value) {
      slot.country.value = result.country;
      slot.input.placeholder = phonePlaceholder(result.country);
    }
    slot.state.national = result.national;
    slot.state.e164 = result.national ? result.e164 : '';
    slot.input.value = result.display;
  }
  function valid() { var f = fields(); return R.clean(f.name) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(R.clean(f.email)); }
  function say(msg, err) { status.textContent = msg; status.className = err ? 'err' : ''; clearTimeout(timer); if (msg) timer = setTimeout(function () { status.textContent = ''; }, 6000); }

  function logoFor(kind) {
    if (kind === 'lifelines') return { src: 'lifelines-logo.png', w: 157, h: 96, alt: 'Lifelines Neuro and Synthesys Brain Health' };
    if (kind === 'neurovative') return { src: 'neurovative-logo.png', w: 153, h: 90, alt: 'Neurovative Diagnostics and Synthesys Brain Health' };
    return { src: 'synthesys-logo.png', w: 150, h: 110, alt: 'Synthesys Brain Health' };
  }
  function tagline(kind) {
    return kind === 'lifelines'
      ? 'Hardware · Software · Monitoring · Education · Clinical Trial Support'
      : 'Hardware · Software · Monitoring · Education · Support';
  }
  function linkStyle(color) {
    return 'color:' + (color || '#00002E') + ';text-decoration:none;font-family:' + FONT + ';';
  }
  function phonePiece(label, number, tel, size) {
    var phoneStyle = 'font-family:' + FONT + ';font-size:' + size + ';line-height:20px;color:#00002E;white-space:nowrap;';
    var numberHtml = tel
      ? '<a href="tel:' + esc(tel) + '" style="' + linkStyle() + 'font-size:' + size + ';line-height:20px;white-space:nowrap;">' + esc(number) + '</a>'
      : '<span style="' + phoneStyle + '">' + esc(number) + '</span>';
    if (!label) return numberHtml;
    return '<span style="' + phoneStyle + '">' + esc(label) + '</span> ' + numberHtml;
  }
  function assetUrl(name) { return ASSET_BASE + '/' + name; }
  function contactRow(icon, alt, inner) {
    return '<div style="margin:0;padding:3px 0;line-height:20px;font-family:' + FONT + ';font-size:14px;color:#00002E;">' +
      '<img src="' + assetUrl(icon) + '" width="16" height="16" alt="' + alt + '" style="display:inline-block;vertical-align:middle;border:0;width:16px;height:16px;margin:0 8px 0 0;">' +
      '<span style="vertical-align:middle;">' + inner + '</span></div>';
  }

  function buildHtml(f) {
    var name = (R.clean(f.name) || 'First Last').toUpperCase();
    var credentials = R.clean(f.credentials).toUpperCase();
    var title = R.clean(f.title).toUpperCase();
    var email = R.clean(f.email) || 'first.last@synthesyshealth.com';
    var phone = R.clean(f.phone), phone2 = R.clean(f.phone2);
    var kind = f.brand || 'synthesys';
    var logo = logoFor(kind);
    var bookingUrl = R.clean(f.bookingUrl);
    var bookingLabel = R.clean(f.bookingLabel) || 'Book time to meet with me';
    var phoneInner = '';
    var phoneSize = (phone && phone2) ? '13px' : '14px';
    if (phone) phoneInner += phonePiece(R.clean(f.phoneLabel), phone, f.tel, phoneSize);
    if (phone && phone2) phoneInner += '<span style="font-family:' + FONT + ';font-size:13px;line-height:20px;color:#00002E;white-space:nowrap;"> | </span>';
    if (phone2) phoneInner += phonePiece(R.clean(f.phone2Label), phone2, f.tel2, phoneSize);
    var rows = '';
    if (phoneInner) rows += contactRow('icon-phone.png', 'Phone', phoneInner);
    rows += contactRow('icon-email.png', 'Email', '<a href="mailto:' + esc(email) + '" style="' + linkStyle() + 'font-size:14px;line-height:20px;">' + esc(email) + '</a>');
    rows += contactRow('icon-web.png', 'Website', '<a href="https://www.synthesyshealth.com/" style="' + linkStyle() + 'font-size:14px;line-height:20px;">synthesyshealth.com</a>');

    return '<!--[if mso]><style>td, span, a, p, div { font-family: Calibri, Arial, sans-serif !important; }</style><![endif]-->\n' +
      '<table cellpadding="0" cellspacing="0" border="0" width="600" role="presentation" style="width:600px;' + TABLE_RESET + 'background-color:#FFFFFF;">\n' +
      '<tr border="0" style="' + CELL_RESET + '">\n' +
      '<td border="0" width="190" valign="middle" align="center" style="width:190px;padding:16px 20px 16px 10px;background-color:#FFFFFF;vertical-align:middle;' + CELL_RESET + 'border-right:2px solid #7EC2F3;">' +
      '<a href="https://www.synthesyshealth.com/" style="text-decoration:none;border:0;">' +
      '<img src="' + assetUrl(logo.src) + '" width="' + logo.w + '" height="' + logo.h + '" alt="' + logo.alt + '" style="display:block;border:0;width:' + logo.w + 'px;height:' + logo.h + 'px;margin:0 auto;">' +
      '</a></td>\n' +
      '<td border="0" width="410" valign="middle" style="width:410px;padding:12px 0 12px 22px;background-color:#FFFFFF;vertical-align:middle;' + CELL_RESET + '">\n' +
      '<div style="font-family:' + FONT + ';font-size:22px;line-height:26px;letter-spacing:1px;color:#2464DF;text-transform:uppercase;mso-font-alt:Calibri;">' + esc(name) + '</div>\n' +
      (credentials ? '<div style="font-family:' + FONT + ';font-size:11px;line-height:14px;letter-spacing:1px;font-weight:bold;color:#00002E;text-transform:uppercase;padding:4px 0 0 0;mso-font-alt:Calibri;">' + esc(credentials) + '</div>\n' : '') +
      (title ? '<div style="font-family:' + FONT + ';font-size:12px;line-height:16px;letter-spacing:1.5px;font-weight:bold;color:#00002E;text-transform:uppercase;padding:3px 0 8px 0;mso-font-alt:Calibri;">' + esc(title) + '</div>\n' : '<div style="padding:0 0 8px 0;font-size:0;line-height:0;">&nbsp;</div>\n') +
      rows +
      (bookingUrl ? '<div style="padding:10px 0 0 0;"><a href="' + esc(bookingUrl) + '" style="' + linkStyle('#2464DF') + 'font-size:14px;line-height:20px;font-weight:bold;">' + esc(bookingLabel) + '</a></div>\n' : '') +
      '</td></tr>\n' +
      '<tr border="0" style="' + CELL_RESET + '">\n' +
      '<td border="0" colspan="2" bgcolor="#00002E" style="background-color:#00002E;padding:14px 12px 12px 12px;' + CELL_RESET + '">\n' +
      '<div style="font-family:' + FONT + ';font-size:17px;line-height:22px;color:#7EC2F3;text-align:center;mso-font-alt:Calibri;">Scalable EEG Solutions Built Around You</div>\n' +
      '<div style="font-family:' + FONT + ';font-size:13px;line-height:18px;color:#FFFFFF;text-align:center;padding:2px 0 10px 0;mso-font-alt:Calibri;">' + esc(tagline(kind)) + '</div>\n' +
      '<div style="border:1px solid #FFFFFF;padding:5px 6px;text-align:center;white-space:nowrap;font-family:' + FONT + ';font-size:13px;line-height:18px;color:#FFFFFF;mso-font-alt:Calibri;">' + DISCLAIMER + '</div>\n' +
      '</td></tr>\n' +
      '</table>' +
      (kind === 'lifelines'
        ? '\n<div style="font-family:' + FONT + ';font-size:10px;line-height:14px;color:#666666;max-width:600px;width:600px;margin:10px 0 0 0;mso-font-alt:Calibri;">' + LIFELINES_NOTICE + '</div>'
        : '');
  }

  function slug(s) { return R.clean(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'signature'; }
  function fileBrand(b) { return b === 'lifelines' || b === 'neurovative' ? b : 'synthesys'; }

  function update() {
    var f = fields();
    var show = {
      name: R.clean(f.name) || 'First Last', credentials: R.clean(f.credentials), title: R.clean(f.title),
      email: R.clean(f.email) || 'first.last@synthesyshealth.com', phone: R.clean(f.phone), phoneLabel: R.clean(f.phoneLabel),
      phone2: R.clean(f.phone2), phone2Label: R.clean(f.phone2Label), brand: f.brand,
      bookingUrl: f.bookingUrl, bookingLabel: f.bookingLabel
    };
    if (A) R.renderSignature(A, show, 1, $('cv'));
    $('htmlprev').innerHTML = buildHtml(f);
    var ok = !!(A && valid());
    ['dl', 'dl2x', 'copySig'].forEach(function (id) { $(id).disabled = !ok; });
  }

  function copyRich(html) {
    var plain = $('htmlprev').innerText;
    if (navigator.clipboard && window.ClipboardItem) {
      return navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]);
    }
    return new Promise(function (res, rej) {
      var holder = document.createElement('div');
      holder.setAttribute('contenteditable', 'true');
      holder.style.position = 'fixed'; holder.style.left = '-9999px';
      holder.innerHTML = html;
      document.body.appendChild(holder);
      var r = document.createRange(); r.selectNodeContents(holder); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      var ok = document.execCommand('copy'); s.removeAllRanges(); holder.remove(); ok ? res() : rej(new Error('copy blocked'));
    });
  }

  function downloadPng(scale) {
    var c = R.renderSignature(A, fields(), scale);
    c.toBlob(function (b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b);
      a.download = slug(els.name.value) + '-' + fileBrand(brand) + '-signature' + (scale === 2 ? '-2x' : '') + '.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      say(scale === 2 ? 'PNG downloaded (1200 px wide).' : 'PNG downloaded (600 px wide).');
    }, 'image/png');
  }
  $('dl').onclick = function () { downloadPng(1); };
  $('dl2x').onclick = function () { downloadPng(2); };
  $('copySig').onclick = function () {
    copyRich(buildHtml(fields())).then(function () { say('Signature copied. Paste it into your Outlook signature editor.'); }, function () { say('Could not copy automatically. Select the preview and copy manually.', true); });
  };

  function emailFromText(text) {
    var v = String(text || '');
    var at = v.lastIndexOf('@');
    if (at === -1) return { local: v.replace(/\s+/g, ''), domain: '' };
    var domain = v.slice(at + 1).trim().toLowerCase().split(/[\s>]/)[0];
    var local = v.slice(0, at);
    var lt = local.lastIndexOf('<');
    if (lt !== -1) local = local.slice(lt + 1);
    return { local: local.replace(/\s+/g, ''), domain: domain };
  }
  function onEmailPaste(e) {
    var text = (e.clipboardData && e.clipboardData.getData('text')) || '';
    if (text.indexOf('@') === -1) return;
    e.preventDefault();
    var parsed = emailFromText(text);
    if (parsed.domain && DOMAINS.indexOf(parsed.domain) !== -1) els.domain.value = parsed.domain;
    els.email.value = parsed.local;
    update();
  }
  function onEmailInput() {
    var parsed = emailFromText(els.email.value);
    if (parsed.domain && DOMAINS.indexOf(parsed.domain) !== -1) {
      els.domain.value = parsed.domain;
      els.email.value = parsed.local;
    } else if (parsed.local !== els.email.value && els.email.value.indexOf('@') === -1) {
      var pos = Math.min(els.email.selectionStart || parsed.local.length, parsed.local.length);
      els.email.value = parsed.local;
      try { els.email.setSelectionRange(pos, pos); } catch (e) {}
    }
    update();
  }
  function placeCursor(slot, raw, cursor, display) {
    var el = slot.input;
    if (cursor >= raw.length) { try { el.setSelectionRange(display.length, display.length); } catch (e) {} return; }
    var digitsBefore = raw.slice(0, cursor).replace(/\D/g, '').length;
    if (raw.trim().charAt(0) !== '+' && display.charAt(0) === '+') {
      if (raw.replace(/\D/g, '').charAt(0) === '0' && digitsBefore > 0) digitsBefore -= 1;
      digitsBefore += callingCode(slot.country.value).length;
    }
    var pos = display.length, seen = 0;
    if (digitsBefore <= 0) pos = 0;
    else for (var i = 0; i < display.length; i++) {
      if (/\d/.test(display.charAt(i))) { seen++; if (seen >= digitsBefore) { pos = i + 1; break; } }
    }
    try { el.setSelectionRange(pos, pos); } catch (e2) {}
  }
  function onPhoneInput(which) {
    var slot = phoneSlot(which);
    var raw = slot.input.value;
    var cursor = slot.input.selectionStart == null ? raw.length : slot.input.selectionStart;
    var result = formatPhoneInput(slot.country.value, raw);
    rememberPhone(slot, result);
    placeCursor(slot, raw, cursor, result.display);
    update();
  }
  function onCountryChange(which) {
    var slot = phoneSlot(which);
    slot.input.placeholder = phonePlaceholder(slot.country.value);
    rememberPhone(slot, formatPhoneInput(slot.country.value, slot.state.national));
    update();
  }

  function selectBrand(next) {
    brand = next;
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-brand') === brand ? 'true' : 'false');
    update();
  }
  fillCountries();
  var tabs = document.querySelectorAll('.tab');
  for (var ti = 0; ti < tabs.length; ti++) tabs[ti].addEventListener('click', function () { selectBrand(this.getAttribute('data-brand')); });
  els.name.addEventListener('input', update);
  els.credentials.addEventListener('input', update);
  els.title.addEventListener('input', update);
  els.email.addEventListener('paste', onEmailPaste);
  els.email.addEventListener('input', onEmailInput);
  els.domain.addEventListener('change', update);
  els.phone.addEventListener('input', function () { onPhoneInput('phone'); });
  els.phone2.addEventListener('input', function () { onPhoneInput('phone2'); });
  els.country.addEventListener('change', function () { onCountryChange('phone'); });
  els.country2.addEventListener('change', function () { onCountryChange('phone2'); });
  els.phoneLabel.addEventListener('change', update);
  els.phone2Label.addEventListener('change', update);
  els.bookingUrl.addEventListener('input', update);
  els.bookingLabel.addEventListener('input', update);
  update();
  R.assets().then(function (a) { A = a; update(); }, function () { say('Could not load assets. Please reload.', true); });

  window.SigApp = { buildHtml: buildHtml, fields: fields, assetBase: ASSET_BASE };
})();
