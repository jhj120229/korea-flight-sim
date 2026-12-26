// 파일 받기. 연결이 잠깐 끊기거나 중간에 잘려도 몇 번 더 시도한다. how는 받은 응답을 읽는 함수
export async function get(u, how) {
  for (let k = 0; ; k++) try { const r = await fetch(u); if (!r.ok) throw Object.assign(new Error(u + ' ' + r.status), { gone: r.status === 404 }); return await how(r); }
  catch (e) { if (e.gone || k >= 5) throw e; await new Promise(f => setTimeout(f, 200 * 2 ** k)); }
}
export const json = u => get(u, r => r.json());
// 서버에 따라 압축을 미리 풀어 보내기도 하므로, 앞 두 바이트를 보고 압축된 것만 푼다
export const gz = u => get(u, async r => {
  const b = new Uint8Array(await r.arrayBuffer());
  return b[0] === 0x1f && b[1] === 0x8b ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : b;
});
