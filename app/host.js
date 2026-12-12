// Athar host portal: plain, operational, for people with little time and little technical experience.
// Sections, top to bottom: live Seal, encounters (updates, invitations), create an encounter, reservations,
// redeem a benefit, impact, register a place.
(() => {
  const {t, ago, L, fmtDate} = I18N, D = AtharData, H = D.host;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const KINDS = ['farm', 'craft', 'recipe', 'oral_history', 'photography', 'environment', 'tradition', 'business'];
  const HKINDS = ['farm', 'craft', 'kitchen', 'heritage', 'guide', 'community', 'business'];
  const FAC = ['water', 'shade', 'cooling', 'first_aid'];
  let sealTimer = 0, sealPlace = null;

  const say = (el, msg, bad) => {el.innerHTML = `<p class="state ${bad ? 'failed' : ''}">${esc(msg)}</p>`;};
  const keyFor = async (placeId) => (await ATHAR.kvGet('host.key.' + placeId)) || (await ATHAR.kvGet('demo.key.' + placeId));

  async function render() {
    $('#lang').textContent = t('other');
    $('#title').textContent = t('h_title'); $('#lead').textContent = t('h_lead');
    $('#mode').className = 'mode' + (D.LIVE ? ' live' : ''); $('#mode').textContent = D.LIVE ? t('live_badge') : t('demo_badge');
    const me = await H.me();
    if (!me) return renderSignIn();
    const places = await H.places(), encs = await H.encounters(), res = await H.reservations(), impact = await H.impact();
    const threads = await D.threads();
    $('#main').innerHTML = `
      <p class="mono" style="margin:6px 0 14px">${esc(me.name)} · ${t('hk_' + (me.kind || 'business'))} · <button class="linkbtn" id="out">${t('h_out')}</button> · <a href="../index.html">${t('h_back_visitor')}</a></p>
      <section class="do"><h2>${t('h_seal')}</h2><p>${t('h_seal_lead')}</p>
        ${places.length ? `<label class="field" style="margin-top:10px"><span>${t('h_which')}</span><select id="seal-place">${places.map((p) => `<option value="${p.id}">${esc(L(p, 'name'))}${p.verified ? '' : ' · ' + t('unverified').split(':')[0]}</option>`).join('')}</select></label>
          <div id="seal" style="display:grid;place-items:center;padding:10px;background:#fff;border:2px solid var(--k)"></div><p class="mono" id="seal-t" style="text-align:center;margin-top:6px"></p>` : `<p class="state">${t('h_seal_none')}</p>`}
      </section>
      <section class="do"><h2>${t('h_enc')}</h2>${encs.length ? encs.map((e) => encBlock(e, threads.find((x) => x.id === e.id))).join('') : `<p>${t('h_enc_none')}</p>`}</section>
      <section class="do"><h2>${t('h_create')}</h2><p>${t('h_create_lead')}</p>${places.length ? createForm(places) : `<p class="state">${t('h_seal_none')}</p>`}</section>
      <section class="do"><h2>${t('h_res')}</h2>${res.length ? res.map((r) => {const e = encs.find((x) => x.id === r.encounter_id);
        return `<div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #0003;padding:8px 0"><span>${esc(L(e || {}, 'title'))}<br><span class="mono">${esc(fmtDate(r.wanted_date))} · ${t('h_party', {n: r.party})} · ${esc(r.status)}</span></span>
          ${r.status === 'requested' ? `<span class="btnrow" style="flex:none"><button class="btn" data-res="confirmed" data-rid="${r.id}">${t('h_confirm')}</button><button class="btn soft" data-res="cancelled" data-rid="${r.id}">${t('h_cancel')}</button></span>` : ''}</div>`;}).join('') : `<p>${t('h_res_none')}</p>`}</section>
      <section class="do"><h2>${t('h_redeem')}</h2><p>${t('h_redeem_lead')}</p><label class="field" style="margin-top:8px"><span>${t('h_redeem_code')}</span><input id="tx" autocomplete="off" dir="ltr"></label><button class="btn" id="redeem">${t('h_redeem_btn')}</button><div id="tx-res" aria-live="polite"></div></section>
      <section class="do"><h2>${t('h_impact')}</h2><p class="mono">${t('h_impact_lead')}</p><dl class="impact">${Object.entries(impact || {}).map(([k, n]) => `<div><dt>${t('i_' + k)}</dt><dd>${n}</dd></div>`).join('')}</dl></section>
      <section class="do"><h2>${t('h_place')}</h2><p>${t('h_place_lead')}</p>
        <label class="field"><span>${t('h_place_id')}</span><input id="p-id" maxlength="40" pattern="[A-Za-z0-9_-]{4,40}" dir="ltr"></label>
        <label class="field"><span>${t('h_place_en')}</span><input id="p-en" maxlength="80"></label><label class="field"><span>${t('h_place_ar')}</span><input id="p-ar" maxlength="80" dir="rtl"></label>
        <label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="p-loc"> ${t('h_use_loc')}</label>
        <p class="mono" style="margin-top:8px">${t('h_fac')}</p><div class="facil">${FAC.map((f) => `<label style="display:flex;gap:6px;align-items:center;min-height:44px;border:2px solid var(--k);padding:0 10px"><input type="checkbox" data-fac="${f}"> ${t('f_' + f)}</label>`).join('')}</div>
        <button class="btn" id="p-save" style="margin-top:10px">${t('h_register')}</button><div id="p-res" aria-live="polite"></div></section>`;
    bind(places);
  }

  function encBlock(e, th) {
    const n = th ? th.stages.reduce((s, x) => s + x.contributions.length, 0) : 0;
    return `<div style="border-top:2px solid var(--k);padding:10px 0"><b>${esc(L(e, 'title'))}</b><p class="mono">${t('stages_of', {done: e.stages.filter((s) => s.status === 'done').length, all: e.stages.length})} · ${t('h_contribs', {n})} · ${esc(e.status)}</p>
      <details style="margin-top:6px"><summary class="linkbtn">${t('h_update')}</summary>
        <label class="field"><span>${t('h_update_en')}</span><textarea data-uen="${e.id}" maxlength="600"></textarea></label><label class="field"><span>${t('h_update_ar')}</span><textarea data-uar="${e.id}" maxlength="600" dir="rtl"></textarea></label>
        <button class="btn" data-pub="${e.id}">${t('h_publish')}</button><div data-pubres="${e.id}"></div></details>
      <details><summary class="linkbtn">${t('h_invite')}</summary>
        <label class="field"><span>${t('h_invite_text')}</span><textarea data-iten="${e.id}" maxlength="400"></textarea></label><label class="field"><span>${t('h_invite_date')}</span><input type="date" data-idate="${e.id}"></label>
        <button class="btn" data-inv="${e.id}">${t('h_send_inv')}</button><div data-invres="${e.id}"></div></details></div>`;
  }
  const stageRow = (i) => `<fieldset class="stage-row" style="border:2px solid var(--k);padding:10px;margin-top:10px"><legend class="mono">${t('h_stage', {n: i + 1})}</legend>
    <label class="field"><span>${t('h_s_title')}</span><input data-s="title_en"></label><label class="field"><span>${t('h_s_needs')}</span><input data-s="needs_en"></label>
    <label class="field"><span>${t('h_s_dep')}</span><input data-s="depends_en"></label>
    <div class="btnrow"><label class="field"><span>${t('h_s_date')}</span><input type="date" data-s="available_from"></label><label class="field"><span>${t('h_s_cap')}</span><input type="number" min="1" max="50" value="1" data-s="capacity"></label></div></fieldset>`;
  const createForm = (places) => `<form id="cf">
    <label class="field"><span>${t('h_which')}</span><select id="c-place">${places.map((p) => `<option value="${p.id}">${esc(L(p, 'name'))}</option>`).join('')}</select></label>
    <label class="field"><span>${t('h_kind_enc')}</span><select id="c-kind">${KINDS.map((k) => `<option value="${k}">${t('k_' + k)}</option>`).join('')}</select></label>
    <label class="field"><span>${t('h_t_en')}</span><input id="c-ten" required maxlength="120"></label><label class="field"><span>${t('h_t_ar')}</span><input id="c-tar" maxlength="120" dir="rtl"></label>
    <label class="field"><span>${t('h_inv_en')}</span><textarea id="c-ien" maxlength="600"></textarea></label><label class="field"><span>${t('h_inv_ar')}</span><textarea id="c-iar" maxlength="600" dir="rtl"></textarea></label>
    <label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="c-out"> ${t('h_outdoor')}</label>
    <label class="field"><span>${t('h_benefit')}</span><input id="c-ben" maxlength="120"></label><label class="field"><span>${t('h_benefit_ar')}</span><input id="c-bar" maxlength="120" dir="rtl"></label>
    <h3 style="margin-top:10px">${t('h_stages')}</h3><div id="stages">${stageRow(0)}${stageRow(1)}</div>
    <button type="button" class="btn soft" id="add-stage" style="margin-top:8px">${t('h_add_stage')}</button>
    <button class="btn wide" style="margin-top:12px">${t('h_save_enc')}</button><div id="cf-res" aria-live="polite"></div></form>`;

  function bind(places) {
    $('#out').onclick = async () => {if (D.LIVE) await D.sb.auth.signOut(); else H.signIn(null); render();};
    if (places.length) {sealPlace = $('#seal-place').value; $('#seal-place').onchange = (e) => {sealPlace = e.target.value; drawSeal();}; drawSeal();}
    $$('[data-pub]').forEach((b) => (b.onclick = async () => {const id = b.dataset.pub, en = $(`[data-uen="${id}"]`).value.trim(); if (!en) return $(`[data-uen="${id}"]`).focus();
      try {await H.publishUpdate(id, en, $(`[data-uar="${id}"]`).value.trim() || null); render();} catch (e) {say($(`[data-pubres="${id}"]`), e.message, true);}}));
    $$('[data-inv]').forEach((b) => (b.onclick = async () => {const id = b.dataset.inv, txt = $(`[data-iten="${id}"]`).value.trim(); if (!txt) return $(`[data-iten="${id}"]`).focus();
      try {const n = await H.invite(id, txt, null, $(`[data-idate="${id}"]`).value || null); say($(`[data-invres="${id}"]`), t(n === 1 ? 'h_invited_1' : 'h_invited', {n}));} catch (e) {say($(`[data-invres="${id}"]`), e.message, true);}}));
    $$('[data-res]').forEach((b) => (b.onclick = async () => {await H.setReservation(b.dataset.rid, b.dataset.res); render();}));
    $('#redeem').onclick = async () => {const tx = $('#tx').value.trim(); if (!tx) return $('#tx').focus(); try {await H.redeem(tx); say($('#tx-res'), t('h_redeemed')); setTimeout(render, 1500);} catch (e) {say($('#tx-res'), e.message, true);}};
    const add = $('#add-stage'); if (add) add.onclick = () => $('#stages').insertAdjacentHTML('beforeend', stageRow($$('.stage-row').length));
    const cf = $('#cf'); if (cf) cf.onsubmit = async (ev) => {
      ev.preventDefault();
      const stages = $$('.stage-row').map((r) => Object.fromEntries($$('[data-s]', r).map((i) => [i.dataset.s, i.type === 'number' ? +i.value || 1 : i.value.trim() || null]))).filter((s) => s.title_en);
      if (!stages.length) return $('[data-s="title_en"]').focus();
      try {
        await H.createEncounter({place_id: $('#c-place').value, kind: $('#c-kind').value, title_en: $('#c-ten').value.trim(), title_ar: $('#c-tar').value.trim() || null,
          invitation_en: $('#c-ien').value.trim() || null, invitation_ar: $('#c-iar').value.trim() || null, outdoor: $('#c-out').checked,
          benefit_en: $('#c-ben').value.trim() || null, benefit_ar: $('#c-bar').value.trim() || null}, stages);
        say($('#cf-res'), t('h_created')); setTimeout(render, 1200);
      } catch (e) {say($('#cf-res'), e.message, true);}
    };
    $('#p-save').onclick = async () => {
      const id = $('#p-id').value.trim(), en = $('#p-en').value.trim();
      if (!/^[A-Za-z0-9_-]{4,40}$/.test(id)) return $('#p-id').focus(); if (!en) return $('#p-en').focus();
      try {
        const kp = await ATHAR.newKeyPair(); await ATHAR.kvSet('host.key.' + id, kp.privateKey);
        let lat = null, lon = null; if ($('#p-loc').checked) {const me = await ATHAR.myLocation(10000); if (me) {lat = +me.lat.toFixed(4); lon = +me.lon.toFixed(4);}}
        await H.registerPlace({id, name_en: en, name_ar: $('#p-ar').value.trim() || null, public_key: kp.pub, lat, lon,
          facilities: $$('[data-fac]').filter((c) => c.checked).map((c) => ({kind: c.dataset.fac, status: 'self_reported'}))});
        render();
      } catch (e) {say($('#p-res'), e.message, true);}
    };
  }

  async function drawSeal() {
    clearInterval(sealTimer);
    const key = await keyFor(sealPlace), box = $('#seal');
    if (!box) return;
    if (!key) {box.innerHTML = `<p class="state">${t('h_seal_nokey')}</p>`; return;}
    let last = -1;
    const tick = async () => {
      const w = ATHAR.windowNow(), left = Math.ceil((ATHAR.WINDOW_MS - (Date.now() % ATHAR.WINDOW_MS)) / 1000);
      if (!$('#seal')) return clearInterval(sealTimer);
      $('#seal-t').textContent = t('h_new_code', {s: left});
      if (w !== last) {last = w; const code = await ATHAR.makeSeal({id: sealPlace, lat: null, lon: null}, key); $('#seal').innerHTML = ATHAR.qrSvg(code, Math.min(320, innerWidth - 80)); $('#seal').dataset.code = code;}
    };
    tick(); sealTimer = setInterval(tick, 500);
  }

  function renderSignIn() {
    if (D.LIVE) {
      $('#main').innerHTML = `<section class="do"><h2>${t('h_signin')}</h2><label class="field"><span>${t('h_email')}</span><input id="em" type="email" autocomplete="email" dir="ltr"></label><button class="btn" id="send">${t('h_send_code')}</button>
        <div id="otp" hidden><label class="field" style="margin-top:10px"><span>${t('h_code')}</span><input id="code" inputmode="numeric" maxlength="6" dir="ltr"></label><button class="btn" id="verify">${t('h_verify')}</button></div><div id="si-res"></div></section>`;
      $('#send').onclick = async () => {try {await H.sendCode($('#em').value.trim()); $('#otp').hidden = false; $('#code').focus();} catch (e) {say($('#si-res'), e.message, true);}};
      $('#verify').onclick = async () => {try {await H.verifyCode($('#em').value.trim(), $('#code').value.trim()); if (!(await H.me())) return renderNew(); render();} catch (e) {say($('#si-res'), e.message, true);}};
      return;
    }
    const hosts = Object.entries(D.db.hosts);
    $('#main').innerHTML = `<section class="do"><h2>${t('h_signin')}</h2><p>${t('h_demo_pick')}</p><div class="btnrow" style="margin-top:10px">${hosts.map(([id, h]) => `<button class="btn soft" data-host="${id}">${esc(h.name)} · ${t('hk_' + h.kind)}</button>`).join('')}</div></section>${newHostForm()}`;
    $$('[data-host]').forEach((b) => (b.onclick = () => {H.signIn(b.dataset.host); render();}));
    bindNew();
  }
  const newHostForm = () => `<section class="do"><h2>${t('h_new_host')}</h2><label class="field"><span>${t('h_name')}</span><input id="hn" maxlength="60"></label>
    <label class="field"><span>${t('h_kind')}</span><select id="hk">${HKINDS.map((k) => `<option value="${k}">${t('hk_' + k)}</option>`).join('')}</select></label><button class="btn" id="hstart">${t('h_start')}</button><div id="hs-res"></div></section>`;
  function renderNew() {$('#main').innerHTML = newHostForm(); bindNew();}
  function bindNew() {$('#hstart').onclick = async () => {const n = $('#hn').value.trim(); if (n.length < 2) return $('#hn').focus(); try {await H.become(n, $('#hk').value); render();} catch (e) {say($('#hs-res'), e.message, true);}};}

  (async () => {
    await D.ready();
    if (D.LIVE && D.user) await H.load();
    $('#lang').onclick = () => {I18N.set(I18N.lang === 'ar' ? 'en' : 'ar'); render();};
    // redraw for changes made elsewhere (other tabs, other phones); our own actions redraw themselves
    D.onChange((src) => {if (src !== 'local' && (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render();});
    render();
  })();
})();
