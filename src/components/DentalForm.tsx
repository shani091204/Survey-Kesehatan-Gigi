import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, Smile, ShieldAlert, HeartPulse, Activity, UserPlus, Sparkles, Mic, MicOff, Volume2, VolumeX, Check, ChevronDown, ChevronUp, AlertCircle, UploadCloud, RotateCcw, Camera, X } from 'lucide-react';
import { RespondentData, DeciduousTeethState, PermanentTeethState, SoftTissueExam, SoftTissueLocation, LesiDetail } from '../types';
import Odontogram from './Odontogram';
import AIPlaqueScanner, { fastCompressImage } from './AIPlaqueScanner';
import { calculateAutomaticFields, showExportToast } from '../lib/surveyEngine';

const initialSoftTissueLocation = (): SoftTissueLocation => ({
  status: 'Normal',
  detail: {
    lokasiLesi: '',
    ukuran: '',
    warna: '',
    bentuk: '',
    permukaan: '',
    batasLesi: '',
    konsistensi: '',
    nyeri: 'Tidak',
    lamaKeluhan: '',
    fotoLesi: '',
    catatan: ''
  }
});

const initialSoftTissueExam = (): SoftTissueExam => ({
  mukosaBukalKanan: initialSoftTissueLocation(),
  mukosaBukalKiri: initialSoftTissueLocation(),
  mukosaLabialAtas: initialSoftTissueLocation(),
  mukosaLabialBawah: initialSoftTissueLocation(),
  mukosaAlveolar: initialSoftTissueLocation(),
  palatumKeras: initialSoftTissueLocation(),
  palatumLunak: initialSoftTissueLocation(),
  dasarMulut: initialSoftTissueLocation(),
  lidahDorsum: initialSoftTissueLocation(),
  lidahVentral: initialSoftTissueLocation(),
  lidahLateralKanan: initialSoftTissueLocation(),
  lidahLateralKiri: initialSoftTissueLocation(),
  gingiva: initialSoftTissueLocation(),
  frenulum: initialSoftTissueLocation(),
  orofaring: initialSoftTissueLocation()
});

const SOFT_TISSUE_LOCATIONS = [
  { key: 'mukosaBukalKanan', label: 'Mukosa Bukal Kanan' },
  { key: 'mukosaBukalKiri', label: 'Mukosa Bukal Kiri' },
  { key: 'mukosaLabialAtas', label: 'Mukosa Labial Atas' },
  { key: 'mukosaLabialBawah', label: 'Mukosa Labial Bawah' },
  { key: 'mukosaAlveolar', label: 'Mukosa Alveolar' },
  { key: 'palatumKeras', label: 'Palatum Keras' },
  { key: 'palatumLunak', label: 'Palatum Lunak' },
  { key: 'dasarMulut', label: 'Dasar Mulut' },
  { key: 'lidahDorsum', label: 'Lidah Dorsum' },
  { key: 'lidahVentral', label: 'Lidah Ventral' },
  { key: 'lidahLateralKanan', label: 'Lidah Lateral Kanan' },
  { key: 'lidahLateralKiri', label: 'Lidah Lateral Kiri' },
  { key: 'gingiva', label: 'Gingiva' },
  { key: 'frenulum', label: 'Frenulum' },
  { key: 'orofaring', label: 'Orofaring' },
] as const;

