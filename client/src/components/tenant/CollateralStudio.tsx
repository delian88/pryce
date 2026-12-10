import React, { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Type,
  Palette,
  Layers,
  Upload,
  Plus,
  Trash2,
  Download,
  Printer,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  ArrowUp,
  ArrowDown,
  Copy,
  LayoutTemplate,
  RotateCcw
} from 'lucide-react';
import { tenantFetch, useTenantRecords } from '../../lib/tenantApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface FlyerImage {
  id: string;
  src: string;
  caption: string;
}

interface ExtraTextBlock {
  id: string;
  text: string;
  size: number;
  color: string;
  bg: string;
  bold: boolean;
  italic: boolean;
  uppercase: boolean;
  align: 'left' | 'center' | 'right';
}

type AspectId = 'square' | 'portrait' | 'story' | 'landscape' | 'a4';
type PhotoLayout = 'hero' | 'grid2' | 'grid3' | 'split';
type FontId = 'sans' | 'serif' | 'display' | 'mono';
type ToolTab = 'templates' | 'pictures' | 'text' | 'layers';

interface DesignState {
  type: 'E-Flyer' | 'E-Brochure';
  aspect: AspectId;
  title: string;
  badge: string;
  headline: string;
  subheadline: string;
  promoPrice: string;
  oldPrice: string;
  highlights: string;
  ctaText: string;
  contactLine: string;
  bgMode: 'gradient' | 'solid' | 'photo';
  accent: string;
  accent2: string;
  gradientAngle: number;
  textColor: string;
  ctaBg: string;
  ctaTextColor: string;
  font: FontId;
  align: 'left' | 'center' | 'right';
  headlineSize: number;
  bodySize: number;
  logoUrl: string;
  bgImage: string;
  bgOverlay: number;
  photoLayout: PhotoLayout;
  photoHeight: number;
  photoRadius: number;
  images: FlyerImage[];
  extraTexts: ExtraTextBlock[];
}

const ASPECTS: { id: AspectId; label: string; ratioClass: string; w: number; h: number }[] = [
  { id: 'square', label: 'Square (1:1)', ratioClass: 'aspect-square', w: 1080, h: 1080 },
  { id: 'portrait', label: 'Flyer (4:5)', ratioClass: 'aspect-[4/5]', w: 1080, h: 1350 },
  { id: 'story', label: 'Story / Status (9:16)', ratioClass: 'aspect-[9/16]', w: 1080, h: 1920 },
  { id: 'landscape', label: 'Banner (16:9)', ratioClass: 'aspect-video', w: 1600, h: 900 },
  { id: 'a4', label: 'A4 Brochure', ratioClass: 'aspect-[1/1.414]', w: 1240, h: 1754 }
];

const FONTS: Record<FontId, { label: string; css: string }> = {
  sans: { label: 'Modern Sans', css: 'Inter, "Plus Jakarta Sans", system-ui, sans-serif' },
  display: { label: 'Bold Display', css: '"Plus Jakarta Sans", "Montserrat", sans-serif' },
  serif: { label: 'Editorial Serif', css: 'Georgia, "Times New Roman", serif' },
  mono: { label: 'Clean Mono', css: '"JetBrains Mono", ui-monospace, monospace' }
};

const PALETTES: { name: string; accent: string; accent2: string; textColor: string; ctaBg: string; ctaTextColor: string }[] = [
  { name: 'Royal Pryce', accent: '#2563eb', accent2: '#0f172a', textColor: '#ffffff', ctaBg: '#ffffff', ctaTextColor: '#0f172a' },
  { name: 'Emerald Gold', accent: '#059669', accent2: '#064e3b', textColor: '#ffffff', ctaBg: '#facc15', ctaTextColor: '#064e3b' },
  { name: 'Sunset Coral', accent: '#f97316', accent2: '#9f1239', textColor: '#ffffff', ctaBg: '#ffffff', ctaTextColor: '#9f1239' },
  { name: 'Midnight Luxury', accent: '#18181b', accent2: '#3f3f46', textColor: '#fef3c7', ctaBg: '#f59e0b', ctaTextColor: '#18181b' },
  { name: 'Clean Corporate', accent: '#f8fafc', accent2: '#e2e8f0', textColor: '#0f172a', ctaBg: '#2563eb', ctaTextColor: '#ffffff' },
  { name: 'Deep Violet', accent: '#7c3aed', accent2: '#1e1b4b', textColor: '#ffffff', ctaBg: '#38bdf8', ctaTextColor: '#0f172a' }
];

