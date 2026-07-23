import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Activity, ShieldCheck, Sun, Moon, Zap, Waves, Check } from 'lucide-react';

export type DentalThemeId = 
  | 'mint' 
  | 'pearl' 
  | 'sunshine' 
  | 'lavender'
  | 'sapphire' 
  | 'midnight' 
  | 'neon_fluoride' 
  | 'obsidian';

export type ColorMode = 'light' | 'dark';

interface ThemeConfig {
  id: DentalThemeId;
  name: string;
  subtitle: string;
  mode: ColorMode;
  bgGradient: string;
  accentColor: string;
  particleColors: string[];
  glassBorder: string;
}

export const DENTAL_THEMES: Record<DentalThemeId, ThemeConfig> = {
  // Light Mode Dental Themes (Bright Blue & White)
  mint: {
    id: 'mint',
    name: 'Biru Cerah & Enamel Putih',
    subtitle: 'Gradasi putih bersih & biru cerah higienis untuk klinik gigi',
    mode: 'light',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #f0f9ff 25%, #bae6fd 60%, #38bdf8 100%)',
    accentColor: '#0284c7',
    particleColors: ['rgba(2, 132, 199, 0.55)', 'rgba(56, 189, 248, 0.6)', 'rgba(125, 211, 252, 0.65)', 'rgba(255, 255, 255, 0.95)'],
    glassBorder: 'rgba(56, 189, 248, 0.3)'
  },
  pearl: {
    id: 'pearl',
    name: 'Mutiara Enamel Clean',
    subtitle: 'Putih enamel murni dengan aksen biru cyan terang',
    mode: 'light',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #e0f2fe 35%, #7dd3fc 75%, #0284c7 100%)',
    accentColor: '#0369a1',
    particleColors: ['rgba(3, 105, 161, 0.5)', 'rgba(14, 165, 233, 0.55)', 'rgba(255, 255, 255, 0.95)', 'rgba(186, 230, 253, 0.6)'],
    glassBorder: 'rgba(14, 165, 233, 0.3)'
  },
  sunshine: {
    id: 'sunshine',
    name: 'Biru Sinar & Putih Bersih',
    subtitle: 'Sinar terang dengan kombinasi putih klinis & biru cyan',
    mode: 'light',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #e0f7fa 35%, #38bdf8 80%, #0284c7 100%)',
    accentColor: '#0ea5e9',
    particleColors: ['rgba(14, 165, 233, 0.55)', 'rgba(6, 182, 212, 0.55)', 'rgba(125, 211, 252, 0.6)', 'rgba(255, 255, 255, 0.95)'],
    glassBorder: 'rgba(14, 165, 233, 0.3)'
  },
  lavender: {
    id: 'lavender',
    name: 'Biru Langit & Enamel Putih',
    subtitle: 'Sensasi segar biru langit terang berpadu putih enamel',
    mode: 'light',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #dbeafe 35%, #60a5fa 75%, #2563eb 100%)',
    accentColor: '#2563eb',
    particleColors: ['rgba(37, 99, 235, 0.5)', 'rgba(96, 165, 250, 0.55)', 'rgba(191, 219, 254, 0.6)', 'rgba(255, 255, 255, 0.95)'],
    glassBorder: 'rgba(37, 99, 235, 0.3)'
  },

  // Dark Mode Dental Themes
  sapphire: {
    id: 'sapphire',
    name: 'Ortodontis Sapphire Dark',
    subtitle: 'Mode biru gelap premium dengan efek enamel menyala',
    mode: 'dark',
    bgGradient: 'linear-gradient(135deg, #0f172a 0%, #082f49 50%, #0284c7 100%)',
    accentColor: '#38bdf8',
    particleColors: ['rgba(56, 189, 248, 0.65)', 'rgba(14, 165, 233, 0.55)', 'rgba(125, 211, 252, 0.75)', 'rgba(255, 255, 255, 0.9)'],
    glassBorder: 'rgba(56, 189, 248, 0.3)'
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Enamel Dark',
    subtitle: 'Tema gelap kontras tinggi untuk efisiensi analisis malam',
    mode: 'dark',
    bgGradient: 'linear-gradient(135deg, #020617 0%, #0f172a 60%, #1e1b4b 100%)',
    accentColor: '#818cf8',
    particleColors: ['rgba(129, 140, 248, 0.6)', 'rgba(99, 102, 241, 0.5)', 'rgba(199, 210, 254, 0.7)', 'rgba(255, 255, 255, 0.85)'],
    glassBorder: 'rgba(129, 140, 248, 0.3)'
  },
  neon_fluoride: {
    id: 'neon_fluoride',
    name: 'Fluoride Glow Dark',
    subtitle: 'Cyberpunk fluoride dengan pendaran neon hijau & cyan',
    mode: 'dark',
    bgGradient: 'linear-gradient(135deg, #052e16 0%, #022c22 50%, #083344 100%)',
    accentColor: '#34d399',
    particleColors: ['rgba(52, 211, 153, 0.65)', 'rgba(45, 212, 191, 0.6)', 'rgba(110, 231, 183, 0.75)', 'rgba(255, 255, 255, 0.9)'],
    glassBorder: 'rgba(52, 211, 153, 0.35)'
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Dental Dark',
    subtitle: 'Hitam obsidian elegan dengan pendaran perak platinum',
    mode: 'dark',
    bgGradient: 'linear-gradient(135deg, #09090b 0%, #18181b 50%, #27272a 100%)',
    accentColor: '#f43f5e',
    particleColors: ['rgba(244, 63, 94, 0.5)', 'rgba(251, 113, 133, 0.55)', 'rgba(228, 228, 231, 0.7)', 'rgba(255, 255, 255, 0.85)'],
    glassBorder: 'rgba(244, 63, 94, 0.3)'
  }
};

