// 도색 나누기: 받은 도색 보관, 서버에서 목록 보기·받기·올리기·내리기·신고
import { customLivery, loadPack, dropPack, packOn } from './liveries.js?v=a6f270d3';
import { cleanLiv, text, MAX_LIV } from './livclean.js?v=a6f270d3';
import { API } from './net.js?v=a6f270d3';
const $ = i => document.getElementById(i), KEY = 'kfsliv', MAX = 60, UP = false; // UP: 올리기를 잠시 막았다. 다시 열 때는 서버(relay-cloud/src/gallery.js)의 UP도 함께 true로
// S.list: [{ id: 'g…'(서버) | 'm…'(이 기기), name, by, c, key(내가 올린 것) }]
let S = []; try { S = (JSON.parse(localStorage.getItem(KEY)) || []).filter(q => /^[gm][0-9a-z]{1,12}$/.test(q?.id)).map(q => ({ id: q.id, name: text(q.name, 20) || '도색', by: text(q.by, 12), c: cleanLiv(q.c), key: q.key })); } catch { S = []; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } };
export const saved = () => S, find = id => S.find(q => q.id === id), asLiv = q => customLivery(q.c, q.id, q.name, q.by ? q.by + ' 제작' : '내가 만든 도색');
export function put(q) { if (find(q.id)) return true; if (S.length >= MAX) return false; S.push(q); if (keep()) return true; S.pop(); return false; }
export function drop(id) { S = S.filter(q => q.id !== id); keep(); }
async function api(path, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(API + '/liv' + path, body ? { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' }, signal: c.signal } : { signal: c.signal }); const d = await r.json().catch(() => ({})); if (r.ok) return d; throw { off: '도색 올리기는 잠시 막아 두었습니다', none: '이미 내려간 도색입니다', day: '하루에 10개까지 올릴 수 있습니다. 내일 다시 해 주세요', full: '오늘은 더 올릴 수 없습니다. 내일 다시 해 주세요', bad: '이름과 만든 사람을 확인해 주세요', key: '올린 기기에서만 내릴 수 있습니다' }[d.why] || (r.status === 413 ? '그림이 너무 큽니다. 획을 줄여 주세요' : '서버가 응답하지 않습니다. 잠시 뒤 다시 해 주세요'); }
  catch (e) { throw typeof e === 'string' ? e : '서버에 연결하지 못했습니다. 인터넷을 확인하고 다시 해 주세요'; } finally { clearTimeout(t); }
}
export async function get(id) { const d = await api('/' + id); return { id: 'g' + id, name: text(d.name, 20) || '도색', by: text(d.by, 12), c: cleanLiv(d.c) }; }
export const report = id => api(`/${id}/rep`, {}), remove = q => api(`/${q.id.slice(1)}/del`, { key: q.key });
const PEER = new Map(); export function peerLiv(id) { const s = find(id); if (s) return Promise.resolve(asLiv(s)); if (PEER.size > 60) PEER.clear(); if (!PEER.has(id)) PEER.set(id, get(id.slice(1)).then(asLiv, () => null)); return PEER.get(id); } // 함께 비행하는 사람의 도색

const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; }, btn = (s, f, c) => { const b = el('button', c, s); b.type = 'button'; b.onclick = f; return b; };
export class Gallery {
  constructor(h) { // h: { draft(), pick(id), pack(on), changed() }
    this.h = h; this.next = null; this.rows = []; $('gl-no').onclick = () => this.close(); $('gl-more').onclick = () => this.load();
    $('gl-form').onsubmit = e => { e.preventDefault(); this.upload(); }; $('gl-pack').onclick = () => this.pack(); $('gl-net').hidden = !API; $('c-up').hidden = !API || !UP;
  }
  get open_() { return !$('gal').hidden; } close() { $('gal').hidden = true; }
  open(up) { up &&= UP; $('gal').hidden = false; $('gl-up').hidden = !up; $('gl-say').textContent = ''; if (up) { $('gl-name').value ||= this.h.draft().title; $('gl-ok').checked = false; } this.packUI(); this.rows = []; this.next = null; $('gl-list').replaceChildren(); if (API) this.load(); if (up) $('gl-name').focus(); }
  say(s) { $('gl-say').textContent = s; }
  packUI() { $('gl-pack').textContent = packOn() ? '묶음 지우기' : '한 번에 받기'; $('gl-pack').classList.toggle('pri', !packOn()); }
  async pack() { const b = $('gl-pack'), on = !packOn(); b.disabled = true; try { if (on) await loadPack(); else dropPack(); this.h.pack(on); this.say(on ? 'korea 묶음을 받았습니다. 기체 화면의 도색에서 고르세요' : 'korea 묶음을 지웠습니다'); } catch { this.say('묶음을 받지 못했습니다. 인터넷을 확인하고 다시 해 주세요'); } b.disabled = false; this.packUI(); }
  async load() {
    const m = $('gl-more'); m.hidden = true; $('gl-st').textContent = '불러오는 중'; const tag = this.tag = {};
    try { const d = await api('/list' + (this.next ? '/' + this.next : '')); if (tag !== this.tag) return; this.next = d.next; for (const q of Array.isArray(d.list) ? d.list : []) if (/^[0-9a-z]{10}$/.test(q?.id)) { this.rows.push(q); $('gl-list').append(this.row(q)); } $('gl-st').textContent = this.rows.length ? '' : UP ? '아직 올라온 도색이 없습니다. 첫 도색을 올려 보세요' : '아직 올라온 도색이 없습니다'; m.hidden = !this.next; }
    catch (e) { if (tag !== this.tag) return; $('gl-st').textContent = e; m.hidden = false; }
  }
  row(q) {
    const r = el('div', 'gr'), sw = el('i'), hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff', c = (q.sw || []).map(hex), id = 'g' + q.id; sw.style.background = `linear-gradient(110deg,${c[0]} 45%,${c[1]} 45% 82%,${c[2]} 82%)`;
    const t = el('span', '', text(q.name, 20)); t.append(el('small', '', text(q.by, 12) + ' 제작')); r.append(sw, t); const have = find(id);
    if (have?.key) r.append(btn('내리기', e => this.act(e.target, async () => { await remove(have); drop(id); this.h.changed(id); r.remove(); this.say('서버에서 내렸습니다'); }, '정말 내리기')));
    else r.append(btn('신고', e => this.act(e.target, async () => { await report(q.id); this.say('신고했습니다. 여러 사람이 신고하면 목록에서 내려갑니다'); e.target.remove(); }, '정말 신고')));
    r.append(btn(have ? '입히기' : '받기', e => this.act(e.target, async () => { if (!find(id) && !put(await get(q.id))) throw '받은 도색이 너무 많습니다. 안 쓰는 도색을 지운 뒤 받아 주세요'; this.h.pick(id); e.target.textContent = '입히기'; this.say(`${text(q.name, 20)} 도색을 입혔습니다`); }), 'pri')); return r;
  }
  async act(b, f, sure) { if (sure && b.textContent !== sure) { b.textContent = sure; return; } b.disabled = true; try { await f(); } catch (e) { this.say(typeof e === 'string' ? e : '처리하지 못했습니다'); } b.disabled = false; }
  async upload() {
    if (!UP) return;
    const name = text($('gl-name').value, 20), by = text($('gl-by').value, 12), c = cleanLiv(this.h.draft()); if (!name || !by) return this.say('도색 이름과 만든 사람을 적어 주세요'); if (!$('gl-ok').checked) return this.say('올리기 전에 약속을 확인해 주세요'); if (JSON.stringify(c).length > MAX_LIV) return this.say('그림이 너무 큽니다. 획을 줄여 주세요'); if (S.length >= MAX) return this.say('보관한 도색이 너무 많습니다. 안 쓰는 도색을 지운 뒤 올려 주세요');
    const b = $('gl-send'); b.disabled = true; try { const d = await api('', { name, by, c }); put({ id: 'g' + d.id, name, by, c, key: d.key }); this.h.pick('g' + d.id); $('gl-up').hidden = true; this.rows = []; this.next = null; $('gl-list').replaceChildren(); await this.load(); this.say('올렸습니다. 이제 다른 사람이 받을 수 있습니다'); } catch (e) { this.say(e); } b.disabled = false;
  }
}