const TEMPLATES: { name: string; patch: Partial<DesignState> }[] = [
  {
    name: 'Bold Product Launch',
    patch: {
      type: 'E-Flyer',
      aspect: 'portrait',
      badge: 'NEW ARRIVAL',
      headline: 'Meet Our Next-Generation Product Line',
      subheadline: 'Built for speed, reliability, and everyday excellence.',
      promoPrice: '₦49,900',
      oldPrice: '₦65,000',
      highlights: 'Nationwide express delivery\n12-month warranty included\n24/7 customer support',
      ctaText: 'Order Now',
      accent: '#2563eb',
      accent2: '#0f172a',
      textColor: '#ffffff',
      ctaBg: '#ffffff',
      ctaTextColor: '#0f172a',
      align: 'left',
      photoLayout: 'grid2'
    }
  },
  {
    name: 'Flash Sale Poster',
    patch: {
      type: 'E-Flyer',
      aspect: 'square',
      badge: 'FLASH SALE · 48 HOURS',
      headline: 'UP TO 30% OFF EVERYTHING',
      subheadline: 'Shop online or visit any branch near you before stock runs out.',
      promoPrice: '30% OFF',
      oldPrice: '',
      highlights: 'Use code PRYCE30 at checkout\nFree gift on orders above ₦50,000',
      ctaText: 'Shop the Sale',
      accent: '#f97316',
      accent2: '#9f1239',
      textColor: '#ffffff',
      ctaBg: '#ffffff',
      ctaTextColor: '#9f1239',
      align: 'center',
      photoLayout: 'hero'
    }
  },
  {
    name: 'Corporate E-Brochure',
    patch: {
      type: 'E-Brochure',
      aspect: 'a4',
      badge: 'COMPANY PROFILE & SERVICES',
      headline: 'Enterprise Solutions That Scale With Your Business',
      subheadline: 'Trusted by ambitious teams across Africa for measurable commercial growth.',
      promoPrice: '',
      oldPrice: '',
      highlights: 'Dedicated account management\nTransparent monthly reporting\nRapid onboarding in 48 hours\nNationwide & remote coverage',
      ctaText: 'Book a Free Consultation',
      accent: '#f8fafc',
      accent2: '#e2e8f0',
      textColor: '#0f172a',
      ctaBg: '#2563eb',
      ctaTextColor: '#ffffff',
      align: 'left',
      font: 'sans',
      photoLayout: 'grid3'
    }
  },
  {
    name: 'Luxury Dark Editorial',
    patch: {
      type: 'E-Flyer',
      aspect: 'portrait',
      badge: 'EXCLUSIVE EDITION',
      headline: 'Crafted For Those Who Expect More',
      subheadline: 'Limited quantities available this season.',
      promoPrice: '₦120,000',
      oldPrice: '₦150,000',
      highlights: 'Hand-selected premium quality\nComplimentary white-glove delivery',
      ctaText: 'Reserve Yours',
      accent: '#18181b',
      accent2: '#27272a',
      textColor: '#fef3c7',
      ctaBg: '#f59e0b',
      ctaTextColor: '#18181b',
      font: 'serif',
      align: 'center',
      photoLayout: 'hero'
    }
  },
  {
    name: 'WhatsApp Status Story',
    patch: {
      type: 'E-Flyer',
      aspect: 'story',
      badge: 'SWIPE UP / DM NOW',
      headline: 'Weekend Special Deal!',
      subheadline: 'Send us a WhatsApp message to claim your discount today.',
      promoPrice: '₦19,500',
      oldPrice: '₦25,000',
      highlights: 'Same-day dispatch\nPay on delivery available',
      ctaText: 'Chat on WhatsApp',
      accent: '#059669',
      accent2: '#064e3b',
      textColor: '#ffffff',
      ctaBg: '#facc15',
      ctaTextColor: '#064e3b',
      align: 'center',
      photoLayout: 'grid2'
    }
  },
  {
    name: 'Event / Webinar Banner',
    patch: {
      type: 'E-Brochure',
      aspect: 'landscape',
      badge: 'LIVE MASTERCLASS',
      headline: '2026 Growth & Sales Acceleration Summit',
      subheadline: 'Join industry leaders for a live interactive session.',
      promoPrice: 'FREE ENTRY',
      oldPrice: '',
      highlights: 'Live Q&A with experts\nDownloadable playbook included',
      ctaText: 'Register Free Seat',
      accent: '#7c3aed',
      accent2: '#1e1b4b',
      textColor: '#ffffff',
      ctaBg: '#38bdf8',
      ctaTextColor: '#0f172a',
      align: 'left',
      photoLayout: 'split'
    }
  }
];

/** Compress uploaded image client-side so multiple images save smoothly and render fast. */
function compressImageFile(file: File, maxDim = 900, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, w, h);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

