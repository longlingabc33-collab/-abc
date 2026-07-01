/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

export default function GlowingGiftBox() {
  // Let's create a list of random star positions and delays for the starry background decoration
  const stars = [
    { id: 1, top: '10%', left: '15%', size: 14, delay: 0.2, duration: 3.5 },
    { id: 2, top: '15%', left: '75%', size: 18, delay: 1.1, duration: 4.2 },
    { id: 3, top: '35%', left: '85%', size: 12, delay: 0.5, duration: 3.1 },
    { id: 4, top: '75%', left: '12%', size: 16, delay: 1.8, duration: 4.5 },
    { id: 5, top: '80%', left: '80%', size: 15, delay: 2.3, duration: 3.8 },
    { id: 6, top: '5%', left: '48%', size: 13, delay: 0.7, duration: 3.9 },
    { id: 7, top: '50%', left: '5%', size: 11, delay: 1.5, duration: 3.2 },
  ];

  return (
    <div className="relative flex items-center justify-center w-64 h-64 md:w-72 md:h-72 select-none" id="glowing-giftbox-wrapper">
      {/* 1. Magical Background Aura & Glow */}
      <div className="absolute -inset-8 rounded-full bg-gradient-to-r from-red-600/30 via-amber-500/40 to-rose-600/30 blur-3xl animate-pulse [animation-duration:4s]" />
      <div className="absolute w-48 h-48 rounded-full bg-yellow-500/20 blur-2xl" />

      {/* 2. Floating Star Decorations (Pulsing & Drifting) */}
      {stars.map((star) => (
        <motion.div
          key={star.id}
          style={{
            position: 'absolute',
            top: star.top,
            left: star.left,
            color: '#FBBF24', // Yellow 400
          }}
          animate={{
            opacity: [0.3, 1, 0.3],
            scale: [0.8, 1.2, 0.8],
            y: [0, -6, 0],
          }}
          transition={{
            duration: star.duration,
            repeat: Infinity,
            delay: star.delay,
            ease: 'easeInOut',
          }}
        >
          {/* Custom 4-pointed glowing star SVG */}
          <svg
            width={star.size}
            height={star.size}
            viewBox="0 0 24 24"
            fill="currentColor"
            className="drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]"
          >
            <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" />
          </svg>
        </motion.div>
      ))}

      {/* 3. The 3D Glowing Gift Box */}
      <motion.div
        className="relative w-44 h-44 flex flex-col items-center justify-end"
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      >
        {/* Sparkles rising from the box */}
        <div className="absolute -top-6 left-0 right-0 flex justify-center gap-6 pointer-events-none z-30">
          <Sparkles className="h-4 w-4 text-yellow-300 animate-pulse [animation-duration:1.5s]" />
          <Sparkles className="h-5 w-5 text-yellow-200 animate-pulse [animation-duration:2.5s]" />
          <Sparkles className="h-4 w-4 text-yellow-400 animate-pulse [animation-duration:2s]" />
        </div>

        {/* --- LUXURIOUS RED BOWKNOT (Top element) --- */}
        <div className="absolute -top-8 z-30 flex justify-center w-full">
          <svg
            width="120"
            height="56"
            viewBox="0 0 120 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
          >
            {/* Left Bow Loop */}
            <path
              d="M60 28C40 10 15 2 8 16C1 30 15 44 60 32"
              fill="url(#red-bow-gradient-light)"
              stroke="#991B1B"
              strokeWidth="1.5"
            />
            <path
              d="M58 29C44 19 24 12 16 22C10 29 20 37 54 31"
              fill="url(#red-bow-gradient-dark)"
              opacity="0.85"
            />

            {/* Right Bow Loop */}
            <path
              d="M60 28C80 10 105 2 112 16C119 30 105 44 60 32"
              fill="url(#red-bow-gradient-light)"
              stroke="#991B1B"
              strokeWidth="1.5"
            />
            <path
              d="M62 29C76 19 96 12 104 22C110 29 100 37 66 31"
              fill="url(#red-bow-gradient-dark)"
              opacity="0.85"
            />

            {/* Left Ribbon Tail */}
            <path
              d="M50 32C32 44 20 54 10 52C22 46 32 38 48 31Z"
              fill="url(#red-ribbon-gradient)"
              stroke="#7F1D1D"
              strokeWidth="1"
            />

            {/* Right Ribbon Tail */}
            <path
              d="M70 32C88 44 100 54 110 52C98 46 88 38 72 31Z"
              fill="url(#red-ribbon-gradient)"
              stroke="#7F1D1D"
              strokeWidth="1"
            />

            {/* Center Knot */}
            <rect
              x="50"
              y="22"
              width="20"
              height="16"
              rx="6"
              fill="url(#red-knot-gradient)"
              stroke="#7F1D1D"
              strokeWidth="1.5"
            />

            {/* Gradients definitions for Realistic Rich Silk effect */}
            <defs>
              <linearGradient id="red-bow-gradient-light" x1="0" y1="0" x2="120" y2="56">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="50%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#991B1B" />
              </linearGradient>
              <linearGradient id="red-bow-gradient-dark" x1="0" y1="0" x2="120" y2="56">
                <stop offset="0%" stopColor="#991B1B" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
              <linearGradient id="red-ribbon-gradient" x1="0" y1="0" x2="0" y2="56">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
              <linearGradient id="red-knot-gradient" x1="50" y1="22" x2="70" y2="38">
                <stop offset="0%" stopColor="#F87171" />
                <stop offset="40%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* --- GLASSY GLOWING BOX CHAMBER (The transparent glass container filled with stars) --- */}
        <div className="relative w-36 h-36 rounded-3xl bg-gradient-to-tr from-amber-600/80 via-yellow-500/70 to-amber-500/80 border border-yellow-400/50 shadow-[0_15px_45px_rgba(245,158,11,0.5),_inset_0_4px_24px_rgba(255,255,255,0.4)] overflow-hidden flex items-center justify-center backdrop-blur-[1px]">
          {/* Sparkles swirling inside */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.3)_0%,transparent_70%)] animate-pulse" />
          
          <div className="absolute h-2 w-2 rounded-full bg-white blur-[1px] top-6 left-8 animate-ping [animation-duration:2.8s]" />
          <div className="absolute h-1.5 w-1.5 rounded-full bg-yellow-200 top-20 left-24 animate-pulse [animation-duration:1.9s]" />
          <div className="absolute h-2 w-2 rounded-full bg-yellow-300 top-24 left-10 animate-pulse [animation-duration:2.4s]" />
          <div className="absolute h-1 w-1 rounded-full bg-white top-10 right-8 animate-ping [animation-duration:3.2s]" />

          {/* Internal diagonal gleams for premium glass look */}
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 via-transparent to-transparent pointer-events-none" />

          {/* --- VERTICAL RED RIBBON CROSS --- */}
          <div className="absolute top-0 bottom-0 left-1/2 w-7 -translate-x-1/2 bg-gradient-to-r from-red-700 via-red-600 to-red-800 border-l border-r border-red-900/30 z-10 shadow-inner flex flex-col justify-between py-2">
            <div className="h-full w-full bg-gradient-to-b from-white/10 via-transparent to-black/10" />
          </div>

          {/* --- HORIZONTAL RED RIBBON CROSS --- */}
          <div className="absolute left-0 right-0 top-1/2 h-7 -translate-y-1/2 bg-gradient-to-b from-red-700 via-red-600 to-red-800 border-t border-b border-red-900/30 z-10 shadow-inner">
            <div className="h-full w-full bg-gradient-to-r from-white/10 via-transparent to-black/10" />
          </div>
        </div>

        {/* Base shadow reflection */}
        <div className="absolute -bottom-2 w-28 h-4 rounded-full bg-black/50 blur-md -z-10" />
      </motion.div>
    </div>
  );
}
