/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';

const LOCAL_LIT = "/cake.mp4";
const REMOTE_LIT = "https://raw.githubusercontent.com/longlingabc33-collab/cake-new/main/cake.mp4";

const PRIMARY_BLOWOUT = "https://raw.githubusercontent.com/longlingabc33-collab/-2/main/%E5%90%B9%E8%9C%A1%E7%83%9B2.mp4";
const BACKUP_BLOWOUT_LOCAL = "/cake2.mp4";
const BACKUP_BLOWOUT_REMOTE = "https://raw.githubusercontent.com/longlingabc33-collab/cake-new/main/cake2.mp4";

interface CakeStageProps {
  mode?: 'lit' | 'blowout';
  onEnded?: () => void;
}

export default function CakeStage({ mode = 'lit', onEnded }: CakeStageProps) {
  const [litUrl, setLitUrl] = useState(LOCAL_LIT);
  const [blowoutUrl, setBlowoutUrl] = useState(PRIMARY_BLOWOUT);
  const [videoError, setVideoError] = useState(false);
  const [isBlowoutReady, setIsBlowoutReady] = useState(false);
  const litVideoRef = useRef<HTMLVideoElement | null>(null);
  const blowoutVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let safetyTimeout: NodeJS.Timeout;

    if (mode === 'lit') {
      setIsBlowoutReady(false);
      setVideoError(false);
      
      if (litVideoRef.current) {
        litVideoRef.current.play().catch(() => {});
      }
      if (blowoutVideoRef.current) {
        blowoutVideoRef.current.pause();
        blowoutVideoRef.current.currentTime = 0;
      }
    } else if (mode === 'blowout') {
      if (blowoutVideoRef.current) {
        blowoutVideoRef.current.currentTime = 0;
        const playPromise = blowoutVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            console.error("Failed to play blowout video: ", err);
            // Force ready status if blocked by browser autoplay policy so user doesn't get stuck
            setIsBlowoutReady(true);
          });
        }
      }

      // Safety fallback: if after 1.5 seconds the blowout video is still not marked ready,
      // force transition to avoid getting stuck
      safetyTimeout = setTimeout(() => {
        setIsBlowoutReady(true);
      }, 1500);
    }

    return () => {
      if (safetyTimeout) {
        clearTimeout(safetyTimeout);
      }
    };
  }, [mode, litUrl, blowoutUrl]);

  const handleBlowoutPlaying = () => {
    setIsBlowoutReady(true);
    // Gracefully pause lit video only after blowout is rendering to avoid a blank frame gap
    if (litVideoRef.current) {
      litVideoRef.current.pause();
    }
  };

  const handleTimeUpdate = () => {
    if (blowoutVideoRef.current && blowoutVideoRef.current.currentTime > 0.08) {
      handleBlowoutPlaying();
    }
  };

  const handleLitError = () => {
    if (litUrl === LOCAL_LIT) {
      console.warn("Local lit video failed to load, trying remote fallback...");
      setLitUrl(REMOTE_LIT);
    } else {
      console.error("Both local and remote lit video failed to load.");
      setVideoError(true);
    }
  };

  const handleBlowoutError = () => {
    if (blowoutUrl === PRIMARY_BLOWOUT) {
      console.warn("Primary blowout video failed to load, trying local fallback...");
      setBlowoutUrl(BACKUP_BLOWOUT_LOCAL);
    } else if (blowoutUrl === BACKUP_BLOWOUT_LOCAL) {
      console.warn("Local blowout video failed to load, trying remote fallback...");
      setBlowoutUrl(BACKUP_BLOWOUT_REMOTE);
    } else {
      console.error("All blowout video options failed.");
      if (mode === 'blowout' && onEnded) {
        // Direct transition to ending card so user never gets stuck on error
        setTimeout(() => {
          onEnded();
        }, 1200);
      }
    }
  };

  if (videoError) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-3xl bg-white/5 text-center text-sm text-white/70 min-h-[300px]">
        {mode === 'lit' ? '蛋糕视频暂时无法加载' : '正在为您送达愿愿……'}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[300px] overflow-hidden rounded-3xl bg-black">
      {/* 1. Loop Lit Video (Always mounted, z-index 10 initially, fades out when blowout starts) */}
      <video
        ref={litVideoRef}
        src={litUrl}
        autoPlay
        muted
        loop
        playsInline
        onError={handleLitError}
        className={`w-full h-full object-cover absolute inset-0 rounded-3xl transition-opacity duration-300 ${
          (mode === 'lit' || !isBlowoutReady) ? 'opacity-100 z-10' : 'opacity-0 z-0'
        }`}
      />

      {/* 2. Blowout Video (Mounted on top, z-index 20, fades in smoothly only after actual rendering starts) */}
      <video
        ref={blowoutVideoRef}
        src={blowoutUrl}
        muted
        preload="auto"
        playsInline
        onTimeUpdate={handleTimeUpdate}
        onEnded={onEnded}
        onError={handleBlowoutError}
        className={`w-full h-full object-cover absolute inset-0 rounded-3xl transition-opacity duration-300 ${
          (mode === 'blowout' && isBlowoutReady) ? 'opacity-100 z-20' : 'opacity-0 z-0'
        }`}
      />
    </div>
  );
}
