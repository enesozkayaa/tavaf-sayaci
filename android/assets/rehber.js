'use strict';
// =============================================================
// REHBER - bulunulan yere göre okunacak duayı seçer (yalnız gösterim; sayıma karışmaz)
// =============================================================
const Rehber = (() => {
  const D = typeof require === 'function' && typeof module === 'object' ? require('./dua.js') : DUA, BOY = 377;
  // Tavafta açı: 0 Hacerülesved hizası, tavaf yönünde artar. Köşeler ve kapı gerçek ölçülerden.
  const T = { istilam: [350, 14], kapi: [14, 60], rabbena: [278.6, 350] }, icinde = (f, a, b) => { const g = ((b - a) % 360 + 360) % 360; return ((f - a) % 360 + 360) % 360 < g; };
  function tavaf({ basladi, savt, faz }, once) {
    if (savt >= 7) return { k: 'makam', b: D.tavaf.makam }; if (!basladi) return { k: 'niyet', b: D.tavaf.niyet }; let k = null; if (T[once] && icinde(faz, T[once][0] - 3, T[once][1] + 3)) k = once; else for (const a in T) if (icinde(faz, T[a][0], T[a][1])) { k = a; break; }
    return k ? { k, b: D.tavaf[k] } : { k: 'savt', n: Math.min(6, savt), b: D.tavaf.savt[Math.min(6, savt)] };
  }
  // Sa'yde s: Safâ'dan uzaklık (m); ayak: kaçıncı gidiş (0'dan başlar)
  function say({ basladi, savt, s, ayak }, once) {
    if (savt >= 7) return { k: 'son', b: D.say.son }; if (!basladi) return { k: 'safa', b: D.say.safa }; const p = k => once === k ? 4 : 0; if (s < 10 + p('safa')) return { k: 'safa', b: D.say.safa }; if (s > BOY - 10 - p('merve')) return { k: 'merve', b: D.say.merve }; if (s > 79 - p('yesil') && s < 136 + p('yesil')) return { k: 'yesil', b: D.say.yesil };
    const n = Math.min(6, Math.max(0, ayak)); return { k: 'savt', n, b: D.say.savt[n] };
  }
  return { tavaf, say, BOY };
})();
if (typeof module === 'object' && module && module.exports) module.exports = Rehber;
