/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  Gift, 
  Music, 
  Sparkles, 
  Send, 
  Copy, 
  Volume2, 
  VolumeX, 
  Mic, 
  MicOff, 
  RefreshCw, 
  Wand2, 
  Palette, 
  ArrowRight, 
  Check, 
  Heart, 
  User, 
  Sparkle,
  Share2,
  Flame,
  MousePointerClick,
  ChevronRight,
  Sparkles as SparklesIcon,
  Info
} from 'lucide-react';
import { CakeStyle, MusicStyle, BlessingConfig } from './types';
import { birthdayPlayer } from './utils/audio';
import CakeStage from './components/CakeStage';
import Confetti from './components/Confetti';
import GlowingGiftBox from './components/GlowingGiftBox';

// Base64 helper for Chinese/Unicode characters
const encodeMessage = (msg: string) => {
  try {
    return btoa(encodeURIComponent(msg));
  } catch (e) {
    return encodeURIComponent(msg);
  }
};

const decodeMessage = (encoded: string) => {
  try {
    return decodeURIComponent(atob(encoded));
  } catch (e) {
    try {
      return decodeURIComponent(encoded);
    } catch (err) {
      return encoded;
    }
  }
};

export default function App() {
  // --- STATE SYSTEM ---
  const [recipientConfig, setRecipientConfig] = useState<BlessingConfig | null>(null);
  const [isRecipientMode, setIsRecipientMode] = useState(false);

  // Recipient Screen Sub-stages: 'intro' | 'wish' | 'blowing' | 'finished'
  const [stage, setStage] = useState<'intro' | 'wish' | 'blowing' | 'finished'>('intro');
  const stageRef = useRef(stage);
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);
  const [blownCount, setBlownCount] = useState(0);
  const [blowAttempts, setBlowAttempts] = useState(0);
  const [isManualBlowing, setIsManualBlowing] = useState(false);
  const [celebrationActive, setCelebrationActive] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [typingIndex, setTypingIndex] = useState(0);

  // Microphone and Blow detection
  const [micEnabled, setMicEnabled] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [blowingLevel, setBlowingLevel] = useState(0); // 0 to 100 for visualizer

  const isBlowingActive = blowingLevel > 15 || isManualBlowing;
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const lastExtinguishTimeRef = useRef<number>(0);
  const wishStageStartTimeRef = useRef<number>(0);

  // Creator Page State
  const [creatorTo, setCreatorTo] = useState('');
  const [creatorFrom, setCreatorFrom] = useState('');
  const [creatorCandles, setCreatorCandles] = useState(3);
  const [creatorCake, setCreatorCake] = useState<CakeStyle>(CakeStyle.VINTAGE_COQUETTE);
  const [creatorMusic, setCreatorMusic] = useState<MusicStyle>(MusicStyle.MUSIC_BOX);
  const [creatorMessage, setCreatorMessage] = useState('');
  const [creatorMediaUrl, setCreatorMediaUrl] = useState('');
  const [creatorMediaType, setCreatorMediaType] = useState<'image' | 'video'>('image');

  // AI Generator Form State
  const [aiRelationship, setAiRelationship] = useState('朋友');
  const [aiTone, setAiTone] = useState('温馨治愈');
  const [aiHobbies, setAiHobbies] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Sharing Link Result Modal
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [showContactModal, setShowContactModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1); // Customizer steps

  // --- PARSE URL ON MOUNT ---
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const to = params.get('to');
    const msg = params.get('msg');
    const cake = params.get('cake') as CakeStyle;
    const music = params.get('music') as MusicStyle;
    const candles = parseInt(params.get('candles') || '3', 10);
    const from = params.get('from') || undefined;
    const mediaUrl = params.get('mediaUrl') || undefined;
    const mediaType = (params.get('mediaType') as 'image' | 'video') || undefined;

    if (to || msg) {
      // Decode the URL config
      const messageText = msg 
        ? decodeMessage(msg) 
        : `祝你生日快乐！愿你未来的每一天都像蛋糕一样甜美，所有的梦想都在吹灭蜡烛的那一刻悄悄实现。天天开心，岁岁平安！`;

      const config: BlessingConfig = {
        toName: to || '你',
        fromName: from,
        message: messageText,
        cakeStyle: cake || CakeStyle.VINTAGE_COQUETTE,
        musicStyle: music || MusicStyle.MUSIC_BOX,
        candleCount: isNaN(candles) ? 3 : Math.max(1, Math.min(10, candles)),
        customMediaUrl: mediaUrl || undefined,
        customMediaType: mediaType || undefined,
      };

      setRecipientConfig(config);
      setIsRecipientMode(true);
      setBlownCount(0);
    }
  }, []);

  // --- AUDIO ACTIONS ---
  const toggleMusic = () => {
    if (!recipientConfig) return;
    if (isMusicPlaying) {
      birthdayPlayer.stop();
      setIsMusicPlaying(false);
    } else {
      birthdayPlayer.start(recipientConfig.musicStyle);
      setIsMusicPlaying(true);
    }
  };

  // --- GIFT UNWRAPPING ---
  const handleUnwrapGift = () => {
    if (!recipientConfig) return;
    setStage('wish');
    wishStageStartTimeRef.current = Date.now();
    
    // Start music on user click to fulfill browser gesture requirement
    if (recipientConfig.musicStyle !== MusicStyle.SILENT) {
      birthdayPlayer.start(recipientConfig.musicStyle);
      setIsMusicPlaying(true);
    }

    // Start listening to mic
    startMicMonitoring();
  };

  // --- MICROPHONE BLOW MONITOR ---
  const startMicMonitoring = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      setMicEnabled(true);
      setMicError(null);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkBlow = () => {
        if (!analyserRef.current || !streamRef.current) return;

        // Only process blowing audio during the 'wish' stage
        if (stageRef.current !== 'wish') {
          setBlowingLevel(0);
          requestAnimationFrame(checkBlow);
          return;
        }

        analyser.getByteFrequencyData(dataArray);

        // Blowing produces strong low frequency turbulence rumble
        let lowFreqSum = 0;
        const checkRange = Math.min(12, bufferLength); // low frequencies up to ~500Hz
        for (let i = 0; i < checkRange; i++) {
          lowFreqSum += dataArray[i];
        }
        const avgLow = lowFreqSum / checkRange;

        // Map intensity to 0-100%
        const intensity = Math.min(100, Math.round((avgLow / 140) * 100));
        setBlowingLevel(intensity);

        // Robust threshold for real blow detection to prevent feedback from speaker/music
        // Only trigger if at least 1500ms has passed since starting the wish stage
        const elapsed = Date.now() - wishStageStartTimeRef.current;
        if (elapsed > 1500) {
          // Direct blowing on a microphone diaphragm creates massive wind-pressure overload at the lowest frequency bins (sub-bass)
          let lowOverloadCount = 0;
          const overloadThreshold = 145;
          for (let i = 0; i < 4; i++) {
            if (dataArray[i] > overloadThreshold) {
              lowOverloadCount++;
            }
          }

          // Trigger if the low frequencies are high and saturated (indicates physical blowing)
          if (avgLow > 75 && lowOverloadCount >= 1) {
            triggerBlowTick();
          }
        }

        requestAnimationFrame(checkBlow);
      };

      checkBlow();
    } catch (err: any) {
      console.warn("Microphone access unavailable or denied:", err);
      setMicEnabled(false);
      // Give a polite warning but no jarring dialog block
      setMicError(err.name === 'NotAllowedError' ? '麦克风权限已禁用' : '未检测到可用麦克风');
    }
  };

  const stopMicMonitoring = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setMicEnabled(false);
    setBlowingLevel(0);
  };

  // Blow a tick (used by mic blow detection)
  const triggerBlowTick = () => {
    const now = Date.now();
    // Prevent double-triggering from a single continuous blow
    if (now - lastExtinguishTimeRef.current < 1200) {
      return;
    }
    lastExtinguishTimeRef.current = now;

    // Immediately trigger extinguishment on first blow
    birthdayPlayer.playCandleExtinguish();
    setBlowAttempts(1);
    setStage("blowing");
  };

  // Back-up click blow simulator
  const handleManualBlow = () => {
    if (stage !== 'wish') return;
    
    birthdayPlayer.playCandleExtinguish();
    setBlowAttempts(1);
    setStage("blowing");
  };

  const handleBlowOnce = () => {
    handleManualBlow();
  };

  const handleBlowAll = () => {
    handleManualBlow();
  };

  // --- CELEBRATION EFFECT ---
  useEffect(() => {
    if (stage === 'finished' && recipientConfig) {
      setCelebrationActive(true);
      stopMicMonitoring(); // Stop recording indicator instantly
      birthdayPlayer.playCheer();
      // Start text typing animation
      setTypingIndex(0);
    }
  }, [stage, recipientConfig]);

  // Typing effect for the custom scroll card
  useEffect(() => {
    if (stage === 'finished' && recipientConfig) {
      const interval = setInterval(() => {
        setTypingIndex((prev) => {
          if (prev >= recipientConfig.message.length) {
            clearInterval(interval);
            return prev;
          }
          return prev + 1;
        });
      }, 55);
      return () => clearInterval(interval);
    }
  }, [stage, recipientConfig]);

  // --- RE-LIGHT CANDLES ---
  const handleReplay = () => {
    if (!recipientConfig) return;
    setBlownCount(0);
    setStage('wish');
    setCelebrationActive(false);
    startMicMonitoring();
  };

  // --- PREVIEW AUDIO IN CREATOR ---
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const handlePreviewMusic = (style: MusicStyle) => {
    if (isPlayingPreview) {
      birthdayPlayer.stop();
      setIsPlayingPreview(false);
    } else {
      birthdayPlayer.start(style);
      setIsPlayingPreview(true);
      // Automatically stop after 6 seconds to not annoy creators
      setTimeout(() => {
        birthdayPlayer.stop();
        setIsPlayingPreview(false);
      }, 6000);
    }
  };

  // Stop music when creator switches styles (only if not on step 2)
  useEffect(() => {
    if (currentStep !== 2) {
      birthdayPlayer.stop();
      setIsPlayingPreview(false);
    }
  }, [creatorMusic]);

  // Auto-play "八音盒" music when creator enters step 2, stop when they leave
  useEffect(() => {
    if (currentStep === 2) {
      setCreatorMusic(MusicStyle.MUSIC_BOX);
      birthdayPlayer.start(MusicStyle.MUSIC_BOX);
      setIsPlayingPreview(true);
    } else {
      birthdayPlayer.stop();
      setIsPlayingPreview(false);
    }
  }, [currentStep]);

  // --- AI BLESSING GENERATION ---
  const generateAIBlessing = async () => {
    if (!creatorTo) {
      setAiError('请先输入寿星姓名，AI才能为您量身定制哦～');
      return;
    }

    setIsGeneratingAI(true);
    setAiError(null);

    try {
      const response = await fetch('/api/generate-blessing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toName: creatorTo,
          relationship: aiRelationship,
          tone: aiTone,
          hobbies: aiHobbies,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setCreatorMessage(data.message);
      } else {
        setAiError(data.message || '生成祝福语失败，请稍后重试。');
      }
    } catch (err: any) {
      console.error(err);
      setAiError('服务器连接失败，请检查网络或稍后重试。');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // --- GENERATE AND COPY LINK ---
  const handleGenerateLink = () => {
    if (!creatorTo) {
      alert('请填写寿星的名字！');
      return;
    }

    const baseUrl = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set('to', creatorTo.trim());
    if (creatorFrom) params.set('from', creatorFrom.trim());
    if (creatorMessage) params.set('msg', encodeMessage(creatorMessage.trim()));
    params.set('music', creatorMusic);
    params.set('candles', creatorCandles.toString());

    const shareUrl = `${baseUrl}?${params.toString()}`;
    setGeneratedUrl(shareUrl);
    setIsCopied(false);
  };

  const copyToClipboard = async () => {
    if (!generatedUrl) return;
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setIsCopied(true);
    } catch (e) {
      // Fallback
      const textArea = document.createElement("textarea");
      textArea.value = generatedUrl;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setIsCopied(true);
      } catch (err) {
        console.error("Unable to copy", err);
      }
      document.body.removeChild(textArea);
    }
  };

  // --- RENDER RECIPIENT MODE ---
  if (isRecipientMode && recipientConfig) {
    const candles = recipientConfig.candleCount || 3;
    const progressPercent = Math.min(100, (blowAttempts / 2) * 100);

    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-b from-[#0B0D1B] via-[#121630] to-[#1E254A] font-sans text-white select-none">
        {/* Falling Star background decorations */}
        <div className="pointer-events-none absolute inset-0 z-0 opacity-40">
          <div className="absolute top-10 left-[15%] h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,1)] animate-pulse" />
          <div className="absolute top-28 right-[20%] h-1 w-1 rounded-full bg-pink-300 shadow-[0_0_10px_rgba(244,114,182,1)] animate-ping [animation-duration:3s]" />
          <div className="absolute bottom-40 left-[25%] h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,184,207,1)] animate-pulse [animation-duration:2s]" />
          <div className="absolute top-1/2 right-[10%] h-1.5 w-1.5 rounded-full bg-yellow-200 shadow-[0_0_10px_rgba(253,224,71,1)] animate-pulse [animation-duration:4s]" />
          <div className="absolute top-12 right-[45%] h-[1px] w-[80px] -rotate-45 bg-gradient-to-r from-transparent via-white to-transparent opacity-80" />
          <div className="absolute top-1/3 left-[10%] h-[1px] w-[120px] -rotate-45 bg-gradient-to-r from-transparent via-pink-400 to-transparent opacity-50" />
        </div>

        {/* Dynamic Confetti component */}
        <Confetti active={celebrationActive} type="both" />

        {/* Global Sound Control Trigger */}
        {stage !== 'intro' && recipientConfig.musicStyle !== MusicStyle.SILENT && (
          <button
            onClick={toggleMusic}
            className="fixed top-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white transition-all hover:bg-white/20 active:scale-95"
            title="切换生日背景音乐"
            id="recipient-audio-toggle"
          >
            {isMusicPlaying ? <Volume2 className="h-5 w-5 text-pink-400 animate-bounce" /> : <VolumeX className="h-5 w-5 text-gray-400" />}
          </button>
        )}

        {/* MAIN STAGE ROUTING */}
        <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-8">
          
          {/* STAGE 1: INTRO 开场页 */}
          {stage === 'intro' && (
            <div className="w-full max-w-md text-center animate-[fadeIn_0.8s_ease-out]" id="gift-stage-card">
              <div className="mb-4 flex justify-center">
                <GlowingGiftBox />
              </div>

              <h1 className="my-6 text-3xl md:text-5xl font-serif font-light tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-white via-rose-100 to-pink-200 drop-shadow-[0_2px_10px_rgba(244,63,94,0.3)]">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-300 via-rose-200 to-yellow-200 font-hand text-4xl md:text-6xl mx-1.5 inline-block drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]">
                  {recipientConfig?.toName || 'abc'}
                </span>
                的生日惊喜
              </h1>

              <button
                onClick={handleUnwrapGift}
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-yellow-500 px-8 py-4 text-lg font-semibold tracking-wide text-white shadow-[0_6px_20px_rgba(244,63,94,0.3)] transition-all hover:scale-105 active:scale-98 mt-4 mb-8"
                id="btn-unwrap-gift"
              >
                <span className="relative z-10 flex items-center gap-2">
                  打开惊喜礼盒 🎁
                </span>
              </button>
            </div>
          )}

          {/* STAGE 2 & 3: WISH STAGE AND SEAMLESS ACTIVE BLOWOUT STAGE (Maintained together to avoid video unmounting lag) */}
          {(stage === 'wish' || stage === 'blowing') && (
            <div className="flex w-full max-w-lg flex-col items-center text-center animate-[fadeIn_0.8s_ease-out]" id="cake-blow-stage">
              {/* Recipient Header Title */}
              <div className="mb-4 space-y-2 min-h-[72px] flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-widest text-rose-300/90 uppercase font-serif italic">~ Happy Birthday ~</p>
                <h2 className="text-3xl md:text-5xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-[#FFF5F5] via-[#FFE3E3] to-[#FFF5F5] font-serif filter drop-shadow-[0_2px_8px_rgba(244,63,94,0.3)]">
                  祝 <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-300 to-rose-200 font-hand text-4xl md:text-6xl mx-1.5 inline-block drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]">{recipientConfig.toName || '你'}</span> 生日快乐
                </h2>
                {recipientConfig.fromName && (
                  <p className="text-sm text-rose-200/70 tracking-widest font-serif italic mt-1.5 flex items-center justify-center gap-2">
                    <span className="w-4 h-[1px] bg-gradient-to-r from-transparent to-rose-300/40"></span>
                    来自 {recipientConfig.fromName} 的专属祝福
                    <span className="w-4 h-[1px] bg-gradient-to-l from-transparent to-rose-300/40"></span>
                  </p>
                )}
              </div>

              {/* The Premium Cake Video with Dynamic Responsive Feedback */}
              <div 
                className={`my-6 relative w-full max-w-[540px] md:max-w-[560px] aspect-[4/5] rounded-[36px] overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.95)] bg-[#0A0C16] flex flex-col justify-center select-none transition-all duration-300 ${
                  stage === 'wish' ? "cursor-pointer group" : ""
                } ${
                  isBlowingActive 
                    ? "animate-container-shake shadow-[0_0_60px_rgba(253,224,71,0.5)]" 
                    : stage === 'blowing'
                      ? "shadow-[0_0_40px_rgba(244,63,94,0.2)]"
                      : ""
                }`}
                id="cake-container"
                onClick={stage === 'wish' ? handleManualBlow : undefined}
                title={stage === 'wish' ? "点击蛋糕区域也可以吹灭蜡烛" : undefined}
              >
                {/* Vignette Overlay for cozy warm spotlight atmosphere */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none z-10" />

                {/* Highly Responsive Candlelight Aura Overlay that reacts directly to breathing/blowing */}
                {stage === 'wish' && (
                  <div 
                    className={`absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 pointer-events-none z-15 mix-blend-screen transition-all duration-200 ${
                      isBlowingActive ? "animate-wind-sway" : "animate-flicker"
                    }`}
                    style={{
                      background: 'radial-gradient(circle, rgba(253,224,71,0.55) 0%, rgba(217,119,6,0.12) 55%, rgba(0,0,0,0) 80%)',
                    }}
                  />
                )}

                <CakeStage mode={stage === 'blowing' ? 'blowout' : 'lit'} onEnded={() => setStage("finished")} />
              </div>

              {/* Interaction Instructions Overlay */}
              <div 
                className={`w-full max-w-md rounded-2xl bg-white/5 border border-white/10 p-6 backdrop-blur-md transition-all duration-500 cursor-pointer hover:bg-white/10 active:scale-98 ${
                  stage === 'blowing' ? 'opacity-0 scale-95 pointer-events-none h-0 p-0 overflow-hidden border-none' : 'opacity-100'
                }`}
                onClick={handleManualBlow}
                title="点击这里也可以吹灭蜡烛"
              >
                <div className="flex flex-col items-center justify-center space-y-3.5 py-3">
                  <Sparkles className="h-6 w-6 text-yellow-400 animate-pulse" />
                  
                  <h3 className="text-2xl md:text-3xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-200 to-yellow-100 font-serif filter drop-shadow-[0_2px_4px_rgba(251,191,36,0.2)]">
                    闭上眼睛 许个愿吧
                  </h3>
                  
                  <p className="text-xl md:text-2xl text-transparent bg-clip-text bg-gradient-to-r from-rose-300 via-pink-200 to-rose-200 font-serif italic tracking-widest filter drop-shadow-[0_2px_4px_rgba(244,63,94,0.2)]">
                    吹蜡烛吧 愿望实现 🌟
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4: FINISHED STAGE 祝福卡片展示 */}
          {stage === 'finished' && (
            <div className="w-full max-w-xl text-center px-2 animate-[fadeIn_1s_ease-out]" id="celebrate-stage-card">
              
              {/* Confetti celebration message */}
              <div className="mb-4 flex flex-col items-center">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 mb-3 animate-bounce">
                  <Sparkle className="h-8 w-8 text-yellow-400" />
                </div>
                <h2 className="text-4xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-rose-300 to-yellow-200 font-serif drop-shadow-[0_4px_12px_rgba(251,191,36,0.3)]">
                  蜡烛吹灭啦 ✨
                </h2>
                <p className="text-sm text-rose-100/90 tracking-wide mt-2.5 font-serif italic">
                  闭上双眼，你许下的心愿已乘着星光起航，一定会实现 💗
                </p>
              </div>

              {/* The gorgeous luxury vintage card */}
              <div className="relative mx-auto my-8 max-w-md overflow-hidden rounded-[36px] bg-gradient-to-b from-[#FAF5EC] to-[#FFFDF9] p-8 text-slate-800 shadow-[0_30px_75px_rgba(0,0,0,0.55)] border-[6px] border-[#DFD1BF] animate-[cardSlideUp_0.8s_ease-out]">
                {/* Vintage lace inner border */}
                <div className="absolute inset-2 border border-[#D3C1AF]/40 rounded-[28px] pointer-events-none" />
                
                {/* Decorative vintage rose-gold ribbon bows at corners */}
                <div className="absolute top-3 left-3 w-4 h-4 border-t border-l border-[#C8B195] pointer-events-none" />
                <div className="absolute top-3 right-3 w-4 h-4 border-t border-r border-[#C8B195] pointer-events-none" />
                <div className="absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[#C8B195] pointer-events-none" />
                <div className="absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#C8B195] pointer-events-none" />

                {/* Elegant retro stamp */}
                <div className="absolute top-6 right-6 flex h-16 w-16 rotate-12 items-center justify-center rounded-full border-2 border-dashed border-[#E39D8C]/50 p-1 opacity-70">
                  <div className="text-center text-[10px] font-bold text-[#D07F6B] uppercase font-serif tracking-tighter leading-tight">
                    ★ B-DAY ★<br/>GIFT
                  </div>
                </div>

                {/* Message Header */}
                <div className="mb-6 text-left border-b border-dashed border-[#DFD1BF] pb-4">
                  <p className="text-2xl font-bold text-[#5D4037] font-serif">
                    送给 <span className="text-[#D07F6B] font-serif underline decoration-dashed decoration-[#E39D8C]/80 decoration-2 underline-offset-4">{recipientConfig.toName}</span> 的生日祝福 :
                  </p>
                </div>

                {/* Typed Blessing Content in calligraphy font Ma Shan Zheng */}
                <div className="min-h-[160px] text-left leading-relaxed text-[#5D4037] text-2xl font-hand whitespace-pre-wrap px-1 tracking-wide">
                  {recipientConfig.message.substring(0, typingIndex)}
                  <span className="inline-block w-2 h-6 bg-[#D07F6B] animate-pulse ml-1 align-middle" />
                </div>

                {/* Sender Signature with Heart */}
                {recipientConfig.fromName && (
                  <div className="mt-8 border-t border-[#DFD1BF]/60 pt-4 text-right">
                    <span className="text-[10px] font-bold text-slate-400 font-serif tracking-wider block">Warmest Wishes</span>
                    <p className="text-2xl font-bold text-[#D07F6B] font-hand flex items-center justify-end gap-1.5 mt-1">
                      <Heart className="h-5 w-5 fill-[#E39D8C] text-[#E39D8C] animate-pulse" />
                      —— 来自 {recipientConfig.fromName}
                    </p>
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  onClick={handleReplay}
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 px-6 py-3 text-base font-semibold text-white transition-all active:scale-95"
                  id="btn-re-light"
                >
                  <RefreshCw className="h-4 w-4 text-cyan-400" />
                  再许个愿 🔄
                </button>
                <button
                  onClick={() => {
                    setShowContactModal(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg transition-all active:scale-95 animate-pulse"
                  id="btn-create-own"
                >
                  <Palette className="h-5 w-5 text-white animate-pulse" />
                  我也要制作送给朋友 🎨
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Contact Information Modal */}
        {showContactModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-[fadeIn_0.3s_ease-out]">
            <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-b from-[#181D3B] to-[#0F1225] p-6 text-center shadow-2xl">
              <div className="mb-4 flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-pink-500/10 text-pink-400">
                  <Heart className="h-7 w-7 animate-pulse" />
                </div>
              </div>
              
              <h3 className="mb-2 text-xl font-bold text-white">联系制作专属祝福</h3>
              <p className="mb-4 text-xs text-gray-400 leading-relaxed">
                如果您也想为您的朋友制作一份如此精美的、充满仪式感的专属互动吹蜡烛生日祝福，欢迎添加联系方式：
              </p>
              
              <div className="mb-6 rounded-2xl bg-black/40 border border-white/5 py-4 px-3">
                <p className="text-xs text-pink-300 font-semibold mb-1 tracking-wider uppercase">微信号 / 联系方式</p>
                <p className="text-lg font-mono font-bold text-white select-all bg-white/5 px-3 py-1.5 rounded-lg inline-block">
                  dawanquabc
                </p>
                <p className="text-xs text-gray-300 mt-2 font-medium">
                  大湾区abc
                </p>
              </div>

              <button
                onClick={() => setShowContactModal(false)}
                className="w-full rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 py-2.5 text-sm font-medium text-white transition-all active:scale-95"
              >
                我知道啦
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- RENDER CREATOR MODE ---
  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-800 font-sans pb-16 selection:bg-pink-100">
      
      {/* Dynamic inline styles for creators */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes cardSlideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-5deg); }
          75% { transform: rotate(5deg); }
        }
        .animate-wiggle {
          animation: wiggle 1.5s ease-in-out infinite;
        }
      `}</style>

      {/* HEADER HERO */}
      <header className="relative overflow-hidden bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 py-12 px-4 text-center text-white">
        <div className="absolute top-4 right-[15%] h-24 w-24 rounded-full bg-white/5 blur-lg" />
        <div className="absolute -bottom-10 left-[10%] h-36 w-36 rounded-full bg-pink-400/20 blur-xl" />
        
        <div className="relative z-10 max-w-2xl mx-auto">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white mb-3">
            <SparklesIcon className="h-6 w-6 text-yellow-300 animate-pulse" />
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            🎉 生日祝福专属定制工坊
          </h1>
          <p className="mt-2 text-sm md:text-base text-pink-100 max-w-md mx-auto">
            一键定制独一无二的互动吹蜡烛生日祝福网页，支持AI文案生成、多种蛋糕样式及高保真八音盒音乐！
          </p>
        </div>
      </header>

      {/* CREATOR MAIN BODY */}
      <main className="max-w-6xl mx-auto px-4 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: STEP CONFIGURATOR (COL-SPANS 7) */}
          <section className="lg:col-span-7 bg-white rounded-3xl shadow-md border border-slate-100 p-6 md:p-8 animate-[fadeIn_0.5s_ease-out]">
            
            {/* Steps Progress Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-5 mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Customizer Stage</span>
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <button
                  onClick={() => setCurrentStep(1)}
                  className={`px-3 py-1 rounded-full transition-colors ${currentStep === 1 ? 'bg-pink-100 text-pink-600' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  1. 寿星信息
                </button>
                <ChevronRight className="h-4 w-4 text-slate-300" />
                <button
                  onClick={() => setCurrentStep(2)}
                  className={`px-3 py-1 rounded-full transition-colors ${currentStep === 2 ? 'bg-pink-100 text-pink-600' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  2. 生日音乐
                </button>
                <ChevronRight className="h-4 w-4 text-slate-300" />
                <button
                  onClick={() => setCurrentStep(3)}
                  className={`px-3 py-1 rounded-full transition-colors ${currentStep === 3 ? 'bg-pink-100 text-pink-600' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  3. 祝福内容
                </button>
              </div>
            </div>

            {/* STEP 1: BASIC INFORMATION */}
            {currentStep === 1 && (
              <div className="space-y-6 animate-[fadeIn_0.4s_ease-out]">
                <div className="border-l-4 border-pink-500 pl-3">
                  <h3 className="text-lg font-bold text-slate-800">第一步：输入寿星与祝福人姓名</h3>
                  <p className="text-xs text-slate-500 mt-0.5">基础信息是定制的核心哦</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                      <User className="h-4 w-4 text-slate-400" />
                      寿星姓名 <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="例如：晓婷"
                      value={creatorTo}
                      onChange={(e) => setCreatorTo(e.target.value)}
                      maxLength={18}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-800 focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500 transition-colors"
                      id="input-creator-to"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                      <Heart className="h-4 w-4 text-slate-400" />
                      送祝福人 (您的名字)
                    </label>
                    <input
                      type="text"
                      placeholder="例如：阿杰"
                      value={creatorFrom}
                      onChange={(e) => setCreatorFrom(e.target.value)}
                      maxLength={18}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-800 focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500 transition-colors"
                      id="input-creator-from"
                    />
                  </div>
                </div>



                {/* Navigation Button */}
                <div className="pt-6 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="inline-flex items-center gap-2 rounded-xl bg-pink-500 hover:bg-pink-600 px-6 py-3 text-sm font-bold text-white shadow-md active:scale-98 transition-all"
                  >
                    下一步：选择生日音乐 <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: CHOOSE MUSIC */}
            {currentStep === 2 && (
              <div className="space-y-6 animate-[fadeIn_0.4s_ease-out]">
                <div className="border-l-4 border-pink-500 pl-3">
                  <h3 className="text-lg font-bold text-slate-800">第二步：选择生日音乐</h3>
                  <p className="text-xs text-slate-500 mt-0.5">蛋糕已经为你准备好，只需要选择一段适合这份祝福的背景音乐。</p>
                </div>

                {/* Music Style Selector */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                    <Music className="h-4 w-4 text-pink-500" />
                    定制生日背景音乐
                  </label>
                  <div className="flex items-center justify-between p-4 rounded-2xl border-2 border-pink-200 bg-pink-50/40 shadow-sm">
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        🎵 八音盒叮咚声
                        <span className="h-2 w-2 rounded-full bg-pink-500 animate-ping" />
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        精选清脆剔透、如童话般纯净的八音盒生日音乐（系统自动默认启用，无法更改）
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePreviewMusic(MusicStyle.MUSIC_BOX)}
                      className="ml-4 px-4 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-xs font-semibold text-white transition-all active:scale-95 flex items-center gap-1"
                    >
                      {isPlayingPreview ? '⏹ 停止播放' : '🔊 试听背景乐'}
                    </button>
                  </div>
                </div>

                {/* Navigation Buttons */}
                <div className="pt-6 border-t border-slate-100 flex justify-between">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-600 transition-colors active:scale-98"
                  >
                    上一步
                  </button>
                  <button
                    onClick={() => setCurrentStep(3)}
                    className="inline-flex items-center gap-2 rounded-xl bg-pink-500 hover:bg-pink-600 px-6 py-3 text-sm font-bold text-white shadow-md active:scale-98 transition-all"
                  >
                    下一步：撰写祝福内容 <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: BLESSING CONTENT & AI */}
            {currentStep === 3 && (
              <div className="space-y-6 animate-[fadeIn_0.4s_ease-out]">
                <div className="border-l-4 border-pink-500 pl-3">
                  <h3 className="text-lg font-bold text-slate-800">第三步：撰写祝福语 (支持AI写祝福)</h3>
                  <p className="text-xs text-slate-500 mt-0.5">写一封让朋友感动落泪或捧腹大笑的贺卡吧</p>
                </div>

                {/* Gemini AI smart workshop */}
                <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50/50 via-white to-pink-50/30 p-5 shadow-inner">
                  <h4 className="text-sm font-bold text-purple-800 flex items-center gap-1.5 mb-3">
                    <Wand2 className="h-4.5 w-4.5 text-purple-600 animate-pulse" />
                    🪄 AI 智能写手 - 为您量身定制感人贺词
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">好友关系</label>
                      <select
                        value={aiRelationship}
                        onChange={(e) => setAiRelationship(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 bg-white focus:border-pink-500 focus:outline-none"
                      >
                        <option value="朋友">朋友/老铁</option>
                        <option value="闺蜜">闺蜜/死党</option>
                        <option value="恋人">恋人/伴侣</option>
                        <option value="死党/基友">死党/兄弟</option>
                        <option value="小辈/子女">小辈/子女</option>
                        <option value="同事/合作伙伴">同事/合作伙伴</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">贺词风格</label>
                      <select
                        value={aiTone}
                        onChange={(e) => setAiTone(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 bg-white focus:border-pink-500 focus:outline-none"
                      >
                        <option value="温馨治愈">温馨治愈（煽情感动）</option>
                        <option value="幽默风趣">幽默风趣（幽默暖心）</option>
                        <option value="浪漫诗意">浪漫诗意（文艺精美）</option>
                        <option value="沙雕搞怪">沙雕搞怪（无厘头整蛊）</option>
                        <option value="热血励志">热血励志（升学考研/拼搏）</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1 mb-4">
                    <label className="text-xs font-bold text-slate-500 flex justify-between">
                      <span>他的兴趣、爱好或独特标签 (选填)</span>
                      <span className="text-slate-400 font-normal">多关键词用逗号隔开</span>
                    </label>
                    <input
                      type="text"
                      placeholder="例如：喜欢打猫、爱喝奶茶、天天考研、早睡早起"
                      value={aiHobbies}
                      onChange={(e) => setAiHobbies(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 bg-white focus:border-pink-500 focus:outline-none"
                      id="input-ai-hobbies"
                    />
                  </div>

                  <button
                    onClick={generateAIBlessing}
                    disabled={isGeneratingAI}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 px-4 py-3 text-sm font-bold text-white shadow-md active:scale-98 transition-all disabled:opacity-50"
                    id="btn-ai-generate"
                  >
                    {isGeneratingAI ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        🔮 召唤生日精灵撰写文案中...
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-4 w-4" />
                        🪄 智能AI生成专属祝福语
                      </>
                    )}
                  </button>

                  {aiError && (
                    <p className="text-xs text-rose-500 mt-2 flex items-center gap-1">
                      ⚠️ {aiError}
                    </p>
                  )}
                </div>

                {/* Blessing card Text Area */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-semibold text-slate-700">祝福贺词内容</label>
                    <span className="text-xs text-slate-400">
                      {creatorMessage.length} / 220 字
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    maxLength={220}
                    placeholder="在此输入您的生日祝词...可以自己随心写，也可以使用上方AI神笔一键为您生成文质兼美的贺词词句！"
                    value={creatorMessage}
                    onChange={(e) => setCreatorMessage(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 p-4 text-slate-800 focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500 transition-colors text-sm font-serif leading-relaxed resize-none"
                    id="textarea-creator-message"
                  />
                </div>

                {/* Generate Link Trigger */}
                <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-600 transition-colors active:scale-98"
                  >
                    上一步
                  </button>
                  <button
                    onClick={handleGenerateLink}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 px-8 py-3.5 text-base font-bold text-white shadow-lg active:scale-98 transition-all animate-[bounce_2s_infinite]"
                    id="btn-generate-main"
                  >
                    <Send className="h-5 w-5" />
                    ✨ 一键生成专属分享网页
                  </button>
                </div>
              </div>
            )}

          </section>

          {/* RIGHT: INSTANT CAKE PREVIEW SCREEN (COL-SPANS 5) */}
          <section className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Main Preview Block */}
            <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-800 text-center relative overflow-hidden">
              {/* Star decorations inside preview */}
              <div className="absolute top-4 left-6 h-1 w-1 bg-white rounded-full opacity-30 animate-pulse" />
              <div className="absolute top-16 right-8 h-1.5 w-1.5 bg-pink-400 rounded-full opacity-40 animate-pulse [animation-duration:3s]" />
              <div className="absolute bottom-16 left-12 h-1 w-1 bg-cyan-400 rounded-full opacity-20" />

              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                <span className="text-xs font-semibold text-slate-500 tracking-wider flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                  效果实时预览 (Live Demo)
                </span>
              </div>

              {/* Title representation */}
              <div className="mb-3 space-y-1">
                <p className="text-xs text-pink-400 tracking-widest font-mono uppercase">标题展示效果</p>
                <h3 className="text-xl font-bold tracking-tight text-pink-100">
                  祝 {creatorTo || '你'} 生日快乐
                </h3>
                <p className="text-xs text-pink-200/80 font-medium">
                  来自 {creatorFrom || '朋友'} 的专属祝福
                </p>
              </div>

              {/* Live Render Cake */}
              <div className="py-2 flex items-center justify-center">
                <div 
                  className="my-2 relative w-full max-w-[280px] aspect-[4/5] rounded-[24px] overflow-hidden shadow-[0_15px_40px_rgba(0,0,0,0.85)] border-[6px] border-[#DFD1BF] bg-[#0A0C16] flex flex-col justify-center select-none"
                  id="preview-cake-container"
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none z-10" />
                  <div className="absolute inset-0 border border-[#C0A080]/30 rounded-[18px] m-1 pointer-events-none z-20" />
                  <CakeStage />
                </div>
              </div>

              {/* Visual music bar if selected */}
              <div className="text-xs text-slate-400 border-t border-slate-800/80 pt-3 flex items-center justify-center gap-1.5">
                <Music className="h-3.5 w-3.5 text-pink-400 animate-spin [animation-duration:10s]" />
                背景背景乐:
                <span className="text-slate-200 font-medium">
                  {creatorMusic === MusicStyle.MUSIC_BOX && '八音盒叮咚声'}
                  {creatorMusic === MusicStyle.COZY_PIANO && '温馨抒情钢琴'}
                  {creatorMusic === MusicStyle.CHIPTUNE && '轻快生日小调'}
                  {creatorMusic === MusicStyle.SILENT && '静音无音乐'}
                </span>
              </div>
            </div>

            {/* Quick Tips Cards */}
            <div className="bg-pink-50/50 rounded-2xl p-5 border border-pink-100/50 space-y-3">
              <h4 className="text-xs font-bold tracking-wider text-pink-800 uppercase flex items-center gap-1">
                💡 生日祝福流程体验说明
              </h4>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc list-inside">
                <li>朋友点开链接后，会首先展现一个精美的<strong className="text-pink-600">神秘礼物盒</strong>仪式。</li>
                <li>拆开礼物伴随着悠扬的<strong className="text-pink-600">生日背景音乐</strong>响起。</li>
                <li>朋友需要闭眼许愿，并对麦克风<strong className="text-pink-600">吹气</strong>（或点击蜡烛）以熄灭蜡烛。</li>
                <li>蜡烛熄灭后，会爆发出<strong className="text-pink-600">漫天彩带彩纸</strong>，并缓缓展开手写风的专属生日贺卡！</li>
              </ul>
            </div>
          </section>

        </div>
      </main>

      {/* GENERATED LINK SUCCESS DIALOG MODAL */}
      {generatedUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 animate-[cardSlideUp_0.3s_ease-out] text-center">
            
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 border border-emerald-100">
              <Check className="h-7 w-7" />
            </div>

            <h3 className="text-xl font-bold text-slate-800">
              ✨ 您的生日定制网页制作成功！
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              专属分享链接已成功生成，快复制发给您的好友/寿星吧！
            </p>

            {/* Link Container Input */}
            <div className="my-5 flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200 p-2 pl-4">
              <input
                type="text"
                readOnly
                value={generatedUrl}
                className="w-full bg-transparent text-sm text-slate-600 outline-none font-mono"
              />
              <button
                onClick={copyToClipboard}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-95 ${isCopied ? 'bg-emerald-500 text-white shadow-sm' : 'bg-pink-500 hover:bg-pink-600 text-white'}`}
                id="btn-copy-url"
              >
                {isCopied ? (
                  <>
                    <Check className="h-4 w-4" />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    复制链接
                  </>
                )}
              </button>
            </div>

            {isCopied && (
              <p className="mb-4 text-xs font-bold text-emerald-600 animate-pulse flex items-center justify-center gap-1">
                🎉 复制成功！可以直接通过微信、QQ、短信等方式发给寿星啦！
              </p>
            )}

            {/* Modal Bottom Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setGeneratedUrl(null)}
                className="flex-1 rounded-xl border border-slate-200 hover:bg-slate-50 py-3 text-sm font-semibold text-slate-600 transition-colors"
                id="btn-modal-close"
              >
                继续修改网页 🎨
              </button>
              <a
                href={generatedUrl}
                className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 py-3 text-sm font-bold text-white transition-colors flex items-center justify-center gap-1.5"
                id="btn-modal-preview"
              >
                立即去体验预览 🎁
              </a>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
