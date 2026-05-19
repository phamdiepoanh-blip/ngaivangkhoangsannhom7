import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pickaxe, HardHat, Mountain, ArrowRight, Map as MapIcon, Hammer, Trophy, RotateCcw, Zap, AlertTriangle, Volume2, VolumeX } from 'lucide-react';

// Maze layout: 1 = wall, 0 = path, 2 = start, 3 = checkpoint, 4 = exit
const MAZE_LAYOUT = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 3, 1],
  [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1],
  [1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
  [1, 3, 1, 0, 0, 0, 0, 0, 0, 1, 3, 0, 1, 0, 1],
  [1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1],
  [1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 3, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

export default function IndustrialMazeGame({ gold, diamonds, onUpdateScore, username, onComplete }: { 
  gold: number, 
  diamonds: number, 
  onUpdateScore: (g: number, d: number) => void,
  username: string,
  onComplete: () => void
}) {
  const [gameState, setGameState] = useState<'landing' | 'game'>('landing');
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const enterGame = () => {
    setGameState('game');
    if (audioRef.current && !isMuted) {
      audioRef.current.play().catch(e => console.log("Audio play deferred", e));
    }
  };

  useEffect(() => {
    const audio = new Audio("https://little-aqua-rninz0wfj1.edgeone.app/nhac_nen_me_cung.mp3");
    audio.loop = true;
    audio.volume = 0.4;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
      if (!isMuted) {
        audioRef.current.play().catch(() => {});
      }
    }
  }, [isMuted]);

  return (
    <div className="relative w-full h-full min-h-[600px] overflow-hidden bg-[#1a110a] font-sans rounded-[2rem] shadow-2xl border-4 border-[#4A3728]/30">
      {/* Audio Toggle */}
      <button 
        onClick={() => setIsMuted(!isMuted)}
        className="absolute bottom-6 right-6 z-50 p-3 bg-[#0d0e12]/80 border border-[#BC6C25]/40 rounded-full text-[#BC6C25] hover:bg-[#BC6C25] hover:text-[#0d0e12] transition-all shadow-xl pointer-events-auto"
      >
        {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>

      {/* Background Image Layer */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://manual-fuchsia-txfis61tpr.edgeone.app/mecungphase3.png"
          alt="Mê cung hoang sơ"
          className="h-full w-full object-cover opacity-80 brightness-[0.4] grayscale-[0.3]"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 vignette pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a110a] via-transparent to-transparent opacity-90" />
      </div>

      <AnimatePresence mode="wait">
        {gameState === 'landing' ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8 }}
            className="flex h-full items-center justify-center p-6"
          >
            <LandingPage onEnter={enterGame} />
          </motion.div>
        ) : (
          <motion.div
            key="game"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="flex h-full items-center justify-center p-4 md:p-6"
          >
            <MazeGame resources={{ gold, diamonds }} onUpdateResources={onUpdateScore} onComplete={onComplete} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResourceCounter({ type, value, label, color }: { type: 'gold' | 'diamond', value: number, label: string, color: string, active?: boolean }) {
  return (
    <div className="flex items-center bg-[#070707] border border-[#BC6C25]/20 rounded-xl p-2 md:p-3 shadow-2xl min-w-[110px] md:min-w-[150px]">
      <div className="relative mr-2 md:mr-4 flex items-center justify-center scale-75 md:scale-100">
        {/* Glowing Diamond Icon - Matches the user image style */}
        <div 
          className="h-8 w-8 md:h-10 md:w-10 flex items-center justify-center rounded-full"
          style={{ background: `radial-gradient(circle, ${color}44 0%, transparent 70%)` }}
        >
          <div 
            className="h-4 w-4 md:h-5 md:w-5 rotate-45 border-2 shadow-[0_0_15px_rgba(0,0,0,0.5)]" 
            style={{ 
              borderColor: 'white',
              backgroundColor: color,
              boxShadow: `0 0 20px ${color}`
            }} 
          />
        </div>
      </div>
      <div className="flex flex-col">
        <span 
          className="text-[8px] md:text-[10px] font-black tracking-tighter"
          style={{ color: type === 'gold' ? '#BC6C25' : '#3B82F6' }}
        >
          {label}
        </span>
        <span className="text-lg md:text-2xl font-bold font-serif text-white -mt-1 leading-none">{value}</span>
      </div>
    </div>
  );
}

function LandingPage({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="relative z-10 w-full max-w-4xl parchment p-10 text-center shadow-2xl md:p-20 border-[8px] border-double border-[#4A3728]/30">
      <div className="absolute -top-4 -left-4 p-2 bg-[#1a110a] border border-[#4A3728]">
        <Pickaxe className="h-6 w-6 text-[#BC6C25]" />
      </div>
      <div className="absolute -bottom-4 -right-4 p-2 bg-[#1a110a] border border-[#4A3728]">
        <Hammer className="h-6 w-6 text-[#BC6C25]" />
      </div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.8 }}
        className="space-y-10"
      >
        <div className="inline-block border-y border-[#BC6C25]/40 py-2 px-6 uppercase tracking-[0.4em] text-[#D4A373] text-xs font-bold">
          South African Frontier • 1870
        </div>

        <h1 className="font-serif mx-auto max-w-3xl text-balance text-4xl font-extrabold tracking-normal text-[#f4ead5] md:text-5xl lg:text-6xl leading-[1.2] italic text-shadow">
          "Hợp đồng đã ký, dòng vốn đã đổ về! Giờ là lúc biến hầm mỏ thô sơ thành một đại công trường hiện đại."
        </h1>
        
        <div className="h-px w-24 bg-[#BC6C25]/50 mx-auto" />

        <motion.button
          onClick={onEnter}
          className="group btn-rugged px-12 py-6 text-sm md:text-lg"
        >
          <span className="relative z-10 flex items-center gap-4">
            TIẾN VÀO PHASE 3: MÊ CUNG CÔNG NGHIỆP HÓA
            <ArrowRight className="h-6 w-6 transition-transform group-hover:translate-x-2" />
          </span>
        </motion.button>
      </motion.div>
    </div>
  );
}

const SITUATIONS = {
  'S1': {
    background: 'https://remaining-blue-ilyvpyzxbk.edgeone.app/tinh_huong1.png',
    question: 'Nhiệt độ trong hầm mỏ lên tới 50°C, không khí loãng khiến thợ mỏ ngất xỉu liên tục. Sản lượng khai thác đang đình trệ nghiêm trọng.',
    options: [
      { 
        id: 'A', 
        text: 'Đầu tư hệ thống thông gió khổng lồ và máy làm lạnh công nghiệp (Lựa chọn đúng đắn về công nghệ).', 
        cost: 'Tốn 7 vàng',
        costData: { gold: -7, diamonds: 0 },
        rewardData: { gold: 10, diamonds: 5 },
        outcome: 'Hệ thống đã hoạt động! Công nhân cảm kích, sản lượng tăng vọt. Bạn nhận thêm +10 vàng và +5 kim cương.' 
      },
      { 
        id: 'B', 
        text: 'Cắt ngắn ca làm việc và tăng số lượng thợ mỏ luân phiên (Giải pháp nhân lực tạm thời).', 
        cost: 'Tốn 5 vàng',
        costData: { gold: -5, diamonds: 0 },
        rewardData: { gold: 7, diamonds: 0 },
        outcome: 'Sản lượng ổn định lại, nhưng chi phí nhân công bắt đầu đắt đỏ. Bạn nhận thêm +7 vàng.' 
      },
      { 
        id: 'C', 
        text: 'Phát thêm nước đá và quạt tay cho công nhân (Giải pháp thô sơ, kém hiệu quả).', 
        cost: 'Tốn 3 vàng',
        costData: { gold: -3, diamonds: 0 },
        rewardData: { gold: 4, diamonds: 0 },
        outcome: 'Thợ mỏ vẫn mệt mỏi, sản lượng chỉ tăng nhẹ không đáng kể. Bạn nhận thêm +4 vàng.' 
      },
      { 
        id: 'D', 
        text: 'Bỏ qua cảnh báo, ép thợ mỏ tiếp tục làm việc (Gây đình công, trừ điểm nặng).', 
        cost: 'Miễn phí',
        costData: { gold: 0, diamonds: 0 },
        rewardData: { gold: -10, diamonds: -3 },
        outcome: 'ĐÌNH CÔNG! Hầm mỏ bị đóng cửa tạm thời. Bạn bị tổn thất -10 vàng và -3 kim cương.' 
      }
    ]
  },
  'S2': {
    background: 'https://unconscious-bronze-xtp6kyutun.edgeone.app/tinh_huong2.png',
    question: 'Kho dự trữ đã đầy quặng thô, nhưng giá quặng thô thế giới đang giảm mạnh. Bạn cần làm gì để tối ưu hóa lợi nhuận?',
    options: [
      { 
        id: 'A', 
        text: 'Lựa chọn A: Tạm dừng khai thác để chờ giá quặng thô tăng trở lại (Bị động, lãng phí thời gian).', 
        cost: 'Tốn 1 kim cương',
        costData: { gold: 0, diamonds: -1 },
        rewardData: { gold: 4, diamonds: 0 },
        outcome: 'Sản lượng ngưng trệ, nhưng bạn đã tận dụng thời điểm giá thấp để bảo trì máy móc. Nhận +4 vàng.' 
      },
      { 
        id: 'B', 
        text: 'Lựa chọn B: Ký hợp đồng dài hạn với các công ty vận tải để giải phóng hàng tồn kho (Tập trung Logistics).', 
        cost: 'Tốn 10 vàng',
        costData: { gold: -10, diamonds: 0 },
        rewardData: { gold: 7, diamonds: 0 },
        outcome: 'Logistics thông suốt giúp quay vòng vốn nhanh hơn. Nhận +7 vàng.' 
      },
      { 
        id: 'C', 
        text: 'Lựa chọn C: Bán tháo toàn bộ quặng thô với giá rẻ mạt để lấy tiền mặt (Thất thoát tài nguyên).', 
        cost: 'Nhận 9 vàng',
        costData: { gold: 9, diamonds: 0 },
        rewardData: { gold: -10, diamonds: -3 },
        outcome: 'Bản tháo giải quyết được tiền mặt tức thời, nhưng gây ra thâm hụt lớn và mất uy tín. Bị trừ -10 vàng và -3 kim cương.' 
      },
      { 
        id: 'D', 
        text: 'Lựa chọn D: Xây dựng nhà máy luyện kim tại chỗ để xuất khẩu Vàng thỏi nguyên chất (Chế biến sâu - Chiến lược của Nam Phi).', 
        cost: 'Tốn 6 vàng, 1 kim cương',
        costData: { gold: -6, diamonds: -1 },
        rewardData: { gold: 10, diamonds: 5 },
        outcome: 'Tầm nhìn chiến lược! Hàng xuất khẩu giá trị cao mang lại lợi nhuận khổng lồ. Nhận +10 vàng và +5 kim cương.' 
      }
    ]
  },
  'S3': {
    background: 'https://primitive-teal-6jumemtmqe.edgeone.app/tinh_huong3.png',
    question: 'Địa tầng địa chất thay đổi khiến các cột chống gỗ truyền thống bị gãy. Nguy cơ sập hầm mỏ toàn diện đang cận kề.',
    options: [
      { 
        id: 'A', 
        text: 'Lựa chọn A: Thuê chuyên gia địa chất Mỹ về khảo sát và thiết kế lại sơ đồ mỏ (Dựa vào chuyên gia nước ngoài).', 
        cost: 'Tốn 5 vàng',
        costData: { gold: -5, diamonds: 0 },
        rewardData: { gold: 7, diamonds: 0 },
        outcome: 'Chuyên gia đã thiết kế lại hệ thống an toàn hiệu quả. Nhận +7 vàng.' 
      },
      { 
        id: 'B', 
        text: 'Lựa chọn B: Thành lập Viện hàn lâm Kỹ thuật mỏ để nghiên cứu công nghệ cột trụ bê tông cốt thép (Ưu tiên tri thức & bền vững).', 
        cost: 'Tốn 8 vàng, 1 kim cương',
        costData: { gold: -8, diamonds: -1 },
        rewardData: { gold: 10, diamonds: 5 },
        outcome: 'Tri thức là sức mạnh! Công nghệ bê tông cốt thép giúp hầm mỏ vững chãi trọn đời. Nhận +10 vàng và +5 kim cương.' 
      },
      { 
        id: 'C', 
        text: 'Lựa chọn C: Dùng thêm nhiều cột gỗ hơn để gia cố các điểm yếu (Giải pháp tình thế, rủi ro cao).', 
        cost: 'Tốn 2 vàng',
        costData: { gold: -2, diamonds: 0 },
        rewardData: { gold: 5, diamonds: 0 },
        outcome: 'Giải pháp tạm thời giúp ổn định hầm mỏ trong ngắn hạn. Nhận +5 vàng.' 
      },
      { 
        id: 'D', 
        text: 'Lựa chọn D: Chốt chặn khu vực sập và tiếp tục đào ở các nhánh mỏ khác (Thiếu an toàn).', 
        cost: 'Miễn phí',
        costData: { gold: 0, diamonds: 0 },
        rewardData: { gold: -10, diamonds: -3 },
        outcome: 'Tai nạn xảy ra! Khu vực mỏ bị sập gây thiệt hại lớn về người và tài sản. Bị trừ -10 vàng và -3 kim cương.' 
      }
    ]
  },
  'S4': {
    background: 'https://religious-black-gsw8xgswhx.edgeone.app/tinh_huong4.jpg',
    question: 'Thành phố quanh khu mỏ (Johannesburg) đang trở nên hỗn loạn, ô nhiễm và thiếu hụt dịch vụ cơ bản cho người dân.',
    options: [
      { 
        id: 'A', 
        text: 'Lựa chọn A: Thuê thêm lực lượng an ninh để giữ trật tự xung quanh khu mỏ (Giải pháp cưỡng chế).', 
        cost: 'Tốn 2 vàng',
        costData: { gold: -2, diamonds: 0 },
        rewardData: { gold: 4, diamonds: 0 },
        outcome: 'Lực lượng an ninh tạm thời giữ được trật tự, sản lượng ổn định. Nhận +4 vàng.' 
      },
      { 
        id: 'B', 
        text: 'Lựa chọn B: Chỉ tập trung khai thác, mặc kệ sự phát triển của đô thị (Dễ dẫn đến bạo động xã hội).', 
        cost: 'Miễn phí',
        costData: { gold: 0, diamonds: 0 },
        rewardData: { gold: -10, diamonds: -3 },
        outcome: 'Bạo động nổ ra! Hoạt động khai thác bị gián đoạn nghiêm trọng. Bị trừ -10 vàng và -3 kim cương.' 
      },
      { 
        id: 'C', 
        text: 'Lựa chọn C: Trích lợi nhuận xây dựng hạ tầng đô thị, trường học và hệ thống điện cho thành phố (Phát triển bền vững).', 
        cost: 'Tốn 8 vàng, 1 kim cương',
        costData: { gold: -8, diamonds: -1 },
        rewardData: { gold: 10, diamonds: 2 },
        outcome: 'Thành phố phát triển, người dân ủng hộ công ty hết mình. Nhận +10 vàng và +2 kim cương.' 
      },
      { 
        id: 'D', 
        text: 'Lựa chọn D: Chốt chặn khu vực sập và tiếp tục đào ở các nhánh mỏ khác (Thiếu an toàn).', 
        cost: 'Miễn phí',
        costData: { gold: 0, diamonds: 0 },
        rewardData: { gold: -10, diamonds: -3 },
        outcome: 'Rủi ro an toàn không được giải quyết dẫn đến sự cố. Bị trừ -10 vàng và -3 kim cương.' 
      }
    ]
  }
};

const CHECKPOINT_COLORS: Record<string, string> = {
  '13-1': '#FACC15', // Vàng
  '1-5': '#EF4444',  // Đỏ
  '10-5': '#3B82F6', // Xanh dương
  '3-11': '#22C55E', // Xanh lá
};

function MazeGame({ resources, onUpdateResources, onComplete }: { resources: { gold: number, diamonds: number }, onUpdateResources: (g: number, d: number) => void, onComplete: () => void }) {
  const [playerPos, setPlayerPos] = useState({ x: 1, y: 1 });
  const [checkpoints, setCheckpoints] = useState<string[]>([]);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won'>('playing');
  const [activeSituation, setActiveSituation] = useState<string | null>(null);
  const [situationResult, setSituationResult] = useState<string | null>(null);

  const [totalCheckpoints] = useState(() => {
    let count = 0;
    MAZE_LAYOUT.forEach(row => row.forEach(cell => { if (cell === 3) count++; }));
    return count;
  });

  const movePlayer = useCallback((dx: number, dy: number) => {
    if (gameStatus === 'won' || activeSituation) return;

    setPlayerPos(prev => {
      const newX = prev.x + dx;
      const newY = prev.y + dy;

      if (
        newY >= 0 && newY < MAZE_LAYOUT.length &&
        newX >= 0 && newX < MAZE_LAYOUT[0].length &&
        MAZE_LAYOUT[newY][newX] !== 1
      ) {
        const cellType = MAZE_LAYOUT[newY][newX];
        const key = `${newX}-${newY}`;
        
        // Collect checkpoint
        if (cellType === 3 && !checkpoints.includes(key)) {
          setCheckpoints(prevC => {
            const nextCheckpoints = [...prevC, key];
            
            // Trigger specific situations based on coordinate
            if (key === '3-11') {
              setActiveSituation('S4'); // Xanh lá
            } else if (key === '10-5') {
              setActiveSituation('S3'); // Xanh dương
            } else if (key === '13-1') {
              setActiveSituation('S2'); // Vàng
            } else if (nextCheckpoints.length === 1 || key === '1-5') {
              // Ensure S1 triggers on first checkpoint OR red one
              if (!activeSituation) setActiveSituation('S1');
            }
            
            return nextCheckpoints;
          });
        }

        // Win check
        if (cellType === 4 && checkpoints.length === totalCheckpoints) {
          setGameStatus('won');
          onComplete();
        }

        return { x: newX, y: newY };
      }
      return prev;
    });
  }, [gameStatus, checkpoints, totalCheckpoints, activeSituation]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': movePlayer(0, -1); break;
        case 'ArrowDown': movePlayer(0, 1); break;
        case 'ArrowLeft': movePlayer(-1, 0); break;
        case 'ArrowRight': movePlayer(1, 0); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movePlayer]);

  const handleOptionSelect = (option: any) => {
    // Check if player has enough resources for the initial cost
    if (resources.gold + option.costData.gold < 0 || resources.diamonds + option.costData.diamonds < 0) {
      alert("Bạn không có đủ tài nguyên!");
      return;
    }
    
    // Apply both cost and the reward/outcome change
    const goldChange = option.costData.gold + (option.rewardData?.gold || 0);
    const diamondChange = option.costData.diamonds + (option.rewardData?.diamonds || 0);
    
    onUpdateResources(goldChange, diamondChange);
    setSituationResult(option.outcome);
  };

  const closeSituation = () => {
    setActiveSituation(null);
    setSituationResult(null);
  };

  const resetGame = () => {
    setPlayerPos({ x: 1, y: 1 });
    setCheckpoints([]);
    setGameStatus('playing');
    setActiveSituation(null);
    setSituationResult(null);
  };

  return (
    <div className="relative z-10 w-full max-w-2xl parchment p-6 shadow-2xl border-[4px] border-double border-[#4A3728]/30 flex flex-col items-center">
      <div className="mb-6 w-full flex justify-between items-center px-4">
        <div className="text-left">
          <h2 className="font-serif text-2xl font-bold text-[#f4ead5] italic uppercase">MÊ CUNG ĐỊA TẦNG</h2>
          <p className="text-xs text-[#BC6C25] font-bold tracking-widest uppercase">Phase 3: Industrial Substrata</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-[#2C1810] px-3 py-1 border border-[#BC6C25]/30 rounded flex items-center gap-2">
            <Pickaxe className="h-4 w-4 text-[#BC6C25]" />
            <span className="text-sm font-bold text-[#f4ead5]">{checkpoints.length}/{totalCheckpoints}</span>
          </div>
          <button onClick={resetGame} className="p-2 bg-[#2C1810] hover:bg-[#3d2116] border border-[#BC6C25]/30 rounded text-[#BC6C25] transition-colors">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div 
        className="relative border-4 border-[#4A3728] bg-[#2C1810] shadow-inner grid gap-0 overflow-hidden"
        style={{ 
          gridTemplateColumns: `repeat(${MAZE_LAYOUT[0].length}, 1fr)`,
          width: 'min(90vw, 500px)',
          aspectRatio: `${MAZE_LAYOUT[0].length} / ${MAZE_LAYOUT.length}`
        }}
      >
        {MAZE_LAYOUT.map((row, y) => 
          row.map((cell, x) => (
            <div 
              key={`${x}-${y}`} 
              className={`relative flex items-center justify-center
                ${cell === 1 ? 'bg-[#3d2116] shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]' : 'bg-[#1a110a]/20'}
              `}
            >
              {/* Checkpoint */}
              {cell === 3 && (
                <div className={`p-1 transition-all duration-500 ${checkpoints.includes(`${x}-${y}`) ? 'opacity-20 scale-75' : 'opacity-100'}`}>
                  <div 
                    className="h-4 w-4 rounded-full animate-pulse" 
                    style={{ 
                      backgroundColor: CHECKPOINT_COLORS[`${x}-${y}`] || '#BC6C25',
                      boxShadow: `0 0 10px ${CHECKPOINT_COLORS[`${x}-${y}`] || '#BC6C25'}`
                    }}
                  />
                </div>
              )}
              {/* Exit */}
              {cell === 4 && (
                <div className={`flex flex-col items-center ${checkpoints.length === totalCheckpoints ? 'opacity-100 scale-110' : 'opacity-30'}`}>
                   <Mountain className={`h-6 w-6 ${checkpoints.length === totalCheckpoints ? 'text-emerald-500 drop-shadow-[0_0_5px_#10b981]' : 'text-zinc-600'}`} />
                </div>
              )}
              {/* Player */}
              {playerPos.x === x && playerPos.y === y && (
                <motion.div 
                  layoutId="player"
                  className="absolute z-20 h-[120%] w-[120%]"
                >
                  <img 
                    src="https://sleepy-scarlet-ehzraod6ew.edgeone.app/nhanvat_mecung.png" 
                    alt="Nhân vật" 
                    className="h-full w-full object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]"
                    referrerPolicy="no-referrer"
                  />
                </motion.div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-6 text-[10px] uppercase font-bold text-[#D4A373] tracking-widest">
         <div className="flex items-center gap-2"><div className="h-2 w-2 bg-[#3d2116] border border-[#4A3728]"></div> Đá Cứng</div>
         <div className="flex items-center gap-2">
           <div className="flex gap-1">
             <div className="h-2 w-2 bg-[#FACC15] rounded-full"></div>
             <div className="h-2 w-2 bg-[#EF4444] rounded-full"></div>
             <div className="h-2 w-2 bg-[#3B82F6] rounded-full"></div>
             <div className="h-2 w-2 bg-[#22C55E] rounded-full"></div>
           </div>
           Checkpoints
         </div>
         <div className="flex items-center gap-2"><div className="h-2 w-2 text-emerald-500"><Mountain className="h-2 w-2" /></div> Lối Ra</div>
      </div>

      {activeSituation && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[60] flex flex-col items-center p-4 md:p-12 overflow-y-auto scrollbar-thin scrollbar-thumb-[#BC6C25] scrollbar-track-[#2C1810]"
        >
          {/* Full-screen Background for Situation - covers everything */}
          <div className="fixed inset-0 z-0">
            <img 
              src={SITUATIONS[activeSituation as keyof typeof SITUATIONS].background} 
              className="h-full w-full object-cover"
              alt="Situation Background"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-black/60" /> 
          </div>

          <div className="relative z-10 w-full min-h-full flex flex-col items-center py-8 space-y-12">
            {!situationResult ? (
              <>
                {/* Header/Badge Top */}
                <div className="inline-block px-4 py-2 bg-[#BC6C25] text-[#2C1810] text-xs font-bold uppercase tracking-widest shadow-lg shrink-0">
                  TÌNH HUỐNG KHẨN CẤP
                </div>

                {/* Question in the Middle */}
                <div className="flex-grow flex items-center justify-center w-full px-4 py-8">
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="parchment p-6 md:p-10 border-4 border-[#BC6C25] shadow-2xl max-w-3xl w-full text-center"
                  >
                    <h3 className="font-serif text-xl md:text-2xl font-bold text-[#f4ead5] leading-relaxed italic drop-shadow-sm">
                      "{SITUATIONS[activeSituation as keyof typeof SITUATIONS].question}"
                    </h3>
                  </motion.div>
                </div>

                <div className="w-full max-w-5xl px-4 shrink-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {SITUATIONS[activeSituation as keyof typeof SITUATIONS].options.map((opt, i) => {
                      const canAfford = resources.gold + opt.costData.gold >= 0 && 
                                       resources.diamonds + opt.costData.diamonds >= 0;
                      
                      return (
                        <motion.button 
                          key={opt.id}
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ delay: 0.2 + i * 0.1 }}
                          disabled={!canAfford}
                          onClick={() => handleOptionSelect(opt)}
                          className={`group text-left p-5 md:p-6 bg-[#2C1810]/90 border-2 flex items-start gap-4 transition-all duration-300 ${
                            canAfford 
                              ? 'border-[#BC6C25]/30 hover:border-[#BC6C25] hover:bg-[#BC6C25]/20' 
                              : 'opacity-50 grayscale border-zinc-800 cursor-not-allowed'
                          }`}
                        >
                           <div className={`flex-shrink-0 h-8 w-8 rounded-full border flex items-center justify-center font-bold ${
                             canAfford ? 'border-[#BC6C25] text-[#BC6C25] group-hover:bg-[#BC6C25] group-hover:text-[#2C1810]' : 'border-zinc-700 text-zinc-700'
                           }`}>
                             {opt.id}
                           </div>
                           <div className="flex-grow space-y-1">
                             <p className={`text-sm md:text-base leading-relaxed font-normal ${canAfford ? 'text-[#f4ead5] group-hover:text-white' : 'text-zinc-600'}`}>
                               {opt.text}
                             </p>
                             <p className={`text-xs font-bold uppercase tracking-wider ${canAfford ? 'text-[#BC6C25]' : 'text-zinc-700'}`}>
                               — {opt.cost} {!canAfford && '(Không đủ tài nguyên)'}
                             </p>
                           </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-grow flex items-center justify-center w-full px-4">
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="parchment p-10 md:p-16 border-4 border-[#BC6C25] shadow-2xl max-w-2xl w-full text-center space-y-8"
                >
                  <div className="mx-auto h-20 w-20 rounded-full bg-[#BC6C25]/20 border-2 border-[#BC6C25] flex items-center justify-center shadow-[0_0_20px_rgba(188,108,37,0.4)]">
                    <Zap className="h-10 w-10 text-[#BC6C25]" />
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-serif text-3xl font-bold text-[#f4ead5] italic uppercase tracking-wider">Hậu Quả</h4>
                    <div className="h-px w-24 bg-[#BC6C25]/50 mx-auto" />
                    <p className="text-[#D4A373] text-xl font-light leading-relaxed italic">{situationResult}</p>
                  </div>
                  <button onClick={closeSituation} className="btn-rugged px-12 py-5 text-sm mt-8 w-full md:w-auto">
                    TIẾP TỤC HÀNH TRÌNH
                  </button>
                </motion.div>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {gameStatus === 'won' && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6"
        >
          <div className="parchment p-8 border-4 border-[#BC6C25] text-center max-w-sm">
            <Trophy className="h-16 w-16 text-[#BC6C25] mx-auto mb-4" />
            <h3 className="font-serif text-3xl font-bold text-[#f4ead5] mb-2 italic">NHIỆM VỤ HOÀN THÀNH!</h3>
            <p className="text-[#D4A373] text-sm mb-6 font-light uppercase tracking-widest">Toàn bộ 4 mạch địa chất đã được đánh dấu.</p>
            <div className="space-y-3">
              <button onClick={onComplete} className="btn-rugged w-full py-4 px-6 text-sm flex items-center justify-center gap-2">
                TIẾP TỤC <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={resetGame} className="text-[#D4A373] text-[10px] uppercase tracking-widest hover:text-[#BC6C25] transition-colors">
                CHƠI LẠI
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Control Tips (Mobile) */}
      <div className="mt-4 md:hidden text-[10px] text-zinc-500 uppercase">Dùng phím mũi tên để di chuyển</div>
    </div>
  );
}
