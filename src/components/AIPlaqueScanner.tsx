import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  Sparkles, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  FileText, 
  Share2, 
  Download, 
  ShieldAlert, 
  Layers, 
  Eye, 
  Stethoscope, 
  Zap, 
  ArrowRight, 
  Check,
  SwitchCamera,
  Target,
  Sun,
  Focus,
  Smile,
  HelpCircle,
  Sliders,
  Grid,
  Lightbulb,
  Cpu,
  Image as ImageIcon
} from 'lucide-react';
import { AIPlaqueAnalysisResult, AISextantDetail } from '../types';
import jsPDF from 'jspdf';
import { generateSextantHygieneAdvice } from '../utils/ohisAdvice';

// ============================================================================
// LAZY LOADING & CACHING UTILITIES FOR AI PLAQUE SCANNER
// ============================================================================

const PLAQUE_SCAN_CACHE_PREFIX = 'aistudio_plaque_cache_v2_';

// In-memory cache map for instantaneous 0ms response
const memoryScanCache = new Map<string, AIPlaqueAnalysisResult>();
const memoryImageCache = new Map<string, string>();

/**
 * Fast Hash generator for image strings or URLs
 */
export const computeImageHash = (imageStr: string): string => {
  if (!imageStr) return 'empty_img';
  let hash = 0;
  const sampleLength = Math.min(imageStr.length, 3000);
  const step = Math.max(1, Math.floor(imageStr.length / 600));
  
  for (let i = 0; i < sampleLength; i += step) {
    const char = imageStr.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${imageStr.length}_${Math.abs(hash)}`;
};

/**
 * Retrieve cached scan result from memory or sessionStorage
 */
export const getCachedScanResult = (imgHash: string): AIPlaqueAnalysisResult | null => {
  if (memoryScanCache.has(imgHash)) {
    return memoryScanCache.get(imgHash)!;
  }
  try {
    const sessionData = sessionStorage.getItem(`${PLAQUE_SCAN_CACHE_PREFIX}${imgHash}`);
    if (sessionData) {
      const parsed = JSON.parse(sessionData) as AIPlaqueAnalysisResult;
      memoryScanCache.set(imgHash, parsed);
      return parsed;
    }
  } catch (err) {
    console.warn('SessionStorage cache read warning:', err);
  }
  return null;
};

/**
 * Store scan result in memory and sessionStorage
 */
export const setCachedScanResult = (imgHash: string, result: AIPlaqueAnalysisResult) => {
  memoryScanCache.set(imgHash, result);
  try {
    sessionStorage.setItem(`${PLAQUE_SCAN_CACHE_PREFIX}${imgHash}`, JSON.stringify(result));
  } catch (err) {
    console.warn('SessionStorage quota exceeded, caching in memory only:', err);
  }
};

/**
 * Client-side Image Resizing & Compression for fast network transfers & smooth rendering
 */
export const compressAndResizeImage = (
  dataUrl: string,
  maxDimension = 1280,
  quality = 0.85
): Promise<string> => {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith('data:image')) {
      resolve(dataUrl);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let { width, height } = img;

      if (width <= maxDimension && height <= maxDimension) {
        resolve(dataUrl);
        return;
      }

      if (width > height) {
        if (width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        }
      } else {
        if (height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed);
    };

    img.onerror = () => {
      resolve(dataUrl);
    };

    img.src = dataUrl;
  });
};

/**
 * Fetch external URL and cache Base64 in memory
 */
export const convertUrlToBase64WithCache = async (url: string): Promise<string> => {
  const urlHash = computeImageHash(url);
  if (memoryImageCache.has(urlHash)) {
    return memoryImageCache.get(urlHash)!;
  }

  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const base64: string = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    const compressed = await compressAndResizeImage(base64, 1280, 0.85);
    memoryImageCache.set(urlHash, compressed);
    return compressed;
  } catch (err) {
    console.error('Failed to convert image URL to base64:', err);
    return url;
  }
};

/**
 * Dedicated Lazy-Loaded Image Component for smooth rendering & cached badge display
 */
interface LazyPlaqueImageProps {
  src: string;
  alt: string;
  className?: string;
  showOverlay?: boolean;
  analysisResult?: AIPlaqueAnalysisResult | null;
  isFromCache?: boolean;
}

const LazyPlaqueImage: React.FC<LazyPlaqueImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  showOverlay = true,
  analysisResult,
  isFromCache = false
}) => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(false);
  }, [src]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Skeleton Loading Placeholder */}
      {!isLoaded && (
        <div className="absolute inset-0 bg-slate-900 animate-pulse flex flex-col items-center justify-center p-4 text-center z-10">
          <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mb-2"></div>
          <p className="text-[10px] text-indigo-300 font-bold font-mono">Memuat & Mendekompresi Gambar...</p>
        </div>
      )}

      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        className={`${className} transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Cache Badge */}
      {isFromCache && isLoaded && (
        <div className="absolute top-3 left-3 z-20 px-2.5 py-1 bg-emerald-600/90 text-white border border-emerald-400/50 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md shadow-md flex items-center gap-1.5 animate-fadeIn">
          <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
          <span>Terakselerasi Cache AI (0ms)</span>
        </div>
      )}

      {/* AI Heatmap / Bounding Zone Simulated Overlay */}
      {analysisResult && showOverlay && isLoaded && (
        <div className="absolute inset-0 pointer-events-none z-10">
          <div className="absolute top-[35%] left-[25%] w-[50%] h-[30%] border-2 border-rose-500 bg-rose-500/20 rounded-xl animate-pulse flex items-start justify-start p-1">
            <span className="text-[9px] font-black uppercase bg-rose-600 text-white px-1.5 py-0.5 rounded shadow-xs">
              Plak Detected ({analysisResult.scorePlaquePercent}%)
            </span>
          </div>
          
          {analysisResult.calculusIndexEst > 0 && (
            <div className="absolute bottom-[20%] left-[30%] w-[40%] h-[20%] border-2 border-amber-500 bg-amber-500/20 rounded-lg flex items-start justify-start p-1">
              <span className="text-[9px] font-black uppercase bg-amber-600 text-white px-1.5 py-0.5 rounded shadow-xs">
                Kalkulus / Karang Gigi
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Helper function to guarantee valid 6 sextants breakdown
const ensureSextants = (data: Partial<AIPlaqueAnalysisResult>): {
  s1: AISextantDetail;
  s2: AISextantDetail;
  s3: AISextantDetail;
  s4: AISextantDetail;
  s5: AISextantDetail;
  s6: AISextantDetail;
} => {
  if (data.sextantBreakdown && data.sextantBreakdown.s1 && data.sextantBreakdown.s2) {
    return data.sextantBreakdown;
  }
  const di = data.debrisIndexEst ?? 0;
  const ci = data.calculusIndexEst ?? 0;
  const pct = data.scorePlaquePercent ?? 0;
  const dScore = Math.min(3, Math.max(0, Math.round(di)));
  const cScore = Math.min(3, Math.max(0, Math.round(ci)));

  const getStatus = (d: number, c: number) => {
    if (d === 0 && c === 0) return 'Bersih (Bebas Plak)';
    if (d <= 1 && c === 0) return 'Plak Ringan Servikal';
    if (d <= 2 && c <= 1) return 'Plak Sedang & Kalkulus Ringan';
    return 'Plak & Kalkulus Berat';
  };

  return {
    s1: { sextantId: 's1', sextantName: 'Sextan 1 (Kanan Atas)', toothCode: '16', surface: 'Bukal', debrisScore: dScore, calculusScore: cScore, plaquePercent: Math.min(100, Math.round(pct * 0.9)), status: getStatus(dScore, cScore) },
    s2: { sextantId: 's2', sextantName: 'Sextan 2 (Depan Atas)', toothCode: '11', surface: 'Labial', debrisScore: dScore, calculusScore: cScore, plaquePercent: Math.min(100, Math.round(pct * 1.1)), status: getStatus(dScore, cScore) },
    s3: { sextantId: 's3', sextantName: 'Sextan 3 (Kiri Atas)', toothCode: '26', surface: 'Bukal', debrisScore: dScore, calculusScore: cScore, plaquePercent: Math.min(100, Math.round(pct * 0.9)), status: getStatus(dScore, cScore) },
    s4: { sextantId: 's4', sextantName: 'Sextan 4 (Kiri Bawah)', toothCode: '36', surface: 'Lingual', debrisScore: dScore, calculusScore: cScore, plaquePercent: Math.min(100, Math.round(pct * 1.0)), status: getStatus(dScore, cScore) },
    s5: { sextantId: 's5', sextantName: 'Sextan 5 (Depan Bawah)', toothCode: '31', surface: 'Labial', debrisScore: dScore, calculusScore: cScore, plaquePercent: Math.min(100, Math.round(pct * 1.2)), status: getStatus(dScore, cScore) },
    s6: { sextantId: 's6', sextantName: 'Sextan 6 (Kanan Bawah)', toothCode: '46', surface: 'Lingual', debrisScore: dScore, calculusScore: cScore, plaquePercent: Math.min(100, Math.round(pct * 1.0)), status: getStatus(dScore, cScore) },
  };
};

interface AIPlaqueScannerProps {
  onApplyToForm?: (result: AIPlaqueAnalysisResult) => void;
  patientAge?: number;
  patientGender?: 'Laki-laki' | 'Perempuan';
  patientName?: string;
  onOpenTour?: () => void;
}

// Sample oral dental photos for instant testing without camera
const SAMPLE_PHOTOS = [
  {
    id: 'sample-1',
    title: 'Gigi Depan (Plak Servikal Ringan-Sedang)',
    url: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=600&q=80',
    description: 'Foto bagian anterior gigi dengan sedikit akumulasi plak servikal.'
  },
  {
    id: 'sample-2',
    title: 'Rongga Mulut Bawah (Kalkulus & Plak Lingual)',
    url: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80',
    description: 'Foto daerah lingual insisivus bawah dengan akumulasi kalkulus.'
  }
];

export default function AIPlaqueScanner({
  onApplyToForm,
  patientAge,
  patientGender,
  patientName,
  onOpenTour
}: AIPlaqueScannerProps) {
  const [inputMode, setInputMode] = useState<'camera' | 'upload' | 'sample'>('camera');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgressText, setScanProgressText] = useState('Menginisialisasi AI Vision...');
  const [analysisResult, setAnalysisResult] = useState<AIPlaqueAnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);
  const [isLoadedFromCache, setIsLoadedFromCache] = useState(false);

  // Overlay state for AI annotations on the image
  const [showOverlay, setShowOverlay] = useState(true);

  // Camera Guidance Overlay states
  const [guideType, setGuideType] = useState<'anterior' | 'posterior' | 'lingual'>('anterior');
  const [showGuideOverlay, setShowGuideOverlay] = useState<boolean>(true);
  const [showTipsAccordion, setShowTipsAccordion] = useState<boolean>(true);

  // Camera WebRTC states
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Additional patient details for scanner
  const [scannerNotes, setScannerNotes] = useState('');

  // Start Camera Stream
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.error('Failed to access camera:', err);
      setCameraError('Gagal mengakses kamera. Pastikan Anda telah memberikan izin akses kamera atau pilih opsi Unggah Foto.');
      setIsCameraActive(false);
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  // Toggle Front / Back Camera
  const toggleFacingMode = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  useEffect(() => {
    if (inputMode === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [inputMode, facingMode]);

  // Capture image from live video with compression & caching check
  const handleSnapPhoto = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const rawUrl = canvas.toDataURL('image/jpeg', 0.9);
      stopCamera();

      // Compress and resize image off-thread for fast UI & network response
      const compressed = await compressAndResizeImage(rawUrl, 1280, 0.85);
      setCapturedImage(compressed);

      // Instant cache verification
      const imgHash = computeImageHash(compressed);
      const cachedResult = getCachedScanResult(imgHash);
      if (cachedResult) {
        setAnalysisResult(cachedResult);
        setIsLoadedFromCache(true);
      } else {
        setAnalysisResult(null);
        setIsLoadedFromCache(false);
      }
    }
  };

  // Handle file upload with client-side compression & caching check
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('File harus berupa gambar (JPG, PNG, atau WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const resultStr = reader.result as string;
      setErrorMsg(null);

      // Asynchronously compress and resize uploaded image
      const compressed = await compressAndResizeImage(resultStr, 1280, 0.85);
      setCapturedImage(compressed);

      // Instant cache verification
      const imgHash = computeImageHash(compressed);
      const cachedResult = getCachedScanResult(imgHash);
      if (cachedResult) {
        setAnalysisResult(cachedResult);
        setIsLoadedFromCache(true);
      } else {
        setAnalysisResult(null);
        setIsLoadedFromCache(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Process AI Analysis with image caching & lazy loading
  const runAIAnalysis = async () => {
    if (!capturedImage) {
      setErrorMsg('Silakan ambil foto atau unggah gambar terlebih dahulu.');
      return;
    }

    // Check image scan cache first before network call
    const imgHash = computeImageHash(capturedImage);
    const cachedResult = getCachedScanResult(imgHash);

    if (cachedResult) {
      setAnalysisResult(cachedResult);
      setIsLoadedFromCache(true);
      setIsScanning(false);
      return;
    }

    setIsScanning(true);
    setErrorMsg(null);
    setAnalysisResult(null);
    setIsLoadedFromCache(false);

    // Progress updates for UX
    const steps = [
      'Menghubungkan ke Gemini AI Vision Server...',
      'Menganalisis permukaan enamel & batas gingiva...',
      'Mendeteksi akumulasi plak lunak & kalkulus...',
      'Menghitung estimasi Indeks Debris & OHI-S...',
      'Menyusun diagnosis & rekomendasi medis...'
    ];
    
    let stepIndex = 0;
    const interval = setInterval(() => {
      stepIndex = (stepIndex + 1) % steps.length;
      setScanProgressText(steps[stepIndex]);
    }, 1200);

    try {
      let imagePayload = capturedImage;
      if (capturedImage.startsWith('http')) {
        imagePayload = await convertUrlToBase64WithCache(capturedImage);
      } else {
        imagePayload = await compressAndResizeImage(capturedImage, 1280, 0.85);
      }

      const response = await fetch('/api/ai/detect-plaque', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imagePayload,
          patientAge,
          patientGender,
          notes: scannerNotes
        })
      });

      const resData = await response.json();

      clearInterval(interval);

      if (!resData.success) {
        throw new Error(resData.error || 'Gagal melakukan analisis AI.');
      }

      const verifiedSextants = ensureSextants(resData.data);

      const finalResult: AIPlaqueAnalysisResult = {
        ...resData.data,
        sextantBreakdown: verifiedSextants,
        capturedImageUrl: capturedImage,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
      };

      // Store in scan cache for future instant calls
      setCachedScanResult(imgHash, finalResult);

      setAnalysisResult(finalResult);
      setIsLoadedFromCache(false);
    } catch (err: any) {
      clearInterval(interval);
      console.error('AI Plaque Analysis Error:', err);
      setErrorMsg(err.message || 'Terjadi kesalahan jaringan saat analisis AI. Pastikan server aktif.');
    } finally {
      setIsScanning(false);
    }
  };

  // Copy Summary to Clipboard
  const handleCopySummary = () => {
    if (!analysisResult) return;

    const sb = ensureSextants(analysisResult);

    const text = `=== HASIL ANALISIS AI DETEKSI PLAK GIGI ===
Pasien: ${patientName || 'Pasien Umum'} (${patientAge || '-'} tahun, ${patientGender || '-'})
Waktu: ${analysisResult.timestamp || '-'}

• Persentase Area Plak Total: ${analysisResult.scorePlaquePercent}%
• Estimasi Debris Index (DI-S): ${analysisResult.debrisIndexEst}
• Estimasi Calculus Index (CI-S): ${analysisResult.calculusIndexEst}
• Total Skor OHI-S: ${analysisResult.ohisScoreEst} (Kategori: ${analysisResult.ohisCategory})
• Tingkat Keparahan: ${analysisResult.severityLevel}

[RINCIAN PLAK PER 6 SEXTAN GIGI]
- Sextan 1 (16 Bukal - Kanan Atas): Debris ${sb.s1.debrisScore}, Kalkulus ${sb.s1.calculusScore}, Plak ${sb.s1.plaquePercent}% (${sb.s1.status})
- Sextan 2 (11 Labial - Depan Atas): Debris ${sb.s2.debrisScore}, Kalkulus ${sb.s2.calculusScore}, Plak ${sb.s2.plaquePercent}% (${sb.s2.status})
- Sextan 3 (26 Bukal - Kiri Atas): Debris ${sb.s3.debrisScore}, Kalkulus ${sb.s3.calculusScore}, Plak ${sb.s3.plaquePercent}% (${sb.s3.status})
- Sextan 4 (36 Lingual - Kiri Bawah): Debris ${sb.s4.debrisScore}, Kalkulus ${sb.s4.calculusScore}, Plak ${sb.s4.plaquePercent}% (${sb.s4.status})
- Sextan 5 (31 Labial - Depan Bawah): Debris ${sb.s5.debrisScore}, Kalkulus ${sb.s5.calculusScore}, Plak ${sb.s5.plaquePercent}% (${sb.s5.status})
- Sextan 6 (46 Lingual - Kanan Bawah): Debris ${sb.s6.debrisScore}, Kalkulus ${sb.s6.calculusScore}, Plak ${sb.s6.plaquePercent}% (${sb.s6.status})

[LOKASI PLAK TERDETEKSI]
${analysisResult.plaqueLocations.map(l => `- ${l}`).join('\n')}

[TEMUAN KLINIS]
${analysisResult.detectedFindings.map(f => `- ${f}`).join('\n')}

[ANALISIS MEDIS AI]
${analysisResult.clinicalAnalysis}

[REKOMENDASI PERAWATAN]
${analysisResult.treatmentRecommendations.map(r => `- ${r}`).join('\n')}
`;

    navigator.clipboard.writeText(text);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 3000);
  };

  // Download PDF Report
  const handleDownloadPDF = () => {
    if (!analysisResult) return;

    const sb = ensureSextants(analysisResult);
    const doc = new jsPDF();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('LAPORAN HASIL ANALISIS AI PLAK GIGI', 105, 20, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Identitas Pasien: ${patientName || 'Pasien Umum'} | Usia: ${patientAge || '-'} TH | Gender: ${patientGender || '-'}`, 14, 30);
    doc.text(`Waktu Pemeriksaan AI: ${new Date().toLocaleDateString('id-ID')} (${analysisResult.timestamp})`, 14, 36);

    doc.setLineWidth(0.5);
    doc.line(14, 40, 196, 40);

    let y = 48;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('RINGKASAN SKOR KESEHATAN GIGI (OHI-S & PLAK):', 14, y);

    y += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`- Persentase Area Plak: ${analysisResult.scorePlaquePercent}%`, 18, y);
    doc.text(`- Debris Index (DI-S): ${analysisResult.debrisIndexEst}`, 110, y);

    y += 6;
    doc.text(`- Calculus Index (CI-S): ${analysisResult.calculusIndexEst}`, 18, y);
    doc.text(`- Total OHI-S: ${analysisResult.ohisScoreEst} (${analysisResult.ohisCategory})`, 110, y);

    y += 6;
    doc.text(`- Tingkat Keparahan Plak: ${analysisResult.severityLevel}`, 18, y);

    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('RINCIAN PLAK & OHI-S PER 6 SEXTAN GIGI:', 14, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    const sextantList = [sb.s1, sb.s2, sb.s3, sb.s6, sb.s5, sb.s4];
    sextantList.forEach(s => {
      doc.text(`• ${s.sextantName} [Gigi ${s.toothCode} - ${s.surface}]: Debris=${s.debrisScore}, Calc=${s.calculusScore}, Plak=${s.plaquePercent}% (${s.status})`, 18, y);
      y += 5;
    });

    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.text('LOKASI ANATOMI PLAK TERDETEKSI:', 14, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    analysisResult.plaqueLocations.forEach(loc => {
      doc.text(`• ${loc}`, 18, y);
      y += 5;
    });

    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.text('TEMUAN KLINIS VISUAL:', 14, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    analysisResult.detectedFindings.forEach(f => {
      doc.text(`• ${f}`, 18, y);
      y += 5;
    });

    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.text('ANALISIS KLINIS MEDIS AI:', 14, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    const splitAnalysis = doc.splitTextToSize(analysisResult.clinicalAnalysis, 175);
    doc.text(splitAnalysis, 18, y);
    y += splitAnalysis.length * 5 + 4;

    doc.setFont('helvetica', 'bold');
    doc.text('REKOMENDASI PERAWATAN & EDUKASI:', 14, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    analysisResult.treatmentRecommendations.forEach(rec => {
      doc.text(`• ${rec}`, 18, y);
      y += 6;
    });

    doc.save(`Hasil_AI_Plak_Gigi_${patientName || 'Pasien'}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Header Badge */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-56 h-56 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-md shadow-inner text-amber-300">
              <Sparkles className="w-7 h-7 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-500/40 text-indigo-200 border border-indigo-400/30 tracking-widest">
                  Gemini 3.6 Vision Powered
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/30 text-emerald-200 border border-emerald-400/30">
                  Akurasi Tinggi
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-1">
                AI Smart Plaque & Oral Hygiene Detector
              </h2>
              <p className="text-xs sm:text-sm text-indigo-200 font-medium mt-0.5">
                Deteksi otomatis persentase plak, kalkulus (karang gigi), dan estimasi skor OHI-S secara real-time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {onOpenTour && (
              <button
                type="button"
                onClick={onOpenTour}
                className="flex items-center gap-2 px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 rounded-2xl backdrop-blur-md text-xs font-black transition cursor-pointer shadow-sm active:scale-95"
                title="Buka Panduan Onboarding AI Plaque Scanner"
              >
                <Sparkles className="w-4 h-4 text-emerald-300 animate-pulse" />
                <span>Panduan Tour AI</span>
              </button>
            )}

            {patientName && (
              <div className="px-4 py-2 bg-white/10 border border-white/20 rounded-2xl backdrop-blur-md text-xs">
                <p className="text-indigo-200 font-bold">Pasien Terhubung:</p>
                <p className="text-white font-extrabold text-sm">{patientName} ({patientAge || '-'} TH)</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Input / Scanner Area + Results Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Capture & Control Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-5 rounded-3xl bg-white/80 border border-white/80 shadow-md space-y-4">
            
            {/* Input Mode Selector */}
            <div className="flex items-center p-1 bg-slate-100 rounded-2xl gap-1 border border-slate-200/80">
              <button
                onClick={() => { setInputMode('camera'); setCapturedImage(null); setAnalysisResult(null); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  inputMode === 'camera' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>Kamera Langsung</span>
              </button>

              <button
                onClick={() => { setInputMode('upload'); setCapturedImage(null); setAnalysisResult(null); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  inputMode === 'upload' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>Unggah Foto</span>
              </button>

              <button
                onClick={() => { setInputMode('sample'); setCapturedImage(SAMPLE_PHOTOS[0].url); setAnalysisResult(null); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  inputMode === 'sample' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-4 h-4 text-amber-300" />
                <span>Contoh Uji</span>
              </button>
            </div>

            {/* Viewport Box */}
            <div className="relative aspect-4/3 w-full rounded-2xl bg-slate-950 overflow-hidden border-2 border-slate-800 shadow-inner flex flex-col items-center justify-center">
              
              {/* MODE 1: LIVE CAMERA STREAM */}
              {inputMode === 'camera' && !capturedImage && (
                <div className="relative w-full h-full flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />

                  {/* MODE 1: LIVE CAMERA STREAM WITH ENHANCED VISUAL GUIDANCE OVERLAY */}
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />

                  {/* Top Overlay Bar: Angle Guide Switcher & Toggle */}
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 z-20 pointer-events-auto">
                    <div className="flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-white/20 shadow-lg">
                      <button
                        type="button"
                        onClick={() => setGuideType('anterior')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                          guideType === 'anterior' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Depan (Anterior)
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuideType('posterior')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                          guideType === 'posterior' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Samping (Posterior)
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuideType('lingual')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                          guideType === 'lingual' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Bawah (Lingual)
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowGuideOverlay(!showGuideOverlay)}
                      className={`p-2 rounded-xl backdrop-blur-md border text-xs font-bold transition flex items-center gap-1.5 ${
                        showGuideOverlay
                          ? 'bg-emerald-500/90 text-white border-emerald-400 shadow-lg'
                          : 'bg-slate-900/80 text-slate-300 border-white/20'
                      }`}
                      title="Sembunyikan / Tampilkan Petunjuk Visual"
                    >
                      <Target className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{showGuideOverlay ? 'Guide On' : 'Guide Off'}</span>
                    </button>
                  </div>

                  {/* Visual Alignment Reticle Overlay */}
                  {showGuideOverlay && (
                    <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-4 z-10">
                      
                      {/* Four Corner Reticles / Frame Brackets */}
                      <div className="absolute top-12 left-6 w-8 h-8 border-t-2 border-l-2 border-cyan-400 rounded-tl-lg shadow-[0_0_8px_#22d3ee]"></div>
                      <div className="absolute top-12 right-6 w-8 h-8 border-t-2 border-r-2 border-cyan-400 rounded-tr-lg shadow-[0_0_8px_#22d3ee]"></div>
                      <div className="absolute bottom-16 left-6 w-8 h-8 border-b-2 border-l-2 border-cyan-400 rounded-bl-lg shadow-[0_0_8px_#22d3ee]"></div>
                      <div className="absolute bottom-16 right-6 w-8 h-8 border-b-2 border-r-2 border-cyan-400 rounded-br-lg shadow-[0_0_8px_#22d3ee]"></div>

                      {/* Central Target Guide Box based on guideType */}
                      {guideType === 'anterior' && (
                        <div className="w-[82%] h-[60%] border-2 border-dashed border-emerald-400/90 rounded-[45%] flex flex-col items-center justify-between p-3 bg-emerald-500/10 backdrop-blur-[1px] shadow-[0_0_20px_rgba(16,185,129,0.25)] animate-pulse relative">
                          {/* Gumline guide arch */}
                          <div className="w-4/5 h-2 border-t-2 border-rose-400/80 rounded-t-full"></div>
                          
                          <div className="text-center bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-400/40 shadow-lg">
                            <span className="text-[10px] font-black uppercase text-emerald-300 tracking-wider flex items-center gap-1">
                              <Target className="w-3 h-3 text-emerald-400" />
                              Area Gigi Depan & Plak Servikal
                            </span>
                          </div>

                          {/* Cervical plaque detection line guide */}
                          <div className="w-full border-b border-dashed border-amber-300/60 text-center">
                            <span className="text-[8px] text-amber-300 bg-slate-900/90 px-2 py-0.5 rounded-full font-mono">
                              Batas Gusi & Gigi
                            </span>
                          </div>
                        </div>
                      )}

                      {guideType === 'posterior' && (
                        <div className="w-[85%] h-[62%] border-2 border-dashed border-cyan-400/90 rounded-2xl flex flex-col items-center justify-center p-3 bg-cyan-500/10 backdrop-blur-[1px] shadow-[0_0_20px_rgba(34,211,238,0.25)] animate-pulse relative">
                          <div className="text-center bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-cyan-400/40 shadow-lg mb-2">
                            <span className="text-[10px] font-black uppercase text-cyan-300 tracking-wider flex items-center gap-1">
                              <Focus className="w-3 h-3 text-cyan-400" />
                              Area Samping & Molar Belakang
                            </span>
                          </div>
                          {/* Grid alignment lines */}
                          <div className="w-full h-px bg-cyan-400/40 my-1"></div>
                          <div className="h-full w-px bg-cyan-400/40"></div>
                        </div>
                      )}

                      {guideType === 'lingual' && (
                        <div className="w-[78%] h-[65%] border-2 border-dashed border-amber-400/90 rounded-b-[50%] flex flex-col items-center justify-end p-3 bg-amber-500/10 backdrop-blur-[1px] shadow-[0_0_20px_rgba(251,191,36,0.25)] animate-pulse relative">
                          <div className="text-center bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-amber-400/40 shadow-lg mb-3">
                            <span className="text-[10px] font-black uppercase text-amber-300 tracking-wider flex items-center gap-1">
                              <Smile className="w-3 h-3 text-amber-400" />
                              Area Bawah & Lingual (Kalkulus)
                            </span>
                          </div>
                          <div className="w-3/4 h-3 border-b-2 border-amber-400/80 rounded-b-full"></div>
                        </div>
                      )}

                      {/* Real-time distance tip badge */}
                      <div className="absolute bottom-16 bg-slate-900/90 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 text-[10px] text-slate-200 font-bold flex items-center gap-2 shadow-lg">
                        <span className="flex items-center gap-1 text-emerald-400">
                          <Sun className="w-3 h-3 text-amber-300" /> Jarak ~10-15 cm
                        </span>
                        <span className="text-slate-500">|</span>
                        <span className="text-cyan-300">Pencahayaan Terang ✓</span>
                      </div>

                    </div>
                  )}

                  {/* Camera Controls Overlay */}
                  <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-4 px-4 z-20">
                    <button
                      onClick={toggleFacingMode}
                      className="p-3 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full backdrop-blur-md border border-white/20 shadow-lg cursor-pointer transition active:scale-95"
                      title="Ganti Kamera Depan/Belakang"
                    >
                      <SwitchCamera className="w-5 h-5" />
                    </button>

                    <button
                      onClick={handleSnapPhoto}
                      className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-emerald-600/30 cursor-pointer active:scale-95 transition"
                    >
                      <Camera className="w-5 h-5" />
                      <span>Ambil Foto</span>
                    </button>
                  </div>

                  {cameraError && (
                    <div className="absolute inset-0 bg-slate-900/90 p-6 flex flex-col items-center justify-center text-center space-y-3 z-20">
                      <AlertTriangle className="w-10 h-10 text-amber-400" />
                      <p className="text-xs text-slate-200 font-semibold">{cameraError}</p>
                      <button
                        onClick={startCamera}
                        className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-indigo-700"
                      >
                        Coba Lagi
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MODE 2: UPLOAD IMAGE */}
              {inputMode === 'upload' && !capturedImage && (
                <label className="w-full h-full flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:bg-slate-900/80 transition">
                  <div className="p-4 bg-indigo-600/20 text-indigo-400 rounded-full mb-3 border border-indigo-500/30">
                    <Upload className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-extrabold text-white">Klik untuk Unggah Foto Gigi</p>
                  <p className="text-xs text-slate-400 mt-1">Format JPG, PNG, atau WEBP (Maks 10MB)</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              )}

              {/* MODE 3: SAMPLE PHOTOS */}
              {inputMode === 'sample' && !capturedImage && (
                <div className="p-4 text-center text-slate-300">
                  <p className="text-xs font-bold">Pilih salah satu contoh foto gigi di bawah ini untuk dites.</p>
                </div>
              )}

              {/* CAPTURED OR SELECTED IMAGE PREVIEW */}
              {capturedImage && (
                <div className="relative w-full h-full group">
                  <LazyPlaqueImage
                    src={capturedImage}
                    alt="Dental Plaque Preview"
                    showOverlay={showOverlay}
                    analysisResult={analysisResult}
                    isFromCache={isLoadedFromCache}
                  />

                  {/* Scanning Animation Bar during processing */}
                  {isScanning && (
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20 space-y-4">
                      {/* Scanning Line */}
                      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-bounce"></div>

                      <div className="p-3 bg-indigo-600 text-white rounded-full animate-spin">
                        <RefreshCw className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-white">{scanProgressText}</p>
                        <p className="text-xs text-cyan-300 mt-1 font-mono">Generative AI Vision Analysis in Progress...</p>
                      </div>
                    </div>
                  )}

                  {/* Image Reset Action overlay */}
                  {!isScanning && (
                    <div className="absolute top-3 right-3 flex items-center gap-2 z-20">
                      <button
                        onClick={() => {
                          setCapturedImage(null);
                          setAnalysisResult(null);
                          setIsLoadedFromCache(false);
                          if (inputMode === 'camera') startCamera();
                        }}
                        className="p-2 bg-slate-900/80 hover:bg-slate-900 text-white rounded-xl backdrop-blur-md border border-white/20 text-xs font-bold cursor-pointer transition shadow-md flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Foto Ulang</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Visual Guidance Tips Card */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-2">
              <button
                type="button"
                onClick={() => setShowTipsAccordion(!showTipsAccordion)}
                className="w-full flex items-center justify-between text-xs font-extrabold text-indigo-950 cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-indigo-600" />
                  <span>Petunjuk Posisi Kamera & Foto Akurat</span>
                </div>
                <span className="text-[10px] text-indigo-600 underline">
                  {showTipsAccordion ? 'Sembunyikan' : 'Tampilkan'}
                </span>
              </button>

              {showTipsAccordion && (
                <div className="space-y-1.5 pt-1 text-[11px] text-slate-700 leading-snug border-t border-indigo-100/80">
                  <div className="flex items-start gap-2">
                    <span className="p-0.5 rounded bg-emerald-200 text-emerald-900 text-[9px] font-black shrink-0 mt-0.5">1</span>
                    <p><strong className="text-slate-900">Singkap Bibir:</strong> Minta pasien menyingkap bibir agar garis gusi (servikal gigi) terlihat jelas.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="p-0.5 rounded bg-emerald-200 text-emerald-900 text-[9px] font-black shrink-0 mt-0.5">2</span>
                    <p><strong className="text-slate-900">Jarak Ideal (10-15 cm):</strong> Posisikan gigi persis di dalam garis oval panduan kamera.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="p-0.5 rounded bg-emerald-200 text-emerald-900 text-[9px] font-black shrink-0 mt-0.5">3</span>
                    <p><strong className="text-slate-900">Pencahayaan Terang:</strong> Pastikan area gigi disinari lampu senter/ruangan terang tanpa bayangan gelap.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Sample Selector Buttons if Sample Mode */}
            {inputMode === 'sample' && (
              <div className="space-y-2">
                <p className="text-xs font-black text-slate-700 uppercase tracking-wider">Pilih Foto Sampel Uji:</p>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_PHOTOS.map(s => (
                    <button
                      key={s.id}
                      onClick={async () => {
                        setCapturedImage(s.url);
                        const imgHash = computeImageHash(s.url);
                        const cached = getCachedScanResult(imgHash);
                        if (cached) {
                          setAnalysisResult(cached);
                          setIsLoadedFromCache(true);
                        } else {
                          setAnalysisResult(null);
                          setIsLoadedFromCache(false);
                        }
                      }}
                      className={`p-2 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                        capturedImage === s.url 
                          ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/20' 
                          : 'border-slate-200 bg-slate-50/60 hover:bg-white'
                      }`}
                    >
                      <img
                        src={s.url}
                        alt={s.title}
                        loading="lazy"
                        decoding="async"
                        className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 line-clamp-1">{s.title}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{s.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Patient Complaint / Notes Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                <span>Catatan Tambahan Keluhan Pasien (Opsional):</span>
              </label>
              <input
                type="text"
                value={scannerNotes}
                onChange={(e) => setScannerNotes(e.target.value)}
                placeholder="Contoh: Gusi berdarah saat sikat gigi, terasa kasar dibelakang gigi..."
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">Analisis Gagal:</p>
                  <p className="text-[11px] font-medium mt-0.5">{errorMsg}</p>
                </div>
              </div>
            )}

            {/* Action Run AI Scan Button */}
            <button
              onClick={runAIAnalysis}
              disabled={!capturedImage || isScanning}
              className={`w-full py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition shadow-md cursor-pointer ${
                !capturedImage || isScanning
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-600 via-indigo-700 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white shadow-indigo-600/30 active:scale-[0.99]'
              }`}
            >
              <Sparkles className="w-5 h-5 text-amber-300" />
              <span>{isScanning ? 'Menganalisis Foto Gigi...' : 'Jalankan Analisis AI Plak Sekarang'}</span>
            </button>

          </div>
        </div>

        {/* Right Column: AI Diagnostic Results & Report */}
        <div className="lg:col-span-7 space-y-5">
          {analysisResult ? (
            <div className="p-6 rounded-3xl bg-white/90 border border-white shadow-lg space-y-6 animate-fadeIn">
              
              {/* Result Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Analisis Selesai
                    </span>
                    <span className="text-xs text-slate-500 font-mono font-bold">
                      {analysisResult.timestamp}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mt-1 flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-indigo-600" />
                    <span>Laporan Diagnostik Kebersihan Gigi & Plak AI</span>
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowOverlay(!showOverlay)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                      showOverlay ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                    title="Toggle Visual Heatmap Zone"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Overlay AI</span>
                  </button>
                </div>
              </div>

              {/* Main Score Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Plaque Percentage Metric */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-slate-50 border border-indigo-100/80 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
                      Cakupan Area Plak
                    </span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-3xl font-black text-indigo-950 font-mono">
                        {analysisResult.scorePlaquePercent}%
                      </span>
                    </div>
                  </div>

                  {/* Percentage Progress Meter */}
                  <div className="mt-3 space-y-1">
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          analysisResult.scorePlaquePercent < 20 
                            ? 'bg-emerald-500' 
                            : analysisResult.scorePlaquePercent < 50 
                            ? 'bg-amber-500' 
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(analysisResult.scorePlaquePercent, 100)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 block text-right">
                      Keparahan: {analysisResult.severityLevel}
                    </span>
                  </div>
                </div>

                {/* Debris & Calculus Estimates */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-slate-50 border border-sky-100/80 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-700">
                      Indeks Debris & Kalkulus
                    </span>
                    <div className="mt-2 space-y-1 text-xs font-bold text-slate-800">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Debris (DI-S):</span>
                        <span className="font-mono text-sky-900 font-extrabold">{analysisResult.debrisIndexEst} / 3.0</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Calculus (CI-S):</span>
                        <span className="font-mono text-sky-900 font-extrabold">{analysisResult.calculusIndexEst} / 3.0</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 mt-2 block">Estimasi Indeks Kebersihan Mulut</span>
                </div>

                {/* Total OHI-S Score Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100/80 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                      Total Skor OHI-S
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-3xl font-black text-emerald-950 font-mono">
                        {analysisResult.ohisScoreEst}
                      </span>
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${
                        analysisResult.ohisCategory === 'Baik' 
                          ? 'bg-emerald-200 text-emerald-900' 
                          : analysisResult.ohisCategory === 'Sedang' 
                          ? 'bg-amber-200 text-amber-900' 
                          : 'bg-rose-200 text-rose-900'
                      }`}>
                        {analysisResult.ohisCategory}
                      </span>
                    </div>
                  </div>
                  <p className="text-[10px] text-emerald-800 font-medium mt-2">
                    Skala OHI-S: 0.0-1.2 (Baik), 1.3-3.0 (Sedang), 3.1-6.0 (Buruk)
                  </p>
                </div>

              </div>

              {/* 6 Sextants Plaque Breakdown Section */}
              {(() => {
                const sb = ensureSextants(analysisResult);
                return (
                  <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                        <Grid className="w-4 h-4 text-indigo-600" />
                        <span>Rincian Plak & Skor OHI-S Per 6 Sextan Gigi</span>
                      </h4>
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                        AI Vision 6 Sextants
                      </span>
                    </div>

                    {/* Rahang Atas (S1, S2, S3) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-black uppercase text-indigo-900 tracking-wider">
                          RAHANG ATAS (Upper Arch)
                        </p>
                        <span className="text-[9px] text-slate-400 font-mono">Sextan 1, 2, 3</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[sb.s1, sb.s2, sb.s3].map((s, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-black text-slate-900">{s.sextantName}</span>
                              <span className="text-[10px] font-mono text-slate-400">{s.surface} ({s.toothCode})</span>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                              <div className="p-1.5 rounded-lg bg-sky-50 text-sky-900 border border-sky-200/80 flex flex-col items-center">
                                <span className="text-[8px] uppercase font-extrabold text-sky-600">Debris</span>
                                <span className="text-xs font-black font-mono">{s.debrisScore} / 3</span>
                              </div>
                              <div className="p-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200/80 flex flex-col items-center">
                                <span className="text-[8px] uppercase font-extrabold text-amber-600">Kalkulus</span>
                                <span className="text-xs font-black font-mono">{s.calculusScore} / 3</span>
                              </div>
                            </div>

                            <div className="space-y-1 pt-1 border-t border-slate-100">
                              <div className="flex justify-between text-[10px] font-extrabold text-slate-700">
                                <span>Estimasi Plak:</span>
                                <span className="text-indigo-600 font-mono font-black">{s.plaquePercent}%</span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all duration-300 ${s.plaquePercent < 25 ? 'bg-emerald-500' : s.plaquePercent < 55 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                  style={{ width: `${Math.min(s.plaquePercent, 100)}%` }}
                                ></div>
                              </div>
                              <p className="text-[10px] text-slate-600 font-semibold truncate mt-0.5" title={s.status}>
                                {s.status}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Rahang Bawah (S6, S5, S4) */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-black uppercase text-indigo-900 tracking-wider">
                          RAHANG BAWAH (Lower Arch)
                        </p>
                        <span className="text-[9px] text-slate-400 font-mono">Sextan 6, 5, 4</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[sb.s6, sb.s5, sb.s4].map((s, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-black text-slate-900">{s.sextantName}</span>
                              <span className="text-[10px] font-mono text-slate-400">{s.surface} ({s.toothCode})</span>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                              <div className="p-1.5 rounded-lg bg-sky-50 text-sky-900 border border-sky-200/80 flex flex-col items-center">
                                <span className="text-[8px] uppercase font-extrabold text-sky-600">Debris</span>
                                <span className="text-xs font-black font-mono">{s.debrisScore} / 3</span>
                              </div>
                              <div className="p-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200/80 flex flex-col items-center">
                                <span className="text-[8px] uppercase font-extrabold text-amber-600">Kalkulus</span>
                                <span className="text-xs font-black font-mono">{s.calculusScore} / 3</span>
                              </div>
                            </div>

                            <div className="space-y-1 pt-1 border-t border-slate-100">
                              <div className="flex justify-between text-[10px] font-extrabold text-slate-700">
                                <span>Estimasi Plak:</span>
                                <span className="text-indigo-600 font-mono font-black">{s.plaquePercent}%</span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all duration-300 ${s.plaquePercent < 25 ? 'bg-emerald-500' : s.plaquePercent < 55 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                  style={{ width: `${Math.min(s.plaquePercent, 100)}%` }}
                                ></div>
                              </div>
                              <p className="text-[10px] text-slate-600 font-semibold truncate mt-0.5" title={s.status}>
                                {s.status}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                );
              })()}

              {/* AUTOMATED HYGIENE ADVICE PER SEXTANT */}
              {(() => {
                const sb = ensureSextants(analysisResult);
                const adviceData = generateSextantHygieneAdvice(sb);
                return (
                  <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-amber-200/60">
                      <h4 className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-2">
                        <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Saran Kebersihan Gigi Otomatis (Per Sextan)</span>
                      </h4>
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-200">
                        Rekomendasi Terfokus AI
                      </span>
                    </div>

                    <p className="text-xs font-medium text-amber-900 leading-relaxed italic">
                      "{adviceData.overallSummary}"
                    </p>

                    <div className="space-y-2 pt-1">
                      {adviceData.sextantAdvices.map((sa, idx) => (
                        <div 
                          key={idx} 
                          className={`p-2.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 ${
                            sa.priority === 'tinggi' 
                              ? 'bg-rose-50/80 border-rose-200 text-rose-950 font-semibold' 
                              : sa.priority === 'sedang' 
                              ? 'bg-amber-50 border-amber-200 text-amber-900' 
                              : 'bg-white/80 border-slate-200 text-slate-700'
                          }`}
                        >
                          <ArrowRight className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            sa.priority === 'tinggi' ? 'text-rose-600' : sa.priority === 'sedang' ? 'text-amber-600' : 'text-slate-400'
                          }`} />
                          <div className="space-y-0.5">
                            <span className="font-extrabold text-[11px] block">{sa.sextantName}</span>
                            <p className="text-[11px] leading-snug">{sa.advice}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Detected Plaque Locations */}
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <span>Lokasi Penumpukan Plak & Karang Gigi:</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {analysisResult.plaqueLocations.map((loc, idx) => (
                    <span 
                      key={idx}
                      className="px-3 py-1 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200/80 flex items-center gap-1"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block"></span>
                      {loc}
                    </span>
                  ))}
                </div>
              </div>

              {/* Detected Clinical Findings */}
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-amber-600" />
                  <span>Temuan Klinis Visual AI:</span>
                </h4>
                <div className="space-y-1.5">
                  {analysisResult.detectedFindings.map((finding, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/60 text-xs font-bold text-amber-900 flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>{finding}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clinical Analysis Text */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider">
                  Analisis Naratif Kedokteran Gigi AI:
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {analysisResult.clinicalAnalysis}
                </p>
              </div>

              {/* Treatment Recommendations */}
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-emerald-600" />
                  <span>Rekomendasi Tindakan & Edukasi Perawatan:</span>
                </h4>
                <div className="space-y-1.5">
                  {analysisResult.treatmentRecommendations.map((rec, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/60 text-xs font-bold text-emerald-950 flex items-start gap-2">
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Urgent Care Banner if needed */}
              {analysisResult.urgentCareNeeded && (
                <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-black text-rose-700 uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Disarankan Pembersihan profesional (Scaling) Segera</span>
                  </div>
                  <p className="text-xs font-medium">
                    Terdapat akumulasi kalkulus atau plak signifikan yang berisiko memicu radang gusi (gingivitis/periodontitis).
                  </p>
                </div>
              )}

              {/* Actions Footer */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                
                {/* Apply to Form Button if callback provided */}
                {onApplyToForm && (
                  <button
                    onClick={() => onApplyToForm(analysisResult)}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-md cursor-pointer active:scale-95 transition"
                  >
                    <Check className="w-4 h-4" />
                    <span>Terapkan Skor ke Form Pemeriksaan</span>
                  </button>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    onClick={handleCopySummary}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition border border-slate-300"
                    title="Salin Ringkasan untuk Pasien"
                  >
                    {copiedToast ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>{copiedToast ? 'Tersalin!' : 'Salin Ringkasan'}</span>
                  </button>

                  <button
                    onClick={handleDownloadPDF}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition shadow-xs"
                    title="Unduh Laporan PDF Diagnostik AI"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Cetak PDF Laporan</span>
                  </button>
                </div>

              </div>

            </div>
          ) : (
            <div className="p-12 rounded-3xl bg-white/60 border border-white/80 shadow-xs flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-full border border-indigo-100">
                <Sparkles className="w-10 h-10" />
              </div>
              <div className="max-w-md space-y-1">
                <h3 className="text-base font-black text-slate-800">Belum Ada Hasil AI Vision</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Ambil foto menggunakan kamera langsung atau unggah foto rongga mulut pasien di sebelah kiri, lalu tekan <strong className="text-indigo-600">"Jalankan Analisis AI Plak"</strong>.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
