import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 camera image uploads
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ limit: '20mb', extended: true }));

  // Initialize Gemini Client
  const getGenAI = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY belum dikonfigurasi pada environment server.');
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  };

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // AI Dental Plaque Detection API Endpoint
  app.post('/api/ai/detect-plaque', async (req, res) => {
    try {
      const { image, mimeType, patientAge, patientGender, notes } = req.body;

      if (!image) {
        return res.status(400).json({
          success: false,
          error: 'Foto gigi atau rongga mulut wajib diunggah!'
        });
      }

      // Format Base64 image
      let base64Data = image;
      let detectedMime = mimeType || 'image/jpeg';
      if (image.includes(';base64,')) {
        const parts = image.split(';base64,');
        detectedMime = parts[0].replace('data:', '') || detectedMime;
        base64Data = parts[1];
      }

      const ai = getGenAI();

      const promptText = `Anda adalah Dokter Gigi & Pakar Periodonsia Senior.
Tugas Anda adalah melakukan analisis AI Vision tingkat tinggi untuk mendeteksi penumpukan PLAK GIGI, KALKULUS / KARANG GIGI, dan kondisi kebersihan mulut (OHI-S) dari foto rongga mulut pasien ini.

Lakukan identifikasi visual secara mendalam untuk:
1. Akumulasi PLAK GIGI (Soft Plaque / Biofilm) pada servikal gigi, daerah interdental, dan gingival.
2. Akumulasi KARANG GIGI / KALKULUS (Supragingival & Subgingival).
3. RINCIAN PER 6 SEXTAN GIGI INDEKS OHI-S:
   - Sextan 1 (S1): Gigi 16 (Bukal) - Kanan Atas
   - Sextan 2 (S2): Gigi 11 (Labial) - Depan Atas
   - Sextan 3 (S3): Gigi 26 (Bukal) - Kiri Atas
   - Sextan 4 (S4): Gigi 36 (Lingual) - Kiri Bawah
   - Sextan 5 (S5): Gigi 31 (Labial) - Depan Bawah
   - Sextan 6 (S6): Gigi 46 (Lingual) - Kanan Bawah
   Untuk setiap sextan berikan: debrisScore (0-3), calculusScore (0-3), plaquePercent (0-100%), dan status (contoh: "Bersih", "Plak Ringan", "Plak Sedang", "Plak & Kalkulus Berat").
4. Estimasi Indeks Kebersihan Mulut (OHI-S / Simplified Oral Hygiene Index): Debris Index (DI-S: 0.0 - 3.0) dan Calculus Index (CI-S: 0.0 - 3.0). Total OHI-S = DI-S + CI-S.
5. Estimasi Persentase Area Permukaan Gigi Total yang tertutup plak (0% - 100%).
6. Lokasi anatomi spesifik di mana plak/kalkulus ditemukan.
7. Derajat Keparahan ("Ringan", "Sedang", atau "Berat") dan Kategori OHI-S ("Baik", "Sedang", atau "Buruk").
8. Temuan klinis spesifik (misal: tanda gingivitis, edema gusi, karies servikal, staining kopi/teh/rokok).
9. Rekomendasi tindakan medis & instruksi pemeliharaan kebersihan mulut secara mendetail.

${patientAge ? `Usia Pasien: ${patientAge} tahun` : ''}
${patientGender ? `, Jenis Kelamin: ${patientGender}` : ''}
${notes ? `, Catatan Keluhan: "${notes}"` : ''}

Berikan jawaban terstruktur presisi sesuai JSON schema yang telah ditetapkan.`;

      const sextantSchemaItem = {
        type: Type.OBJECT,
        properties: {
          sextantId: { type: Type.STRING },
          sextantName: { type: Type.STRING },
          toothCode: { type: Type.STRING },
          surface: { type: Type.STRING },
          debrisScore: { type: Type.NUMBER, description: 'Skor Debris 0, 1, 2, atau 3' },
          calculusScore: { type: Type.NUMBER, description: 'Skor Kalkulus 0, 1, 2, atau 3' },
          plaquePercent: { type: Type.NUMBER, description: 'Estimasi persentase plak di sextan ini (0-100)' },
          status: { type: Type.STRING, description: 'Status kondisi sextan' }
        },
        required: ['sextantId', 'sextantName', 'toothCode', 'surface', 'debrisScore', 'calculusScore', 'plaquePercent', 'status']
      };

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: detectedMime,
                data: base64Data,
              }
            },
            {
              text: promptText
            }
          ]
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              scorePlaquePercent: {
                type: Type.NUMBER,
                description: 'Estimasi persentase cakupan area gigi yang tertutup plak (0-100)'
              },
              debrisIndexEst: {
                type: Type.NUMBER,
                description: 'Estimasi Debris Index DI-S (0.0 sampai 3.0)'
              },
              calculusIndexEst: {
                type: Type.NUMBER,
                description: 'Estimasi Calculus Index CI-S (0.0 sampai 3.0)'
              },
              ohisScoreEst: {
                type: Type.NUMBER,
                description: 'Total estimasi skor OHI-S (DI-S + CI-S, 0.0 sampai 6.0)'
              },
              ohisCategory: {
                type: Type.STRING,
                description: 'Kategori OHI-S: "Baik" (0.0-1.2), "Sedang" (1.3-3.0), atau "Buruk" (3.1-6.0)'
              },
              severityLevel: {
                type: Type.STRING,
                description: 'Tingkat keparahan plak: "Ringan", "Sedang", atau "Berat"'
              },
              plaqueLocations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Lokasi anatomi spesifik area plak/kalkulus terdeteksi'
              },
              detectedFindings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar temuan klinis visual spesifik yang teramati oleh AI'
              },
              clinicalAnalysis: {
                type: Type.STRING,
                description: 'Penjelasan naratif komprehensif analisis medis AI mengenai kondisi kebersihan mulut'
              },
              treatmentRecommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar rekomendasi tindakan medis & edukasi perawatan gigi'
              },
              urgentCareNeeded: {
                type: Type.BOOLEAN,
                description: 'Apakah pasien membutuhkan pembersihan scaling profesional segera'
              },
              sextantBreakdown: {
                type: Type.OBJECT,
                description: 'Analisis plak dan skor OHI-S untuk masing-masing 6 sextan gigi',
                properties: {
                  s1: sextantSchemaItem,
                  s2: sextantSchemaItem,
                  s3: sextantSchemaItem,
                  s4: sextantSchemaItem,
                  s5: sextantSchemaItem,
                  s6: sextantSchemaItem
                },
                required: ['s1', 's2', 's3', 's4', 's5', 's6']
              }
            },
            required: [
              'scorePlaquePercent',
              'debrisIndexEst',
              'calculusIndexEst',
              'ohisScoreEst',
              'ohisCategory',
              'severityLevel',
              'plaqueLocations',
              'detectedFindings',
              'clinicalAnalysis',
              'treatmentRecommendations',
              'urgentCareNeeded',
              'sextantBreakdown'
            ]
          }
        }
      });

      const responseText = response.text || '{}';
      const parsedData = JSON.parse(responseText);

      return res.json({
        success: true,
        data: parsedData,
        timestamp: new Date().toISOString()
      });

    } catch (err: any) {
      console.error('Error on /api/ai/detect-plaque:', err);
      return res.status(500).json({
        success: false,
        error: err.message || 'Gagal memproses analisis gambar plak AI.'
      });
    }
  });

  // Vite middleware in dev or static distribution serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
