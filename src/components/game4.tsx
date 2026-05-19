/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Zap, Gem, Flame, Volume2, VolumeX, Info, Shield, CheckCircle2 } from "lucide-react";

export default function EraOfEnergyGame({ initialGold, initialDiamonds, onUpdateScore }: { 
  initialGold: number, 
  initialDiamonds: number, 
  onUpdateScore: (g: number, d: number) => void 
}) {
  const [scene, setScene] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [gold, setGold] = useState(initialGold);
  const [diamonds, setDiamonds] = useState(initialDiamonds);
  const [showPenalty, setShowPenalty] = useState(false);
  const [showReward, setShowReward] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sfxRef = useRef<HTMLAudioElement | null>(null);

  // Sync state back to parent
  useEffect(() => {
    onUpdateScore(gold - initialGold, diamonds - initialDiamonds);
  }, [gold, diamonds]);

  const backgroundUrl = "https://dominant-ivory-ktmzumesce.edgeone.app/nen_mo_dau.png";
  const bgMusicUrl = "https://www.image2url.com/r2/default/audio/1778851616812-d1a9c8f4-03a9-494e-9f72-74ed50affb5f.mp3";
  const successSoundUrl = "https://www.image2url.com/r2/default/audio/1778853038330-63bce691-09c9-4af6-a6a8-ffdde531071f.mp3";

  // Handle Background Music
  useEffect(() => {
    const audio = new Audio(bgMusicUrl);
    audio.loop = true;
    audio.volume = 0.4;
    audioRef.current = audio;

    const sfx = new Audio(successSoundUrl);
    sfxRef.current = sfx;

    // Try to play on first user interaction if blocked
    const handleFirstInteraction = () => {
      audio.play().catch(() => {});
      window.removeEventListener("mousedown", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
    };

    window.addEventListener("mousedown", handleFirstInteraction);
    window.addEventListener("touchstart", handleFirstInteraction);

    return () => {
      audio.pause();
      audioRef.current = null;
      window.removeEventListener("mousedown", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
    };
  }, []);

  const playSuccessSfx = () => {
    if (sfxRef.current && !isMuted) {
      sfxRef.current.currentTime = 0;
      sfxRef.current.play().catch(() => {});
    }
  };

  const addGold = (amount: number) => {
    setGold(prev => Math.max(0, prev + amount));
    if (amount < 0) {
      setShowPenalty(true);
      setTimeout(() => setShowPenalty(false), 2000);
    }
  };

  const addDiamonds = (amount: number) => {
    setDiamonds(prev => prev + amount);
    if (amount > 0) {
      setShowReward(true);
      playSuccessSfx();
      setTimeout(() => setShowReward(false), 2000);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      const nextMuted = !isMuted;
      audioRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
      if (!nextMuted) {
        audioRef.current.play().catch(() => {});
      }
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-950 overflow-hidden font-sans selection:bg-amber-200 selection:text-amber-900">
      {/* Global HUD */}
      <div className="fixed top-4 right-4 z-[100] flex items-center gap-3">
        {/* Gold Display */}
        <div className="relative flex items-center gap-2 bg-slate-900/60 backdrop-blur-md border border-amber-500/20 px-4 py-2 rounded-full shadow-lg h-11">
          <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-900 shadow-[0_0_10px_rgba(245,158,11,0.5)]">V</div>
          <span className="text-white font-mono font-bold text-lg min-w-[2rem] text-center">{gold}</span>
          <AnimatePresence>
            {showPenalty && (
              <motion.span
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: 1, y: -25 }}
                exit={{ opacity: 0 }}
                className="absolute left-1/2 -translate-x-1/2 text-red-500 font-bold drop-shadow-sm"
              >
                -5
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Diamond Display */}
        <div className="relative flex items-center gap-2 bg-slate-900/60 backdrop-blur-md border border-cyan-500/20 px-4 py-2 rounded-full shadow-lg h-11">
          <Gem className="text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]" size={18} />
          <span className="text-white font-mono font-bold text-lg min-w-[2rem] text-center">{diamonds}</span>
          <AnimatePresence>
            {showReward && (
              <motion.span
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: 1, y: -25 }}
                exit={{ opacity: 0 }}
                className="absolute left-1/2 -translate-x-1/2 text-green-400 font-bold drop-shadow-sm"
              >
                +10
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <button 
          onClick={toggleMute}
          className="p-2.5 bg-slate-900/50 backdrop-blur-md border border-white/10 rounded-full text-white/70 hover:text-white transition-colors shadow-lg cursor-pointer"
        >
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} className="animate-pulse" />}
        </button>
      </div>

      <AnimatePresence mode="wait">
      {scene === 1 ? (
        <motion.div 
          key="scene1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.8 }}
          className="relative min-h-screen w-full bg-slate-950 overflow-hidden font-sans selection:bg-amber-200 selection:text-amber-900"
        >
          {/* Background with parallax effect or static zoom */}
          <motion.div 
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="absolute inset-0 z-0"
          >
            <div 
              className="h-full w-full bg-cover bg-center"
              style={{ backgroundImage: `url(${backgroundUrl})` }}
            />
            {/* Gradients to ensure text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
            <div className="absolute inset-0 bg-black/30" />
          </motion.div>

          {/* Content Container */}
          <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-20 text-center">
            <div className="w-full max-w-4xl space-y-12">
              
              {/* Decorative element */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="flex justify-center gap-4 mb-8"
              >
                <div className="h-px w-12 bg-amber-500/50 self-center" />
                <div className="flex gap-2 text-amber-500">
                  <Gem size={18} />
                  <Flame size={18} />
                  <Zap size={18} />
                </div>
                <div className="h-px w-12 bg-amber-500/50 self-center" />
              </motion.div>

              {/* Main Text */}
              <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8, duration: 1 }}
                className="space-y-6"
              >
                <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl leading-tight text-white font-medium italic">
                  "Vàng và Kim cương đã đưa Nam Phi lên đỉnh cao, <br className="hidden md:block" />
                  nhưng thế giới đang thay đổi!"
                </h1>
                
                <p className="font-sans text-lg md:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed font-light tracking-wide">
                  Những hầm mỏ cổ điển giờ đây phải nhường chỗ cho 
                  <span className="text-white font-medium"> Bạch kim </span> 
                  và 
                  <span className="text-amber-400 font-medium"> Năng lượng sạch</span>.
                </p>
              </motion.div>

              {/* Large Strategic Button */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2, duration: 0.8 }}
                className="pt-8"
              >
                <button 
                  id="enter-phase-4-btn"
                  onClick={() => setScene(2)}
                  className="group relative inline-flex items-center gap-4 px-8 py-5 bg-amber-600 hover:bg-amber-500 text-white rounded-full text-lg md:text-xl font-bold tracking-tight transition-all duration-300 hover:scale-105 active:scale-95 shadow-2xl shadow-amber-900/20 cursor-pointer"
                >
                  <Zap className="text-amber-200 fill-amber-200 animate-pulse" size={24} />
                  TIẾN VÀO PHASE 4: Kỷ nguyên sạch & Khủng hoảng năng lượng
                  <ArrowRight className="transition-transform duration-300 group-hover:translate-x-2" size={24} />
                  
                  {/* Button Glow effect */}
                  <div className="absolute inset-0 rounded-full bg-amber-400 blur-xl opacity-0 group-hover:opacity-20 transition-opacity" />
                </button>
              </motion.div>

              {/* Footer Accent */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.8, duration: 2 }}
                className="pt-12 text-slate-500 text-xs uppercase tracking-[0.2em] font-medium"
              >
                Chương IX: Sự Chuyển Mình Vĩ Đại
              </motion.div>
            </div>
          </main>

          {/* Ambient background particles or soft light */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-600/5 blur-[120px] rounded-full pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-600/5 blur-[120px] rounded-full pointer-events-none" />
        </motion.div>
      ) : scene === 2 ? (
        <motion.div
          key="tutorial"
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.8 }}
        >
          <Tutorial onStart={() => setScene(3)} />
        </motion.div>
      ) : scene === 3 ? (
        <motion.div
          key="scene3"
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.8 }}
        >
          <SceneTwo gold={gold} addGold={addGold} onComplete={() => setScene(4)} />
        </motion.div>
      ) : (
        <motion.div
          key="scene4"
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        >
          <SceneFour onReward={() => addDiamonds(10)} />
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

function Tutorial({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-slate-900 text-white">
      <div className="max-w-2xl w-full parchment p-10 space-y-8 bg-slate-950 border border-amber-500/20 rounded-3xl shadow-2xl">
        <h2 className="text-3xl font-serif italic text-amber-400">Hướng Dẫn Phase 4</h2>
        <div className="space-y-4 text-slate-300">
           <p className="flex gap-4"><Info className="shrink-0 text-amber-500" /> Nam Phi chuyển mình sang kỷ nguyên công nghiệp 4.0 và năng lượng sạch.</p>
           <p className="flex gap-4"><Shield className="shrink-0 text-amber-500" /> Đối mặt với cuộc khủng hoảng năng lượng và sự trỗi dậy của các khoáng sản xanh.</p>
           <p className="flex gap-4"><CheckCircle2 className="shrink-0 text-amber-500" /> Hãy đưa ra những quyết định chiến lược để tối ưu hóa nguồn lực.</p>
        </div>
        <button onClick={onStart} className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold cursor-pointer transition-colors shadow-lg">BẮT ĐẦU</button>
      </div>
    </div>
  );
}

function SceneTwo({ gold, addGold, onComplete }: { gold: number, addGold: (a: number) => void, onComplete: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-slate-900 text-white">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="space-y-6">
          <h2 className="text-4xl font-serif italic text-white leading-tight">Cơ hội từ Bạch Kim</h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            Thế giới đang cần Platinum cho các tế bào nhiên liệu hydro. Bạn có muốn chuyển đổi 20 Vàng để đầu tư vào mỏ Bạch Kim mới? 
            <br/><span className="text-sm italic opacity-60">(Hiện có: {gold} Vàng)</span>
          </p>
          <div className="flex gap-4">
            <button 
              disabled={gold < 20}
              onClick={() => { addGold(-20); onComplete(); }}
              className={`px-8 py-4 rounded-xl font-bold transition-all cursor-pointer ${gold >= 20 ? 'bg-amber-500 text-slate-950 hover:bg-amber-400' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              ĐẦU TƯ (-20 VÀNG)
            </button>
            <button 
              onClick={onComplete}
              className="px-8 py-4 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-all cursor-pointer"
            >
              BỎ QUA
            </button>
          </div>
        </div>
        <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
          <img src="https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&q=80&w=800" alt="Platinum Industrial" className="w-full h-full object-cover brightness-50" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent opacity-60" />
        </div>
      </div>
    </div>
  );
}

function SceneFour({ onReward }: { onReward: () => void }) {
  const [complete, setComplete] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-slate-900 text-white">
      <div className="max-w-2xl w-full text-center space-y-10">
        <motion.div
           animate={{ scale: [1, 1.1, 1] }}
           transition={{ repeat: Infinity, duration: 2 }}
        >
          <Zap size={80} className="mx-auto text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]" />
        </motion.div>
        
        <div className="space-y-4">
          <h2 className="text-5xl font-serif italic text-white">Khủng Hoảng Năng Lượng</h2>
          <p className="text-slate-400 text-xl font-light max-w-lg mx-auto">
            Lưới điện quốc gia quá tải. Bạn đã triển khai hệ thống năng lượng mặt trời cho các khu mỏ, giúp ổn định sản xuất!
          </p>
        </div>

        {!complete ? (
          <button 
            onClick={() => { onReward(); setComplete(true); }}
            className="group relative px-12 py-5 bg-cyan-600 text-white rounded-full font-bold hover:bg-cyan-500 shadow-xl shadow-cyan-900/40 transition-all cursor-pointer overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-2">
               NHẬN THƯỞNG (+10 KIM CƯƠNG) <ArrowRight />
            </span>
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform" />
          </button>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-emerald-400 font-bold text-3xl flex items-center justify-center gap-3 bg-emerald-500/10 py-6 px-10 rounded-2xl border border-emerald-500/20"
          >
             <CheckCircle2 size={32} /> CHƯƠNG KẾ THÚC
          </motion.div>
        )}
      </div>
    </div>
  );
}
