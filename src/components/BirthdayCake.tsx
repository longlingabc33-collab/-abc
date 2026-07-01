/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { Flame, Sparkles, AlertCircle } from 'lucide-react';

interface BirthdayCakeProps {
  candleCount: number;
  litCandles: boolean[];
  onExtinguishCandle: (index: number) => void;
}

// Fixed Cake Video Resources as strictly requested
const FIXED_CAKE_VIDEO = "https://raw.githubusercontent.com/longlingabc33-collab/cake-new/main/cake.mp4";

export default function BirthdayCake({
  candleCount,
  litCandles,
  onExtinguishCandle,
}: BirthdayCakeProps) {
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const activeCandlesCount = litCandles.filter(Boolean).length;
  const allExtinguished = activeCandlesCount === 0;

  // Re-try video playback if video state resets or video error is false
  useEffect(() => {
    if (videoRef.current && !videoError) {
      videoRef.current.play().catch((err) => {
        console.warn("Video autoplay prevented or deferred:", err);
      });
    }
  }, [videoError, candleCount]);

  // Handle clicking the cake to blow out candles
  const handleCakeClick = () => {
    if (allExtinguished) return;
    const firstLitIndex = litCandles.findIndex(lit => lit);
    if (firstLitIndex !== -1) {
      onExtinguishCandle(firstLitIndex);
    }
  };

  return (
    <div 
      className="relative mx-auto w-full max-w-[420px] aspect-[4/5] rounded-[36px] overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.85)] border-[8px] border-[#DFD1BF] bg-[#0A0C16] flex flex-col justify-between p-6 group select-none"
      id="birthday-cake-container"
    >
      {/* Golden classical framing accents */}
      <div className="absolute inset-0 border-2 border-[#C0A080]/40 rounded-[28px] m-1.5 pointer-events-none z-20" />
      <div className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-[#C0A080]/70 rounded-tl-md pointer-events-none z-20" />
      <div className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-[#C0A080]/70 rounded-tr-md pointer-events-none z-20" />
      <div className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-[#C0A080]/70 rounded-bl-md pointer-events-none z-20" />
      <div className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-[#C0A080]/70 rounded-br-md pointer-events-none z-20" />

      {/* Vignette Overlay for cozy warm spotlight atmosphere */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none z-10" />

      {/* Floating Sparkle Particles */}
      {!allExtinguished && (
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden opacity-40">
          <div className="absolute bottom-6 left-[15%] w-1.5 h-1.5 bg-yellow-300 rounded-full blur-[0.5px] animate-float [animation-duration:3.5s]" />
          <div className="absolute bottom-12 left-[50%] w-1 h-1 bg-pink-300 rounded-full blur-[0.5px] animate-float [animation-duration:4.5s]" />
          <div className="absolute bottom-8 right-[25%] w-2 h-2 bg-yellow-200 rounded-full blur-[1px] animate-float [animation-duration:3s]" />
        </div>
      )}

      {/* HEADER: Elegant Interactive Candle Counter Bar */}
      <div className="w-full z-20 text-center select-none pt-1">
        <div className="inline-flex items-center gap-2 bg-black/50 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 shadow-lg">
          <Sparkles className={`h-3.5 w-3.5 text-yellow-300 ${!allExtinguished ? 'animate-spin [animation-duration:8s]' : ''}`} />
          <span className="text-[11px] font-bold text-pink-200 tracking-wider">
            {allExtinguished ? '✨ 所有的心愿已许下 ✨' : `🕯️ 已为你点亮 ${candleCount} 根生日蜡烛`}
          </span>
        </div>

        {/* Interactive Candle Row */}
        <div className="flex items-center justify-center gap-2.5 mt-3 px-1">
          {litCandles.map((isLit, idx) => (
            <button
              key={idx}
              onClick={() => isLit && onExtinguishCandle(idx)}
              className="relative focus:outline-none transition-all active:scale-90 group/candle"
              title={isLit ? "点击熄灭蜡烛" : "已熄灭"}
            >
              {isLit ? (
                <div className="flex flex-col items-center">
                  {/* Candle flame */}
                  <div className="h-4 w-2.5 bg-gradient-to-t from-orange-500 via-yellow-400 to-yellow-100 rounded-full animate-pulse shadow-[0_0_8px_rgba(253,224,71,0.9)]" />
                  {/* Candle wick */}
                  <div className="h-1 w-[2px] bg-amber-200" />
                  {/* Candle stick */}
                  <div className="h-5 w-1.5 bg-gradient-to-b from-pink-300 to-pink-500 rounded-b-sm" />
                </div>
              ) : (
                <div className="flex flex-col items-center opacity-30">
                  {/* Extinguished wick */}
                  <div className="h-2 w-[2px] bg-slate-600 rounded-t-sm" />
                  {/* Candle stick */}
                  <div className="h-5 w-1.5 bg-slate-500 rounded-b-sm" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* MIDDLE: Fixed Premium Cake Media Display */}
      <div 
        onClick={handleCakeClick}
        className="absolute inset-0 w-full h-full cursor-pointer z-0 flex items-center justify-center animate-[fadeIn_0.5s_ease-out]"
        title="点击蛋糕区域也可以吹灭蜡烛哦"
      >
        {!videoError ? (
          <video
            ref={videoRef}
            src={FIXED_CAKE_VIDEO}
            autoPlay
            muted
            loop
            playsInline
            onError={() => {
              console.warn("cake.mp4.mp4 failed to load");
              setVideoError(true);
            }}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-102"
          />
        ) : (
          <div className="absolute inset-0 w-full h-full bg-slate-900/40 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-slate-300 flex flex-col items-center gap-2">
              <AlertCircle className="h-6 w-6 text-pink-400" />
              <span className="text-xs font-medium tracking-wide">蛋糕视频暂时无法加载，请检查视频链接</span>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER: Interactive help text */}
      <div className="w-full z-20 text-center pb-1 pointer-events-none select-none">
        <p className="text-[9px] text-white/40 tracking-widest uppercase font-mono">
          {!allExtinguished ? '🌬️ 对准麦克风吹气、点击蜡烛或直接点击蛋糕吹灭' : '🎂 祝你生日快乐，美梦成真！ 🎂'}
        </p>
      </div>

      <style>{`
        @keyframes float {
          0% { transform: translateY(0) scale(0.9); opacity: 0; }
          10% { opacity: 0.8; }
          90% { opacity: 0.4; }
          100% { transform: translateY(-160px) scale(1.2); opacity: 0; }
        }
        .animate-float {
          animation: float infinite linear;
        }
      `}</style>
    </div>
  );
}
