import { AsYouType, parsePhoneNumberFromString, getCountries, getCountryCallingCode, validatePhoneNumberLength } from './vendor/libphonenumber-js-1.13.18.min.js';

(function () {
  var R = window.SigRender, A = null;
  var $ = function (id) { return document.getElementById(id); };
  var els = { name: $('name'), credentials: $('credentials'), title: $('title'), email: $('email'), domain: $('emailDomain'), phone: $('phone'), country: $('phoneCountry'), phoneLabel: $('phoneLabel'), phone2: $('phone2'), country2: $('phone2Country'), phone2Label: $('phone2Label') };
  var DOMAINS = ['synthesyshealth.com', 'lifelinesneuro.com', 'anseeg.com', 'neurovativediagnostics.com'];
  var phoneState = {
    phone: { national: '', e164: '' },
    phone2: { national: '', e164: '' }
  };
  var brand = 'synthesys';
  // HTML signature export stays implemented but hidden. Set true to show Copy HTML, Copy signature, and the HTML preview.
  var SHOW_HTML_EXPORT = false;
  var status = $('status'), timer;
  var ASSET_ORIGIN = location.origin; // absolute URLs are required by email clients

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function callingCode(country) { return String(getCountryCallingCode(country)); }
  function clampNational(country, digits) {
    var max = Math.max(4, 15 - callingCode(country).length);
    var d = String(digits || '').slice(0, max);
    while (d.length && validatePhoneNumberLength(d, country) === 'TOO_LONG') d = d.slice(0, -1);
    return d;
  }
  // US display matches the template: "(708) 765 3941" (space, no dash).
  // Other countries use AsYouType international. formatInternational() replaces it
  // when the number is valid and that form is at least as grouped (they match once complete).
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
        var displayUS = national ? new AsYouType('US').input(national).replace(/-(\d*)$/, ' $1') : display;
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
      var displayUS = nationalUS ? new AsYouType('US').input(nationalUS).replace(/-(\d*)$/, ' $1') : '';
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
    return country === 'US' ? '(555) 123 4567' : '+' + callingCode(country) + ' ';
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
  function fields() {
    return {
      name: els.name.value, credentials: els.credentials.value, title: els.title.value, email: emailAddress(), brand: brand,
      phone: phoneState.phone.national ? els.phone.value : '', tel: phoneState.phone.national ? phoneState.phone.e164 : '', phoneLabel: els.phoneLabel.value,
      phone2: phoneState.phone2.national ? els.phone2.value : '', tel2: phoneState.phone2.national ? phoneState.phone2.e164 : '', phone2Label: els.phone2Label.value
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

  // Word uses only the first installed face, then Times New Roman. mso-font-alt and the
  // MSO <font> wrappers are the Outlook-only fallback; other clients keep this stack.
  var FONT_SANS = "'Urbanist','Segoe UI',Calibri,Helvetica,Arial,sans-serif";
  var FONT_NAME = "'Josefin Sans','Century Gothic','Segoe UI',Arial,sans-serif";
  var MSO_ALT_SANS = "'Segoe UI'";
  var MSO_ALT_NAME = "'Century Gothic'";
  var MSO_FACE_SANS = 'Segoe UI, Calibri, Arial, sans-serif';
  var MSO_FACE_NAME = 'Century Gothic, Segoe UI, Arial, sans-serif';
  var MSO_STYLE = "<!--[if mso]><style>td, span, a, p, div { font-family: 'Segoe UI', Calibri, Arial, sans-serif !important; } .sig-name { font-family: 'Century Gothic', 'Segoe UI', Arial, sans-serif !important; }</style><![endif]-->";

  function msoWrap(inner, face) {
    return '<!--[if mso]><font face="' + face + '"><![endif]-->' + inner + '<!--[if mso]></font><![endif]-->';
  }

  function buildHtml(f, origin) {
    var name = R.clean(f.name) || 'First Last', credentials = R.clean(f.credentials), title = R.clean(f.title), email = R.clean(f.email) || 'first.last@synthesyshealth.com', phone = R.clean(f.phone), phone2 = R.clean(f.phone2);
    var kind = f.brand || 'synthesys';
    var u = function (p) { return origin + '/assets/' + p; };
    var logo = kind === 'lifelines' ? { src: 'lifelines-logo.png', w: 157, h: 96, alt: 'Lifelines Neuro and Synthesys Brain Health' }
      : kind === 'neurovative' ? { src: 'neurovative-logo.png', w: 153, h: 90, alt: 'Neurovative Diagnostics and Synthesys Brain Health' }
      : { src: 'signature-logo.png', w: 158, h: 116, alt: 'Synthesys Brain Health' };
    var bannerName = kind === 'lifelines' ? 'band-lifelines.png' : kind === 'neurovative' ? 'band-neurovative.png' : 'band-synthesys.png';
    var bannerSrc = 'https://synthesys-email-signature.vercel.app/assets/' + bannerName;
    function row(icon, alt, inner) {
      return '<tr><td width="16" valign="middle" style="padding:0 12px 0 0;width:16px;height:24px;"><img src="' + u(icon) + '" width="16" height="16" alt="' + alt + '" style="display:block;border:0;width:16px;height:16px;"></td>' +
        '<td valign="middle" style="padding:0;height:24px;font-family:' + FONT_SANS + ';mso-font-alt:' + MSO_ALT_SANS + ';font-size:14px;line-height:20px;color:#1A1A1A;">' + inner + '</td></tr>';
    }
    var linkStyle = 'color:#1A1A1A;text-decoration:none;font-family:' + FONT_SANS + ';mso-font-alt:' + MSO_ALT_SANS + ';';
    function phoneText(label, number) {
      return (label ? '<span style="font-size:11px;">' + esc(label) + '</span>&nbsp;&nbsp;' : '') + esc(number);
    }
    var rows = '';
    if (phone) rows += row('icon-phone.png', 'Phone', '<a href="tel:' + esc(f.tel) + '" style="' + linkStyle + '">' + msoWrap(phoneText(R.clean(f.phoneLabel), phone), MSO_FACE_SANS) + '</a>');
    if (phone2) rows += row('icon-phone.png', 'Phone', '<a href="tel:' + esc(f.tel2) + '" style="' + linkStyle + '">' + msoWrap(phoneText(R.clean(f.phone2Label), phone2), MSO_FACE_SANS) + '</a>');
    rows += row('icon-mail.png', 'Email', '<a href="mailto:' + esc(email) + '" style="' + linkStyle + '">' + msoWrap(esc(email), MSO_FACE_SANS) + '</a>');
    rows += row('icon-globe.png', 'Website', '<a href="https://synthesyshealth.com" style="' + linkStyle + '">' + msoWrap('synthesyshealth.com', MSO_FACE_SANS) + '</a>');
    var nameStyle = 'font-family:' + FONT_NAME + ';mso-font-alt:' + MSO_ALT_NAME + ';font-size:23px;line-height:26px;letter-spacing:1px;text-transform:uppercase;color:#2464DF;' + (credentials || title ? '' : 'padding-bottom:10px;');
    var credsStyle = 'font-family:' + FONT_SANS + ';mso-font-alt:' + MSO_ALT_SANS + ';font-size:11px;line-height:14px;letter-spacing:2px;font-weight:bold;font-style:italic;text-transform:uppercase;color:#242424;padding:' + (title ? '6px 0 2px 0' : '6px 0 12px 0') + ';';
    var titleStyle = 'font-family:' + FONT_SANS + ';mso-font-alt:' + MSO_ALT_SANS + ';font-size:12px;line-height:16px;letter-spacing:2px;font-weight:700;text-transform:uppercase;color:#242424;padding:' + (credentials ? '2px 0 12px 0' : '8px 0 14px 0') + ';';
    return MSO_STYLE + '\n' +
      '<table cellpadding="0" cellspacing="0" border="0" width="550" style="width:550px;border-collapse:collapse;background-color:#FFFFFF;">\n' +
      '<tr><td style="padding:0;">\n' +
      '<table cellpadding="0" cellspacing="0" border="0" width="550" style="width:550px;border-collapse:collapse;"><tr>\n' +
      '<td width="188" valign="middle" align="center" style="width:188px;padding:12px 0 12px 0;"><a href="https://synthesyshealth.com"><img src="' + u(logo.src) + '" width="' + logo.w + '" height="' + logo.h + '" alt="' + logo.alt + '" style="display:block;border:0;width:' + logo.w + 'px;height:' + logo.h + 'px;margin:0 auto;"></a></td>\n' +
      '<td width="2" style="width:2px;font-size:0;line-height:0;border-left:2px solid #7EC2F3;">&nbsp;</td>\n' +
      '<td valign="middle" style="padding:6px 0 6px 20px;">\n' +
      '<div class="sig-name" style="' + nameStyle + '">' + msoWrap(esc(name), MSO_FACE_NAME) + '</div>\n' +
      (credentials ? '<div style="' + credsStyle + '">' + msoWrap(esc(credentials), MSO_FACE_SANS) + '</div>\n' : '') +
      (title ? '<div style="' + titleStyle + '">' + msoWrap(esc(title), MSO_FACE_SANS) + '</div>\n' : '') +
      '<table cellpadding="0" cellspacing="0" border="0">' + rows + '</table>\n' +
      '</td></tr></table>\n' +
      '</td></tr>\n' +
      '<tr><td style="padding:0;line-height:0;font-size:0;"><a href="https://synthesyshealth.com"><img src="' + bannerSrc + '" width="550" height="88" alt="' + esc('Scalable EEG Solutions Built Around You. ' + R.bandTagline(kind) + '. Services provided by Neurovative & ANS | Equipment manufactured by Lifelines Neuro') + '" style="display:block;border:0;width:550px;height:88px;"></a></td></tr>\n' +
      '</table>';
  }

  function slug(s) { return R.clean(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'signature'; }
  function fileBrand(b) { return b === 'lifelines' || b === 'neurovative' ? b : 'synthesys'; }

  function update() {
    var f = fields();
    var show = { name: R.clean(f.name) || 'First Last', credentials: R.clean(f.credentials), title: R.clean(f.title), email: R.clean(f.email) || 'first.last@synthesyshealth.com', phone: R.clean(f.phone), phoneLabel: R.clean(f.phoneLabel), phone2: R.clean(f.phone2), phone2Label: R.clean(f.phone2Label), brand: f.brand };
    if (A) R.renderSignature(A, show, 1, $('cv'));
    $('htmlprev').innerHTML = buildHtml(f, ASSET_ORIGIN);
    var ok = !!(A && valid());
    ['dl', 'dl2x', 'copyHtml', 'copySig'].forEach(function (id) { $(id).disabled = !ok; });
  }

  function copyRich(html) {
    var plain = $('htmlprev').innerText;
    if (navigator.clipboard && window.ClipboardItem) {
      return navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]);
    }
    return new Promise(function (res, rej) {
      var r = document.createRange(); r.selectNodeContents($('htmlprev')); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      var ok = document.execCommand('copy'); s.removeAllRanges(); ok ? res() : rej(new Error('copy blocked'));
    });
  }

  function downloadPng(scale) {
    var c = R.renderSignature(A, fields(), scale);
    c.toBlob(function (b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b);
      a.download = slug(els.name.value) + '-' + fileBrand(brand) + '-signature' + (scale === 2 ? '-2x' : '') + '.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      say(scale === 2 ? 'PNG downloaded (1100 \u00D7 550 px).' : 'PNG downloaded (550 \u00D7 275 px).');
    }, 'image/png');
  }
  $('dl').onclick = function () { downloadPng(1); };
  $('dl2x').onclick = function () { downloadPng(2); };
  $('copyHtml').onclick = function () {
    var html = buildHtml(fields(), ASSET_ORIGIN);
    (navigator.clipboard ? navigator.clipboard.writeText(html) : Promise.reject()).then(function () { say('HTML copied.'); }, function () { say('Could not copy automatically. Select the HTML preview and copy manually.', true); });
  };
  $('copySig').onclick = function () {
    copyRich(buildHtml(fields(), ASSET_ORIGIN)).then(function () { say('Signature copied. Paste it into your Outlook signature editor.'); }, function () { say('Could not copy automatically. Try Copy HTML or download the PNG.', true); });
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

  function applyExportMode() {
    var nodes = document.querySelectorAll('[data-html-export]');
    for (var i = 0; i < nodes.length; i++) {
      if (SHOW_HTML_EXPORT) nodes[i].removeAttribute('hidden');
      else nodes[i].setAttribute('hidden', '');
    }
  }
  function selectBrand(next) {
    brand = next;
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-brand') === brand ? 'true' : 'false');
    update();
  }
  fillCountries();
  applyExportMode();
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
  update();
  R.assets().then(function (a) { A = a; update(); }, function () { say('Could not load assets. Please reload.', true); });
})();
