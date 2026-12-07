(function () {
  var R = window.SigRender, A = null;
  var $ = function (id) { return document.getElementById(id); };
  var els = { name: $('name'), title: $('title'), email: $('email'), phone: $('phone') };
  var status = $('status'), timer;
  var ASSET_ORIGIN = location.origin; // absolute URLs are required by email clients

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fields() { return { name: els.name.value, title: els.title.value, email: els.email.value, phone: els.phone.value }; }
  function valid() { var f = fields(); return R.clean(f.name) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(R.clean(f.email)); }
  function say(msg, err) { status.textContent = msg; status.className = err ? 'err' : ''; clearTimeout(timer); if (msg) timer = setTimeout(function () { status.textContent = ''; }, 6000); }

  var FONT_SANS = "'Urbanist','Segoe UI',Calibri,Arial,Helvetica,sans-serif";
  var FONT_NAME = "'Josefin Sans','Century Gothic','Segoe UI',Arial,sans-serif";

  function buildHtml(f, origin) {
    var name = R.clean(f.name) || 'First Last', title = R.clean(f.title), email = R.clean(f.email) || 'first.last@synthesyshealth.com', phone = R.clean(f.phone);
    var u = function (p) { return origin + '/assets/' + p; };
    function row(icon, alt, inner) {
      return '<tr><td width="16" valign="middle" style="padding:0 12px 0 0;width:16px;height:24px;"><img src="' + u(icon) + '" width="16" height="16" alt="' + alt + '" style="display:block;border:0;width:16px;height:16px;"></td>' +
        '<td valign="middle" style="padding:0;height:24px;font-family:' + FONT_SANS + ';font-size:14px;line-height:20px;color:#1A1A1A;">' + inner + '</td></tr>';
    }
    var linkStyle = 'color:#1A1A1A;text-decoration:none;';
    var rows = '';
    if (phone) rows += row('icon-phone.png', 'Phone', '<a href="tel:' + esc(phone.replace(/[^\d+]/g, '')) + '" style="' + linkStyle + '">' + esc(phone) + '</a>');
    rows += row('icon-mail.png', 'Email', '<a href="mailto:' + esc(email) + '" style="' + linkStyle + '">' + esc(email) + '</a>');
    rows += row('icon-globe.png', 'Website', '<a href="https://synthesyshealth.com" style="' + linkStyle + '">synthesyshealth.com</a>');
    return '<table cellpadding="0" cellspacing="0" border="0" width="550" style="width:550px;border-collapse:collapse;background-color:#FFFFFF;">\n' +
      '<tr><td style="padding:0;">\n' +
      '<table cellpadding="0" cellspacing="0" border="0" width="550" style="width:550px;border-collapse:collapse;"><tr>\n' +
      '<td width="188" valign="middle" align="center" style="width:188px;padding:12px 0 12px 0;"><a href="https://synthesyshealth.com"><img src="' + u('signature-logo.png') + '" width="158" height="116" alt="Synthesys Brain Health" style="display:block;border:0;width:158px;height:116px;margin:0 auto;"></a></td>\n' +
      '<td width="2" style="width:2px;font-size:0;line-height:0;border-left:2px solid #7EC2F3;">&nbsp;</td>\n' +
      '<td valign="middle" style="padding:6px 0 6px 20px;">\n' +
      '<div style="font-family:' + FONT_NAME + ';font-size:23px;line-height:26px;letter-spacing:1px;text-transform:uppercase;color:#2464DF;">' + esc(name) + '</div>\n' +
      (title ? '<div style="font-family:' + FONT_SANS + ';font-size:12px;line-height:16px;letter-spacing:2px;font-weight:bold;text-transform:uppercase;color:#242424;padding:8px 0 14px 0;">' + esc(title) + '</div>\n' : '<div style="height:12px;line-height:12px;font-size:0;">&nbsp;</div>\n') +
      '<table cellpadding="0" cellspacing="0" border="0">' + rows + '</table>\n' +
      '</td></tr></table>\n' +
      '</td></tr>\n' +
      '<tr><td style="padding:0;line-height:0;font-size:0;"><a href="https://synthesyshealth.com"><img src="' + u('signature-banner.png') + '" width="550" height="88" alt="Synthesys \u2013 Scalable EEG Solutions Built Around You. Hardware, Software, Monitoring, Education, Support. Services provided by Neurovative &amp; ANS | Equipment manufactured by Lifelines Neuro" style="display:block;border:0;width:550px;height:88px;"></a></td></tr>\n' +
      '</table>';
  }

  function slug(s) { return R.clean(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'signature'; }

  function update() {
    var f = fields();
    var show = { name: R.clean(f.name) || 'First Last', title: f.title, email: R.clean(f.email) || 'first.last@synthesyshealth.com', phone: R.clean(f.phone) };
    if (A) R.renderSignature(A, show, 2, $('cv'));
    $('htmlprev').innerHTML = buildHtml(f, ASSET_ORIGIN);
    var ok = !!(A && valid());
    ['dl', 'copyHtml', 'copySig'].forEach(function (id) { $(id).disabled = !ok; });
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

  $('dl').onclick = function () {
    var c = R.renderSignature(A, fields(), 2);
    c.toBlob(function (b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'synthesys-signature-' + slug(els.name.value) + '.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      say('PNG downloaded (1100 \u00D7 550 px; insert at ~550 px wide).');
    }, 'image/png');
  };
  $('copyHtml').onclick = function () {
    var html = buildHtml(fields(), ASSET_ORIGIN);
    (navigator.clipboard ? navigator.clipboard.writeText(html) : Promise.reject()).then(function () { say('HTML copied.'); }, function () { say('Could not copy automatically. Select the HTML preview and copy manually.', true); });
  };
  $('copySig').onclick = function () {
    copyRich(buildHtml(fields(), ASSET_ORIGIN)).then(function () { say('Signature copied. Paste it into your Outlook signature editor.'); }, function () { say('Could not copy automatically. Try Copy HTML or download the PNG.', true); });
  };

  Object.keys(els).forEach(function (k) { els[k].addEventListener('input', update); });
  update();
  R.assets().then(function (a) { A = a; update(); }, function () { say('Could not load assets. Please reload.', true); });
})();