interface DentalFormProps {
  onSaveRespondent: (data: Omit<RespondentData, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>;
  nextRespondentNumber: number;
}

const initialGSState: DeciduousTeethState = {
  sehat: 0,
  karies: 0,
  dicabutKaries: 0,
  tumpatanKaries: 0,
  tumpatanTanpaKaries: 0,
  dicabutSebabLain: 0,
  fissureSealant: 0,
  protesaCekat: 0,
  tidakTumbuh: 0,
  lainLain: 0
};

const initialGTState: PermanentTeethState = {
  sehat: 28, // Default normal adult teeth
  karies: 0,
  dicabutKaries: 0,
  tumpatanKaries: 0,
  tumpatanTanpaKaries: 0,
  dicabutSebabLain: 0,
  fissureSealant: 0,
  protesaCekat: 0,
  tidakTumbuh: 0,
  lainLain: 0
};

// Helper to generate typical teeth status mapping by age standard
const generateTeethForAge = (age: number) => {
  const status: Record<string, string> = {};
  const upperRightPerm = ['18', '17', '16', '15', '14', '13', '12', '11'];
  const upperLeftPerm = ['21', '22', '23', '24', '25', '26', '27', '28'];
  const lowerRightPerm = ['48', '47', '46', '45', '44', '43', '42', '41'];
  const lowerLeftPerm = ['31', '32', '33', '34', '35', '36', '37', '38'];
  const permanentTeeth = [...upperRightPerm, ...upperLeftPerm, ...lowerRightPerm, ...lowerLeftPerm];

  const upperRightDecid = ['55', '54', '53', '52', '51'];
  const upperLeftDecid = ['61', '62', '63', '64', '65'];
  const lowerRightDecid = ['85', '84', '83', '82', '81'];
  const lowerLeftDecid = ['71', '72', '73', '74', '75'];
  const deciduousTeeth = [...upperRightDecid, ...upperLeftDecid, ...lowerRightDecid, ...lowerLeftDecid];

  if (age <= 5) {
    permanentTeeth.forEach(num => { status[num] = '8'; });
    deciduousTeeth.forEach(num => { status[num] = 'A'; });
  } else if (age > 5 && age <= 10) {
    const eruptedPerm = ['11', '12', '16', '21', '22', '26', '31', '32', '36', '41', '42', '46'];
    permanentTeeth.forEach(num => {
      status[num] = eruptedPerm.includes(num) ? '0' : '8';
    });
    deciduousTeeth.forEach(num => { status[num] = 'A'; });
  } else if (age > 10 && age <= 15) {
    deciduousTeeth.forEach(num => { status[num] = 'I'; });
    permanentTeeth.forEach(num => {
      status[num] = ['18', '28', '38', '48'].includes(num) ? '8' : '0';
    });
  } else {
    deciduousTeeth.forEach(num => { status[num] = 'I'; });
    permanentTeeth.forEach(num => { status[num] = '0'; });
  }
  return status;
};

export default function DentalForm({ onSaveRespondent, nextRespondentNumber }: DentalFormProps) {
  // New clinical examination states
  const [debrisIndex, setDebrisIndex] = useState<number>(0);
  const [calculusIndex, setCalculusIndex] = useState<number>(0);
  const [showAIScannerModal, setShowAIScannerModal] = useState<boolean>(false);
  const [cpiScore, setCpiScore] = useState<number>(0);
  const [gingivitis, setGingivitis] = useState<boolean>(false);
  const [fluorosis, setFluorosis] = useState<boolean>(false);
  const [maloklusi, setMaloklusi] = useState<boolean>(false);
  const [stomatitis, setStomatitis] = useState<boolean>(false);
  
  // Soft Tissue Examination and Extended Clinical States
  const [softTissueExam, setSoftTissueExam] = useState<SoftTissueExam>(() => initialSoftTissueExam());
  const [bibir, setBibir] = useState<string>('Normal');
  const [kelenjarSaliva, setKelenjarSaliva] = useState<string>('Normal');
  const [tmj, setTmj] = useState<string>('Normal');
  const [kelenjarLimfe, setKelenjarLimfe] = useState<string>('Normal');
  const [kalkulusStatus, setKalkulusStatus] = useState<string>('Normal');
  const [plakStatus, setPlakStatus] = useState<string>('Normal');
  const [periodontitisStatus, setPeriodontitisStatus] = useState<string>('Normal');
  const [mobilitasGigi, setMobilitasGigi] = useState<string>('Normal');
  const [poketPeriodontal, setPoketPeriodontal] = useState<string>('Normal');
  const [furkasiStatus, setFurkasiStatus] = useState<string>('Normal');
  const [abrasiStatus, setAbrasiStatus] = useState<string>('Normal');
  const [atrisiStatus, setAtrisiStatus] = useState<string>('Normal');
  const [erosiStatus, setErosiStatus] = useState<string>('Normal');
  const [hipoplasiaEmail, setHipoplasiaEmail] = useState<string>('Normal');
  const [gigiImpaksi, setGigiImpaksi] = useState<string>('Normal');
  const [gigiHilang, setGigiHilang] = useState<string>('Normal');
  const [gigiSupernumerary, setGigiSupernumerary] = useState<string>('Normal');
  const [kelainanPerkembanganGigi, setKelainanPerkembanganGigi] = useState<string>('Normal');
  const [keluhanUtama, setKeluhanUtama] = useState<string>('');
  const [diagnosis, setDiagnosis] = useState<string>('');
  const [rencanaPerawatan, setRencanaPerawatan] = useState<string>('');
  const [catatanPemeriksaan, setCatatanPemeriksaan] = useState<string>('');
  const [sekolah, setSekolah] = useState<string>('SD Negeri 01');
  const [wilayah, setWilayah] = useState<string>('Wilayah Kerja Margahayu');

  const handleImageUpload = async (key: keyof SoftTissueExam, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Fast Hardware-Accelerated Compression (<30ms)
    const compressedBase64 = await fastCompressImage(file, 800, 0.75);

    setSoftTissueExam(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        detail: {
          ...prev[key].detail!,
          fotoLesi: compressedBase64
        }
      }
    }));
  };

  // Identitas
  const [nama, setNama] = useState('');
  const [umur, setUmur] = useState<number>(8);
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [pendidikan, setPendidikan] = useState<RespondentData['pendidikan']>('SD');
  const [pekerjaan, setPekerjaan] = useState<RespondentData['pekerjaan']>('PELAJAR/MAHASISWA');
  
  // New patient identity fields
  const [beratBadan, setBeratBadan] = useState<number | ''>('');
  const [tinggiBadan, setTinggiBadan] = useState<number | ''>('');
  const [nomorHp, setNomorHp] = useState('');
  const [agama, setAgama] = useState('');
  const [suku, setSuku] = useState('');
  const [bangsa, setBangsa] = useState('Indonesia');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [alergi, setAlergi] = useState('');
  
  // Teeth Status mapping for individual teeth
  const [teethStatus, setTeethStatus] = useState<Record<string, string>>(() => generateTeethForAge(8));

  // States for summary counters (will be updated via useEffect from teethStatus)
  const [gigiSulung, setGigiSulung] = useState<DeciduousTeethState>({ ...initialGSState });
  const [gigiTetap, setGigiTetap] = useState<PermanentTeethState>({ ...initialGTState });
  
  // Mukosa & RTL
  const [gusiBerdarah, setGusiBerdarah] = useState(false);
  const [lesiMukosaOral, setLesiMukosaOral] = useState(false);
  
  const [perluPerawatanSegera, setPerluPerawatanSegera] = useState(false);
  const [perluPerawatanTidakSegera, setPerluPerawatanTidakSegera] = useState(false);
  const [perluDirujuk, setPerluDirujuk] = useState(false);
  const [dirujukKe, setDirujukKe] = useState<RespondentData['tindakLanjut']['dirujukKe']>('tidak_dirujuk');

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  // Auto-Save / LocalStorage Draft States
  const [draftAvailable, setDraftAvailable] = useState(false);
  const [draftTimestamp, setDraftTimestamp] = useState<string | null>(null);
  const [lastAutoSaveTime, setLastAutoSaveTime] = useState<string | null>(null);

  // Voice Command States & Config
  const [voiceActive, setVoiceActive] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [voiceLog, setVoiceLog] = useState<string[]>([]);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [showVoiceGuide, setShowVoiceGuide] = useState(false);

  // Indonesian spoken numbers to digits dictionary
  const numWordsMap: Record<string, string> = {
    'nol': '0', 'satu': '1', 'dua': '2', 'tiga': '3', 'empat': '4',
    'lima': '5', 'enam': '6', 'tujuh': '7', 'delapan': '8', 'sembilan': '9'
  };

  // Status mapping for Indonesian words to codes
  const STATUS_KEYWORDS = [
    { phrase: 'sehat', codePerm: '0', codeDecid: 'A' },
    { phrase: 'normal', codePerm: '0', codeDecid: 'A' },
    { phrase: 'karies', codePerm: '1', codeDecid: 'B' },
    { phrase: 'berlubang', codePerm: '1', codeDecid: 'B' },
    { phrase: 'lubang', codePerm: '1', codeDecid: 'B' },
    { phrase: 'tumpat karies', codePerm: '2', codeDecid: 'C' },
    { phrase: 'tambal karies', codePerm: '2', codeDecid: 'C' },
    { phrase: 'tumpatan', codePerm: '3', codeDecid: 'D' },
    { phrase: 'tambalan', codePerm: '3', codeDecid: 'D' },
    { phrase: 'tambal', codePerm: '3', codeDecid: 'D' },
    { phrase: 'cabut karies', codePerm: '4', codeDecid: 'E' },
    { phrase: 'dicabut karies', codePerm: '4', codeDecid: 'E' },
    { phrase: 'cabut lain', codePerm: '5', codeDecid: 'F' },
    { phrase: 'dicabut sebab lain', codePerm: '5', codeDecid: 'F' },
    { phrase: 'dicabut lain', codePerm: '5', codeDecid: 'F' },
    { phrase: 'fissure sealant', codePerm: '6', codeDecid: 'G' },
    { phrase: 'sealant', codePerm: '6', codeDecid: 'G' },
    { phrase: 'protesa', codePerm: '7', codeDecid: 'H' },
    { phrase: 'mahkota', codePerm: '7', codeDecid: 'H' },
    { phrase: 'crown', codePerm: '7', codeDecid: 'H' },
    { phrase: 'tidak tumbuh', codePerm: '8', codeDecid: 'I' },
    { phrase: 'tidak ada', codePerm: '8', codeDecid: 'I' },
    { phrase: 'belum tumbuh', codePerm: '8', codeDecid: 'I' },
    { phrase: 'agenesis', codePerm: '8', codeDecid: 'I' },
    { phrase: 'lain-lain', codePerm: '9', codeDecid: 'J' },
    { phrase: 'lain lain', codePerm: '9', codeDecid: 'J' },
    { phrase: 'nol', codePerm: '0', codeDecid: 'A' },
    { phrase: 'satu', codePerm: '1', codeDecid: 'B' },
    { phrase: 'dua', codePerm: '2', codeDecid: 'C' },
    { phrase: 'tiga', codePerm: '3', codeDecid: 'D' },
    { phrase: 'empat', codePerm: '4', codeDecid: 'E' },
    { phrase: 'lima', codePerm: '5', codeDecid: 'F' },
    { phrase: 'enam', codePerm: '6', codeDecid: 'G' },
    { phrase: 'tujuh', codePerm: '7', codeDecid: 'H' },
    { phrase: 'delapan', codePerm: '8', codeDecid: 'I' },
    { phrase: 'sembilan', codePerm: '9', codeDecid: 'J' },
    { phrase: 'kode a', codePerm: '0', codeDecid: 'A' },
    { phrase: 'kode b', codePerm: '1', codeDecid: 'B' },
    { phrase: 'kode c', codePerm: '2', codeDecid: 'C' },
    { phrase: 'kode d', codePerm: '3', codeDecid: 'D' },
    { phrase: 'kode e', codePerm: '4', codeDecid: 'E' },
    { phrase: 'kode f', codePerm: '5', codeDecid: 'F' },
    { phrase: 'kode g', codePerm: '6', codeDecid: 'G' },
    { phrase: 'kode h', codePerm: '7', codeDecid: 'H' },
    { phrase: 'kode i', codePerm: '8', codeDecid: 'I' },
    { phrase: 'kode j', codePerm: '9', codeDecid: 'J' }
  ];

  const speakFeedback = (text: string) => {
    if (!ttsEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error(err);
    }
  };

  const cleanSpokenText = (text: string): string => {
    let cleaned = text.toLowerCase().trim();
    cleaned = cleaned.replace(/sebelas/g, '11');
    cleaned = cleaned.replace(/dua belas/g, '12');
    cleaned = cleaned.replace(/tiga belas/g, '13');
    cleaned = cleaned.replace(/empat belas/g, '14');
    cleaned = cleaned.replace(/lima belas/g, '15');
    cleaned = cleaned.replace(/enam belas/g, '16');
    cleaned = cleaned.replace(/tujuh belas/g, '17');
    cleaned = cleaned.replace(/delapan belas/g, '18');

    cleaned = cleaned.replace(/dua puluh (\w+)/g, (m, p1) => '2' + (numWordsMap[p1] || ''));
    cleaned = cleaned.replace(/dua puluh/g, '20');

    cleaned = cleaned.replace(/tiga puluh (\w+)/g, (m, p1) => '3' + (numWordsMap[p1] || ''));
    cleaned = cleaned.replace(/tiga puluh/g, '30');

    cleaned = cleaned.replace(/empat puluh (\w+)/g, (m, p1) => '4' + (numWordsMap[p1] || ''));
    cleaned = cleaned.replace(/empat puluh/g, '40');

    cleaned = cleaned.replace(/lima puluh (\w+)/g, (m, p1) => '5' + (numWordsMap[p1] || ''));
    cleaned = cleaned.replace(/lima puluh/g, '50');

    cleaned = cleaned.replace(/enam puluh (\w+)/g, (m, p1) => '6' + (numWordsMap[p1] || ''));
    cleaned = cleaned.replace(/enam puluh/g, '60');

    cleaned = cleaned.replace(/tujuh puluh (\w+)/g, (m, p1) => '7' + (numWordsMap[p1] || ''));
    cleaned = cleaned.replace(/tujuh puluh/g, '70');

    cleaned = cleaned.replace(/delapan puluh (\w+)/g, (m, p1) => '8' + (numWordsMap[p1] || ''));
    cleaned = cleaned.replace(/delapan puluh/g, '80');

    Object.entries(numWordsMap).forEach(([word, digit]) => {
      const regex = new RegExp(`\\b${word}\\b`, 'g');
      cleaned = cleaned.replace(regex, digit);
    });

    cleaned = cleaned.replace(/(\d)\s+(\d)/g, '$1$2');
    return cleaned;
  };

  const handleVoiceCommand = (rawText: string) => {
    const cleaned = cleanSpokenText(rawText);
    console.log("Cleaned voice command:", cleaned);

    // 1. Simpan command
    if (cleaned.includes("simpan")) {
      setVoiceLog(prev => [`Simpan data survei`, ...prev.slice(0, 4)]);
      speakFeedback("Menyimpan data survei");
      const btn = document.getElementById("submit-btn-form");
      if (btn) btn.click();
      return;
    }

    // 2. Mucosa/RTL commands
    if (cleaned.includes("gusi berdarah") || cleaned.includes("gusi berdarah aktif")) {
      setGusiBerdarah(true);
      setVoiceLog(prev => [`Gusi berdarah diaktifkan`, ...prev.slice(0, 4)]);
      speakFeedback("Gusi berdarah diaktifkan");
      return;
    }
    if (cleaned.includes("gusi normal") || cleaned.includes("gusi sehat")) {
      setGusiBerdarah(false);
      setVoiceLog(prev => [`Gusi berdarah dinonaktifkan`, ...prev.slice(0, 4)]);
      speakFeedback("Gusi sehat");
      return;
    }

    if (cleaned.includes("lesi mukosa") || cleaned.includes("lesi oral") || cleaned.includes("ada lesi")) {
      setLesiMukosaOral(true);
      setVoiceLog(prev => [`Lesi mukosa oral diaktifkan`, ...prev.slice(0, 4)]);
      speakFeedback("Lesi mukosa oral diaktifkan");
      return;
    }
    if (cleaned.includes("lesi normal") || cleaned.includes("tidak ada lesi")) {
      setLesiMukosaOral(false);
      setVoiceLog(prev => [`Lesi mukosa oral dinonaktifkan`, ...prev.slice(0, 4)]);
      speakFeedback("Lesi mukosa normal");
      return;
    }

    if (cleaned.includes("perawatan segera") || cleaned.includes("butuh perawatan segera")) {
      setPerluPerawatanSegera(true);
      setVoiceLog(prev => [`Perlu perawatan segera diaktifkan`, ...prev.slice(0, 4)]);
      speakFeedback("Perawatan segera diaktifkan");
      return;
    }
    if (cleaned.includes("perawatan tidak segera")) {
      setPerluPerawatanTidakSegera(true);
      setVoiceLog(prev => [`Perlu perawatan tidak segera diaktifkan`, ...prev.slice(0, 4)]);
      speakFeedback("Perawatan tidak segera diaktifkan");
      return;
    }

    if (cleaned.includes("rujuk puskesmas")) {
      setPerluDirujuk(true);
      setDirujukKe('puskesmas');
      setVoiceLog(prev => [`Rujuk ke Puskesmas`, ...prev.slice(0, 4)]);
      speakFeedback("Rujuk ke Puskesmas");
      return;
    }
    if (cleaned.includes("rujuk rumah sakit")) {
      setPerluDirujuk(true);
      setDirujukKe('rs_umum');
      setVoiceLog(prev => [`Rujuk ke Rumah Sakit Umum`, ...prev.slice(0, 4)]);
      speakFeedback("Rujuk ke Rumah Sakit Umum");
      return;
    }
    if (cleaned.includes("rujuk rsgm") || cleaned.includes("rujuk rumah sakit gigi")) {
      setPerluDirujuk(true);
      setDirujukKe('rsgm_rskgm');
      setVoiceLog(prev => [`Rujuk ke RS Gigi dan Mulut`, ...prev.slice(0, 4)]);
      speakFeedback("Rujuk ke RS Gigi dan Mulut");
      return;
    }

    // 3. Tooth status parser
    const toothMatch = cleaned.match(/\b(18|17|16|15|14|13|12|11|21|22|23|24|25|26|27|28|31|32|33|34|35|36|37|38|41|42|43|44|45|46|47|48|55|54|53|52|51|61|62|63|64|65|71|72|73|74|75|85|84|83|82|81)\b/);
    if (toothMatch) {
      const toothNum = toothMatch[1];
      const isDeciduous = ['55', '54', '53', '52', '51', '61', '62', '63', '64', '65', '71', '72', '73', '74', '75', '85', '84', '83', '82', '81'].includes(toothNum);

      let matchedCode: string | null = null;
      let matchedLabel = '';

      for (const kw of STATUS_KEYWORDS) {
        if (cleaned.includes(kw.phrase)) {
          matchedCode = isDeciduous ? kw.codeDecid : kw.codePerm;
          matchedLabel = kw.phrase;
          break;
        }
      }

      if (!matchedCode) {
        const regexDigitAfter = new RegExp(`${toothNum}\\s*([0-9a-j])`);
        const digitMatch = cleaned.match(regexDigitAfter);
        if (digitMatch) {
          const char = digitMatch[1].toUpperCase();
          if (isDeciduous) {
            if (/[0-9]/.test(char)) {
              const idx = parseInt(char);
              matchedCode = String.fromCharCode(65 + idx);
            } else if (/[A-J]/.test(char)) {
              matchedCode = char;
            }
          } else {
            if (/[0-9]/.test(char)) {
              matchedCode = char;
            }
          }
          if (matchedCode) {
            matchedLabel = `kode ${matchedCode}`;
          }
        }
      }

      if (matchedCode) {
        setTeethStatus(prev => ({
          ...prev,
          [toothNum]: matchedCode!
        }));
        setVoiceLog(prev => [`Gigi ${toothNum} diset ke ${matchedLabel}`, ...prev.slice(0, 4)]);
        speakFeedback(`Gigi ${toothNum} diset ke ${matchedLabel}`);
        return;
      }
    }

    if (rawText.trim()) {
      setVoiceLog(prev => [`Tidak dimengerti: "${rawText}"`, ...prev.slice(0, 4)]);
      speakFeedback("Tidak dimengerti");
    }
  };

  useEffect(() => {
    if (!voiceActive) return;

    let active = true;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser Anda tidak mendukung Web Speech API. Gunakan Chrome atau Safari.");
      setVoiceActive(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'id-ID';

    recognition.onresult = (event: any) => {
      if (!active) return;
      const resultText = event.results[0][0].transcript || '';
      setTranscript(resultText);
      handleVoiceCommand(resultText);
    };

    recognition.onerror = (event: any) => {
      if (!active) return;
      console.error("Speech recognition error:", event.error);
      
      // If error is not-allowed (mic permissions), stop to prevent infinite alert/loop
      if (event.error === 'not-allowed') {
        active = false;
        setVoiceActive(false);
        setVoiceLog(prev => [`Error: Izin mikrofon ditolak`, ...prev.slice(0, 4)]);
      } else if (event.error === 'aborted') {
        // Safe to ignore as it usually means we aborted manually or user switched page
        console.log("Speech recognition was aborted intentionally or due to session restart.");
      } else {
        setVoiceLog(prev => [`Error: ${event.error}`, ...prev.slice(0, 4)]);
      }
    };

    recognition.onend = () => {
      if (active && voiceActive) {
        // Add a small delay before restarting to prevent high-frequency browser blocking/aborts
        setTimeout(() => {
          if (active && voiceActive) {
            try {
              recognition.start();
            } catch (e) {
              // ignore
            }
          }
        }, 300);
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.error(e);
    }

    return () => {
      active = false;
      try {
        recognition.abort();
      } catch (e) {
        // ignore
      }
    };
  }, [voiceActive]);

  // Check for saved draft in localStorage on initial mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('dentasync_draft_dental_form');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.timestamp) {
          setDraftAvailable(true);
          const timeFormatted = new Date(parsed.timestamp).toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });
          setDraftTimestamp(timeFormatted);
        }
      }
    } catch (err) {
      console.warn('Gagal membaca draf dari localStorage', err);
    }
  }, []);

  const restoreDraft = () => {
    try {
      const saved = localStorage.getItem('dentasync_draft_dental_form');
      if (!saved) return;
      const draft = JSON.parse(saved);

      if (draft.nama) setNama(draft.nama);
      if (draft.umur !== undefined) setUmur(draft.umur);
      if (draft.jenisKelamin) setJenisKelamin(draft.jenisKelamin);
      if (draft.pendidikan) setPendidikan(draft.pendidikan);
      if (draft.pekerjaan) setPekerjaan(draft.pekerjaan);
      if (draft.beratBadan !== undefined) setBeratBadan(draft.beratBadan);
      if (draft.tinggiBadan !== undefined) setTinggiBadan(draft.tinggiBadan);
      if (draft.nomorHp !== undefined) setNomorHp(draft.nomorHp);
      if (draft.agama !== undefined) setAgama(draft.agama);
      if (draft.suku !== undefined) setSuku(draft.suku);
      if (draft.bangsa !== undefined) setBangsa(draft.bangsa);
      if (draft.tempatLahir !== undefined) setTempatLahir(draft.tempatLahir);
      if (draft.tanggalLahir !== undefined) setTanggalLahir(draft.tanggalLahir);
      if (draft.alergi !== undefined) setAlergi(draft.alergi);
      if (draft.sekolah !== undefined) setSekolah(draft.sekolah);
      if (draft.wilayah !== undefined) setWilayah(draft.wilayah);

      if (draft.debrisIndex !== undefined) setDebrisIndex(draft.debrisIndex);
      if (draft.calculusIndex !== undefined) setCalculusIndex(draft.calculusIndex);
      if (draft.cpiScore !== undefined) setCpiScore(draft.cpiScore);
      if (draft.gingivitis !== undefined) setGingivitis(draft.gingivitis);
      if (draft.fluorosis !== undefined) setFluorosis(draft.fluorosis);
      if (draft.maloklusi !== undefined) setMaloklusi(draft.maloklusi);
      if (draft.stomatitis !== undefined) setStomatitis(draft.stomatitis);

      if (draft.softTissueExam) setSoftTissueExam(draft.softTissueExam);
      if (draft.bibir) setBibir(draft.bibir);
      if (draft.kelenjarSaliva) setKelenjarSaliva(draft.kelenjarSaliva);
      if (draft.tmj) setTmj(draft.tmj);
      if (draft.kelenjarLimfe) setKelenjarLimfe(draft.kelenjarLimfe);
      if (draft.kalkulusStatus) setKalkulusStatus(draft.kalkulusStatus);
      if (draft.plakStatus) setPlakStatus(draft.plakStatus);
      if (draft.periodontitisStatus) setPeriodontitisStatus(draft.periodontitisStatus);
      if (draft.mobilitasGigi) setMobilitasGigi(draft.mobilitasGigi);
      if (draft.poketPeriodontal) setPoketPeriodontal(draft.poketPeriodontal);
      if (draft.furkasiStatus) setFurkasiStatus(draft.furkasiStatus);
      if (draft.abrasiStatus) setAbrasiStatus(draft.abrasiStatus);
      if (draft.atrisiStatus) setAtrisiStatus(draft.atrisiStatus);
      if (draft.erosiStatus) setErosiStatus(draft.erosiStatus);
      if (draft.hipoplasiaEmail) setHipoplasiaEmail(draft.hipoplasiaEmail);
      if (draft.gigiImpaksi) setGigiImpaksi(draft.gigiImpaksi);
      if (draft.gigiHilang) setGigiHilang(draft.gigiHilang);
      if (draft.gigiSupernumerary) setGigiSupernumerary(draft.gigiSupernumerary);
      if (draft.kelainanPerkembanganGigi) setKelainanPerkembanganGigi(draft.kelainanPerkembanganGigi);

      if (draft.keluhanUtama !== undefined) setKeluhanUtama(draft.keluhanUtama);
      if (draft.diagnosis !== undefined) setDiagnosis(draft.diagnosis);
      if (draft.rencanaPerawatan !== undefined) setRencanaPerawatan(draft.rencanaPerawatan);
      if (draft.catatanPemeriksaan !== undefined) setCatatanPemeriksaan(draft.catatanPemeriksaan);

      if (draft.teethStatus) setTeethStatus(draft.teethStatus);

      if (draft.gusiBerdarah !== undefined) setGusiBerdarah(draft.gusiBerdarah);
      if (draft.lesiMukosaOral !== undefined) setLesiMukosaOral(draft.lesiMukosaOral);

      if (draft.perluPerawatanSegera !== undefined) setPerluPerawatanSegera(draft.perluPerawatanSegera);
      if (draft.perluPerawatanTidakSegera !== undefined) setPerluPerawatanTidakSegera(draft.perluPerawatanTidakSegera);
      if (draft.perluDirujuk !== undefined) setPerluDirujuk(draft.perluDirujuk);
      if (draft.dirujukKe) setDirujukKe(draft.dirujukKe);

      setDraftAvailable(false);
      showExportToast('Draf Dipulihkan', 'Data pemeriksaan yang tersimpan otomatis berhasil dimuat kembali!');
    } catch (err) {
      console.error('Gagal memulihkan draf', err);
    }
  };

  const clearDraft = () => {
    try {
      localStorage.removeItem('dentasync_draft_dental_form');
    } catch (e) {
      // ignore
    }
    setDraftAvailable(false);
    setLastAutoSaveTime(null);
  };

  // Debounced Auto-Save to localStorage whenever form values change
  useEffect(() => {
    const timer = setTimeout(() => {
      const draftPayload = {
        timestamp: Date.now(),
        nama,
        umur,
        jenisKelamin,
        pendidikan,
        pekerjaan,
        beratBadan,
        tinggiBadan,
        nomorHp,
        agama,
        suku,
        bangsa,
        tempatLahir,
        tanggalLahir,
        alergi,
        sekolah,
        wilayah,
        debrisIndex,
        calculusIndex,
        cpiScore,
        gingivitis,
        fluorosis,
        maloklusi,
        stomatitis,
        softTissueExam,
        bibir,
        kelenjarSaliva,
        tmj,
        kelenjarLimfe,
        kalkulusStatus,
        plakStatus,
        periodontitisStatus,
        mobilitasGigi,
        poketPeriodontal,
        furkasiStatus,
        abrasiStatus,
        atrisiStatus,
        erosiStatus,
        hipoplasiaEmail,
        gigiImpaksi,
        gigiHilang,
        gigiSupernumerary,
        kelainanPerkembanganGigi,
        keluhanUtama,
        diagnosis,
        rencanaPerawatan,
        catatanPemeriksaan,
        teethStatus,
        gusiBerdarah,
        lesiMukosaOral,
        perluPerawatanSegera,
        perluPerawatanTidakSegera,
        perluDirujuk,
        dirujukKe
      };
      try {
        localStorage.setItem('dentasync_draft_dental_form', JSON.stringify(draftPayload));
        const timeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastAutoSaveTime(timeStr);
      } catch (e) {
        console.warn('Gagal menyimpan draf ke localStorage:', e);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [
    nama, umur, jenisKelamin, pendidikan, pekerjaan, beratBadan, tinggiBadan, nomorHp, agama, suku,
    bangsa, tempatLahir, tanggalLahir, alergi, sekolah, wilayah, debrisIndex, calculusIndex, cpiScore,
    gingivitis, fluorosis, maloklusi, stomatitis, softTissueExam, bibir, kelenjarSaliva, tmj, kelenjarLimfe,
    kalkulusStatus, plakStatus, periodontitisStatus, mobilitasGigi, poketPeriodontal, furkasiStatus, abrasiStatus,
    atrisiStatus, erosiStatus, hipoplasiaEmail, gigiImpaksi, gigiHilang, gigiSupernumerary, kelainanPerkembanganGigi,
    keluhanUtama, diagnosis, rencanaPerawatan, catatanPemeriksaan, teethStatus, gusiBerdarah, lesiMukosaOral,
    perluPerawatanSegera, perluPerawatanTidakSegera, perluDirujuk, dirujukKe
  ]);

  // Set default nama based on respondent number
  useEffect(() => {
    if (!nama) {
      setNama(`Responden #${nextRespondentNumber}`);
    }
  }, [nextRespondentNumber]);

  // Sync teethStatus changes to aggregate counts
  useEffect(() => {
    const sulung: DeciduousTeethState = {
      sehat: 0,
      karies: 0,
      dicabutKaries: 0,
      tumpatanKaries: 0,
      tumpatanTanpaKaries: 0,
      dicabutSebabLain: 0,
      fissureSealant: 0,
      protesaCekat: 0,
      tidakTumbuh: 0,
      lainLain: 0
    };

    const tetap: PermanentTeethState = {
      sehat: 0,
      karies: 0,
      dicabutKaries: 0,
      tumpatanKaries: 0,
      tumpatanTanpaKaries: 0,
      dicabutSebabLain: 0,
      fissureSealant: 0,
      protesaCekat: 0,
      tidakTumbuh: 0,
      lainLain: 0
    };

    const upperRightPerm = ['18', '17', '16', '15', '14', '13', '12', '11'];
    const upperLeftPerm = ['21', '22', '23', '24', '25', '26', '27', '28'];
    const lowerRightPerm = ['48', '47', '46', '45', '44', '43', '42', '41'];
    const lowerLeftPerm = ['31', '32', '33', '34', '35', '36', '37', '38'];
    const permanentTeeth = [...upperRightPerm, ...upperLeftPerm, ...lowerRightPerm, ...lowerLeftPerm];

    const upperRightDecid = ['55', '54', '53', '52', '51'];
    const upperLeftDecid = ['61', '62', '63', '64', '65'];
    const lowerRightDecid = ['85', '84', '83', '82', '81'];
    const lowerLeftDecid = ['71', '72', '73', '74', '75'];
    const deciduousTeeth = [...upperRightDecid, ...upperLeftDecid, ...lowerRightDecid, ...lowerLeftDecid];

    const permMap: Record<string, keyof PermanentTeethState> = {
      '0': 'sehat',
      '1': 'karies',
      '2': 'tumpatanKaries',
      '3': 'tumpatanTanpaKaries',
      '4': 'dicabutKaries',
      '5': 'dicabutSebabLain',
      '6': 'fissureSealant',
      '7': 'protesaCekat',
      '8': 'tidakTumbuh',
      '9': 'lainLain'
    };

    const decidMap: Record<string, keyof DeciduousTeethState> = {
      'A': 'sehat',
      'B': 'karies',
      'C': 'tumpatanKaries',
      'D': 'tumpatanTanpaKaries',
      'E': 'dicabutKaries',
      'F': 'dicabutSebabLain',
      'G': 'fissureSealant',
      'H': 'protesaCekat',
      'I': 'tidakTumbuh',
      'J': 'lainLain'
    };

    permanentTeeth.forEach(num => {
      const code = teethStatus[num] || '0';
      const field = permMap[code];
      if (field) tetap[field]++;
    });

    deciduousTeeth.forEach(num => {
      const code = teethStatus[num] || 'A';
      const field = decidMap[code];
      if (field) sulung[field]++;
    });

    setGigiSulung(sulung);
    setGigiTetap(tetap);
  }, [teethStatus]);

  const handleToothChange = (toothNum: string, newStatus: string) => {
    setTeethStatus(prev => ({
      ...prev,
      [toothNum]: newStatus
    }));
  };

  // Handle auto calculations when age changes
  const handleAgeChange = (val: number) => {
    setUmur(val);
    
    // Auto-set Education & Job based on age defaults to make it super fast
    if (val <= 5) {
      setPendidikan('Tidak Sekolah');
      setPekerjaan('TIDAK BEKERJA');
    } else if (val > 5 && val <= 10) {
      setPendidikan('SD');
      setPekerjaan('PELAJAR/MAHASISWA');
    } else if (val > 10 && val <= 15) {
      setPendidikan('SMP');
      setPekerjaan('PELAJAR/MAHASISWA');
    } else if (val > 15 && val <= 18) {
      setPendidikan('SMA');
      setPekerjaan('PELAJAR/MAHASISWA');
    } else {
      setPendidikan('SMA');
      setPekerjaan('PEGAWAI SWASTA');
    }

    setTeethStatus(generateTeethForAge(val));
  };

  // Auto-manage referral checkboxes
  const handleReferralChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const dest = e.target.value as RespondentData['tindakLanjut']['dirujukKe'];
    setDirujukKe(dest);
    if (dest !== 'tidak_dirujuk') {
      setPerluDirujuk(true);
    } else {
      setPerluDirujuk(false);
    }
  };

  // Numeric adjustment helper with touch target considerations & multi-step support
  const adjustValue = (
    type: 'sulung' | 'tetap', 
    field: keyof DeciduousTeethState | keyof PermanentTeethState, 
    delta: number
  ) => {
    if (delta === 0) return;

    const permMap: Record<keyof PermanentTeethState, string> = {
      sehat: '0',
      karies: '1',
      tumpatanKaries: '2',
      tumpatanTanpaKaries: '3',
      dicabutKaries: '4',
      dicabutSebabLain: '5',
      fissureSealant: '6',
      protesaCekat: '7',
      tidakTumbuh: '8',
      lainLain: '9'
    };

    const decidMap: Record<keyof DeciduousTeethState, string> = {
      sehat: 'A',
      karies: 'B',
      tumpatanKaries: 'C',
      tumpatanTanpaKaries: 'D',
      dicabutKaries: 'E',
      dicabutSebabLain: 'F',
      fissureSealant: 'G',
      protesaCekat: 'H',
      tidakTumbuh: 'I',
      lainLain: 'J'
    };

    const targetCode = type === 'sulung' ? decidMap[field as keyof DeciduousTeethState] : permMap[field as keyof PermanentTeethState];
    const defaultCode = type === 'sulung' ? 'A' : '0';

    const candidates = type === 'sulung' 
      ? ['55', '54', '53', '52', '51', '61', '62', '63', '64', '65', '85', '84', '83', '82', '81', '71', '72', '73', '74', '75']
      : ['18', '17', '16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26', '27', '28', '48', '47', '46', '45', '44', '43', '42', '41', '31', '32', '33', '34', '35', '36', '37', '38'];

    setTeethStatus(prev => {
      const next = { ...prev };
      let count = Math.abs(delta);

      if (delta > 0) {
        for (const num of candidates) {
          if (count <= 0) break;
          if (next[num] === defaultCode || next[num] === undefined) {
            next[num] = targetCode;
            count--;
          }
        }
      } else {
        for (const num of candidates) {
          if (count <= 0) break;
          if (next[num] === targetCode) {
            next[num] = defaultCode;
            count--;
          }
        }
      }
      return next;
    });
  };

  // Quick Presets
  const applyPreset = (preset: 'sehat_anak' | 'sehat_dewasa' | 'karies_anak' | 'karies_dewasa') => {
    if (preset === 'sehat_anak') {
      setUmur(8);
      setPendidikan('SD');
      setPekerjaan('PELAJAR/MAHASISWA');
      setTeethStatus(generateTeethForAge(8));
      setGusiBerdarah(false);
      setLesiMukosaOral(false);
      setPerluPerawatanSegera(false);
      setPerluPerawatanTidakSegera(false);
      setPerluDirujuk(false);
      setDirujukKe('tidak_dirujuk');
      setBeratBadan(24);
      setTinggiBadan(125);
      setNomorHp('081298765432');
      setAgama('Islam');
      setSuku('Sunda');
      setBangsa('Indonesia');
      setTempatLahir('Bandung');
      setTanggalLahir('2018-04-12');
      setAlergi('Tidak Ada');
      setSekolah('SD Negeri 01');
      setWilayah('Wilayah Kerja Margahayu');
      setDebrisIndex(0.4);
      setCalculusIndex(0.0);
      setCpiScore(0);
      setGingivitis(false);
      setFluorosis(false);
      setMaloklusi(false);
      setStomatitis(false);
      setKeluhanUtama('Pemeriksaan rutin berkala');
      setDiagnosis('Gigi dan mulut sehat prima');
      setRencanaPerawatan('Pertahankan oral hygiene dan kontrol rutin 6 bulan sekali.');
      setCatatanPemeriksaan('Pasien kooperatif, kondisi rongga mulut sangat baik.');
    } else if (preset === 'sehat_dewasa') {
      setUmur(28);
      setPendidikan('S1/D4');
      setPekerjaan('PEGAWAI SWASTA');
      setTeethStatus(generateTeethForAge(28));
      setGusiBerdarah(false);
      setLesiMukosaOral(false);
      setPerluPerawatanSegera(false);
      setPerluPerawatanTidakSegera(false);
      setPerluDirujuk(false);
      setDirujukKe('tidak_dirujuk');
      setBeratBadan(68);
      setTinggiBadan(172);
      setNomorHp('085612345678');
      setAgama('Kristen Protestan');
      setSuku('Jawa');
      setBangsa('Indonesia');
      setTempatLahir('Surabaya');
      setTanggalLahir('1998-09-25');
      setAlergi('Tidak Ada');
      setSekolah('Universitas Indonesia');
      setWilayah('Wilayah Kerja Pondok Gede');
      setDebrisIndex(0.6);
      setCalculusIndex(0.2);
      setCpiScore(0);
      setGingivitis(false);
      setFluorosis(false);
      setMaloklusi(false);
      setStomatitis(false);
      setKeluhanUtama('Kontrol rutin berkala');
      setDiagnosis('Mulut sehat, oral hygiene baik');
      setRencanaPerawatan('Scaling ringan dan kontrol berkala.');
      setCatatanPemeriksaan('Tidak ditemukan karang gigi berat maupun lubang aktif.');
    } else if (preset === 'karies_anak') {
      setUmur(7);
      setPendidikan('SD');
      setPekerjaan('PELAJAR/MAHASISWA');
      
      const childStatus = generateTeethForAge(7);
      childStatus['51'] = 'B'; // karies
      childStatus['52'] = 'B'; // karies
      childStatus['61'] = 'B'; // karies
      childStatus['62'] = 'B'; // karies
      childStatus['55'] = 'E'; // dicabut karies
      childStatus['16'] = '1'; // karies permanent
      setTeethStatus(childStatus);

      setGusiBerdarah(true);
      setLesiMukosaOral(false);
      setPerluPerawatanSegera(true);
      setPerluPerawatanTidakSegera(false);
      setPerluDirujuk(true);
      setDirujukKe('puskesmas');
      setBeratBadan(20);
      setTinggiBadan(115);
      setNomorHp('089988776655');
      setAgama('Islam');
      setSuku('Betawi');
      setBangsa('Indonesia');
      setTempatLahir('Jakarta');
      setTanggalLahir('2019-02-14');
      setAlergi('Alergi Kacang-kacangan');
      setSekolah('SD Negeri 15 Pagi');
      setWilayah('Wilayah Kerja Margahayu');
      setDebrisIndex(1.8);
      setCalculusIndex(1.2);
      setCpiScore(1);
      setGingivitis(true);
      setFluorosis(false);
      setMaloklusi(true);
      setStomatitis(false);
      setKeluhanUtama('Sakit gigi belakang kanan bawah saat makan manis');
      setDiagnosis('Pulpitis reversibel gigi 51, 52, 61, 62 dan karies media gigi 16');
      setRencanaPerawatan('Konservasi gigi (restorasi resin komposit), rujukan puskesmas, edukasi sikat gigi.');
      setCatatanPemeriksaan('Gusi bengkak ringan di regio anterior.');
    } else if (preset === 'karies_dewasa') {
      setUmur(35);
      setPendidikan('SMA');
      setPekerjaan('WIRASWASTA/WIRAUSAHA');
      
      const adultStatus = generateTeethForAge(35);
      adultStatus['16'] = '1'; // karies permanent
      adultStatus['26'] = '1'; // karies permanent
      adultStatus['36'] = '1'; // karies permanent
      adultStatus['46'] = '1'; // karies permanent
      adultStatus['11'] = '1'; // karies permanent
      adultStatus['37'] = '4'; // dicabut karies
      adultStatus['47'] = '4'; // dicabut karies
      adultStatus['14'] = '3'; // tumpatan tanpa karies
      setTeethStatus(adultStatus);

      setGusiBerdarah(true);
      setLesiMukosaOral(true);
      setPerluPerawatanSegera(true);
      setPerluPerawatanTidakSegera(true);
      setPerluDirujuk(true);
      setDirujukKe('rsgm_rskgm');
      setBeratBadan(82);
      setTinggiBadan(168);
      setNomorHp('082133445566');
      setAgama('Katolik');
      setSuku('Batak');
      setBangsa('Indonesia');
      setTempatLahir('Medan');
      setTanggalLahir('1991-11-30');
      setAlergi('Alergi Obat Amoksisilin');
      setSekolah('Karyawan PT Maju Mundur');
      setWilayah('Wilayah Kerja Pondok Gede');
      setDebrisIndex(2.4);
      setCalculusIndex(1.8);
      setCpiScore(3);
      setGingivitis(true);
      setFluorosis(true);
      setMaloklusi(true);
      setStomatitis(true);
      setKeluhanUtama('Gigi berlubang banyak dan ngilu, gusi berdarah saat sikat gigi');
      setDiagnosis('Karies media ganda, Periodontitis kronis, gingivitis marginalis');
      setRencanaPerawatan('Scaling supra dan subgingival, restorasi gigi berlubang, pencabutan sisa akar gigi 37 & 47.');
      setCatatanPemeriksaan('Oral hygiene buruk, calculus tebal di anterior rahang bawah.');
    }
  };

  // Determine age group string
  const getAgeGroupValue = (val: number): RespondentData['kelompokUmur'] => {
    if (val >= 5 && val <= 10) return '5-10';
    if (val > 10 && val <= 18) return '10-18';
    if (val > 18 && val <= 60) return '18-60';
    return '60+';
  };

  // Live calculated Indices
  const deft = (gigiSulung.karies || 0) + (gigiSulung.dicabutKaries || 0) + (gigiSulung.tumpatanTanpaKaries || 0);
  const dmft = (gigiTetap.karies || 0) + (gigiTetap.dicabutKaries || 0) + (gigiTetap.tumpatanTanpaKaries || 0);

  // Real-time Medical Data Integrity Validation
  const valNama = nama.trim().length >= 2;
  const valUmur = typeof umur === 'number' && umur >= 1 && umur <= 120;
  const valJenisKelamin = Boolean(jenisKelamin);
  const valPendidikan = Boolean(pendidikan);
  const valPekerjaan = Boolean(pekerjaan);
  const valSekolah = sekolah.trim().length >= 2;
  const valWilayah = wilayah.trim().length >= 2;
  const valBeratBadan = typeof beratBadan === 'number' && beratBadan > 0;
  const valTinggiBadan = typeof tinggiBadan === 'number' && tinggiBadan > 0;
  const valNomorHp = nomorHp.trim().replace(/\D/g, '').length >= 8;
  const valAgama = Boolean(agama);
  const valSuku = suku.trim().length >= 2;
  const valBangsa = bangsa.trim().length >= 2;
  const valTempatLahir = tempatLahir.trim().length >= 2;
  const valTanggalLahir = Boolean(tanggalLahir);
  const valAlergi = alergi.trim().length >= 1;

  const validationItems = [
    valNama, valUmur, valJenisKelamin, valPendidikan, valPekerjaan, valSekolah,
    valWilayah, valBeratBadan, valTinggiBadan, valNomorHp, valAgama, valSuku,
    valBangsa, valTempatLahir, valTanggalLahir, valAlergi
  ];
  const validFieldsCount = validationItems.filter(Boolean).length;
  const totalRequiredFields = validationItems.length;
  const integrityScore = Math.round((validFieldsCount / totalRequiredFields) * 100);

  const renderValBadge = (isValid: boolean, label = "Valid", invalidLabel = "Wajib Diisi") => (
    <span className={`inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-md border transition-all ${
      isValid 
        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800' 
        : 'bg-rose-500/15 border-rose-500/40 text-rose-800'
    }`}>
      {isValid ? <Check className="w-3 h-3 text-emerald-600 shrink-0" /> : <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />}
      {isValid ? label : invalidLabel}
    </span>
  );

  const getInputValidationClass = (isValid: boolean, extraClasses = '') => (
    `w-full px-3.5 py-2.5 glass-input rounded-xl text-slate-800 text-sm focus:outline-none transition-all duration-200 ${
      isValid 
        ? 'border-2 border-emerald-500/70 bg-emerald-500/5 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20' 
        : 'border-2 border-rose-500/70 bg-rose-500/5 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
    } ${extraClasses}`
  );

  const resetForm = () => {
    clearDraft();
    setNama(`Responden #${nextRespondentNumber}`);
    setUmur(8);
    setJenisKelamin('Laki-laki');
    setPendidikan('SD');
    setPekerjaan('PELAJAR/MAHASISWA');
    setTeethStatus(generateTeethForAge(8));
    setGusiBerdarah(false);
    setLesiMukosaOral(false);
    setPerluPerawatanSegera(false);
    setPerluPerawatanTidakSegera(false);
    setPerluDirujuk(false);
    setDirujukKe('tidak_dirujuk');
    setSuccess(false);
    // Reset new patient identity fields
    setBeratBadan('');
    setTinggiBadan('');
    setNomorHp('');
    setAgama('');
    setSuku('');
    setBangsa('Indonesia');
    setTempatLahir('');
    setTanggalLahir('');
    setAlergi('Tidak Ada');
    setDebrisIndex(0);
    setCalculusIndex(0);
    setCpiScore(0);
    setGingivitis(false);
    setFluorosis(false);
    setMaloklusi(false);
    setStomatitis(false);
    setKeluhanUtama('');
    setDiagnosis('');
    setRencanaPerawatan('');
    setCatatanPemeriksaan('');
    setSekolah('SD Negeri 01');
    setWilayah('Wilayah Kerja Margahayu');

    // Reset Soft tissue and extra fields
    setSoftTissueExam(initialSoftTissueExam());
    setBibir('Normal');
    setKelenjarSaliva('Normal');
    setTmj('Normal');
    setKelenjarLimfe('Normal');
    setKalkulusStatus('Normal');
    setPlakStatus('Normal');
    setPeriodontitisStatus('Normal');
    setMobilitasGigi('Normal');
    setPoketPeriodontal('Normal');
    setFurkasiStatus('Normal');
    setAbrasiStatus('Normal');
    setAtrisiStatus('Normal');
    setErosiStatus('Normal');
    setHipoplasiaEmail('Normal');
    setGigiImpaksi('Normal');
    setGigiHilang('Normal');
    setGigiSupernumerary('Normal');
    setKelainanPerkembanganGigi('Normal');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;

    setSaving(true);
    try {
      const basePayload: Omit<RespondentData, 'id' | 'createdAt' | 'createdBy' | 'deft' | 'dmft'> = {
        nama: nama.trim(),
        tanggalInput: new Date().toISOString().split('T')[0],
        jenisKelamin,
        umur,
        kelompokUmur: getAgeGroupValue(umur),
        pendidikan,
        pekerjaan,
        // Save new identity fields
        beratBadan: beratBadan === '' ? undefined : beratBadan,
        tinggiBadan: tinggiBadan === '' ? undefined : tinggiBadan,
        nomorHp: nomorHp || undefined,
        agama: agama || undefined,
        suku: suku || undefined,
        bangsa: bangsa || undefined,
        tempatLahir: tempatLahir || undefined,
        tanggalLahir: tanggalLahir || undefined,
        alergi: alergi || undefined,
        sekolah: sekolah || undefined,
        wilayah: wilayah || undefined,
        
        // New clinical fields
        debrisIndex,
        calculusIndex,
        cpiScore,
        gingivitis,
        fluorosis,
        maloklusi,
        stomatitis,
        keluhanUtama: keluhanUtama.trim() || undefined,
        diagnosis: diagnosis.trim() || undefined,
        rencanaPerawatan: rencanaPerawatan.trim() || undefined,
        catatanPemeriksaan: catatanPemeriksaan.trim() || undefined,

        // Soft Tissue & Extended Clinical Checkups
        softTissueExam,
        bibir,
        kelenjarSaliva,
        tmj,
        kelenjarLimfe,
        kalkulusStatus,
        plakStatus,
        periodontitisStatus,
        mobilitasGigi,
        poketPeriodontal,
        furkasiStatus,
        abrasiStatus,
        atrisiStatus,
        erosiStatus,
        hipoplasiaEmail,
        gigiImpaksi,
        gigiHilang,
        gigiSupernumerary,
        kelainanPerkembanganGigi,

        gigiSulung,
        gigiTetap,
        teethStatus,
        mukosa: {
          gusiBerdarah,
          lesiMukosaOral,
        },
        tindakLanjut: {
          perluPerawatanSegera,
          perluPerawatanTidakSegera,
          perluDirujuk,
          dirujukKe,
        }
      };

      const respondentPayload = calculateAutomaticFields(basePayload);

      await onSaveRespondent(respondentPayload);
      clearDraft();
      setSuccess(true);
      setNama(''); // triggers reset in useEffect
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err) {
      console.error("Gagal menyimpan responden:", err);
      alert("Gagal menyimpan ke Cloud database!");
    } finally {
      setSaving(false);
    }
  };

  // Reusable component for tooth numeric adjuster with real-time 0-4 anatomical limit validation
  const ToothAdjuster = ({ 
    label, 
    type,
    field,
    value,
    isIndexComponent = false
  }: { 
    label: string, 
    type?: 'sulung' | 'tetap', 
    field?: keyof DeciduousTeethState | keyof PermanentTeethState, 
    value: number,
    isIndexComponent?: boolean
  }) => {
    const handleNumberChange = (newVal: number) => {
      const maxVal = isIndexComponent ? 4 : 28;
      let targetVal = isNaN(newVal) ? 0 : newVal;

      if (isIndexComponent && targetVal > 4) {
        showExportToast('Validasi Real-Time Limit Anatomis', 'Nilai input untuk indeks DMF-T/def-t dibatasi otomatis maksimal 4 (batas anatomis gigi).');
        targetVal = 4;
      } else if (targetVal < 0) {
        targetVal = 0;
      } else if (!isIndexComponent && targetVal > maxVal) {
        targetVal = maxVal;
      }

      if (type && field) {
        const currentVal = type === 'sulung'
          ? (gigiSulung[field as keyof DeciduousTeethState] || 0)
          : (gigiTetap[field as keyof PermanentTeethState] || 0);

        const diff = targetVal - currentVal;
        if (diff !== 0) {
          adjustValue(type, field, diff);
        }
      }
    };

    return (
      <div className="flex items-center justify-between p-2.5 bg-white/35 rounded-xl border border-white/40 hover:border-white/60 hover:bg-white/50 transition duration-150 shadow-2xs">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-slate-700">{label}</span>
          {isIndexComponent && (
            <span className="text-[9px] font-extrabold text-emerald-700 flex items-center gap-0.5 mt-0.5">
              <Check className="w-2.5 h-2.5" /> Batas Anatomis (0-4)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleNumberChange(value - 1)}
            disabled={value <= 0}
            className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/80 border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed font-black text-sm transition cursor-pointer"
          >
            -
          </button>

          <input
            type="number"
            min={0}
            max={isIndexComponent ? 4 : 28}
            value={value}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              handleNumberChange(parsed);
            }}
            className={`w-12 py-1 bg-white/90 border rounded-lg font-mono text-sm font-black text-center focus:outline-none focus:ring-2 shadow-2xs ${
              isIndexComponent && value >= 4
                ? 'border-amber-400 text-amber-900 focus:ring-amber-500 bg-amber-50/50'
                : 'border-slate-300 text-indigo-950 focus:ring-indigo-500'
            }`}
          />

          <button
            type="button"
            onClick={() => handleNumberChange(value + 1)}
            disabled={value >= (isIndexComponent ? 4 : 28)}
            className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/80 border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed font-black text-sm transition cursor-pointer"
          >
            +
          </button>
        </div>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-12 p-2" id="dental-form-root">
      {/* Draft restoration alert */}
      {draftAvailable && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-950 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 rounded-xl text-amber-700 border border-amber-400/30 shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                <span>Draf Pemeriksaan Belum Selesai Ditemukan</span>
                <span className="text-[10px] bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-md font-bold">Auto-Save</span>
              </h4>
              <p className="text-xs font-semibold text-amber-800/90 mt-0.5">
                Data tersimpan otomatis pada pukul <strong>{draftTimestamp}</strong>. Apakah Anda ingin memulihkan isian pemeriksaan ini?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={restoreDraft}
              className="flex-1 sm:flex-initial px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-xs cursor-pointer transition flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Pulihkan Draf
            </button>
            <button
              type="button"
              onClick={clearDraft}
              className="flex-1 sm:flex-initial px-3.5 py-2 bg-slate-200/80 hover:bg-slate-300/80 text-slate-700 font-bold text-xs rounded-xl cursor-pointer transition"
            >
              Abaikan
            </button>
          </div>
        </div>
      )}

      {/* Header Presets */}
      <div className="glass-panel rounded-2xl p-4 border border-white/45 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <h3 className="text-xs font-black text-indigo-950 flex items-center gap-2 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500" /> Presets Pengisian Cepat
          </h3>
          <p className="text-[11px] text-slate-500 font-semibold mt-0.5">Mempercepat input data dengan template klinis standar</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('sehat_anak')}
            className="px-3 py-1.5 bg-emerald-100/50 hover:bg-emerald-100 border border-emerald-200/50 text-emerald-800 text-[11px] font-bold rounded-xl transition cursor-pointer hover:scale-105"
          >
            Anak Sehat (8th)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('karies_anak')}
            className="px-3 py-1.5 bg-rose-100/50 hover:bg-rose-100 border border-rose-200/50 text-rose-800 text-[11px] font-bold rounded-xl transition cursor-pointer hover:scale-105"
          >
            Anak Karies (7th)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('sehat_dewasa')}
            className="px-3 py-1.5 bg-indigo-100/50 hover:bg-indigo-100 border border-indigo-200/50 text-indigo-800 text-[11px] font-bold rounded-xl transition cursor-pointer hover:scale-105"
          >
            Dewasa Sehat (28th)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('karies_dewasa')}
            className="px-3 py-1.5 bg-amber-100/50 hover:bg-amber-100 border border-amber-200/50 text-amber-800 text-[11px] font-bold rounded-xl transition cursor-pointer hover:scale-105"
          >
            Dewasa Karies (35th)
          </button>
        </div>
      </div>

      {/* Asisten Suara Asepsis */}
      <div className="glass-panel rounded-3xl border border-white/45 p-5 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-2xl border transition-all ${voiceActive ? 'bg-rose-500 text-white border-rose-400 animate-pulse' : 'bg-white/50 text-slate-500 border-white/60'}`}>
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-indigo-950 uppercase tracking-wider">Asisten Suara Asepsis (Hands-Free)</h3>
                {voiceActive ? (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-300"></span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-semibold mt-0.5">Isi odontogram & checklist secara hands-free tanpa menyentuh perangkat</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            {/* Toggle TTS */}
            <button
              type="button"
              onClick={() => setTtsEnabled(!ttsEnabled)}
              className={`p-2.5 rounded-xl border transition-all shadow-2xs cursor-pointer ${ttsEnabled ? 'bg-indigo-50 border-indigo-200/50 text-indigo-700 hover:bg-indigo-100' : 'bg-white/40 border-white/40 text-slate-400 hover:bg-white/60'}`}
              title={ttsEnabled ? 'Suara konfirmasi aktif' : 'Suara konfirmasi nonaktif'}
            >
              {ttsEnabled ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5" />}
            </button>

            {/* Toggle Active */}
            <button
              type="button"
              onClick={() => {
                const nextState = !voiceActive;
                setVoiceActive(nextState);
                if (nextState) {
                  speakFeedback("Asisten suara asepsis diaktifkan. Silakan berikan perintah.");
                } else {
                  speakFeedback("Asisten suara dinonaktifkan.");
                }
              }}
              className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-sm transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                voiceActive 
                  ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-rose-500/10' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/10'
              }`}
            >
              {voiceActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {voiceActive ? 'Matikan Suara' : 'Aktifkan Suara'}
            </button>
          </div>
        </div>

        {/* Live status when active */}
        {voiceActive && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
            {/* Live Transcript */}
            <div className="bg-slate-900/10 border border-white/35 p-3.5 rounded-2xl flex items-start gap-3">
              <div className="mt-1 flex h-2 w-2 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </div>
              <div className="flex-1 space-y-1">
                <span className="block text-[9px] font-black text-slate-500 uppercase tracking-widest">Mendengarkan...</span>
                <p className="text-xs font-bold text-indigo-950 italic">
                  {transcript ? `"${transcript}"` : 'Ucapkan perintah seperti "gigi satu delapan karies", "gusi berdarah", atau "simpan data"...'}
                </p>
              </div>
            </div>

            {/* Last command logs */}
            <div className="bg-white/40 border border-white/45 p-3.5 rounded-2xl space-y-2">
              <span className="block text-[9px] font-black text-slate-500 uppercase tracking-widest">Riwayat Perintah Berhasil</span>
              <div className="space-y-1.5 max-h-20 overflow-y-auto">
                {voiceLog.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Belum ada perintah yang terekam.</p>
                ) : (
                  voiceLog.map((log, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[11px] font-bold text-indigo-950">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{log}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Cheat sheet button & pane */}
        <div className="border-t border-white/20 pt-2.5">
          <button
            type="button"
            onClick={() => setShowVoiceGuide(!showVoiceGuide)}
            className="flex items-center justify-between w-full text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-slate-700 transition cursor-pointer select-none"
          >
            <span className="flex items-center gap-1.5">📋 Cara Kerja & Panduan Perintah Suara</span>
            {showVoiceGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showVoiceGuide && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-3.5 text-slate-600 text-xs font-semibold animate-fadeIn">
              <div className="bg-white/20 border border-white/25 p-3 rounded-2xl space-y-1.5">
                <span className="block text-[9px] font-black text-indigo-900 uppercase tracking-wider">1. Mengisi Odontogram</span>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Ucapkan <strong className="text-slate-700">"Gigi [Nomor] [Kondisi]"</strong>.
                  <br />Contoh:
                  <br />• <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"gigi delapan belas sehat"</code>
                  <br />• <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"gigi satu satu karies"</code>
                  <br />• <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"gigi lima lima tambal"</code>
                </p>
              </div>

              <div className="bg-white/20 border border-white/25 p-3 rounded-2xl space-y-1.5">
                <span className="block text-[9px] font-black text-indigo-900 uppercase tracking-wider">2. Kondisi Gigi & Kode</span>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  <strong className="text-slate-700">Gigi Tetap:</strong> sehat (0), karies (1), tumpat karies (2), tumpat (3), cabut karies (4), cabut lain (5), sealant (6), protesa (7), tidak tumbuh (8), lain-lain (9).
                  <br /><strong className="text-slate-700">Gigi Sulung:</strong> sehat (a), karies (b), tumpat karies (c), d, e, f, g, h, i, j.
                </p>
              </div>

              <div className="bg-white/20 border border-white/25 p-3 rounded-2xl space-y-1.5">
                <span className="block text-[9px] font-black text-indigo-900 uppercase tracking-wider">3. Form & Penyimpanan</span>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  • <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"gusi berdarah"</code> / <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"gusi sehat"</code>
                  <br />• <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"lesi mukosa"</code> / <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"lesi normal"</code>
                  <br />• <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"perawatan segera"</code>
                  <br />• <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"rujuk puskesmas"</code>
                  <br />• <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"simpan"</code> / <code className="bg-white/40 px-1 py-0.5 rounded text-indigo-900 font-bold">"simpan data"</code>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom 1 (Sidebar): Identitas & Rencana Tindak Lanjut */}
        <div className="space-y-6 lg:col-span-1">
          {/* Identitas Card */}
          <div className="glass-panel rounded-3xl border border-white/40 p-5 shadow-md space-y-4">
            <div className="flex items-center justify-between border-b border-white/20 pb-3">
              <h3 className="text-sm font-black text-indigo-950 flex items-center gap-2 uppercase tracking-wider">
                <Smile className="w-5 h-5 text-indigo-600" /> I. Identitas Responden
              </h3>
              <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border shadow-2xs ${
                integrityScore === 100 
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800' 
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-800'
              }`}>
                {validFieldsCount}/{totalRequiredFields} Valid ({integrityScore}%)
              </span>
            </div>

            {/* Real-time Data Integrity Meter */}
            <div className={`p-3 rounded-2xl border transition-all duration-300 ${
              integrityScore === 100 
                ? 'bg-emerald-500/10 border-emerald-500/30' 
                : 'bg-amber-500/10 border-amber-500/30'
            }`}>
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5 text-indigo-950">
                  <ShieldAlert className={`w-3.5 h-3.5 ${integrityScore === 100 ? 'text-emerald-600' : 'text-amber-600'}`} />
                  Integritas Data Medis
                </span>
                <span className={integrityScore === 100 ? 'text-emerald-800 font-black' : 'text-amber-800 font-bold'}>
                  {integrityScore === 100 ? 'Siap Disimpan Ke Cloud' : 'Lengkapi Field Bermarkers Merah'}
                </span>
              </div>
              <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 rounded-full ${integrityScore === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} 
                  style={{ width: `${integrityScore}%` }}
                />
              </div>
            </div>
            
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                    Nama / Kode Responden <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valNama, "Valid", "Min 2 Karakter")}
                </div>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                  className={getInputValidationClass(valNama, "placeholder-slate-400 font-medium")}
                  placeholder="Nama Lengkap / Anonim"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Umur (Tahun) <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valUmur, "Valid", "1-120 Thn")}
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="150"
                    required
                    value={umur || ''}
                    onChange={e => handleAgeChange(parseInt(e.target.value) || 0)}
                    className={getInputValidationClass(valUmur, "font-bold font-mono")}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Jenis Kelamin <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valJenisKelamin)}
                  </div>
                  <select
                    value={jenisKelamin}
                    onChange={e => setJenisKelamin(e.target.value as any)}
                    className={getInputValidationClass(valJenisKelamin, "font-bold cursor-pointer")}
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                    Pendidikan Terakhir / Orang Tua <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valPendidikan)}
                </div>
                <select
                  value={pendidikan}
                  onChange={e => setPendidikan(e.target.value as any)}
                  className={getInputValidationClass(valPendidikan, "font-bold cursor-pointer")}
                >
                  <option value="Tidak Sekolah">Tidak Sekolah / Belum Sekolah</option>
                  <option value="SD">SD / Sederajat</option>
                  <option value="SMP">SMP / Sederajat</option>
                  <option value="SMA">SMA / Sederajat</option>
                  <option value="Diploma">Diploma (D1/D2/D3)</option>
                  <option value="S1/D4">Sarjana / Diploma 4 (S1/D4)</option>
                  <option value="S2">Magister (S2)</option>
                  <option value="S3">Doktor (S3)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                    Pekerjaan / Orang Tua <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valPekerjaan)}
                </div>
                <select
                  value={pekerjaan}
                  onChange={e => setPekerjaan(e.target.value as any)}
                  className={getInputValidationClass(valPekerjaan, "font-bold cursor-pointer")}
                >
                  <option value="TIDAK BEKERJA">Tidak Bekerja / Balita</option>
                  <option value="PELAJAR/MAHASISWA">Pelajar / Mahasiswa</option>
                  <option value="PEGAWAI SWASTA">Pegawai Swasta</option>
                  <option value="WIRASWASTA/WIRAUSAHA">Wiraswasta / Wirausaha</option>
                  <option value="PENGURUS/IBU RUMAH TANGGA">Pengurus Rumah Tangga / IRT</option>
                  <option value="ASN/PNS/PPPK">ASN / PNS / PPPK</option>
                  <option value="TNI/POLRI">TNI / POLRI</option>
                  <option value="PEGAWAI BUMN">Pegawai BUMN</option>
                  <option value="ASISTEN RUMAH TANGGA">Asisten Rumah Tangga</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                    Sekolah / Instansi <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valSekolah, "Valid", "Min 2 Karakter")}
                </div>
                <input
                  type="text"
                  required
                  value={sekolah}
                  onChange={e => setSekolah(e.target.value)}
                  className={getInputValidationClass(valSekolah, "font-medium")}
                  placeholder="Contoh: SD Negeri 01"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                    Wilayah Kerja Puskesmas <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valWilayah, "Valid", "Min 2 Karakter")}
                </div>
                <input
                  type="text"
                  required
                  value={wilayah}
                  onChange={e => setWilayah(e.target.value)}
                  className={getInputValidationClass(valWilayah, "font-medium")}
                  placeholder="Contoh: Puskesmas Margahayu"
                />
              </div>

              {/* New Patient Identity Fields */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-indigo-950/5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Berat (Kg) <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valBeratBadan, "Valid", ">0 Kg")}
                  </div>
                  <input
                    type="number"
                    min="1"
                    required
                    value={beratBadan}
                    onChange={e => setBeratBadan(e.target.value === '' ? '' : Number(e.target.value))}
                    className={getInputValidationClass(valBeratBadan, "font-bold")}
                    placeholder="Contoh: 50"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Tinggi (Cm) <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valTinggiBadan, "Valid", ">0 Cm")}
                  </div>
                  <input
                    type="number"
                    min="1"
                    required
                    value={tinggiBadan}
                    onChange={e => setTinggiBadan(e.target.value === '' ? '' : Number(e.target.value))}
                    className={getInputValidationClass(valTinggiBadan, "font-bold")}
                    placeholder="Contoh: 160"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                    Nomor HP <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valNomorHp, "Valid", "Min 8 Angka")}
                </div>
                <input
                  type="tel"
                  required
                  value={nomorHp}
                  onChange={e => setNomorHp(e.target.value)}
                  className={getInputValidationClass(valNomorHp, "font-mono")}
                  placeholder="Contoh: 0812XXXXXXXX"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Agama <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valAgama, "Valid", "Pilih")}
                  </div>
                  <select
                    value={agama}
                    required
                    onChange={e => setAgama(e.target.value)}
                    className={getInputValidationClass(valAgama, "font-bold cursor-pointer")}
                  >
                    <option value="">-- Pilih Agama --</option>
                    <option value="Islam">Islam</option>
                    <option value="Kristen Protestan">Kristen Protestan</option>
                    <option value="Katolik">Katolik</option>
                    <option value="Hindu">Hindu</option>
                    <option value="Buddha">Buddha</option>
                    <option value="Khonghucu">Khonghucu</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Suku <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valSuku, "Valid", "Wajib")}
                  </div>
                  <input
                    type="text"
                    required
                    value={suku}
                    onChange={e => setSuku(e.target.value)}
                    className={getInputValidationClass(valSuku, "font-medium")}
                    placeholder="Contoh: Sunda"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                    Kewarganegaraan / Bangsa <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valBangsa, "Valid", "Wajib")}
                </div>
                <input
                  type="text"
                  required
                  value={bangsa}
                  onChange={e => setBangsa(e.target.value)}
                  className={getInputValidationClass(valBangsa, "font-medium")}
                  placeholder="Contoh: Indonesia"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Tempat Lahir <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valTempatLahir, "Valid", "Wajib")}
                  </div>
                  <input
                    type="text"
                    required
                    value={tempatLahir}
                    onChange={e => setTempatLahir(e.target.value)}
                    className={getInputValidationClass(valTempatLahir, "font-medium")}
                    placeholder="Tempat Lahir"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1">
                      Tanggal Lahir <span className="text-rose-600 font-extrabold text-xs">*</span>
                    </label>
                    {renderValBadge(valTanggalLahir, "Valid", "Pilih Tgl")}
                  </div>
                  <input
                    type="date"
                    required
                    value={tanggalLahir}
                    onChange={e => setTanggalLahir(e.target.value)}
                    className={getInputValidationClass(valTanggalLahir, "font-medium")}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-1 text-rose-700">
                    Alergi Pasien <span className="text-rose-600 font-extrabold text-xs">*</span>
                  </label>
                  {renderValBadge(valAlergi, "Valid", "Wajib")}
                </div>
                <input
                  type="text"
                  required
                  value={alergi}
                  onChange={e => setAlergi(e.target.value)}
                  className={getInputValidationClass(valAlergi, "font-medium")}
                  placeholder="Contoh: Alergi Obat Penisilin atau 'Tidak Ada'"
                />
              </div>
            </div>
          </div>

          {/* Mukosa & RTL Card */}
          <div className="glass-panel rounded-3xl border border-white/40 p-5 shadow-md space-y-4">
            <h3 className="text-sm font-black text-indigo-950 border-b border-white/20 pb-3 flex items-center gap-2 uppercase tracking-wider">
              <HeartPulse className="w-5 h-5 text-rose-500" /> IV. Mukosa & Tindak Lanjut
            </h3>

            <div className="space-y-4">
              {/* Mukosa Checks */}
              <div className="space-y-2">
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Keadaan Mukosa Oral</span>
                <label className="flex items-center gap-3 p-3 bg-white/30 border border-white/40 rounded-xl hover:bg-white/50 transition duration-150 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={gusiBerdarah}
                    onChange={e => setGusiBerdarah(e.target.checked)}
                    className="w-4.5 h-4.5 rounded-md border-white/50 text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-xs font-bold text-slate-700">Gusi Berdarah (BOP)</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white/30 border border-white/40 rounded-xl hover:bg-white/50 transition duration-150 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={lesiMukosaOral}
                    onChange={e => setLesiMukosaOral(e.target.checked)}
                    className="w-4.5 h-4.5 rounded-md border-white/50 text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-xs font-bold text-slate-700">Lesi Mukosa Oral</span>
                </label>
              </div>

              {/* RTL Checks */}
              <div className="space-y-2 border-t border-white/20 pt-4">
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Rencana Perawatan Gigi</span>
                
                <label className="flex items-center gap-3 p-3 bg-white/30 border border-white/40 rounded-xl hover:bg-white/50 transition duration-150 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={perluPerawatanSegera}
                    onChange={e => setPerluPerawatanSegera(e.target.checked)}
                    className="w-4.5 h-4.5 rounded-md border-white/50 text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-xs font-bold text-slate-700">Perlu Perawatan Segera</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white/30 border border-white/40 rounded-xl hover:bg-white/50 transition duration-150 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={perluPerawatanTidakSegera}
                    onChange={e => setPerluPerawatanTidakSegera(e.target.checked)}
                    className="w-4.5 h-4.5 rounded-md border-white/50 text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-xs font-bold text-slate-700">Perlu Perawatan Tidak Segera</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white/30 border border-white/40 rounded-xl hover:bg-white/50 transition duration-150 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={perluDirujuk}
                    onChange={e => {
                      setPerluDirujuk(e.target.checked);
                      if (!e.target.checked) setDirujukKe('tidak_dirujuk');
                      else if (dirujukKe === 'tidak_dirujuk') setDirujukKe('puskesmas');
                    }}
                    className="w-4.5 h-4.5 rounded-md border-white/50 text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-xs font-bold text-slate-700">Perlu Dirujuk</span>
                </label>

                {perluDirujuk && (
                  <div className="pl-6 pt-1 animate-fadeIn">
                    <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-widest">Tempat Rujukan Terpilih</label>
                    <select
                      value={dirujukKe}
                      onChange={handleReferralChange}
                      className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                    >
                      <option value="puskesmas">Puskesmas Kecamatan</option>
                      <option value="rs_umum">Rumah Sakit Umum (RSUD)</option>
                      <option value="rsgm_rskgm">RS Gigi & Mulut (RSGM)</option>
                      <option value="klinik_pratama">Klinik Pratama</option>
                      <option value="klinik_utama">Klinik Utama</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Kolom 2 & 3 (Main): Odontogram & Summary Cards */}
        <div className="lg:col-span-2 space-y-6">
          {/* Visual Odontogram */}
          <Odontogram teethStatus={teethStatus} onChange={handleToothChange} />

          {/* Aggregates Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Gigi Sulung Summary */}
            <div className="glass-panel rounded-3xl border border-white/40 p-5 shadow-md space-y-4">
              <div className="border-b border-white/20 pb-3 flex items-center justify-between">
                <h3 className="text-sm font-black text-indigo-950 flex items-center gap-2 uppercase tracking-wider">
                  <Activity className="w-5 h-5 text-emerald-600" /> II. Gigi Sulung Summary
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black bg-emerald-100/70 text-emerald-800 border border-emerald-300/60 px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs">
                    <Check className="w-3 h-3 text-emerald-600" /> Max 4/komponen
                  </span>
                  <span className="bg-emerald-100/50 border border-emerald-200/20 text-emerald-800 text-xs font-black font-mono px-2.5 py-1 rounded-xl">
                    def-t: {deft}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 font-semibold">Tabel rekapitulasi kondisi gigi sulung responden (komponen indeks tervalidasi 0-4):</p>

              <div className="space-y-2">
                <ToothAdjuster label="Sehat" type="sulung" field="sehat" value={gigiSulung.sehat} />
                <ToothAdjuster label="Gigi Berlubang / Karies (d)" type="sulung" field="karies" value={gigiSulung.karies} isIndexComponent={true} />
                <ToothAdjuster label="Gigi Dicabut karena Karies (e)" type="sulung" field="dicabutKaries" value={gigiSulung.dicabutKaries} isIndexComponent={true} />
                <ToothAdjuster label="Tumpatan Tanpa Karies (f)" type="sulung" field="tumpatanTanpaKaries" value={gigiSulung.tumpatanTanpaKaries} isIndexComponent={true} />
                <ToothAdjuster label="Tumpatan Dengan Karies" type="sulung" field="tumpatanKaries" value={gigiSulung.tumpatanKaries} isIndexComponent={true} />
                
                <div className="border-t border-white/20 my-3 pt-3">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2.5">Parameter Lain</span>
                  <ToothAdjuster label="Dicabut Sebab Lain" type="sulung" field="dicabutSebabLain" value={gigiSulung.dicabutSebabLain} />
                  <ToothAdjuster label="Fissure Sealant" type="sulung" field="fissureSealant" value={gigiSulung.fissureSealant} />
                  <ToothAdjuster label="Protesa Cekat/Crown" type="sulung" field="protesaCekat" value={gigiSulung.protesaCekat} />
                  <ToothAdjuster label="Tidak Tumbuh" type="sulung" field="tidakTumbuh" value={gigiSulung.tidakTumbuh} />
                  <ToothAdjuster label="Lain-lain" type="sulung" field="lainLain" value={gigiSulung.lainLain} />
                </div>
              </div>
            </div>

            {/* Gigi Tetap Summary */}
            <div className="glass-panel rounded-3xl border border-white/40 p-5 shadow-md space-y-4">
              <div className="border-b border-white/20 pb-3 flex items-center justify-between">
                <h3 className="text-sm font-black text-indigo-950 flex items-center gap-2 uppercase tracking-wider">
                  <ShieldAlert className="w-5 h-5 text-indigo-600" /> III. Gigi Tetap Summary
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black bg-indigo-100/70 text-indigo-800 border border-indigo-300/60 px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs">
                    <Check className="w-3 h-3 text-indigo-600" /> Max 4/komponen
                  </span>
                  <span className="bg-indigo-100/50 border border-indigo-200/20 text-indigo-800 text-xs font-black font-mono px-2.5 py-1 rounded-xl">
                    DMF-T: {dmft}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 font-semibold">Tabel rekapitulasi kondisi gigi tetap responden (komponen indeks tervalidasi 0-4):</p>

              <div className="space-y-2">
                <ToothAdjuster label="Sehat" type="tetap" field="sehat" value={gigiTetap.sehat} />
                <ToothAdjuster label="Gigi Berlubang / Karies (D)" type="tetap" field="karies" value={gigiTetap.karies} isIndexComponent={true} />
                <ToothAdjuster label="Gigi Dicabut karena Karies (M)" type="tetap" field="dicabutKaries" value={gigiTetap.dicabutKaries} isIndexComponent={true} />
                <ToothAdjuster label="Tumpatan Tanpa Karies (F)" type="tetap" field="tumpatanTanpaKaries" value={gigiTetap.tumpatanTanpaKaries} isIndexComponent={true} />
                <ToothAdjuster label="Tumpatan Dengan Karies" type="tetap" field="tumpatanKaries" value={gigiTetap.tumpatanKaries} isIndexComponent={true} />

                <div className="border-t border-white/20 my-3 pt-3">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2.5">Parameter Lain</span>
                  <ToothAdjuster label="Dicabut Sebab Lain" type="tetap" field="dicabutSebabLain" value={gigiTetap.dicabutSebabLain} />
                  <ToothAdjuster label="Fissure Sealant" type="tetap" field="fissureSealant" value={gigiTetap.fissureSealant} />
                  <ToothAdjuster label="Protesa Cekat/Crown" type="tetap" field="protesaCekat" value={gigiTetap.protesaCekat} />
                  <ToothAdjuster label="Tidak Tumbuh" type="tetap" field="tidakTumbuh" value={gigiTetap.tidakTumbuh} />
                  <ToothAdjuster label="Lain-lain" type="tetap" field="lainLain" value={gigiTetap.lainLain} />
                </div>
              </div>
            </div>
          </div>

          {/* V. PEMERIKSAAN GIGI KLINIS & INDEKS OTOMATIS */}
          <div className="glass-panel rounded-3xl border border-white/40 p-6 shadow-md space-y-6 animate-fadeIn">
            <div className="border-b border-white/20 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-xs font-black text-indigo-950 flex items-center gap-2 uppercase tracking-wider">
                <HeartPulse className="w-5 h-5 text-indigo-600" /> V. Pemeriksaan Gigi Klinis & Indeks Otomatis
              </h3>
              
              <button
                type="button"
                onClick={() => setShowAIScannerModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-black text-xs flex items-center gap-2 shadow-md hover:scale-[1.02] transition cursor-pointer self-start sm:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                <span>Pindai Plak Kamera AI</span>
              </button>
            </div>

            {/* AI Plaque Scanner Modal Popup */}
            {showAIScannerModal && (
              <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
                <div className="bg-white rounded-3xl max-w-5xl w-full p-6 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
                        <Camera className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 text-base">Asisten Deteksi Plak & OHI-S Kamera AI</h3>
                        <p className="text-xs text-slate-500 font-medium">Ambil foto atau unggah gambar untuk otomatis mengisi indeks kebersihan mulut</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAIScannerModal(false)}
                      className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <AIPlaqueScanner
                    patientName={nama || 'Pasien Tanpa Nama'}
                    patientAge={typeof umur === 'number' ? umur : parseInt(String(umur)) || undefined}
                    patientGender={jenisKelamin}
                    onApplyToForm={(result) => {
                      setDebrisIndex(result.debrisIndexEst);
                      setCalculusIndex(result.calculusIndexEst);
                      setShowAIScannerModal(false);
                      showExportToast('Skor Debris (DI-S) & Kalkulus (CI-S) AI berhasil diterapkan!', 'success');
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Debris Index (DI) Slider / Number */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <span>Debris Index (DI)</span>
                  <span className="font-mono text-xs font-black text-indigo-950">{debrisIndex.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="3"
                  step="0.1"
                  value={debrisIndex}
                  onChange={e => setDebrisIndex(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                />
                <span className="block text-[9px] text-slate-400 font-semibold leading-relaxed">Derajat akumulasi debris lunak pada gigi indeks (Skala 0 - 3)</span>
              </div>

              {/* Calculus Index (CI) Slider / Number */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <span>Calculus Index (CI)</span>
                  <span className="font-mono text-xs font-black text-indigo-950">{calculusIndex.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="3"
                  step="0.1"
                  value={calculusIndex}
                  onChange={e => setCalculusIndex(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                />
                <span className="block text-[9px] text-slate-400 font-semibold leading-relaxed">Derajat akumulasi karang gigi keras pada gigi indeks (Skala 0 - 3)</span>
              </div>

              {/* Live computed OHI-S Score & Kategori */}
              <div className="bg-white/40 border border-white/50 p-3 rounded-2xl flex flex-col justify-between shadow-2xs">
                <span className="block text-[9px] font-black text-slate-500 uppercase tracking-widest">Skor OHI-S Terkalkulasi</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-2xl font-black text-indigo-950 font-mono">{(debrisIndex + calculusIndex).toFixed(1)}</span>
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-xl border ${
                    (debrisIndex + calculusIndex) <= 1.2 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                      : (debrisIndex + calculusIndex) <= 3.0 
                        ? 'bg-amber-50 text-amber-700 border-amber-200' 
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {(debrisIndex + calculusIndex) <= 1.2 ? 'BAIK' : (debrisIndex + calculusIndex) <= 3.0 ? 'SEDANG' : 'BURUK'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-indigo-950/5">
              {/* CPI Score */}
              <div className="md:col-span-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">CPI Score (0 - 4)</label>
                <select
                  value={cpiScore}
                  onChange={e => setCpiScore(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="0">0 - Sehat</option>
                  <option value="1">1 - Pendarahan BOP</option>
                  <option value="2">2 - Karang Gigi</option>
                  <option value="3">3 - Saku 4-5 mm</option>
                  <option value="4">4 - Saku &ge; 6 mm</option>
                </select>
              </div>

              {/* Pathological Checkboxes */}
              <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="flex items-center gap-2.5 p-2 bg-white/35 border border-white/40 rounded-xl hover:bg-white/50 transition cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={gingivitis}
                    onChange={e => setGingivitis(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-[11px] font-bold text-slate-700 leading-tight">Gingivitis</span>
                </label>

                <label className="flex items-center gap-2.5 p-2 bg-white/35 border border-white/40 rounded-xl hover:bg-white/50 transition cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={fluorosis}
                    onChange={e => setFluorosis(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-[11px] font-bold text-slate-700 leading-tight">Fluorosis</span>
                </label>

                <label className="flex items-center gap-2.5 p-2 bg-white/35 border border-white/40 rounded-xl hover:bg-white/50 transition cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={maloklusi}
                    onChange={e => setMaloklusi(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-[11px] font-bold text-slate-700 leading-tight">Maloklusi</span>
                </label>

                <label className="flex items-center gap-2.5 p-2 bg-white/35 border border-white/40 rounded-xl hover:bg-white/50 transition cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={stomatitis}
                    onChange={e => setStomatitis(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-white/20"
                  />
                  <span className="text-[11px] font-bold text-slate-700 leading-tight">Stomatitis</span>
                </label>
              </div>
            </div>

            {/* Diagnostic & Textarea Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-indigo-950/5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Keluhan Utama</label>
                <textarea
                  value={keluhanUtama}
                  onChange={e => setKeluhanUtama(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-medium focus:outline-none transition-all placeholder-slate-400 min-h-[50px] resize-y"
                  placeholder="Deskripsikan keluhan utama pasien..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Diagnosis Gigi & Mulut</label>
                <textarea
                  value={diagnosis}
                  onChange={e => setDiagnosis(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-medium focus:outline-none transition-all placeholder-slate-400 min-h-[50px] resize-y"
                  placeholder="Masukkan diagnosis klinis lengkap..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Rencana Perawatan</label>
                <textarea
                  value={rencanaPerawatan}
                  onChange={e => setRencanaPerawatan(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-medium focus:outline-none transition-all placeholder-slate-400 min-h-[50px] resize-y"
                  placeholder="Rencana konservasi, periodonsia, atau rujukan..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Catatan Pemeriksaan</label>
                <textarea
                  value={catatanPemeriksaan}
                  onChange={e => setCatatanPemeriksaan(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-medium focus:outline-none transition-all placeholder-slate-400 min-h-[50px] resize-y"
                  placeholder="Catatan tambahan surveyor..."
                />
              </div>
            </div>
          </div>

          {/* VI. PEMERIKSAAN JARINGAN LUNAK (SOFT TISSUE EXAMINATION) */}
          <div className="glass-panel rounded-3xl border border-white/40 p-6 shadow-md space-y-6 animate-fadeIn">
            <div className="border-b border-white/20 pb-3 flex items-center justify-between">
              <h3 className="text-xs font-black text-indigo-950 flex items-center gap-2 uppercase tracking-wider">
                <HeartPulse className="w-5 h-5 text-rose-600" /> VI. Pemeriksaan Jaringan Lunak (Soft Tissue Examination)
              </h3>
              <span className="bg-rose-100/50 border border-rose-200/20 text-rose-800 text-[10px] font-black uppercase px-2.5 py-1 rounded-xl">
                15 Regio Mukosa Oral
              </span>
            </div>

            <p className="text-[11px] text-slate-500 font-semibold">Tentukan kondisi klinis dari masing-masing regio di bawah ini:</p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SOFT_TISSUE_LOCATIONS.map(({ key, label }) => {
                const item = softTissueExam[key];
                const isLesiLainnya = item.status === 'Lesi lainnya';

                return (
                  <div key={key} className="p-4 bg-white/45 border border-white/40 rounded-2xl space-y-3 shadow-3xs hover:shadow-2xs transition-all flex flex-col justify-between">
                    <div>
                      <label className="block text-[10px] font-bold text-indigo-950 uppercase tracking-wider mb-1.5">{label}</label>
                      <select
                        value={item.status}
                        onChange={e => {
                          const status = e.target.value as any;
                          setSoftTissueExam(prev => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              status
                            }
                          }));
                        }}
                        className={`w-full px-3 py-2 bg-white/70 border rounded-xl text-xs font-bold focus:outline-none transition-all cursor-pointer ${
                          item.status === 'Normal' 
                            ? 'border-emerald-200 text-emerald-800 bg-emerald-50/10' 
                            : 'border-rose-200 text-rose-800 bg-rose-50/10'
                        }`}
                      >
                        <option value="Normal">Normal</option>
                        <option value="Ulkus">Ulkus</option>
                        <option value="Stomatitis">Stomatitis</option>
                        <option value="Kandidiasis">Kandidiasis</option>
                        <option value="Leukoplakia">Leukoplakia</option>
                        <option value="Eritroplakia">Eritroplakia</option>
                        <option value="Lichen planus">Lichen planus</option>
                        <option value="Trauma">Trauma</option>
                        <option value="Pembengkakan">Pembengkakan</option>
                        <option value="Massa/benjolan">Massa/benjolan</option>
                        <option value="Pigmentasi">Pigmentasi</option>
                        <option value="Lesi lainnya">Lesi lainnya</option>
                      </select>
                    </div>

                    {isLesiLainnya && (
                      <div className="pt-3 border-t border-dashed border-slate-300 space-y-2.5 animate-fadeIn">
                        <p className="text-[9px] font-black text-rose-700 uppercase tracking-widest">Detail Lesi Lainnya:</p>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Lokasi Lesi</label>
                            <input
                              type="text"
                              value={item.detail?.lokasiLesi || ''}
                              onChange={e => {
                                const val = e.target.value;
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, lokasiLesi: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                              placeholder="Regio detail"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Ukuran (mm/cm)</label>
                            <input
                              type="text"
                              value={item.detail?.ukuran || ''}
                              onChange={e => {
                                const val = e.target.value;
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, ukuran: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                              placeholder="Contoh: 5 mm"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Warna</label>
                            <input
                              type="text"
                              value={item.detail?.warna || ''}
                              onChange={e => {
                                const val = e.target.value;
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, warna: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                              placeholder="Merah, putih, dll"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Bentuk</label>
                            <input
                              type="text"
                              value={item.detail?.bentuk || ''}
                              onChange={e => {
                                const val = e.target.value;
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, bentuk: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                              placeholder="Bulat, ireguler, dll"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Permukaan</label>
                            <input
                              type="text"
                              value={item.detail?.permukaan || ''}
                              onChange={e => {
                                const val = e.target.value;
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, permukaan: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                              placeholder="Halus, kasar, berbenjol"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Batas Lesi</label>
                            <input
                              type="text"
                              value={item.detail?.batasLesi || ''}
                              onChange={e => {
                                const val = e.target.value;
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, batasLesi: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                              placeholder="Jelas, tidak jelas"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Konsistensi</label>
                            <input
                              type="text"
                              value={item.detail?.konsistensi || ''}
                              onChange={e => {
                                const val = e.target.value;
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, konsistensi: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                              placeholder="Kenyal, keras, lunak"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nyeri</label>
                            <select
                              value={item.detail?.nyeri || 'Tidak'}
                              onChange={e => {
                                const val = e.target.value as 'Ya' | 'Tidak';
                                setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, nyeri: val } }
                                }));
                              }}
                              className="w-full px-2 py-1 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-bold focus:outline-none cursor-pointer"
                            >
                              <option value="Ya">Ya</option>
                              <option value="Tidak">Tidak</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Lama Keluhan</label>
                          <input
                            type="text"
                            value={item.detail?.lamaKeluhan || ''}
                            onChange={e => {
                              const val = e.target.value;
                              setSoftTissueExam(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], detail: { ...prev[key].detail!, lamaKeluhan: val } }
                              }));
                            }}
                            className="w-full px-2 py-1.5 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                            placeholder="Contoh: Sudah 3 hari"
                          />
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                            <span>Foto Lesi</span>
                            {item.detail?.fotoLesi && <span className="text-[8px] font-extrabold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded">Tersimpan</span>}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={e => handleImageUpload(key, e)}
                              className="hidden"
                              id={`file-upload-${key}`}
                            />
                            <label
                              htmlFor={`file-upload-${key}`}
                              className="flex-1 text-center py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] font-bold hover:bg-slate-50 cursor-pointer transition flex items-center justify-center gap-1.5 shadow-3xs"
                            >
                              <UploadCloud className="w-3.5 h-3.5 text-slate-500" /> Upload Foto
                            </label>
                          </div>
                          {item.detail?.fotoLesi && (
                            <img src={item.detail.fotoLesi} alt="Preview lesi" className="mt-1.5 h-16 w-full object-cover rounded-lg border border-slate-200" referrerPolicy="no-referrer" />
                          )}
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider mb-1">Catatan</label>
                          <textarea
                            value={item.detail?.catatan || ''}
                            onChange={e => {
                              const val = e.target.value;
                              setSoftTissueExam(prev => ({
                                ...prev,
                                [key]: { ...prev[key], detail: { ...prev[key].detail!, catatan: val } }
                              }));
                            }}
                            className="w-full px-2 py-1.5 bg-white/80 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none min-h-[40px] resize-y"
                            placeholder="Catatan lesi tambahan..."
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* VII. PEMERIKSAAN KLINIS EKSTENSIF TAMBAHAN */}
          <div className="glass-panel rounded-3xl border border-white/40 p-6 shadow-md space-y-6 animate-fadeIn">
            <div className="border-b border-white/20 pb-3 flex items-center justify-between">
              <h3 className="text-xs font-black text-indigo-950 flex items-center gap-2 uppercase tracking-wider">
                <ShieldAlert className="w-5 h-5 text-indigo-600" /> VII. Pemeriksaan Klinis Ekstensif Tambahan
              </h3>
              <span className="bg-indigo-100/50 border border-indigo-200/20 text-indigo-800 text-[10px] font-black uppercase px-2.5 py-1 rounded-xl">
                Lengkap & Presisi
              </span>
            </div>

            <p className="text-[11px] text-slate-500 font-semibold">Tentukan kondisi klinis dari sistem pendukung dan kelainan dental lainnya:</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {/* Bibir */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Bibir</label>
                <select
                  value={bibir}
                  onChange={e => setBibir(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Normal</option>
                  <option value="Kering">Kering</option>
                  <option value="Pecah-pecah">Pecah-pecah</option>
                  <option value="Cheilitis">Cheilitis</option>
                  <option value="Lesi Lain">Lesi Lain</option>
                </select>
              </div>

              {/* Kelenjar Saliva */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kelenjar Saliva</label>
                <select
                  value={kelenjarSaliva}
                  onChange={e => setKelenjarSaliva(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Normal</option>
                  <option value="Sialadenitis">Sialadenitis</option>
                  <option value="Mucocele">Mucocele</option>
                  <option value="Xerostomia">Xerostomia</option>
                  <option value="Hiposalivasi">Hiposalivasi</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Sendi Temporomandibular (TMJ) */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Sendi Temporomandibular (TMJ)</label>
                <select
                  value={tmj}
                  onChange={e => setTmj(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Normal</option>
                  <option value="Nyeri (Clicking)">Nyeri (Clicking)</option>
                  <option value="Deviasi">Deviasi</option>
                  <option value="Dislokasi">Dislokasi</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Kelenjar Limfe */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kelenjar Limfe Kepala & Leher</label>
                <select
                  value={kelenjarLimfe}
                  onChange={e => setKelenjarLimfe(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Normal</option>
                  <option value="Limfadenitis">Limfadenitis</option>
                  <option value="Pembengkakan">Pembengkakan</option>
                  <option value="Nyeri Tekan">Nyeri Tekan</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Kalkulus */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kalkulus (Karang Gigi)</label>
                <select
                  value={kalkulusStatus}
                  onChange={e => setKalkulusStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Normal / Tidak Ada</option>
                  <option value="Supra-gingival">Supra-gingival</option>
                  <option value="Sub-gingival">Sub-gingival</option>
                  <option value="Supra & Sub-gingival">Supra & Sub-gingival</option>
                </select>
              </div>

              {/* Plak */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Plak Gigi</label>
                <select
                  value={plakStatus}
                  onChange={e => setPlakStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Normal / Tidak Ada</option>
                  <option value="Ringan">Ringan</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Berat">Berat</option>
                </select>
              </div>

              {/* Periodontitis */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Periodontitis</label>
                <select
                  value={periodontitisStatus}
                  onChange={e => setPeriodontitisStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Gingivitis-induced">Gingivitis-induced</option>
                  <option value="Periodontitis Ringan">Periodontitis Ringan</option>
                  <option value="Periodontitis Sedang">Periodontitis Sedang</option>
                  <option value="Periodontitis Berat">Periodontitis Berat</option>
                </select>
              </div>

              {/* Mobilitas Gigi */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Mobilitas Gigi</label>
                <select
                  value={mobilitasGigi}
                  onChange={e => setMobilitasGigi(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada</option>
                  <option value="Derajat 1">Derajat 1 (Horisontal &lt; 1mm)</option>
                  <option value="Derajat 2">Derajat 2 (Horisontal &gt; 1mm)</option>
                  <option value="Derajat 3">Derajat 3 (Vertikal & Horisontal)</option>
                </select>
              </div>

              {/* Poket Periodontal */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Poket Periodontal</label>
                <select
                  value={poketPeriodontal}
                  onChange={e => setPoketPeriodontal(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Normal (&lt; 3mm)</option>
                  <option value="Saku Dangkal (3-5mm)">Saku Dangkal (3-5mm)</option>
                  <option value="Saku Dalam (>= 6mm)">Saku Dalam (&ge; 6mm)</option>
                </select>
              </div>

              {/* Furkasi */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Keterlibatan Furkasi</label>
                <select
                  value={furkasiStatus}
                  onChange={e => setFurkasiStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Grade I">Grade I (Awal)</option>
                  <option value="Grade II">Grade II (Saku Buntu)</option>
                  <option value="Grade III">Grade III (Tembus)</option>
                </select>
              </div>

              {/* Abrasi */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Abrasi Gigi</label>
                <select
                  value={abrasiStatus}
                  onChange={e => setAbrasiStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Ringan (Email)">Ringan (Email)</option>
                  <option value="Sedang (Dentin)">Sedang (Dentin)</option>
                  <option value="Berat (Pulpa)">Berat (Pulpa)</option>
                </select>
              </div>

              {/* Atrisi */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Atrisi Gigi</label>
                <select
                  value={atrisiStatus}
                  onChange={e => setAtrisiStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Ringan">Ringan</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Berat">Berat</option>
                </select>
              </div>

              {/* Erosi */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Erosi Gigi</label>
                <select
                  value={erosiStatus}
                  onChange={e => setErosiStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Ringan">Ringan</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Berat">Berat</option>
                </select>
              </div>

              {/* Hipoplasia Email */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Hipoplasia Email</label>
                <select
                  value={hipoplasiaEmail}
                  onChange={e => setHipoplasiaEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Ringan">Ringan</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Berat">Berat</option>
                </select>
              </div>

              {/* Gigi Impaksi */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Gigi Impaksi</label>
                <select
                  value={gigiImpaksi}
                  onChange={e => setGigiImpaksi(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Molar 3 Bawah">Molar 3 Bawah</option>
                  <option value="Molar 3 Atas">Molar 3 Atas</option>
                  <option value="Kaning Atas">Kaning Atas</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Gigi Hilang */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Gigi Hilang</label>
                <select
                  value={gigiHilang}
                  onChange={e => setGigiHilang(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Parsial">Parsial</option>
                  <option value="Total (Anodontia)">Total (Anodontia)</option>
                </select>
              </div>

              {/* Gigi Supernumerary */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Gigi Supernumerary</label>
                <select
                  value={gigiSupernumerary}
                  onChange={e => setGigiSupernumerary(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada</option>
                  <option value="Mesiodens">Mesiodens</option>
                  <option value="Paramolar">Paramolar</option>
                  <option value="Distomolar">Distomolar</option>
                </select>
              </div>

              {/* Kelainan Perkembangan Gigi */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kelainan Perkembangan Gigi</label>
                <select
                  value={kelainanPerkembanganGigi}
                  onChange={e => setKelainanPerkembanganGigi(e.target.value)}
                  className="w-full px-3 py-2 bg-white/60 border border-white/55 rounded-xl text-slate-800 text-xs font-bold focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Normal">Tidak Ada Kelainan</option>
                  <option value="Peg-shaped">Peg-shaped</option>
                  <option value="Macrodontia">Macrodontia</option>
                  <option value="Microdontia">Microdontia</option>
                  <option value="Taurodontism">Taurodontism</option>
                  <option value="Amelogenesis Imperfecta">Amelogenesis Imperfecta</option>
                  <option value="Dentinogenesis Imperfecta">Dentinogenesis Imperfecta</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* Submit / Status Alert */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 glass-panel border border-white/40 rounded-3xl shadow-lg">
        <div className="flex items-center gap-3">
          <div className="bg-white/50 text-indigo-600 border border-white/60 p-2.5 rounded-2xl shadow-xs">
            <UserPlus className="w-5 h-5" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-indigo-950">Siap Menyimpan Responden?</h4>
              {lastAutoSaveTime && (
                <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                  <Check className="w-3 h-3 text-emerald-600" /> Auto-Saved {lastAutoSaveTime}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-semibold">Data akan tersinkronisasi ke seluruh surveyor yang aktif secara real-time.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={resetForm}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4.5 py-3 bg-white/50 hover:bg-white/80 text-slate-700 text-xs font-bold rounded-xl border border-white/50 shadow-xs cursor-pointer transition-all"
          >
            <RefreshCw className="w-4 h-4" /> Reset Form
          </button>
          
          <button
            type="submit"
            id="submit-btn-form"
            disabled={saving}
            className="flex-2 sm:flex-initial flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-black rounded-xl shadow-lg shadow-indigo-600/15 cursor-pointer transition-all uppercase tracking-wider"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Data'}
          </button>
        </div>
      </div>

      {success && (
        <div className="p-4 bg-emerald-500/15 border border-emerald-500/25 text-emerald-200 rounded-xl text-xs font-black shadow-xs animate-pulse text-center" id="form-success-alert">
          ✓ Data survey responden berhasil diunggah ke Cloud Firestore!
        </div>
      )}
    </form>
  );
}