export const CollateralStudio: React.FC = () => {
  const { company } = useAuth();
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords('collateral');

  const defaultDesign = (): DesignState => ({
    type: 'E-Flyer',
    aspect: 'portrait',
    title: '',
    badge: 'LIMITED OFFER',
    headline: 'Upgrade Your Business Operations Today',
    subheadline: 'Trusted quality, fast delivery, and dedicated support.',
    promoPrice: '',
    oldPrice: '',
    highlights: 'Fast nationwide delivery\n24/7 customer support\nFlexible payment options',
    ctaText: 'Order Today',
    contactLine: company?.phone || company?.email || '',
    bgMode: 'gradient',
    accent: '#2563eb',
    accent2: '#0f172a',
    gradientAngle: 145,
    textColor: '#ffffff',
    ctaBg: '#ffffff',
    ctaTextColor: '#0f172a',
    font: 'sans',
    align: 'left',
    headlineSize: 30,
    bodySize: 14,
    logoUrl: '',
    bgImage: '',
    bgOverlay: 55,
    photoLayout: 'grid2',
    photoHeight: 150,
    photoRadius: 16,
    images: [],
    extraTexts: []
  });

  const [design, setDesign] = useState<DesignState>(defaultDesign);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toolTab, setToolTab] = useState<ToolTab>('templates');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [bgUrlInput, setBgUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const set = <K extends keyof DesignState>(key: K, val: DesignState[K]) =>
    setDesign((prev) => ({ ...prev, [key]: val }));

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (!files.length) return;
    try {
      const added: FlyerImage[] = [];
      for (const f of files) {
        if (!f.type.startsWith('image/')) continue;
        const src = await compressImageFile(f, 850, 0.8);
        added.push({ id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, src, caption: '' });
      }
      if (added.length) {
        setDesign((prev) => ({ ...prev, images: [...prev.images, ...added].slice(0, 12) }));
        toast.success(`Added ${added.length} picture(s) to your flyer.`);
      }
    } catch {
      toast.error('Could not process one or more images.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setDesign((prev) => ({
      ...prev,
      images: [...prev.images, { id: `img_${Date.now()}`, src: url, caption: '' }].slice(0, 12)
    }));
    setImageUrlInput('');
    toast.success('Picture added.');
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const src = await compressImageFile(file, 400, 0.85);
      set('logoUrl', src);
      toast.success('Brand logo added.');
    } catch {
      toast.error('Invalid logo image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const src = await compressImageFile(file, 1100, 0.8);
      setDesign((prev) => ({ ...prev, bgImage: src, bgMode: 'photo' }));
      toast.success('Background photo set.');
    } catch {
      toast.error('Invalid background image.');
    } finally {
      e.target.value = '';
    }
  };

  const addTextLayer = () => {
    const layer: ExtraTextBlock = {
      id: `txt_${Date.now()}`,
      text: 'PROMO CODE: PRYCE20',
      size: 15,
      color: design.textColor,
      bg: '#ffffff22',
      bold: true,
      italic: false,
      uppercase: true,
      align: design.align
    };
    setDesign((prev) => ({ ...prev, extraTexts: [...prev.extraTexts, layer] }));
  };

  const updateTextLayer = (id: string, patch: Partial<ExtraTextBlock>) =>
    setDesign((prev) => ({
      ...prev,
      extraTexts: prev.extraTexts.map((t) => (t.id === id ? { ...t, ...patch } : t))
    }));

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const next = [...arr];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return next;
    [next[idx], next[target]] = [next[target], next[idx]];
    return next;
  };

  const handleSave = async () => {
    const title = design.title.trim() || design.headline.trim() || `${design.type} Design`;
    setSaving(true);
    const payload = { ...design, title };
    const r = await tenantFetch(editingId ? `/records/collateral/${editingId}` : '/records/collateral', {
      method: editingId ? 'PUT' : 'POST',
      body: payload
    });
    setSaving(false);
    if (r.ok) {
      toast.success(editingId ? `${design.type} updated.` : `${design.type} saved to your library.`);
      if (!editingId && r.data.record?.id) setEditingId(r.data.record.id);
      await reload();
    } else {
      toast.error(r.data.message || 'Unable to save design.');
    }
  };

  const loadSaved = (row: { id: string; data: Record<string, any> }, asCopy = false) => {
    const d = row.data || {};
    setEditingId(asCopy ? null : row.id);
    setDesign({
      ...defaultDesign(),
      ...d,
      title: asCopy ? `${d.title || 'Flyer'} (Copy)` : String(d.title || ''),
      images: Array.isArray(d.images) ? d.images : [],
      extraTexts: Array.isArray(d.extraTexts) ? d.extraTexts : []
    });
    toast.info(asCopy ? 'Duplicated design into studio.' : 'Loaded design into studio.');
  };

  /** Export crisp high-res PNG directly using HTML5 Canvas (works offline & with uploaded images). */
  const handleDownloadPng = async () => {
    setExporting(true);
    try {
      const spec = ASPECTS.find((a) => a.id === design.aspect) || ASPECTS[1];
      const canvas = document.createElement('canvas');
      canvas.width = spec.w;
      canvas.height = spec.h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Background
      if (design.bgMode === 'solid') {
        ctx.fillStyle = design.accent;
        ctx.fillRect(0, 0, spec.w, spec.h);
      } else {
        const rad = (design.gradientAngle * Math.PI) / 180;
        const x1 = spec.w / 2 - Math.cos(rad) * (spec.w / 2);
        const y1 = spec.h / 2 - Math.sin(rad) * (spec.h / 2);
        const x2 = spec.w / 2 + Math.cos(rad) * (spec.w / 2);
        const y2 = spec.h / 2 + Math.sin(rad) * (spec.h / 2);
        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, design.accent);
        grad.addColorStop(1, design.accent2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, spec.w, spec.h);
      }

      if (design.bgMode === 'photo' && design.bgImage) {
        const bgImg = await loadImg(design.bgImage);
        if (bgImg) drawCoverImage(ctx, bgImg, 0, 0, spec.w, spec.h, 0);
        ctx.fillStyle = `rgba(15, 23, 42, ${design.bgOverlay / 100})`;
        ctx.fillRect(0, 0, spec.w, spec.h);
      }

      const pad = Math.round(spec.w * 0.075);
      const innerW = spec.w - pad * 2;
      const fontCss = FONTS[design.font].css;
      let y = pad;

      // Top bar: Logo / Brand Name + Badge
      if (design.logoUrl) {
        const logoImg = await loadImg(design.logoUrl);
        if (logoImg) {
          drawCoverImage(ctx, logoImg, pad, y, 76, 76, 18);
        }
      }
      ctx.fillStyle = design.textColor;
      ctx.font = `700 26px ${fontCss}`;
      ctx.textAlign = 'left';
      ctx.fillText((company?.companyName || 'YOUR BRAND').toUpperCase(), design.logoUrl ? pad + 94 : pad, y + 46);

      if (design.badge) {
        ctx.font = `800 22px ${fontCss}`;
        const bw = ctx.measureText(design.badge.toUpperCase()).width + 44;
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        drawRoundedRect(ctx, spec.w - pad - bw, y + 12, bw, 46, 23);
        ctx.fill();
        ctx.fillStyle = design.textColor;
        ctx.textAlign = 'center';
        ctx.fillText(design.badge.toUpperCase(), spec.w - pad - bw / 2, y + 42);
      }
      y += 116;

      // Pictures Gallery
      if (design.images.length > 0) {
        const loaded = (await Promise.all(design.images.slice(0, 6).map((im) => loadImg(im.src)))).filter(
          Boolean
        ) as HTMLImageElement[];
        if (loaded.length > 0) {
          const cols = design.photoLayout === 'hero' ? 1 : design.photoLayout === 'grid3' ? Math.min(3, loaded.length) : Math.min(2, loaded.length);
          const gap = 20;
          const cardW = (innerW - gap * (cols - 1)) / cols;
          const cardH = Math.round(design.photoHeight * 2.1);
          const rows = Math.ceil(loaded.length / cols);
          for (let i = 0; i < loaded.length; i++) {
            const col = i % cols;
            const rowIdx = Math.floor(i / cols);
            const ix = pad + col * (cardW + gap);
            const iy = y + rowIdx * (cardH + gap);
            drawCoverImage(ctx, loaded[i], ix, iy, cardW, cardH, design.photoRadius * 1.5);
          }
          y += rows * (cardH + gap) + 24;
        }
      }

      // Alignment helper
      const textX = design.align === 'center' ? spec.w / 2 : design.align === 'right' ? spec.w - pad : pad;
      ctx.textAlign = design.align;

      // Headline
      const headPx = Math.round(design.headlineSize * 2.15);
      ctx.fillStyle = design.textColor;
      ctx.font = `900 ${headPx}px ${fontCss}`;
      for (const ln of wrapText(ctx, design.headline || design.title || 'Your Headline', innerW)) {
        ctx.fillText(ln, textX, y + headPx * 0.85);
        y += headPx * 1.15;
      }
      y += 12;

      // Subheadline
      if (design.subheadline) {
        const subPx = Math.round(design.bodySize * 1.9);
        ctx.globalAlpha = 0.9;
        ctx.font = `500 ${subPx}px ${fontCss}`;
        for (const ln of wrapText(ctx, design.subheadline, innerW)) {
          ctx.fillText(ln, textX, y + subPx);
          y += subPx * 1.35;
        }
        ctx.globalAlpha = 1;
        y += 14;
      }

      // Promo Price
      if (design.promoPrice) {
        ctx.font = `900 56px ${fontCss}`;
        ctx.fillStyle = design.ctaBg === '#ffffff' ? '#fde047' : design.ctaBg;
        ctx.fillText(design.promoPrice, textX, y + 54);
        y += 74;
      }

      // Highlights
      const bullets = design.highlights.split('\n').map((s) => s.trim()).filter(Boolean);
      if (bullets.length > 0) {
        const bPx = Math.round(design.bodySize * 1.85);
        ctx.fillStyle = design.textColor;
        ctx.font = `600 ${bPx}px ${fontCss}`;
        for (const b of bullets.slice(0, 6)) {
          for (const ln of wrapText(ctx, `•  ${b}`, innerW)) {
            ctx.fillText(ln, textX, y + bPx);
            y += bPx * 1.45;
          }
        }
        y += 14;
      }

      // Extra Text Layers
      for (const layer of design.extraTexts) {
        if (!layer.text.trim()) continue;
        const px = Math.round(layer.size * 1.9);
        const content = layer.uppercase ? layer.text.toUpperCase() : layer.text;
        ctx.font = `${layer.italic ? 'italic ' : ''}${layer.bold ? '800' : '500'} ${px}px ${fontCss}`;
        ctx.textAlign = layer.align;
        const lx = layer.align === 'center' ? spec.w / 2 : layer.align === 'right' ? spec.w - pad : pad;
        ctx.fillStyle = layer.color || design.textColor;
        ctx.fillText(content, lx, y + px);
        y += px * 1.5;
      }

      // Footer CTA Bar
      const footerY = spec.h - pad - 88;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad, footerY - 24);
      ctx.lineTo(spec.w - pad, footerY - 24);
      ctx.stroke();

      if (design.ctaText) {
        ctx.font = `800 28px ${fontCss}`;
        const cw = Math.max(260, ctx.measureText(design.ctaText).width + 72);
        ctx.fillStyle = design.ctaBg;
        drawRoundedRect(ctx, pad, footerY, cw, 74, 37);
        ctx.fill();
        ctx.fillStyle = design.ctaTextColor;
        ctx.textAlign = 'center';
        ctx.fillText(design.ctaText, pad + cw / 2, footerY + 47);
      }

      if (design.contactLine) {
        ctx.fillStyle = design.textColor;
        ctx.font = `700 26px ${fontCss}`;
        ctx.textAlign = 'right';
        ctx.fillText(design.contactLine, spec.w - pad, footerY + 46);
      }

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(design.title || 'pryce-flyer').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
      toast.success('High-res PNG downloaded!');
    } catch {
      toast.error('Could not export PNG (external image URLs may block cross-origin export; upload images directly for best results).');
    } finally {
      setExporting(false);
    }
  };

  const aspectSpec = ASPECTS.find((a) => a.id === design.aspect) || ASPECTS[1];
  const bulletList = design.highlights.split('\n').map((s) => s.trim()).filter(Boolean);
  const alignClass =
    design.align === 'center' ? 'text-center items-center' : design.align === 'right' ? 'text-right items-end' : 'text-left items-start';

  const bgStyle: React.CSSProperties =
    design.bgMode === 'solid'
      ? { backgroundColor: design.accent }
      : { background: `linear-gradient(${design.gradientAngle}deg, ${design.accent}, ${design.accent2})` };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Designer Tool Controls (7 cols) */}
        <div className="xl:col-span-6 bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black font-display text-pryce-navy">Flyer &amp; E-Brochure Designer</h2>
              <p className="text-xs text-slate-500">Add multiple pictures, customize typography, text layers, and export PNG/PDF.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setDesign(defaultDesign());
                toast.info('Reset to blank design.');
              }}
              className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-pryce-navy px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
              title="Start new blank flyer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          {/* 4 Tool Tabs */}
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-2xl">
            {[
              { id: 'templates' as const, label: 'Layout', icon: <LayoutTemplate className="w-3.5 h-3.5" /> },
              { id: 'pictures' as const, label: `Pictures (${design.images.length})`, icon: <ImageIcon className="w-3.5 h-3.5" /> },
              { id: 'text' as const, label: 'Text & Font', icon: <Type className="w-3.5 h-3.5" /> },
              { id: 'layers' as const, label: `Layers (${design.extraTexts.length})`, icon: <Layers className="w-3.5 h-3.5" /> }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setToolTab(t.id)}
                className={`flex items-center justify-center space-x-1 py-2 px-2 rounded-xl text-[11px] font-bold transition-all ${
                  toolTab === t.id ? 'bg-white text-[#2563eb] shadow-xs' : 'text-slate-600 hover:text-pryce-navy'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: TEMPLATES, FORMAT & COLORS */}
          {toolTab === 'templates' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Quick Designer Templates</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.name}
                      type="button"
                      onClick={() => {
                        setDesign((prev) => ({ ...prev, ...tpl.patch }));
                        toast.success(`Applied "${tpl.name}" template.`);
                      }}
                      className="text-left p-2.5 rounded-xl border border-slate-200 hover:border-[#2563eb] hover:bg-blue-50/40 transition-colors"
                    >
                      <div
                        className="h-6 rounded-lg mb-1.5"
                        style={{ background: `linear-gradient(135deg, ${tpl.patch.accent}, ${tpl.patch.accent2})` }}
                      />
                      <div className="text-[11px] font-bold text-pryce-navy truncate">{tpl.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Asset Format</label>
                  <select value={design.type} onChange={(e) => set('type', e.target.value as any)} className={inputCls}>
                    <option value="E-Flyer">E-Flyer</option>
                    <option value="E-Brochure">E-Brochure</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Canvas Size / Ratio</label>
                  <select value={design.aspect} onChange={(e) => set('aspect', e.target.value as AspectId)} className={inputCls}>
                    {ASPECTS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 flex items-center space-x-1">
                  <Palette className="w-3.5 h-3.5 text-[#2563eb]" />
                  <span>Color Palettes</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {PALETTES.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        setDesign((prev) => ({
                          ...prev,
                          accent: p.accent,
                          accent2: p.accent2,
                          textColor: p.textColor,
                          ctaBg: p.ctaBg,
                          ctaTextColor: p.ctaTextColor
                        }))
                      }
                      className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-full border border-slate-200 hover:border-[#2563eb] text-[11px] font-bold text-slate-700"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-300"
                        style={{ background: `linear-gradient(135deg, ${p.accent}, ${p.accent2})` }}
                      />
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Background Mode</label>
                  <select value={design.bgMode} onChange={(e) => set('bgMode', e.target.value as any)} className={inputCls}>
                    <option value="gradient">Gradient</option>
                    <option value="solid">Solid Color</option>
                    <option value="photo">Background Photo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Primary Color</label>
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={design.accent} onChange={(e) => set('accent', e.target.value)} className="w-9 h-9 rounded-lg border border-slate-200 shrink-0" />
                    <input value={design.accent} onChange={(e) => set('accent', e.target.value)} className={inputCls} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Secondary Color</label>
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={design.accent2} onChange={(e) => set('accent2', e.target.value)} className="w-9 h-9 rounded-lg border border-slate-200 shrink-0" />
                    <input value={design.accent2} onChange={(e) => set('accent2', e.target.value)} className={inputCls} />
                  </div>
                </div>
              </div>

              {design.bgMode === 'gradient' && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Gradient Angle: <span className="text-[#2563eb]">{design.gradientAngle}°</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={design.gradientAngle}
                    onChange={(e) => set('gradientAngle', Number(e.target.value))}
                    className="w-full accent-[#2563eb]"
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PICTURES, LOGO & BACKGROUND PHOTO */}
          {toolTab === 'pictures' && (
            <div className="space-y-4">
              {/* Brand Logo */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                    {design.logoUrl ? (
                      <img src={design.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-slate-300" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-pryce-navy">Brand Logo</div>
                    <div className="text-[11px] text-slate-500">Shown at top-left of your flyer</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center space-x-1 bg-white border border-slate-200 hover:border-[#2563eb] text-xs font-bold text-[#1d4ed8] px-3 py-1.5 rounded-full">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadLogo} />
                  </label>
                  {design.logoUrl && (
                    <button type="button" onClick={() => set('logoUrl', '')} className="text-xs font-semibold text-rose-600">
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Background Photo */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-pryce-navy">Background Photo</div>
                    <div className="text-[11px] text-slate-500">Full-bleed backdrop behind your text</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer inline-flex items-center space-x-1 bg-white border border-slate-200 hover:border-[#2563eb] text-xs font-bold text-[#1d4ed8] px-3 py-1.5 rounded-full">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload BG</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleUploadBg} />
                    </label>
                    {design.bgImage && (
                      <button
                        type="button"
                        onClick={() => setDesign((prev) => ({ ...prev, bgImage: '', bgMode: 'gradient' }))}
                        className="text-xs font-semibold text-rose-600"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Or paste background image URL..."
                    value={bgUrlInput}
                    onChange={(e) => setBgUrlInput(e.target.value)}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!bgUrlInput.trim()) return;
                      setDesign((prev) => ({ ...prev, bgImage: bgUrlInput.trim(), bgMode: 'photo' }));
                      setBgUrlInput('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-pryce-navy text-white text-xs font-bold shrink-0"
                  >
                    Set
                  </button>
                </div>
                {design.bgImage && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Dark Overlay Tint: {design.bgOverlay}%
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      value={design.bgOverlay}
                      onChange={(e) => set('bgOverlay', Number(e.target.value))}
                      className="w-full accent-[#2563eb]"
                    />
                  </div>
                )}
              </div>

              {/* Multi-Picture Gallery */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-pryce-navy">Product / Promo Pictures (Up to 12)</div>
                    <div className="text-[11px] text-slate-500">Upload multiple photos at once or paste image URLs</div>
                  </div>
                  <label className="cursor-pointer inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold px-3.5 py-2 rounded-full">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Add Pictures</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleUploadPhotos} />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    placeholder="Or paste product image URL..."
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold shrink-0"
                  >
                    Add URL
                  </button>
                </div>

                {design.images.length > 0 && (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">Photo Layout</label>
                        <select value={design.photoLayout} onChange={(e) => set('photoLayout', e.target.value as PhotoLayout)} className={inputCls}>
                          <option value="hero">Hero Full-Width</option>
                          <option value="grid2">2-Column Grid</option>
                          <option value="grid3">3-Column Strip</option>
                          <option value="split">Split Side-by-Side</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">Height ({design.photoHeight}px)</label>
                        <input
                          type="range"
                          min={80}
                          max={280}
                          value={design.photoHeight}
                          onChange={(e) => set('photoHeight', Number(e.target.value))}
                          className="w-full accent-[#2563eb] mt-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">Corners ({design.photoRadius}px)</label>
                        <input
                          type="range"
                          min={0}
                          max={32}
                          value={design.photoRadius}
                          onChange={(e) => set('photoRadius', Number(e.target.value))}
                          className="w-full accent-[#2563eb] mt-2"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {design.images.map((im, idx) => (
                        <div key={im.id} className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50/70">
                          <img src={im.src} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200" />
                          <input
                            placeholder="Optional photo caption..."
                            value={im.caption}
                            onChange={(e) =>
                              setDesign((prev) => ({
                                ...prev,
                                images: prev.images.map((x) => (x.id === im.id ? { ...x, caption: e.target.value } : x))
                              }))
                            }
                            className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => set('images', moveItem(design.images, idx, -1))}
                            className="p-1 text-slate-400 hover:text-slate-700"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => set('images', moveItem(design.images, idx, 1))}
                            className="p-1 text-slate-400 hover:text-slate-700"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => set('images', design.images.filter((x) => x.id !== im.id))}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Remove picture"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: TEXT & TYPOGRAPHY TOOLS */}
          {toolTab === 'text' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Font Style</label>
                  <select value={design.font} onChange={(e) => set('font', e.target.value as FontId)} className={inputCls}>
                    {(Object.keys(FONTS) as FontId[]).map((f) => (
                      <option key={f} value={f}>
                        {FONTS[f].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Text Alignment</label>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                    {([
                      ['left', <AlignLeft className="w-3.5 h-3.5" />],
                      ['center', <AlignCenter className="w-3.5 h-3.5" />],
                      ['right', <AlignRight className="w-3.5 h-3.5" />]
                    ] as const).map(([val, ic]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => set('align', val)}
                        className={`py-1.5 rounded-lg flex items-center justify-center ${
                          design.align === val ? 'bg-white text-[#2563eb] shadow-2xs' : 'text-slate-500'
                        }`}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Text Color</label>
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={design.textColor} onChange={(e) => set('textColor', e.target.value)} className="w-9 h-9 rounded-lg border border-slate-200 shrink-0" />
                    <input value={design.textColor} onChange={(e) => set('textColor', e.target.value)} className={inputCls} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Headline Size ({design.headlineSize}px)</label>
                  <input type="range" min={20} max={46} value={design.headlineSize} onChange={(e) => set('headlineSize', Number(e.target.value))} className="w-full accent-[#2563eb]" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Body Size ({design.bodySize}px)</label>
                  <input type="range" min={11} max={20} value={design.bodySize} onChange={(e) => set('bodySize', Number(e.target.value))} className="w-full accent-[#2563eb]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Design Name (Library)</label>
                  <input placeholder="e.g. December Flash Promo" value={design.title} onChange={(e) => set('title', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Top Offer Badge</label>
                  <input placeholder="e.g. 25% OFF THIS WEEK" value={design.badge} onChange={(e) => set('badge', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Main Headline</label>
                <input value={design.headline} onChange={(e) => set('headline', e.target.value)} className={inputCls} />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Sub-headline / Description</label>
                <input value={design.subheadline} onChange={(e) => set('subheadline', e.target.value)} className={inputCls} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Promo / Offer Price</label>
                  <input placeholder="e.g. ₦45,000" value={design.promoPrice} onChange={(e) => set('promoPrice', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Original Price (Strike-through)</label>
                  <input placeholder="e.g. ₦60,000" value={design.oldPrice} onChange={(e) => set('oldPrice', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Key Bullet Highlights (one per line)</label>
                <textarea rows={3} value={design.highlights} onChange={(e) => set('highlights', e.target.value)} className={inputCls} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">CTA Button Text</label>
                  <input value={design.ctaText} onChange={(e) => set('ctaText', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Contact / WhatsApp / Website</label>
                  <input value={design.contactLine} onChange={(e) => set('contactLine', e.target.value)} className={inputCls} />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EXTRA CUSTOM TEXT LAYERS */}
          {toolTab === 'layers' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-pryce-navy">Custom Text Blocks &amp; Callouts</div>
                  <div className="text-[11px] text-slate-500">Add promo codes, event dates, branch locations, or terms</div>
                </div>
                <button
                  type="button"
                  onClick={addTextLayer}
                  className="inline-flex items-center space-x-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold px-3.5 py-2 rounded-full"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Text Block</span>
                </button>
              </div>

              {design.extraTexts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                  No custom text blocks yet. Click <strong>Add Text Block</strong> to add promo codes, dates, or stickers.
                </div>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {design.extraTexts.map((layer, idx) => (
                    <div key={layer.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          value={layer.text}
                          onChange={(e) => updateTextLayer(layer.id, { text: e.target.value })}
                          placeholder="Enter text..."
                          className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white"
                        />
                        <button type="button" onClick={() => set('extraTexts', moveItem(design.extraTexts, idx, -1))} className="p-1 text-slate-400 hover:text-slate-700">
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => set('extraTexts', moveItem(design.extraTexts, idx, 1))} className="p-1 text-slate-400 hover:text-slate-700">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => set('extraTexts', design.extraTexts.filter((x) => x.id !== layer.id))}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => updateTextLayer(layer.id, { bold: !layer.bold })}
                          className={`p-1.5 rounded-lg border ${layer.bold ? 'bg-[#2563eb] text-white border-[#2563eb]' : 'bg-white text-slate-600 border-slate-200'}`}
                          title="Bold"
                        >
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateTextLayer(layer.id, { italic: !layer.italic })}
                          className={`p-1.5 rounded-lg border ${layer.italic ? 'bg-[#2563eb] text-white border-[#2563eb]' : 'bg-white text-slate-600 border-slate-200'}`}
                          title="Italic"
                        >
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateTextLayer(layer.id, { uppercase: !layer.uppercase })}
                          className={`px-2 py-1 rounded-lg border font-bold ${layer.uppercase ? 'bg-[#2563eb] text-white border-[#2563eb]' : 'bg-white text-slate-600 border-slate-200'}`}
                          title="Uppercase"
                        >
                          AA
                        </button>
                        <input
                          type="number"
                          min={10}
                          max={36}
                          value={layer.size}
                          onChange={(e) => updateTextLayer(layer.id, { size: Number(e.target.value) || 14 })}
                          className="w-16 px-2 py-1 border border-slate-200 rounded-lg bg-white text-xs"
                          title="Font size"
                        />
                        <label className="inline-flex items-center gap-1 text-slate-500">
                          <span>Text</span>
                          <input type="color" value={layer.color} onChange={(e) => updateTextLayer(layer.id, { color: e.target.value })} className="w-6 h-6 rounded border border-slate-200" />
                        </label>
                        <label className="inline-flex items-center gap-1 text-slate-500">
                          <input
                            type="checkbox"
                            checked={Boolean(layer.bg)}
                            onChange={(e) => updateTextLayer(layer.id, { bg: e.target.checked ? '#ffffff22' : '' })}
                          />
                          <span>Pill BG</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Save / Export Action Bar */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exporting}
                className="inline-flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-xs disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exporting ? 'Exporting...' : 'Download PNG'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-sm disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Design' : `Save ${design.type}`}</span>
            </button>
          </div>
        </div>

        {/* RIGHT: Live WYSIWYG Canvas Preview (6 cols) */}
        <div className="xl:col-span-6 bg-slate-100/80 rounded-3xl border border-slate-200/80 p-4 sm:p-6 flex flex-col items-center space-y-3">
          <div className="w-full flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>
              Live {design.type} Preview · {aspectSpec.label}
            </span>
            <span className="inline-flex items-center space-x-1 text-[#2563eb]">
              <Download className="w-3.5 h-3.5" />
              <span>2x PNG Ready</span>
            </span>
          </div>

          <div
            ref={previewRef}
            className={`w-full max-w-[520px] ${aspectSpec.ratioClass} rounded-3xl shadow-2xl overflow-hidden relative flex flex-col justify-between p-6 sm:p-8`}
            style={{ ...bgStyle, color: design.textColor, fontFamily: FONTS[design.font].css }}
          >
            {/* Background Photo + Overlay */}
            {design.bgMode === 'photo' && design.bgImage && (
              <>
                <img src={design.bgImage} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ backgroundColor: `rgba(15, 23, 42, ${design.bgOverlay / 100})` }}
                />
              </>
            )}

            {/* Top Header */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-2.5 min-w-0">
                {design.logoUrl && (
                  <img src={design.logoUrl} alt="Logo" className="w-10 h-10 rounded-xl object-contain bg-white/90 p-1 shrink-0" />
                )}
                <span className="text-xs font-extrabold uppercase tracking-widest opacity-90 truncate">
                  {company?.companyName || 'Your Brand'}
                </span>
              </div>
              {design.badge && (
                <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs shrink-0">
                  {design.badge}
                </span>
              )}
            </div>

            {/* Middle Content: Pictures + Text */}
            <div className={`relative z-10 my-auto py-4 flex flex-col gap-3.5 ${alignClass}`}>
              {/* Multi-Picture Gallery */}
              {design.images.length > 0 && (
                <div
                  className={`w-full grid gap-2.5 ${
                    design.photoLayout === 'hero'
                      ? 'grid-cols-1'
                      : design.photoLayout === 'grid3'
                      ? 'grid-cols-3'
                      : 'grid-cols-2'
                  }`}
                >
                  {design.images.map((im) => (
                    <div key={im.id} className="relative overflow-hidden shadow-md" style={{ borderRadius: `${design.photoRadius}px` }}>
                      <img
                        src={im.src}
                        alt={im.caption}
                        className="w-full object-cover"
                        style={{ height: `${design.photoHeight}px` }}
                      />
                      {im.caption && (
                        <div className="absolute bottom-0 inset-x-0 bg-black/55 text-white text-[10px] font-semibold px-2 py-1 truncate">
                          {im.caption}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <h3 className="font-black leading-tight" style={{ fontSize: `${design.headlineSize}px` }}>
                {design.headline || design.title || 'Your Headline Goes Here'}
              </h3>

              {design.subheadline && (
                <p className="opacity-90 leading-relaxed" style={{ fontSize: `${design.bodySize}px` }}>
                  {design.subheadline}
                </p>
              )}

              {(design.promoPrice || design.oldPrice) && (
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  {design.promoPrice && (
                    <span
                      className="text-2xl sm:text-3xl font-black tracking-tight"
                      style={{ color: design.ctaBg === '#ffffff' ? '#fde047' : design.ctaBg }}
                    >
                      {design.promoPrice}
                    </span>
                  )}
                  {design.oldPrice && <span className="text-sm line-through opacity-65">{design.oldPrice}</span>}
                </div>
              )}

              {bulletList.length > 0 && (
                <ul className="space-y-1.5 opacity-95" style={{ fontSize: `${design.bodySize}px` }}>
                  {bulletList.map((b, i) => (
                    <li key={i} className="flex items-start space-x-2">
                      <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ backgroundColor: design.textColor }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Extra Custom Text Layers */}
              {design.extraTexts.map((layer) => (
                <div
                  key={layer.id}
                  className={`w-full ${layer.align === 'center' ? 'text-center' : layer.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  <span
                    className={`inline-block ${layer.bg ? 'px-3 py-1 rounded-full' : ''}`}
                    style={{
                      fontSize: `${layer.size}px`,
                      color: layer.color,
                      backgroundColor: layer.bg || undefined,
                      fontWeight: layer.bold ? 800 : 500,
                      fontStyle: layer.italic ? 'italic' : 'normal',
                      textTransform: layer.uppercase ? 'uppercase' : 'none'
                    }}
                  >
                    {layer.text}
                  </span>
                </div>
              ))}
            </div>

            {/* Footer CTA Bar */}
            <div className="relative z-10 pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-2">
              {design.ctaText && (
                <span
                  className="inline-block font-black text-xs px-5 py-2.5 rounded-full shadow-sm"
                  style={{ backgroundColor: design.ctaBg, color: design.ctaTextColor }}
                >
                  {design.ctaText}
                </span>
              )}
              {design.contactLine && <span className="text-xs font-bold opacity-90">{design.contactLine}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Saved Collateral Library */}
      <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-black font-display text-pryce-navy">Saved E-Brochures &amp; E-Flyers Library</h3>
        {loading ? (
          <div className="h-24 bg-slate-50 rounded-2xl animate-pulse" />
        ) : records.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No saved flyers or brochures yet. Design one above and click Save.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {records.map((r) => {
              const d = r.data || {};
              const imgCount = Array.isArray(d.images) ? d.images.length : 0;
              return (
                <div key={r.id} className="rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between bg-white">
                  <div
                    className="h-20 p-3 text-white flex flex-col justify-between"
                    style={{
                      background: `linear-gradient(135deg, ${d.accent || '#2563eb'}, ${d.accent2 || '#0f172a'})`
                    }}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                      <span className="px-2 py-0.5 rounded-full bg-white/20">{d.type || 'E-Flyer'}</span>
                      <span>{imgCount} photo{imgCount === 1 ? '' : 's'}</span>
                    </div>
                    <div className="font-bold text-sm truncate">{d.title || d.headline}</div>
                  </div>
                  <div className="p-3.5 space-y-3">
                    <div className="text-xs text-slate-500 line-clamp-2">{d.headline || d.subheadline || 'Custom flyer design'}</div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => loadSaved(r, false)} className="font-bold text-[#2563eb] hover:underline">
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => loadSaved(r, true)}
                          className="inline-flex items-center space-x-1 font-semibold text-slate-500 hover:text-pryce-navy"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Duplicate</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm('Delete this saved design?')) return;
                          await tenantFetch(`/records/collateral/${r.id}`, { method: 'DELETE' });
                          if (editingId === r.id) setEditingId(null);
                          toast.success('Design deleted.');
                          await reload();
                        }}
                        className="text-rose-600 hover:underline font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
