import React, { useRef, useEffect } from 'react';

interface DigitalRainProps {
  isDarkMode: boolean;
}

const DigitalRain: React.FC<DigitalRainProps> = ({ isDarkMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const font_size = 16;
    let columns: number;
    let drops: number[];

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      columns = canvas.width / font_size;
      drops = Array(Math.floor(columns)).fill(1);
    };

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    const draw = () => {
      ctx.fillStyle = isDarkMode ? 'rgba(2, 6, 23, 0.05)' : 'rgba(248, 250, 252, 0.05)'; // Clear canvas with slight transparency
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = isDarkMode ? '#06b6d4' : '#0ea5e9'; // Cyan for dark, Sky for light
      ctx.font = `${font_size}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
        const text = chars[Math.floor(Math.random() * chars.length)]; // English and numbers
        ctx.fillText(text, i * font_size, drops[i] * font_size);

        if (drops[i] * font_size > canvas.height && Math.random() > 0.99) { // Medium slow speed
          drops[i] = 0;
        }
        drops[i]++;
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [isDarkMode]);

  return <canvas ref={canvasRef} className="absolute inset-0 z-0"></canvas>;
};

export default DigitalRain;
