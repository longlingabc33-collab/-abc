/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';

interface ConfettiProps {
  active: boolean;
  type?: 'burst' | 'rain' | 'both';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  shape: 'circle' | 'rect' | 'triangle';
  opacity: number;
  wobble: number;
  wobbleSpeed: number;
}

const COLORS = [
  '#FF5E7E', '#FFBB00', '#00F5D4', '#7B2CBF', '#00BBF9', 
  '#FF9F1C', '#FF1493', '#32CD32', '#9370DB', '#FFD700'
];

export default function Confetti({ active, type = 'burst' }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const createParticle = (x: number, y: number, isBurst: boolean): Particle => {
      const angle = isBurst 
        ? Math.random() * Math.PI * 2 
        : Math.random() * Math.PI + Math.PI; // upwards-ish for burst, or downwards
      
      const speed = isBurst 
        ? Math.random() * 12 + 6 
        : Math.random() * 2 + 1;

      return {
        x,
        y,
        vx: isBurst ? Math.cos(angle) * speed : (Math.random() * 2 - 1) * 1.5,
        vy: isBurst ? Math.sin(angle) * speed - 3 : speed, // falling velocity
        size: Math.random() * 6 + 6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() * 2 - 1) * 0.1,
        shape: ['circle', 'rect', 'triangle'][Math.floor(Math.random() * 3)] as any,
        opacity: 1,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.05 + 0.02
      };
    };

    // If active and burst, trigger a big initial burst
    if (active && (type === 'burst' || type === 'both')) {
      const startX = canvas.width / 2;
      const startY = canvas.height * 0.6; // spawn from cake area height
      for (let i = 0; i < 180; i++) {
        particlesRef.current.push(createParticle(startX, startY, true));
      }
    }

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const particles = particlesRef.current;

      // If active and rain, continuously spawn a few at the top
      if (active && (type === 'rain' || type === 'both')) {
        if (Math.random() < 0.4) {
          particles.push(createParticle(Math.random() * canvas.width, -10, false));
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Apply physics
        p.vy += 0.15; // gravity
        p.vx *= 0.98; // air resistance
        p.vy *= 0.98;

        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.wobble += p.wobbleSpeed;

        // Drift horizontal with wobble
        p.x += Math.sin(p.wobble) * 0.4;

        // Decay opacity for burst particles or let them fall out of screen
        if (type === 'burst') {
          p.opacity -= 0.008;
        } else if (p.y > canvas.height + 20) {
          p.opacity -= 0.05;
        }

        if (p.opacity <= 0) {
          particles.splice(i, 1);
          continue;
        }

        // Draw particle
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1;

        ctx.beginPath();
        if (p.shape === 'circle') {
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else if (p.shape === 'triangle') {
          ctx.moveTo(0, -p.size / 2);
          ctx.lineTo(p.size / 2, p.size / 2);
          ctx.lineTo(-p.size / 2, p.size / 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      if (active || particles.length > 0) {
        animationFrameRef.current = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [active, type]);

  return (
    <canvas
      id="confetti-canvas"
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
