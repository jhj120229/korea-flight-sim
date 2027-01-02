// 단축키 안내. ?(또는 F1)로 열고 닫는다. 열어 둔 채 키를 누르면 그 줄에 불이 들어오고, 실제로는 작동하지 않는다
// 키를 바꾸면 main.js 의 keydown 과 여기를 함께 고친다. [[보이는 글자, 키 코드] …, 설명, 덧붙임]
const K = c => [c, 'Key' + c], G = [
  ['조종', [
    [[['↓', 'ArrowDown'], ['↑', 'ArrowUp']], '기수 올리기, 내리기', '↓가 조종간 당기기'], [[['←', 'ArrowLeft'], ['→', 'ArrowRight']], '좌우로 기울이기'], [[K('Q'), K('E')], '러더 왼쪽, 오른쪽', '지상에서는 방향 전환'], [[K('W'), K('S')], '추력 올리기, 내리기'], [[K('Z')], '자동조종 켜기, 끄기', '200피트 위에서'], [[K('A')], '미사일 발사', '전투기만'], [[1, 2, 3, 4].map(n => [String(n), 'Digit' + n]), '엔진 끄기, 켜기', '왼쪽 엔진이 1번']]],
  ['이륙과 착륙', [
    [[K('F'), K('V')], '플랩 내리기, 올리기'], [[K('G')], '착륙 기어'], [[K('X')], '스포일러', '누를 때마다 대기, 펼침, 접음'], [[K('B'), ['Space', 'Space']], '브레이크', '누르고 있는 동안'], [[K('P')], '주차 브레이크'], [[K('R')], '역추력', '착지한 뒤에'], [[K('Y')], '착륙등']]],
  ['화면', [
    [[K('C')], '다음 시점'], [[['0', 'Digit0']], '시점 처음대로'], [[K('M')], '지도'], [[K('H')], '계기 표시 바꾸기'], [[K('N')], '가이드'], [[K('T')], '시간 배속', '함께 비행에서는 1배속만'], [[['Enter', 'Enter']], '채팅', '함께 비행에서'], [[['Esc', 'Escape']], '일시정지'], [[['?', 'Slash']], '이 안내']]],
  ['자유 시점', [
    [[K('I'), K('K')], '앞, 뒤로 이동'], [[K('J'), K('L')], '왼쪽, 오른쪽으로 이동'], [[K('O'), K('U')], '위, 아래로 이동'], [[['Shift', 'ShiftLeft']], '빠르게 이동', '왼쪽 Shift를 함께 누르기']]],
], MOUSE = ['마우스', [['끌기', '둘러보기'], ['휠', '확대, 축소'], ['오른쪽 버튼으로 끌기', '시점 옮기기'], ['두 번 누르기', '시점 처음대로']]], TOUCH = ['손가락', [['한 손가락으로 끌기', '둘러보기'], ['두 손가락 벌리기, 오므리기', '확대, 축소'], ['두 손가락으로 끌기', '시점 옮기기'], ['두 번 두드리기', '시점 처음대로']]];
export class Keys {
  constructor(o) { // o: { touch, ok(): 열어도 되는 때, change(열림) }
    this.o = o; this.e = document.getElementById('keys'); const row = (l, d, n) => `<li>${l}<span>${d}${n ? `<small>${n}</small>` : ''}</span></li>`;
    const g = G.map(([t, L]) => `<section><h3>${t}</h3><ul>${L.map(([k, d, n]) => row(`<i>${k.map(([s, c]) => `<kbd data-k="${c}">${s}</kbd>`).join('')}</i>`, d, n)).join('')}</ul></section>`), [t, L] = o.touch ? TOUCH : MOUSE, p = `<section class="pt"><h3>${t}</h3><ul>${L.map(([a, d]) => `<li><b>${a}</b><span>${d}</span></li>`).join('')}</ul></section>`;
    this.e.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="keys-t"><header><h2 id="keys-t">단축키</h2><p>${o.touch ? '키보드를 연결했을 때 쓸 수 있습니다' : '키를 눌러 보면 해당하는 줄이 켜집니다'}</p><button type="button" id="keys-x">닫기</button></header><div id="keys-g">${o.touch ? p + g.join('') : g.join('') + p}</div></div>`;
    document.getElementById('keys-x').onclick = () => this.show(false); this.e.onclick = e => { if (e.target === this.e) this.show(false); };
    addEventListener('keydown', e => {
      const q = e.code === 'Slash' || e.code === 'F1'; if (this.e.hidden) { if (!q || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input[type=text]') || !o.ok()) return; e.preventDefault(); e.stopImmediatePropagation(); return this.show(true); }
      if (e.metaKey || e.ctrlKey) return; e.stopImmediatePropagation(); if (q || e.code === 'Escape') { e.preventDefault(); if (!e.repeat) this.show(false); return; } const b = this.e.querySelector(`[data-k="${e.code}"]`); if (e.code === 'Tab') { e.preventDefault(); return document.getElementById('keys-x').focus(); } if (b && !(e.code === 'Enter' || e.code === 'Space') || b && e.target.id !== 'keys-x') { e.preventDefault(); b.closest('li').classList.add('on'); b.classList.add('on'); if (!e.repeat) b.closest('li').scrollIntoView({ block: 'nearest' }); }
    }, true);
    addEventListener('keyup', e => this.off(e.code)); addEventListener('blur', () => this.off());
  }
  off(c) { for (const b of this.e.querySelectorAll('kbd.on')) if (!c || b.dataset.k === c) { b.classList.remove('on'); const l = b.closest('li'); if (!l.querySelector('kbd.on')) l.classList.remove('on'); } }
  show(v) { if (v === !this.e.hidden) return; this.off(); if (v) this.back = document.activeElement; this.e.hidden = !v; this.o.change(v); if (v) { this.e.firstChild.scrollTop = 0; this.e.firstChild.tabIndex = -1; this.e.firstChild.focus({ preventScroll: true }); } else this.back?.focus?.({ preventScroll: true }); }
}