interface DentalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  type: 'tooth' | 'sparkle' | 'bubble' | 'shield';
  color: string;
  opacity: number;
  pulsePhase: number;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  color: string;
}

interface DentalBackgroundProps {
  currentTheme: DentalThemeId;
  onThemeChange: (theme: DentalThemeId) => void;
  colorMode: ColorMode;
  onColorModeChange: (mode: ColorMode) => void;
  showControlPanel?: boolean;
}

export const DentalBackground: React.FC<DentalBackgroundProps> = ({
  currentTheme,
  onThemeChange,
  colorMode,
  onColorModeChange,
  showControlPanel = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const [interactiveMode, setInteractiveMode] = useState<boolean>(true);
  const [clickCount, setClickCount] = useState<number>(0);
  const [isPanelOpen, setIsPanelOpen] = useState<boolean>(false);

  const particlesRef = useRef<DentalParticle[]>([]);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({ x: -1000, y: -1000, active: false });
  const ripplesRef = useRef<ClickRipple[]>([]);
  const animFrameIdRef = useRef<number | null>(null);

  const rawTheme = DENTAL_THEMES[currentTheme];
  const theme = (rawTheme && rawTheme.mode === colorMode)
    ? rawTheme
    : (colorMode === 'dark' ? DENTAL_THEMES.sapphire : DENTAL_THEMES.mint);

  // Initialize Canvas Particles & Handlers
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle Resize
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width * window.devicePixelRatio;
      canvas.height = height * window.devicePixelRatio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

      // Re-init particles based on screen size
      initParticles(width, height);
    };

    const initParticles = (w: number, h: number) => {
      const count = Math.min(Math.floor((w * h) / 18000), 45); // Responsive particle count
      const newParticles: DentalParticle[] = [];

      for (let i = 0; i < count; i++) {
        const types: ('tooth' | 'sparkle' | 'bubble' | 'shield')[] = ['tooth', 'sparkle', 'bubble', 'sparkle', 'shield', 'tooth'];
        const pType = types[Math.floor(Math.random() * types.length)];
        const colors = theme.particleColors;

        newParticles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.4,
          vy: -0.2 - Math.random() * 0.5, // gentle upward drift
          size: pType === 'tooth' ? 14 + Math.random() * 12 : pType === 'shield' ? 12 + Math.random() * 8 : 6 + Math.random() * 8,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.015,
          type: pType,
          color: colors[Math.floor(Math.random() * colors.length)],
          opacity: 0.3 + Math.random() * 0.5,
          pulsePhase: Math.random() * Math.PI * 2
        });
      }
      particlesRef.current = newParticles;
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Draw functions for different dental shapes
    const drawTooth = (x: number, y: number, size: number, rotation: number, color: string, opacity: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;

      // Draw stylized tooth molar crown & roots path
      const s = size / 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, -s * 0.4);
      // Top crown arches
      ctx.bezierCurveTo(-s * 0.6, -s * 0.9, -s * 0.1, -s * 0.9, 0, -s * 0.6);
      ctx.bezierCurveTo(s * 0.1, -s * 0.9, s * 0.6, -s * 0.9, s * 0.6, -s * 0.4);
      // Right side
      ctx.bezierCurveTo(s * 0.7, 0, s * 0.6, s * 0.5, s * 0.4, s * 0.9);
      // Center gap between roots
      ctx.bezierCurveTo(s * 0.2, s * 0.6, -s * 0.2, s * 0.6, -s * 0.4, s * 0.9);
      // Left side
      ctx.bezierCurveTo(-s * 0.6, s * 0.5, -s * 0.7, 0, -s * 0.6, -s * 0.4);
      ctx.closePath();
      ctx.fill();

      // Shiny highlight line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-s * 0.2, -s * 0.3, s * 0.2, Math.PI * 1.1, Math.PI * 1.8);
      ctx.stroke();

      ctx.restore();
    };

    const drawSparkle = (x: number, y: number, size: number, rotation: number, color: string, opacity: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;

      const s = size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.closePath();
      ctx.fill();

      // Core glow
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawBubble = (x: number, y: number, size: number, color: string, opacity: number) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.stroke();

      // Gloss reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(x - size * 0.15, y - size * 0.15, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawShield = (x: number, y: number, size: number, color: string, opacity: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = opacity * 0.7;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;

      const s = size / 2;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.8, -s * 0.6);
      ctx.lineTo(s * 0.8, s * 0.2);
      ctx.quadraticCurveTo(0, s, 0, s);
      ctx.quadraticCurveTo(0, s, -s * 0.8, s * 0.2);
      ctx.lineTo(-s * 0.8, -s * 0.6);
      ctx.closePath();
      ctx.stroke();

      // Inner checkmark
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, 0);
      ctx.lineTo(-s * 0.05, s * 0.3);
      ctx.lineTo(s * 0.35, -s * 0.2);
      ctx.stroke();

      ctx.restore();
    };

    // Animation Loop
    let lastTime = performance.now();

    const render = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      const w = window.innerWidth;
      const h = window.innerHeight;

      ctx.clearRect(0, 0, w, h);

      // 1. Draw Mouse Sparkle Trail if Active
      const mouse = mouseRef.current;
      if (interactiveMode && mouse.active) {
        const glowGradient = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 90);
        glowGradient.addColorStop(0, theme.accentColor + '35');
        glowGradient.addColorStop(0.5, theme.accentColor + '10');
        glowGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 90, 0, Math.PI * 2);
        ctx.fill();

        // Draw cursor sparkling tooth star
        drawSparkle(mouse.x, mouse.y, 10, time * 0.003, '#ffffff', 0.8);
      }

      // 2. Update & Draw Ripples
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += dt * 180;
        r.opacity -= dt * 0.8;

        if (r.opacity <= 0 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = Math.max(0, r.opacity);
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Ripple outer teeth glint accents
        for (let a = 0; a < 6; a++) {
          const angle = (a * Math.PI) / 3 + r.radius * 0.02;
          const rx = r.x + Math.cos(angle) * r.radius;
          const ry = r.y + Math.sin(angle) * r.radius;
          drawSparkle(rx, ry, 5, angle, '#ffffff', r.opacity * 0.9);
        }
        ctx.restore();
      }

      // 3. Update & Draw Particles
      const particles = particlesRef.current;
      particles.forEach((p) => {
        // Move particle
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.pulsePhase += dt * 2;

        // Pulse opacity slightly
        const currentOpacity = Math.min(1, Math.max(0.15, p.opacity + Math.sin(p.pulsePhase) * 0.15));

        // Wrap edges
        if (p.y < -30) {
          p.y = h + 20;
          p.x = Math.random() * w;
        } else if (p.y > h + 30) {
          p.y = -20;
        }
        if (p.x < -30) p.x = w + 20;
        if (p.x > w + 30) p.x = -20;

        // Mouse repelling/attracting physics
        if (interactiveMode && mouse.active) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 120 && dist > 0) {
            const force = (120 - dist) / 120;
            p.x -= (dx / dist) * force * 1.5;
            p.y -= (dy / dist) * force * 1.5;
          }
        }

        // Draw particle based on type
        if (p.type === 'tooth') {
          drawTooth(p.x, p.y, p.size, p.rotation, p.color, currentOpacity);
        } else if (p.type === 'sparkle') {
          drawSparkle(p.x, p.y, p.size, p.rotation, p.color, currentOpacity);
        } else if (p.type === 'shield') {
          drawShield(p.x, p.y, p.size, p.color, currentOpacity);
        } else {
          drawBubble(p.x, p.y, p.size, p.color, currentOpacity);
        }
      });

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    animFrameIdRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [currentTheme, interactiveMode]);

  // Event Handlers for Mouse/Touch Interaction
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseRef.current = {
      x: e.clientX,
      y: e.clientY,
      active: true
    };
  };

  const handleMouseLeave = () => {
    mouseRef.current.active = false;
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactiveMode) return;

    setClickCount((prev) => prev + 1);

    ripplesRef.current.push({
      x: e.clientX,
      y: e.clientY,
      radius: 5,
      maxRadius: 180 + Math.random() * 60,
      opacity: 0.85,
      color: theme.accentColor
    });
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-auto transition-all duration-700 -z-10 overflow-hidden select-none"
      style={{
        background: theme.bgGradient
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      {/* Interactive Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block w-full h-full pointer-events-none"
      />

      {/* Decorative Dental Watermarks / SVG Background Grid */}
      <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#00acc1_1px,transparent_1px)] [background-size:24px_24px]" />

      {/* Floating Theme Control Trigger Bar */}
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2">
        {/* Interactive Mode Toggle Badge */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setInteractiveMode(!interactiveMode);
          }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold backdrop-blur-md border shadow-lg transition-all cursor-pointer ${
            interactiveMode
              ? 'bg-white/80 border-cyan-300 text-cyan-900 shadow-cyan-500/10 hover:bg-white'
              : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
          }`}
          title="Beralihkan mode interaktif latar belakang"
        >
          <Zap className={`w-3.5 h-3.5 ${interactiveMode ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`} />
          <span className="hidden sm:inline">Sensitivitas Gigi:</span>
          <span>{interactiveMode ? 'Aktif ✨' : 'Pasif'}</span>
        </button>

        {/* Theme Picker Opener Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsPanelOpen(!isPanelOpen);
          }}
          className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-teal-900/20 transition-all transform hover:scale-105 cursor-pointer border border-white/30"
          title="Ubah Tema Latar Belakang Dental"
          id="btn-open-dental-theme-menu"
        >
          <Sparkles className="w-4 h-4 text-amber-300 animate-spin-slow" />
          <span>Tema Dental ({theme.name.split(' ')[0]})</span>
        </button>
      </div>

      {/* Dental Theme Selector Floating Modal/Panel */}
      {isPanelOpen && (
        <div
          className={`fixed bottom-16 right-4 z-50 w-80 sm:w-96 backdrop-blur-2xl border rounded-3xl p-5 shadow-2xl animate-fadeIn ${
            colorMode === 'dark'
              ? 'bg-slate-900/95 border-slate-700/80 text-slate-100 shadow-cyan-950/50'
              : 'bg-white/95 border-cyan-200/80 text-slate-900 shadow-cyan-950/20'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex justify-between items-center pb-3 mb-3 border-b border-slate-200/30">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-cyan-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-black leading-tight">Pengaturan Mode & Tema</h4>
                <p className={`text-[10px] font-bold ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  Ubah mode tampilan & atmosfer visual survey
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsPanelOpen(false)}
              className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${
                colorMode === 'dark'
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              ✕
            </button>
          </div>

          {/* Mode Switcher Pills (Light / Dark Mode) */}
          <div className="mb-4">
            <label className={`block text-[11px] font-extrabold uppercase tracking-wider mb-1.5 ${
              colorMode === 'dark' ? 'text-cyan-400' : 'text-cyan-800'
            }`}>
              Pilih Mode Tampilan
            </label>
            <div className={`grid grid-cols-2 gap-2 p-1 rounded-2xl border ${
              colorMode === 'dark' ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/80 border-slate-200'
            }`}>
              <button
                onClick={() => {
                  onColorModeChange('light');
                  if (theme.mode === 'dark') {
                    onThemeChange('mint');
                  }
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  colorMode === 'light'
                    ? 'bg-white text-cyan-900 shadow-md border border-cyan-200/80'
                    : colorMode === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className={`w-4 h-4 ${colorMode === 'light' ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}`} />
                <span>Mode Terang</span>
              </button>

              <button
                onClick={() => {
                  onColorModeChange('dark');
                  if (theme.mode === 'light') {
                    onThemeChange('sapphire');
                  }
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  colorMode === 'dark'
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className={`w-4 h-4 ${colorMode === 'dark' ? 'text-cyan-200 fill-cyan-200' : 'text-slate-400'}`} />
                <span>Mode Gelap</span>
              </button>
            </div>
          </div>

          {/* Themes list for current mode */}
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            <label className={`block text-[11px] font-extrabold uppercase tracking-wider ${
              colorMode === 'dark' ? 'text-cyan-400' : 'text-cyan-800'
            }`}>
              Varian Warna ({colorMode === 'light' ? 'Mode Terang ☀️' : 'Mode Gelap 🌙'})
            </label>
            {(Object.keys(DENTAL_THEMES) as DentalThemeId[])
              .filter((key) => DENTAL_THEMES[key].mode === colorMode)
              .map((themeKey) => {
                const item = DENTAL_THEMES[themeKey];
                const isSelected = currentTheme === themeKey;

                return (
                  <button
                    key={themeKey}
                    onClick={() => {
                      onThemeChange(themeKey);
                      setIsPanelOpen(false);
                    }}
                    className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? colorMode === 'dark'
                          ? 'bg-cyan-950/80 border-cyan-400 text-white shadow-md shadow-cyan-500/20'
                          : 'bg-cyan-50/90 border-cyan-500 text-slate-900 shadow-md shadow-cyan-500/10'
                        : colorMode === 'dark'
                          ? 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800 text-slate-200'
                          : 'bg-white/60 border-slate-200/80 hover:bg-white text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-xl border border-white/40 shadow-xs flex items-center justify-center shrink-0"
                        style={{ background: item.bgGradient }}
                      >
                        <Sparkles className="w-3.5 h-3.5" style={{ color: item.accentColor }} />
                      </div>
                      <div>
                        <span className="block text-xs font-black">
                          {item.name}
                        </span>
                        <span className={`block text-[10px] font-semibold leading-tight ${
                          colorMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                        }`}>
                          {item.subtitle}
                        </span>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-cyan-600 text-white flex items-center justify-center text-xs shrink-0 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
          </div>

          <div className={`mt-4 pt-3 border-t flex items-center justify-between text-[10px] font-bold ${
            colorMode === 'dark' ? 'border-slate-800 text-slate-400' : 'border-slate-200/80 text-slate-500'
          }`}>
            <span className="flex items-center gap-1">
              <Activity className="w-3 h-3 text-cyan-500" />
              <span>Interaksi: {clickCount} kilauan gigi</span>
            </span>
            <span className="text-cyan-500">DentaSync Pro</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default DentalBackground;
