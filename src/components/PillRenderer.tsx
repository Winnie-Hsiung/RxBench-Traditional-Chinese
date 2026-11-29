import React, { useEffect, useState } from 'react';
import { Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import type { DrugItem, PillAppearance, ScoreLine } from '../types';
import { getDrugPhotoUrl } from '../data/drugs';

export type PillViewMode = 'both' | 'front' | 'back';

interface PillRendererProps {
  drug: DrugItem;
  viewMode?: PillViewMode;
  zoomed?: boolean;
  zoomScale?: number;
  tall?: boolean;
  compact?: boolean;
  hideNameInAlt?: boolean;
  hintLabel?: string;
  externalFocalPoint?: { x: number; y: number };
  onFocalPointChange?: (pt: { x: number; y: number }) => void;
  onClick?: () => void;
}

function adjustColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 155;
}

interface SingleSideSvgProps {
  appearance: PillAppearance;
  side: 'front' | 'back';
  uid: string;
}

const SingleSideSpecimen: React.FC<SingleSideSvgProps> = ({ appearance, side, uid }) => {
  const imprint = side === 'front' ? appearance.frontImprint : appearance.backImprint;
  const score: ScoreLine = side === 'front' ? appearance.frontScore : appearance.backScore;
  const baseColor = appearance.colorPrimary;
  const lightBase = isLightColor(baseColor);
  const highlightColor = adjustColor(baseColor, 28);
  const shadowColor = adjustColor(baseColor, -34);
  const edgeColor = adjustColor(baseColor, -52);
  const imprintColor = lightBase ? 'rgba(42, 49, 47, 0.72)' : 'rgba(255, 255, 255, 0.85)';
  const imprintShadow = lightBase ? 'rgba(255, 255, 255, 0.75)' : 'rgba(0, 0, 0, 0.35)';
  const scoreStroke = lightBase ? 'rgba(40, 48, 46, 0.38)' : 'rgba(0, 0, 0, 0.35)';
  const scoreHighlight = lightBase ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.35)';

  const gradId = `grad-${uid}-${side}`;
  const shineId = `shine-${uid}-${side}`;
  const shadowFilterId = `shadow-${uid}-${side}`;
  const capGradId = `cap-${uid}-${side}`;
  const bodyGradId = `body-${uid}-${side}`;

  if (appearance.shape === 'capsule') {
    const capColor = appearance.colorPrimary;
    const bodyColor = appearance.colorSecondary || appearance.colorPrimary;
    const isTransparent = Boolean(appearance.isTransparentBody);
    const capLight = isLightColor(capColor);
    const bodyLight = isLightColor(bodyColor);

    return (
      <svg viewBox="0 0 260 120" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <filter id={shadowFilterId} x="-15%" y="-25%" width="130%" height="165%">
            <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#18201E" floodOpacity="0.45" />
          </filter>
          <linearGradient id={capGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={adjustColor(capColor, 32)} />
            <stop offset="30%" stopColor={capColor} />
            <stop offset="82%" stopColor={adjustColor(capColor, -28)} />
            <stop offset="100%" stopColor={adjustColor(capColor, -48)} />
          </linearGradient>
          <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={adjustColor(bodyColor, 26)} />
            <stop offset="35%" stopColor={bodyColor} />
            <stop offset="82%" stopColor={adjustColor(bodyColor, -24)} />
            <stop offset="100%" stopColor={adjustColor(bodyColor, -42)} />
          </linearGradient>
          <clipPath id={`clip-body-${uid}-${side}`}>
            <rect x="126" y="25" width="106" height="70" rx="35" />
          </clipPath>
        </defs>

        <g filter={`url(#${shadowFilterId})`}>
          {/* Right half: capsule body */}
          {isTransparent ? (
            <g>
              <rect
                x="118"
                y="25"
                width="114"
                height="70"
                rx="35"
                fill="rgba(235, 240, 239, 0.34)"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1.2"
              />
              {/* Enteric white microbeads (e.g. Bokey 伯基) */}
              <g clipPath={`url(#clip-body-${uid}-${side})`}>
                {[
                  [142, 42], [154, 46], [166, 40], [178, 45], [190, 41], [203, 46], [214, 52],
                  [138, 56], [150, 60], [163, 55], [175, 59], [188, 55], [200, 60], [212, 65],
                  [145, 71], [158, 75], [170, 70], [182, 74], [195, 72], [206, 76], [217, 60],
                  [151, 84], [165, 83], [179, 85], [192, 82], [204, 83],
                ].map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r={5.1}
                    fill={appearance.beadsColor || '#FAF8F2'}
                    stroke="rgba(160,155,140,0.45)"
                    strokeWidth="0.7"
                  />
                ))}
              </g>
            </g>
          ) : (
            <rect
              x="118"
              y="25"
              width="114"
              height="70"
              rx="35"
              fill={`url(#${bodyGradId})`}
              stroke="rgba(0,0,0,0.14)"
              strokeWidth="1"
            />
          )}

          {/* Left half: slightly taller capsule cap */}
          <path
            d="M 65 22 L 136 22 L 136 98 L 65 98 A 38 38 0 0 1 65 22 Z"
            fill={`url(#${capGradId})`}
            stroke="rgba(0,0,0,0.16)"
            strokeWidth="1"
          />
          {/* Cap-body seam shadow */}
          <line x1="136" y1="23" x2="136" y2="97" stroke="rgba(0,0,0,0.28)" strokeWidth="2.2" />
          <line x1="138" y1="25" x2="138" y2="95" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />

          {/* Optional decorative bands (e.g. Celebrex gold bands) */}
          {appearance.bandColor && (
            <>
              <rect x="115" y="22.5" width="7" height="75" fill={appearance.bandColor} opacity="0.92" />
              <rect x="148" y="25.5" width="7" height="69" fill={appearance.bandColor} opacity="0.92" />
            </>
          )}

          {/* Glossy gelatin highlight */}
          <rect
            x="45"
            y="30"
            width="170"
            height="13"
            rx="6.5"
            fill="white"
            opacity={appearance.finish === 'glossy' ? 0.34 : 0.2}
          />
        </g>

        {/* Imprint text across cap & body */}
        {side === 'front' ? (
          <>
            {appearance.frontImprint && (
              <text
                x="84"
                y="65"
                textAnchor="middle"
                fill={capLight ? 'rgba(26,34,32,0.85)' : 'rgba(255,255,255,0.92)'}
                fontSize={appearance.frontImprint.length > 6 ? '11.5' : '14'}
                fontWeight="700"
                fontFamily="var(--font-mono)"
                letterSpacing="0.06em"
              >
                {appearance.frontImprint}
              </text>
            )}
            {appearance.backImprint && (
              <text
                x="184"
                y="65"
                textAnchor="middle"
                fill={isTransparent || bodyLight ? 'rgba(26,34,32,0.85)' : 'rgba(255,255,255,0.92)'}
                fontSize={appearance.backImprint.length > 6 ? '11' : '13.5'}
                fontWeight="700"
                fontFamily="var(--font-mono)"
                letterSpacing="0.05em"
              >
                {appearance.backImprint}
              </text>
            )}
          </>
        ) : (
          <text
            x="130"
            y="65"
            textAnchor="middle"
            fill={capLight ? 'rgba(26,34,32,0.52)' : 'rgba(255,255,255,0.68)'}
            fontSize="11.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            letterSpacing="0.08em"
          >
            {appearance.backImprint || appearance.frontImprint}
          </text>
        )}
      </svg>
    );
  }

  // Non-capsule tablets: round, oval, oblong, octagon, heart, square, diamond
  let shapeElement: React.ReactNode = null;
  let scoreLines: React.ReactNode = null;
  let textY = 98;
  let textFontSize = imprint.length >= 8 ? 14 : imprint.length >= 5 ? 17 : 21;

  if (appearance.shape === 'round') {
    shapeElement = (
      <>
        <circle cx="100" cy="92" r="66" fill={`url(#${gradId})`} stroke={edgeColor} strokeWidth="2" />
        <circle cx="100" cy="92" r="59" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="1.5" />
      </>
    );
    if (score === 'single') {
      scoreLines = (
        <>
          <line x1="36" y1="92" x2="164" y2="92" stroke={scoreStroke} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="36" y1="94.2" x2="164" y2="94.2" stroke={scoreHighlight} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
      textY = 76;
    } else if (score === 'cross') {
      scoreLines = (
        <>
          <line x1="36" y1="92" x2="164" y2="92" stroke={scoreStroke} strokeWidth="2.6" />
          <line x1="100" y1="28" x2="100" y2="156" stroke={scoreStroke} strokeWidth="2.6" />
        </>
      );
      textY = 75;
    }
  } else if (appearance.shape === 'oval') {
    shapeElement = (
      <>
        <ellipse cx="100" cy="92" rx="82" ry="52" fill={`url(#${gradId})`} stroke={edgeColor} strokeWidth="2" />
        <ellipse cx="100" cy="92" rx="74" ry="44" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.4" />
      </>
    );
    if (score === 'single') {
      scoreLines = (
        <>
          <line x1="100" y1="42" x2="100" y2="142" stroke={scoreStroke} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="102.2" y1="42" x2="102.2" y2="142" stroke={scoreHighlight} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    }
  } else if (appearance.shape === 'oblong') {
    shapeElement = (
      <>
        <rect x="14" y="52" width="172" height="80" rx="40" fill={`url(#${gradId})`} stroke={edgeColor} strokeWidth="2" />
        <rect x="21" y="59" width="158" height="66" rx="33" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="1.3" />
      </>
    );
    if (score === 'single') {
      scoreLines = (
        <>
          <line x1="100" y1="54" x2="100" y2="130" stroke={scoreStroke} strokeWidth="2.8" />
          <line x1="102.2" y1="54" x2="102.2" y2="130" stroke={scoreHighlight} strokeWidth="1.1" />
        </>
      );
    }
  } else if (appearance.shape === 'octagon') {
    const pts = '66,28 134,28 166,60 166,124 134,156 66,156 34,124 34,60';
    shapeElement = (
      <>
        <polygon points={pts} fill={`url(#${gradId})`} stroke={edgeColor} strokeWidth="2.2" strokeLinejoin="round" />
        <polygon
          points="70,35 130,35 159,64 159,120 130,149 70,149 41,120 41,64"
          fill="none"
          stroke="rgba(255,255,255,0.34)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </>
    );
    if (score === 'single') {
      scoreLines = (
        <>
          <line x1="38" y1="92" x2="162" y2="92" stroke={scoreStroke} strokeWidth="2.6" />
          <line x1="38" y1="94.2" x2="162" y2="94.2" stroke={scoreHighlight} strokeWidth="1" />
        </>
      );
      textY = 76;
    }
  } else if (appearance.shape === 'heart') {
    const heartPath =
      'M 100 154 C 95 150, 32 114, 32 69 C 32 42, 54 27, 76 27 C 88 27, 96 34, 100 42 C 104 34, 112 27, 124 27 C 146 27, 168 42, 168 69 C 168 114, 105 150, 100 154 Z';
    shapeElement = (
      <path d={heartPath} fill={`url(#${gradId})`} stroke={edgeColor} strokeWidth="2.2" strokeLinejoin="round" />
    );
    if (score === 'single') {
      scoreLines = (
        <>
          <line x1="100" y1="43" x2="100" y2="150" stroke={scoreStroke} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="102" y1="43" x2="102" y2="150" stroke={scoreHighlight} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    }
  } else if (appearance.shape === 'square') {
    shapeElement = (
      <>
        <rect x="34" y="26" width="132" height="132" rx="22" fill={`url(#${gradId})`} stroke={edgeColor} strokeWidth="2.2" />
        <rect x="42" y="34" width="116" height="116" rx="16" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.4" />
      </>
    );
    if (score === 'cross') {
      scoreLines = (
        <>
          <line x1="38" y1="92" x2="162" y2="92" stroke={scoreStroke} strokeWidth="2.8" />
          <line x1="38" y1="94.2" x2="162" y2="94.2" stroke={scoreHighlight} strokeWidth="1" />
          <line x1="100" y1="30" x2="100" y2="154" stroke={scoreStroke} strokeWidth="2.8" />
          <line x1="102.2" y1="30" x2="102.2" y2="154" stroke={scoreHighlight} strokeWidth="1" />
        </>
      );
      textY = 72;
    } else if (score === 'single') {
      scoreLines = <line x1="38" y1="92" x2="162" y2="92" stroke={scoreStroke} strokeWidth="2.8" />;
      textY = 75;
    }
  } else if (appearance.shape === 'diamond') {
    const dPath = 'M 100 22 Q 108 22 114 29 L 172 84 Q 178 92 172 100 L 114 155 Q 100 164 86 155 L 28 100 Q 22 92 28 84 L 86 29 Q 92 22 100 22 Z';
    shapeElement = <path d={dPath} fill={`url(#${gradId})`} stroke={edgeColor} strokeWidth="2.2" />;
  }

  return (
    <svg viewBox="0 0 200 184" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <filter id={shadowFilterId} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="6.5" floodColor="#18201E" floodOpacity="0.42" />
        </filter>
        <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={highlightColor} />
          <stop offset="58%" stopColor={baseColor} />
          <stop offset="100%" stopColor={shadowColor} />
        </radialGradient>
        <linearGradient id={shineId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity={appearance.finish === 'glossy' ? 0.5 : 0.25} />
          <stop offset="50%" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g filter={`url(#${shadowFilterId})`}>{shapeElement}</g>

      {scoreLines}

      {/* Debossed imprint text */}
      {imprint && (
        <g>
          <text
            x="100"
            y={textY + 1.2}
            textAnchor="middle"
            fill={imprintShadow}
            fontSize={textFontSize}
            fontWeight="700"
            fontFamily="var(--font-mono)"
            letterSpacing="0.06em"
          >
            {imprint}
          </text>
          <text
            x="100"
            y={textY}
            textAnchor="middle"
            fill={imprintColor}
            fontSize={textFontSize}
            fontWeight="700"
            fontFamily="var(--font-mono)"
            letterSpacing="0.06em"
          >
            {imprint}
          </text>
        </g>
      )}
    </svg>
  );
};

export const PillRenderer: React.FC<PillRendererProps> = ({
  drug,
  viewMode = 'both',
  zoomed = false,
  zoomScale = 2.15,
  tall = false,
  compact = false,
  hideNameInAlt = false,
  hintLabel,
  externalFocalPoint,
  onFocalPointChange,
  onClick,
}) => {
  const photoUrl = getDrugPhotoUrl(drug);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [internalFocalPoint, setInternalFocalPoint] = useState({ x: 50, y: 50 });

  const focalPoint = externalFocalPoint ?? internalFocalPoint;
  const useRealPhoto = Boolean(photoUrl) && failedUrl !== photoUrl;
  const photoReady = loadedUrl === photoUrl;

  useEffect(() => {
    setInternalFocalPoint({ x: 50, y: 50 });
  }, [drug.id, zoomed, viewMode]);

  const updateFocal = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
    if (onFocalPointChange) {
      onFocalPointChange({ x, y });
    } else {
      setInternalFocalPoint({ x, y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoomed && !compact) {
      updateFocal(e.clientX, e.clientY, e.currentTarget);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!zoomed || compact || e.touches.length === 0) return;
    const t = e.touches[0];
    updateFocal(t.clientX, t.clientY, e.currentTarget);
  };

  let transform = 'scale(1)';
  let transformOrigin = '50% 50%';
  if (!compact) {
    if (zoomed) {
      transform = `scale(${zoomScale})`;
      transformOrigin = `${focalPoint.x}% ${focalPoint.y}%`;
    } else if (viewMode === 'front') {
      transform = useRealPhoto ? 'scale(1.62) translateY(20%)' : 'scale(1.42) translateX(22%)';
    } else if (viewMode === 'back') {
      transform = useRealPhoto ? 'scale(1.62) translateY(-20%)' : 'scale(1.42) translateX(-22%)';
    }
  }

  const altText = hideNameInAlt
    ? `臨床藥品微距檢體影像（${drug.dosageForm}）`
    : `${drug.chineseName} ${drug.genericName} ${drug.strength} 藥品外觀`;

  const sizeClass = compact
    ? 'aspect-[4/3] rounded-md'
    : tall
    ? 'aspect-[4/3] max-h-[320px] sm:max-h-[440px] rounded-lg border border-[#102624]/15 shadow-inner'
    : 'aspect-[4/3] max-h-[245px] sm:max-h-[340px] rounded-lg border border-[#102624]/15 shadow-inner';

  return (
    <div
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      className={`relative w-full overflow-hidden select-none bg-[#6F7372] flex items-center justify-center ${sizeClass} ${
        zoomed && !compact ? 'touch-none' : ''
      } ${onClick ? (zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in') : ''}`}
    >
      {/* Subtle calibrated millimeter reference grid on studio specimen stage */}
      {!useRealPhoto && (
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
            backgroundSize: compact ? '16px 16px' : '24px 24px',
          }}
        />
      )}

      {useRealPhoto && photoUrl ? (
        <>
          {!photoReady && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#6E7271] text-white/80 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              {!compact && <span className="text-xs tracking-wide">載入 NIH 實拍微距影像…</span>}
            </div>
          )}
          <img
            src={photoUrl}
            alt={altText}
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={() => setLoadedUrl(photoUrl)}
            onError={() => setFailedUrl(photoUrl)}
            style={{
              transform,
              transformOrigin,
              transition: zoomed ? 'transform 100ms ease-out' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className={`w-full h-full object-contain ${photoReady ? 'opacity-100' : 'opacity-0'}`}
          />
        </>
      ) : (
        <div
          style={{
            transform,
            transformOrigin,
            transition: zoomed ? 'transform 100ms ease-out' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="w-full h-full flex items-center justify-center px-4 sm:px-8 py-4"
          role="img"
          aria-label={altText}
        >
          {compact ? (
            <div className="w-[74%] h-[74%] flex items-center justify-center">
              <SingleSideSpecimen appearance={drug.appearance} side="front" uid={`${drug.id}-compact`} />
            </div>
          ) : (
            <div className="w-full h-full grid grid-cols-2 gap-3 sm:gap-6 items-center">
              <div className="flex flex-col items-center justify-center h-full">
                <div className="w-full max-w-[186px] aspect-[10/9] flex items-center justify-center">
                  <SingleSideSpecimen appearance={drug.appearance} side="front" uid={`${drug.id}-${tall ? 'hi' : 'std'}`} />
                </div>
                <span className="mt-1 text-[11px] font-mono tracking-wider text-white/75">
                  正面
                </span>
              </div>
              <div className="flex flex-col items-center justify-center h-full">
                <div className="w-full max-w-[186px] aspect-[10/9] flex items-center justify-center">
                  <SingleSideSpecimen appearance={drug.appearance} side="back" uid={`${drug.id}-${tall ? 'hi' : 'std'}`} />
                </div>
                <span className="mt-1 text-[11px] font-mono tracking-wider text-white/75">
                  背面
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtle calibration ruler line at bottom (non-compact only) */}
      {!compact && (
        <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-between text-[11px] text-white/80 font-mono">
          <span className="bg-black/35 px-2 py-0.5 rounded backdrop-blur-[2px]">
            {drug.origin === 'taiwan' ? '台灣健保外觀檢體' : 'NIH C3PI 實拍微距'}
          </span>
          {onClick && (
            <span className="inline-flex items-center gap-1 bg-black/35 px-2 py-0.5 rounded backdrop-blur-[2px]">
              {hintLabel ? (
                <>
                  {zoomed ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
                  <span>{hintLabel}</span>
                </>
              ) : zoomed ? (
                <>
                  <ZoomOut className="w-3 h-3" />
                  <span>移動檢視 {zoomScale}× · 點擊還原</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3 h-3" />
                  <span>點擊高解析放大檢視</span>
                </>
              )}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
