import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Trophy, Clock, Coins, Gem } from "lucide-react";

interface GoldMinerGameProps {
  onGameOver: (finalGold: number, finalDiamonds: number) => void;
  onScoreUpdate: (gold: number, diamonds: number) => void;
  volume: number;
}

interface GameItem {
  x: number;
  y: number;
  type: "gold_small" | "gold_large" | "diamond" | "stone_small" | "stone_large";
  radius: number;
  value: number;
  weight: number; // Lower is heavier (speed multiplier)
  color: string;
  isCaught: boolean;
}

export default function GoldMinerGame({ onGameOver, onScoreUpdate, volume }: GoldMinerGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [timeLeft, setTimeLeft] = useState(120);
  const [goldScore, setGoldScore] = useState(0);
  const [diamondScore, setDiamondScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);

  // Audio Refs
  const bgmRef = useRef<HTMLAudioElement>(null);
  const launchAudioRef = useRef<HTMLAudioElement>(null);
  const retractAudioRef = useRef<HTMLAudioElement>(null);
  const scoreAudioRef = useRef<HTMLAudioElement>(null);

  // Game State Refs (to avoid closure issues in animation loop)
  const gameState = useRef({
    claw: {
      x: 0,
      y: 50,
      angle: Math.PI / 2,
      length: 40,
      minLength: 40,
      maxLength: 0,
      speed: 4,
      angleSpeed: 0.03,
      direction: 1, // 1 for right, -1 for left
      state: "swinging" as "swinging" | "launching" | "retracting",
      caughtItem: null as GameItem | null,
    },
    items: [] as GameItem[],
    lastTime: 0,
  });

  useEffect(() => {
    if (bgmRef.current) bgmRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      
      canvas.width = parent.clientWidth || window.innerWidth;
      canvas.height = parent.clientHeight || window.innerHeight;
      
      gameState.current.claw.x = canvas.width / 2;
      gameState.current.claw.maxLength = Math.sqrt(canvas.width ** 2 + canvas.height ** 2);
      
      // Re-init items if they haven't been initialized or if screen size changed significantly
      if (gameState.current.items.length === 0) {
        initItems();
      }
    };

    const initItems = () => {
      const items: GameItem[] = [];
      const types = [
        { type: "gold_small", radius: 15, value: 3, weight: 0.8, color: "#FFD700", count: 6 },
        { type: "gold_large", radius: 30, value: 5, weight: 0.4, color: "#DAA520", count: 4 },
        { type: "diamond", radius: 10, value: 2, weight: 1.0, color: "#B9F2FF", count: 8 },
        { type: "stone_small", radius: 20, value: 1, weight: 0.5, color: "#808080", count: 5 },
        { type: "stone_large", radius: 40, value: 1, weight: 0.2, color: "#696969", count: 3 },
      ];

      const canvasW = canvas.width || 800;
      const canvasH = canvas.height || 600;

      types.forEach((config) => {
        for (let i = 0; i < config.count; i++) {
          let x, y, overlapping;
          let attempts = 0;
          do {
            overlapping = false;
            attempts++;
            x = Math.random() * (canvasW - 100) + 50;
            y = Math.random() * (canvasH - 250) + 200;
            
            // Check overlap
            for (const item of items) {
              const dist = Math.sqrt((x - item.x) ** 2 + (y - item.y) ** 2);
              if (dist < (config.radius + item.radius + 15)) {
                overlapping = true;
                break;
              }
            }
          } while (overlapping && attempts < 100);

          if (attempts < 100) {
            items.push({
              x, y,
              type: config.type as any,
              radius: config.radius,
              value: config.value,
              weight: config.weight,
              color: config.color,
              isCaught: false
            });
          }
        }
      });
      gameState.current.items = items;
    };

    // Use ResizeObserver for more reliable sizing
    const resizeObserver = new ResizeObserver(() => {
      resize();
    });
    
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    resize(); // Initial call

    // Timer
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsGameOver(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Audio setup
    const playBGM = () => {
      if (bgmRef.current) {
        bgmRef.current.play().catch(() => {});
      }
    };

    if (bgmRef.current) {
      bgmRef.current.volume = volume;
      playBGM();
    }
    
    window.addEventListener('click', playBGM, { once: true });

    // Game Loop
    let animationFrameId: number;
    const render = (time: number) => {
      update(ctx);
      draw(ctx);
      animationFrameId = requestAnimationFrame(render);
    };
    animationFrameId = requestAnimationFrame(render);

    return () => {
      resizeObserver.disconnect();
      clearInterval(timer);
      cancelAnimationFrame(animationFrameId);
      if (bgmRef.current) bgmRef.current.pause();
      if (retractAudioRef.current) retractAudioRef.current.pause();
    };
  }, []);

  useEffect(() => {
    if (isGameOver) {
      onGameOver(goldScore, diamondScore);
    }
  }, [isGameOver]);

  const update = (ctx: CanvasRenderingContext2D) => {
    const { claw, items } = gameState.current;

    if (claw.state === "swinging") {
      claw.angle += claw.angleSpeed * claw.direction;
      if (claw.angle > Math.PI * 0.8 || claw.angle < Math.PI * 0.2) {
        claw.direction *= -1;
      }
    } else if (claw.state === "launching") {
      claw.length += claw.speed;
      
      // Check wall collision
      if (
        claw.x + Math.cos(claw.angle) * claw.length < 0 ||
        claw.x + Math.cos(claw.angle) * claw.length > ctx.canvas.width ||
        claw.y + Math.sin(claw.angle) * claw.length > ctx.canvas.height
      ) {
        claw.state = "retracting";
      }

      // Check item collision
      for (const item of items) {
        if (item.isCaught) continue;
        const tipX = claw.x + Math.cos(claw.angle) * claw.length;
        const tipY = claw.y + Math.sin(claw.angle) * claw.length;
        const dist = Math.sqrt((tipX - item.x) ** 2 + (tipY - item.y) ** 2);
        
        if (dist < item.radius + 10) {
          item.isCaught = true;
          claw.caughtItem = item;
          claw.state = "retracting";
          if (retractAudioRef.current) retractAudioRef.current.play().catch(() => {});
          break;
        }
      }
    } else if (claw.state === "retracting") {
      const weightMultiplier = claw.caughtItem ? claw.caughtItem.weight : 1.0;
      claw.length -= claw.speed * weightMultiplier;

      if (claw.caughtItem) {
        claw.caughtItem.x = claw.x + Math.cos(claw.angle) * claw.length;
        claw.caughtItem.y = claw.y + Math.sin(claw.angle) * claw.length;
      }

      if (claw.length <= claw.minLength) {
        claw.length = claw.minLength;
        claw.state = "swinging";
        
        if (claw.caughtItem) {
          // Score!
          let addedGold = 0;
          let addedDiamonds = 0;
          
          if (claw.caughtItem.type === "diamond") {
            addedDiamonds = claw.caughtItem.value;
            setDiamondScore(prev => prev + addedDiamonds);
          } else {
            addedGold = (claw.caughtItem?.value || 0);
            setGoldScore(prev => prev + addedGold);
          }
          
          // Pass the total accumulated scores back to parent
          // We use functional updates to ensure we have the latest values
          onScoreUpdate(addedGold, addedDiamonds);
          
          if (scoreAudioRef.current) scoreAudioRef.current.play().catch(() => {});
          if (retractAudioRef.current) retractAudioRef.current.pause();
          
          // Remove item
          gameState.current.items = items.filter(i => i !== claw.caughtItem);
          claw.caughtItem = null;
        }
      }
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    const { claw, items } = gameState.current;
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Draw Background (Mine floor)
    ctx.fillStyle = "#3d2b1f";
    ctx.fillRect(0, 100, width, height - 100);
    
    // Draw top area
    ctx.fillStyle = "#1a0a00";
    ctx.fillRect(0, 0, width, 100);

    // Draw Items
    items.forEach(item => {
      ctx.save();
      ctx.translate(item.x, item.y);
      
      if (item.type === "diamond") {
        // Draw Diamond
        ctx.beginPath();
        ctx.moveTo(0, -item.radius);
        ctx.lineTo(item.radius, 0);
        ctx.lineTo(0, item.radius);
        ctx.lineTo(-item.radius, 0);
        ctx.closePath();
        ctx.fillStyle = item.color;
        ctx.fill();
        // Shine
        ctx.fillStyle = "white";
        ctx.fillRect(-2, -2, 4, 4);
      } else if (item.type.startsWith("gold")) {
        // Draw Gold
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        ctx.fill();
        // Texture
        ctx.strokeStyle = "rgba(0,0,0,0.2)";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Draw Stone
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        ctx.fill();
      }
      ctx.restore();
    });

    // Draw Chain
    ctx.beginPath();
    ctx.moveTo(claw.x, claw.y);
    const tipX = claw.x + Math.cos(claw.angle) * claw.length;
    const tipY = claw.y + Math.sin(claw.angle) * claw.length;
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Claw
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(claw.angle + Math.PI / 2);
    
    ctx.strokeStyle = "#8a2e22";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    
    // Left hook
    ctx.beginPath();
    ctx.arc(-10, 0, 15, Math.PI, Math.PI * 1.5);
    ctx.stroke();
    
    // Right hook
    ctx.beginPath();
    ctx.arc(10, 0, 15, Math.PI * 1.5, Math.PI * 2);
    ctx.stroke();
    
    ctx.restore();

    // Draw Base
    ctx.fillStyle = "#2a1a0a";
    ctx.beginPath();
    ctx.arc(claw.x, claw.y, 20, 0, Math.PI * 2);
    ctx.fill();
  };

  const handleCanvasClick = () => {
    if (gameState.current.claw.state === "swinging" && !isGameOver) {
      gameState.current.claw.state = "launching";
      if (launchAudioRef.current) {
        launchAudioRef.current.currentTime = 0;
        launchAudioRef.current.play().catch(() => {});
      }
    }
  };

  return (
    <div className="relative w-full h-full bg-[#1a0a00] cursor-crosshair overflow-hidden" onClick={handleCanvasClick}>
      <canvas ref={canvasRef} className="w-full h-full" />

      {/* Game HUD */}
      <div className="absolute top-4 left-4 flex gap-6 z-20 pointer-events-none">
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-gold/30">
          <Clock className="w-4 h-4 text-gold" />
          <span className={`font-mono font-bold text-xl ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
            {timeLeft}s
          </span>
        </div>
        
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-gold/30">
          <Coins className="w-4 h-4 text-gold" />
          <span className="font-mono font-bold text-xl text-white">{goldScore}</span>
        </div>

        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-blue-400/30">
          <Gem className="w-4 h-4 text-blue-400" />
          <span className="font-mono font-bold text-xl text-white">{diamondScore}</span>
        </div>
      </div>

      {/* Instructions Overlay */}
      <AnimatePresence>
        {timeLeft > 57 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
          >
            <div className="text-white/40 text-sm tracking-[0.5em] uppercase animate-bounce">
              Click để phóng móc gắp
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Audio Elements */}
      <audio ref={bgmRef} src="https://similar-teal-7dxb8fhyr0.edgeone.app/nhacnenphase1.mp3" loop />
      <audio ref={launchAudioRef} src="https://polite-magenta-tur708vqnk.edgeone.app/tiengphongphase1.mp3" />
      <audio ref={retractAudioRef} src="https://prepared-white-1lb95fqo7n.edgeone.app/tiengkeovanglengame1.mp3" loop />
      <audio ref={scoreAudioRef} src="https://verbal-bronze-kucij1wken.edgeone.app/tieng_tien_phase1.mp3" />
    </div>
  );
}
