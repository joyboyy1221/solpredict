import { useEffect, useRef } from 'react';

export function ParticleCanvas() {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let w, h;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Track mouse for parallax
    const onMouse = (e) => {
      mouseRef.current = {
        x: e.clientX / w,
        y: e.clientY / h,
      };
    };
    window.addEventListener('mousemove', onMouse);

    // Create particles
    const stars = Array.from({ length: 60 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: Math.random() < 0.3 ? 2 : 1,
      twinkleSpeed: 0.5 + Math.random() * 2,
      twinkleOffset: Math.random() * Math.PI * 2,
      color: Math.random() < 0.2 ? '#14f195' : Math.random() < 0.3 ? '#ffcc00' : '#f4f1ea',
    }));

    const dust = Array.from({ length: 35 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.1 - Math.random() * 0.3,
      size: 1 + Math.random(),
      alpha: 0.2 + Math.random() * 0.4,
      color: Math.random() < 0.5 ? '#14f19540' : '#ffcc0030',
    }));

    let frame;
    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, w, h);

      // Parallax offset from mouse
      const px = (mouseRef.current.x - 0.5) * 10;
      const py = (mouseRef.current.y - 0.5) * 10;

      // Draw stars with twinkle
      stars.forEach((s) => {
        const twinkle = Math.sin(time * s.twinkleSpeed + s.twinkleOffset);
        const alpha = 0.3 + (twinkle + 1) * 0.35;
        const sx = s.x + px * (s.size * 0.5);
        const sy = s.y + py * (s.size * 0.5);

        ctx.fillStyle = s.color;
        ctx.globalAlpha = alpha;

        // Pixel-perfect rendering (snap to integer)
        const rx = Math.round(sx);
        const ry = Math.round(sy);
        ctx.fillRect(rx, ry, s.size, s.size);

        // Glow on bright twinkle
        if (twinkle > 0.7 && s.size > 1) {
          ctx.globalAlpha = alpha * 0.3;
          ctx.fillRect(rx - 1, ry, 1, s.size);
          ctx.fillRect(rx + s.size, ry, 1, s.size);
          ctx.fillRect(rx, ry - 1, s.size, 1);
          ctx.fillRect(rx, ry + s.size, s.size, 1);
        }
      });

      // Draw dust particles
      ctx.globalAlpha = 1;
      dust.forEach((d) => {
        d.x += d.vx;
        d.y += d.vy;

        // Wrap around
        if (d.y < -10) { d.y = h + 10; d.x = Math.random() * w; }
        if (d.x < -10) d.x = w + 10;
        if (d.x > w + 10) d.x = -10;

        ctx.fillStyle = d.color;
        ctx.globalAlpha = d.alpha;
        ctx.fillRect(Math.round(d.x + px * 2), Math.round(d.y + py * 2), d.size, d.size);
      });

      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouse);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
}

