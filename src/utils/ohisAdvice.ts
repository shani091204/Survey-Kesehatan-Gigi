import { AISextantDetail, OhisSextants } from '../types';

export interface SextantAdvice {
  sextantId: string;
  sextantName: string;
  advice: string;
  priority: 'tinggi' | 'sedang' | 'rendah';
  plaquePercent?: number;
  debrisScore?: number;
  calculusScore?: number;
}

export function generateSextantHygieneAdvice(
  sextants: OhisSextants | { s1: AISextantDetail; s2: AISextantDetail; s3: AISextantDetail; s4: AISextantDetail; s5: AISextantDetail; s6: AISextantDetail }
): {
  topAdviceList: string[];
  sextantAdvices: SextantAdvice[];
  overallSummary: string;
} {
  if (!sextants) {
    return {
      topAdviceList: ['Sikat gigi teratur 2x sehari (pagi setelah sarapan dan malam sebelum tidur).'],
      sextantAdvices: [],
      overallSummary: 'Belum ada data sextan.'
    };
  }

  const sList = [
    { id: 's1', name: 'Sextan 1 (Kanan Atas)', pos: 'posterior kanan atas', detail: sextants.s1 },
    { id: 's2', name: 'Sextan 2 (Depan Atas)', pos: 'anterior depan atas', detail: sextants.s2 },
    { id: 's3', name: 'Sextan 3 (Kiri Atas)', pos: 'posterior kiri atas', detail: sextants.s3 },
    { id: 's4', name: 'Sextan 4 (Kiri Bawah)', pos: 'posterior kiri bawah', detail: sextants.s4 },
    { id: 's5', name: 'Sextan 5 (Depan Bawah)', pos: 'anterior depan bawah', detail: sextants.s5 },
    { id: 's6', name: 'Sextan 6 (Kanan Bawah)', pos: 'posterior kanan bawah', detail: sextants.s6 },
  ];

  const sextantAdvices: SextantAdvice[] = [];
  const topAdviceList: string[] = [];

  // Sort by highest plak / debris score
  const sorted = [...sList].sort((a, b) => {
    const dA = a.detail?.debrisScore ?? 0;
    const cA = a.detail?.calculusScore ?? 0;
    const pA = 'plaquePercent' in a.detail ? (a.detail as AISextantDetail).plaquePercent || 0 : 0;

    const dB = b.detail?.debrisScore ?? 0;
    const cB = b.detail?.calculusScore ?? 0;
    const pB = 'plaquePercent' in b.detail ? (b.detail as AISextantDetail).plaquePercent || 0 : 0;

    const scoreA = dA * 3 + cA * 2 + pA / 20;
    const scoreB = dB * 3 + cB * 2 + pB / 20;
    return scoreB - scoreA;
  });

  sorted.forEach(item => {
    const dScore = item.detail?.debrisScore ?? 0;
    const cScore = item.detail?.calculusScore ?? 0;
    const pPercent = 'plaquePercent' in item.detail ? (item.detail as AISextantDetail).plaquePercent : undefined;

    let advice = '';
    let priority: 'tinggi' | 'sedang' | 'rendah' = 'rendah';

    if (dScore >= 2 || cScore >= 2 || (pPercent !== undefined && pPercent >= 45)) {
      priority = 'tinggi';
      if (item.id === 's1') {
        advice = 'Fokus sikat gigi di area posterior kanan atas (gigi geraham 16). Sapu bulu sikat dari gusi ke mahkota gigi.';
      } else if (item.id === 's2') {
        advice = 'Tingkatkan kebersihan di area anterior depan atas (gigi seri 11). Miringkan bulu sikat 45° kearah gusi (teknik Bass/Roll).';
      } else if (item.id === 's3') {
        advice = 'Fokus sikat gigi di area posterior kiri atas (gigi geraham 26) bagian luar (bukal).';
      } else if (item.id === 's4') {
        advice = 'Fokus sikat gigi di area posterior kiri bawah (gigi geraham 36) bagian dalam (lingual).';
      } else if (item.id === 's5') {
        advice = 'Fokus sikat gigi di area anterior depan bawah (gigi seri 31) bagian dalam lingual yang sering menumpuk karang gigi.';
      } else if (item.id === 's6') {
        advice = 'Fokus sikat gigi di area posterior kanan bawah (gigi geraham 46) bagian lingual & bukal secara menyeluruh.';
      }
    } else if (dScore === 1 || cScore === 1 || (pPercent !== undefined && pPercent >= 20)) {
      priority = 'sedang';
      advice = `Pertahankan kebersihan di area ${item.pos}. Sikat perlahan memutar tanpa menekan terlalu keras.`;
    } else {
      priority = 'rendah';
      advice = `Kebersihan gigi di area ${item.pos} tergolong baik dan bersih.`;
    }

    sextantAdvices.push({
      sextantId: item.id,
      sextantName: item.name,
      advice,
      priority,
      plaquePercent: pPercent,
      debrisScore: dScore,
      calculusScore: cScore
    });
  });

  // Extract high priority advices
  const highPriority = sextantAdvices.filter(a => a.priority === 'tinggi');
  if (highPriority.length > 0) {
    highPriority.forEach(a => topAdviceList.push(a.advice));
  } else {
    const mediumPriority = sextantAdvices.filter(a => a.priority === 'sedang');
    if (mediumPriority.length > 0) {
      mediumPriority.slice(0, 2).forEach(a => topAdviceList.push(a.advice));
    } else {
      topAdviceList.push('Seluruh 6 sextan gigi tergolong bersih dari plak! Pertahankan kebiasaan sikat gigi 2 kali sehari.');
    }
  }

  // Interdental or flossing recommendation
  topAdviceList.push('Gunakan benang gigi (dental floss) pada celah antar-gigi & periksakan gigi rutin ke dokter gigi/Puskesmas tiap 6 bulan.');

  const topPosNames = highPriority.map(h => h.sextantName).join(', ');
  const overallSummary = highPriority.length > 0
    ? `Rekomendasi Utama: Terdeteksi akumulasi plak/debris tinggi pada ${topPosNames}. Utamakan sikat gigi terfokus pada area tersebut.`
    : 'Kondisi plak di seluruh sextan terpelihara dengan baik.';

  return { topAdviceList, sextantAdvices, overallSummary };
}
