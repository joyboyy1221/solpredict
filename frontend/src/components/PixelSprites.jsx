// 16x16 Pixel Art SVG Sprites — crisp, hand-drawn on pixel grid

export function PixelLightning({ size = 32, color = '#ffcc00' }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated' }}>
      <rect x="7" y="0" width="3" height="2" fill={color} />
      <rect x="6" y="2" width="3" height="2" fill={color} />
      <rect x="5" y="4" width="3" height="2" fill={color} />
      <rect x="4" y="6" width="8" height="2" fill={color} />
      <rect x="8" y="8" width="3" height="2" fill={color} />
      <rect x="7" y="10" width="3" height="2" fill={color} />
      <rect x="6" y="12" width="3" height="2" fill={color} />
      <rect x="5" y="14" width="3" height="2" fill={color} />
    </svg>
  );
}

export function PixelChain({ size = 32, color = '#14f195' }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated' }}>
      <rect x="3" y="2" width="4" height="2" fill={color} />
      <rect x="2" y="4" width="2" height="4" fill={color} />
      <rect x="6" y="4" width="2" height="2" fill={color} />
      <rect x="3" y="8" width="4" height="2" fill={color} />
      <rect x="9" y="6" width="4" height="2" fill={color} />
      <rect x="8" y="8" width="2" height="2" fill={color} />
      <rect x="12" y="8" width="2" height="4" fill={color} />
      <rect x="9" y="12" width="4" height="2" fill={color} />
    </svg>
  );
}

export function PixelTrophy({ size = 32, color = '#ffcc00' }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated' }}>
      <rect x="2" y="1" width="12" height="2" fill={color} />
      <rect x="1" y="3" width="3" height="4" fill={color} />
      <rect x="12" y="3" width="3" height="4" fill={color} />
      <rect x="3" y="3" width="10" height="6" fill={color} />
      <rect x="4" y="9" width="8" height="1" fill={color} />
      <rect x="6" y="10" width="4" height="2" fill={color} />
      <rect x="4" y="12" width="8" height="2" fill={color} />
      {/* shine */}
      <rect x="5" y="4" width="2" height="3" fill="#fff8" />
    </svg>
  );
}

export function PixelSolCoin({ size = 32, spinning = false }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      style={{ imageRendering: 'pixelated' }}
      className={spinning ? 'pixel-spin' : ''}
    >
      <rect x="4" y="1" width="8" height="1" fill="#14f195" />
      <rect x="2" y="2" width="2" height="1" fill="#14f195" />
      <rect x="12" y="2" width="2" height="1" fill="#14f195" />
      <rect x="1" y="3" width="1" height="2" fill="#14f195" />
      <rect x="14" y="3" width="1" height="2" fill="#14f195" />
      <rect x="1" y="5" width="14" height="6" fill="#14f195" />
      <rect x="1" y="11" width="1" height="2" fill="#0ba360" />
      <rect x="14" y="11" width="1" height="2" fill="#0ba360" />
      <rect x="2" y="13" width="2" height="1" fill="#0ba360" />
      <rect x="12" y="13" width="2" height="1" fill="#0ba360" />
      <rect x="4" y="14" width="8" height="1" fill="#0ba360" />
      {/* S letter */}
      <rect x="6" y="4" width="4" height="1" fill="#0d1021" />
      <rect x="5" y="5" width="2" height="1" fill="#0d1021" />
      <rect x="6" y="6" width="4" height="1" fill="#0d1021" />
      <rect x="9" y="7" width="2" height="1" fill="#0d1021" />
      <rect x="5" y="8" width="5" height="1" fill="#0d1021" />
      {/* shine */}
      <rect x="3" y="4" width="1" height="4" fill="#5dffc080" />
    </svg>
  );
}

export function PixelSpeaker({ size = 24, muted = false, color = '#f4f1ea' }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated' }}>
      <rect x="2" y="5" width="3" height="6" fill={color} />
      <rect x="5" y="4" width="2" height="8" fill={color} />
      <rect x="7" y="3" width="2" height="10" fill={color} />
      {!muted && (
        <>
          <rect x="11" y="5" width="1" height="6" fill={color} opacity="0.6" />
          <rect x="13" y="3" width="1" height="10" fill={color} opacity="0.3" />
        </>
      )}
      {muted && (
        <>
          <rect x="11" y="4" width="1" height="1" fill="#ff4757" />
          <rect x="12" y="5" width="1" height="1" fill="#ff4757" />
          <rect x="13" y="6" width="1" height="1" fill="#ff4757" />
          <rect x="13" y="9" width="1" height="1" fill="#ff4757" />
          <rect x="12" y="10" width="1" height="1" fill="#ff4757" />
          <rect x="11" y="11" width="1" height="1" fill="#ff4757" />
        </>
      )}
    </svg>
  );
}

export function PixelCrest({ size = 36 }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated' }}>
      {/* shield */}
      <rect x="3" y="1" width="10" height="2" fill="#ffcc00" />
      <rect x="2" y="3" width="12" height="6" fill="#ffcc00" />
      <rect x="3" y="9" width="10" height="2" fill="#ffcc00" />
      <rect x="4" y="11" width="8" height="2" fill="#ffcc00" />
      <rect x="6" y="13" width="4" height="2" fill="#ffcc00" />
      {/* inner */}
      <rect x="4" y="3" width="8" height="5" fill="#0d1021" />
      <rect x="5" y="8" width="6" height="2" fill="#0d1021" />
      {/* S in center */}
      <rect x="6" y="4" width="3" height="1" fill="#14f195" />
      <rect x="5" y="5" width="2" height="1" fill="#14f195" />
      <rect x="6" y="6" width="3" height="1" fill="#14f195" />
      <rect x="8" y="7" width="2" height="1" fill="#14f195" />
      <rect x="5" y="8" width="4" height="1" fill="#14f195" />
    </svg>
  );
}

export function PixelSword({ size = 24, color = '#f4f1ea' }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated' }}>
      <rect x="12" y="1" width="2" height="2" fill={color} />
      <rect x="10" y="3" width="2" height="2" fill={color} />
      <rect x="8" y="5" width="2" height="2" fill={color} />
      <rect x="6" y="7" width="2" height="2" fill={color} />
      <rect x="4" y="9" width="2" height="2" fill={color} />
      <rect x="3" y="10" width="2" height="2" fill="#ffcc00" />
      <rect x="5" y="10" width="2" height="2" fill="#ffcc00" />
      <rect x="1" y="12" width="2" height="2" fill="#8b5e34" />
    </svg>
  );
}

