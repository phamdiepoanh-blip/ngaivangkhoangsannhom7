/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trophy, Users } from 'lucide-react';

interface PlayerData {
  id: string;
  username: string;
  gold: number;
  diamonds: number;
  totalScore: number;
}

interface GameProps {
  isActive: boolean;
  onComplete: (results: any) => void;
  volume: number;
  players: PlayerData[];
  currentPlayerId: string | null;
}

export default function NegotiationGame({ isActive, onComplete, volume, players, currentPlayerId }: GameProps) {
  const [pos, setPos] = useState({ x: -300, y: 0 });
  const [pos2, setPos2] = useState({ x: -100, y: 0 });
  const [pos3, setPos3] = useState({ x: 100, y: 0 });
  const [pos4, setPos4] = useState({ x: 300, y: 0 });
  const [activePopup, setActivePopup] = useState<'anh' | 'debeers' | 'duc' | 'my' | null>(null);
  const [selected, setSelected] = useState<'anh' | 'debeers' | 'duc' | 'my'>('anh');
  const [timeLeft, setTimeLeft] = useState(180); // 3 minutes in seconds
  const [signedOffers, setSignedOffers] = useState<Record<number, boolean>>({});
  const [characterStatus, setCharacterStatus] = useState<Record<string, 'pending' | 'signed'>>({
    anh: 'pending',
    debeers: 'pending',
    duc: 'pending',
    my: 'pending'
  });
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success', message: string } | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const lastPenaltyTime = useRef<number>(0);
  const step = 30;

  const AUDIO_WRONG = "https://www.image2url.com/r2/default/audio/1776345766883-f3f15306-caf9-4236-9385-22e6601ffd4e.mp3";
  const AUDIO_CORRECT = "https://www.image2url.com/r2/default/audio/1776345716198-4f79b25a-7226-4a3c-8169-e795ad0476f5.mp3";
  const AUDIO_SUMMARY = "https://www.image2url.com/r2/default/audio/1776512526997-4c84d6a7-166c-47b6-897c-b424d1401528.mp3";

  // Preload assets for seamless integration
  useEffect(() => {
    const images = [
      "https://narrow-moccasin-xhqmhyjooo.edgeone.app/nengamephase2.jpg",
      "https://www.image2url.com/r2/default/images/1776174521224-68649003-dccf-4389-8bb0-139f3074e580.png",
      "https://www.image2url.com/r2/default/images/1776174527863-6543df9b-b8dc-4350-98e3-83c4e0dabd70.png",
      "https://www.image2url.com/r2/default/images/1776174523704-05dbc548-29c2-4935-a3c4-acbba76e8daf.png",
      "https://www.image2url.com/r2/default/images/1776174525273-e11dcbf0-819f-4335-bf3b-566634068cdb.png"
    ];
    images.forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const playSound = (url: string) => {
    if (!isActive) return;
    const audio = new Audio(url);
    audio.volume = volume;
    audio.play().catch(e => console.log("Audio play blocked (Waiting for user interaction):", e));
  };

  const investorDetails = {
    anh: {
      name: "Đế Quốc Anh",
      benefit: "Bảo hộ Hoàng gia – Tăng 20% sản lượng khai thác ở Phase 3 do có luật pháp ổn định và quân đội bảo vệ mỏ.",
      drawback: "Thuế thuộc địa – Trừ 1 kim cương/10 giây trong Phase 3"
    },
    debeers: {
      name: "Nghiệp đoàn De Beers",
      benefit: "Vốn khổng lồ – Tặng ngay 50 vàng và 5 kim cương ngay sau khi ký kết",
      drawback: "Thâu tóm quyền lực – Giá mua vật phẩm/nâng cấp ở Phase 3 sẽ tăng 1.5 lần."
    },
    duc: {
      name: "Nhóm Kỹ sư & Ngân hàng Đức",
      benefit: "Công nghệ vượt trội – Tốc độ xây/ nâng cấp ở Phase 3 giảm 10 giây",
      drawback: "Chi phí bảo trì – Cứ mỗi 30 giây, người chơi thông báo bị trừ 10 vàng phí sửa chữa máy móc, nếu không sẽ bị dừng game 20 giây."
    },
    my: {
      name: "Liên minh Chủ mỏ Mỹ",
      benefit: "Tầm nhìn địa chất – Tăng gấp 1.5 lần số kim cương hiện tại",
      drawback: "Lương chuyên gia – Cuối Phase 3 sẽ bị trừ 15% tổng số điểm tích lũy để trả lương cho kỹ sư Mỹ."
    }
  };

  const offers = [
    { id: 1, owner: 'anh', text: "Xây dựng tuyến đường sắt Kimberley – Cape Town.", pos: { top: '2vh', left: '40px' }, rotate: '-rotate-1' },
    { id: 2, owner: 'anh', text: "Thiết lập bộ luật khai thác khoáng sản theo tiêu chuẩn Anh.", pos: { top: '2vh', right: '40px' }, rotate: 'rotate-1' },
    { id: 3, owner: 'debeers', text: "Hợp nhất tất cả các mỏ nhỏ lẻ thành một tập đoàn duy nhất.", pos: { top: '26vh', left: '40px' }, rotate: 'rotate-2' },
    { id: 4, owner: 'debeers', text: "Thiết lập mạng lưới phân phối kim cương độc quyền tại London.", pos: { top: '26vh', right: '40px' }, rotate: '-rotate-2' },
    { id: 5, owner: 'duc', text: "Nhập khẩu máy khoan hơi nước công suất lớn từ Berlin.", pos: { top: '50vh', left: '40px' }, rotate: '-rotate-1' },
    { id: 6, owner: 'duc', text: "Xây dựng nhà máy điện than đầu tiên tại mỏ.", pos: { top: '50vh', right: '40px' }, rotate: 'rotate-1' },
    { id: 7, owner: 'my', text: "Thiết lập hệ thống thông gió và thang máy thủy lực cho hầm sâu.", pos: { top: '74vh', left: '40px' }, rotate: 'rotate-2' },
    { id: 8, owner: 'my', text: "Mở trường đào tạo kỹ thuật mỏ tại Johannesburg.", pos: { top: '74vh', right: '40px' }, rotate: '-rotate-2' },
  ];

  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  useEffect(() => {
    if (!isActive) return;
    const allSigned = Object.values(characterStatus).every(status => status === 'signed');
    if (allSigned && !isGameOver) {
      setIsGameOver(true);
    }
  }, [characterStatus, isGameOver, isActive]);

  useEffect(() => {
    if (isGameOver && isActive) {
      playSound(AUDIO_SUMMARY);
    }
  }, [isGameOver, isActive]);

  useEffect(() => {
    if (!isActive || isGameOver) return;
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
    return () => clearInterval(timer);
  }, [isGameOver, isActive]);

  useEffect(() => {
    if (!isActive) return;
    const checkCollision = (charPos: { x: number, y: number }, charType: string) => {
      // Calculate absolute position of character (centered in screen + offset)
      const charAbsX = window.innerWidth / 2 + charPos.x;
      const charAbsY = window.innerHeight / 2 + charPos.y;

      offers.forEach(offer => {
        if (signedOffers[offer.id]) return;

        // Get offer element position
        const offerEl = document.getElementById(`offer-${offer.id}`);
        if (!offerEl) return;

        const rect = offerEl.getBoundingClientRect();
        
        // Refined collision detection: 
        // padding = 15 means the center of the character must be very close to the box
        // Since the character is 120px wide, this requires a significant overlap.
        const padding = 15;
        if (
          charAbsX > rect.left - padding && 
          charAbsX < rect.right + padding && 
          charAbsY > rect.top - padding && 
          charAbsY < rect.bottom + padding
        ) {
          if (offer.owner === charType) {
            // Correct offer
            playSound(AUDIO_CORRECT);
            setSignedOffers(prev => {
              const next = { ...prev, [offer.id]: true };
              
              // Check if character has signed all their offers
              const charOffers = offers.filter(o => o.owner === charType);
              const signedCount = charOffers.filter(o => next[o.id]).length;
              
              if (signedCount === charOffers.length) {
                setCharacterStatus(s => ({ ...s, [charType]: 'signed' }));
                setFeedback({ type: 'success', message: 'Đã ký kết thành công!' });
              } else {
                setFeedback({ type: 'success', message: 'Đã nhận 1 đề nghị!' });
              }
              
              return next;
            });
          } else {
            // Wrong offer - Use a ref-based cooldown for strict penalty control
            const now = Date.now();
            if (now - lastPenaltyTime.current > 2000) {
              lastPenaltyTime.current = now;
              playSound(AUDIO_WRONG);
              setTimeLeft(prev => Math.max(0, prev - 5));
              setFeedback({ type: 'error', message: 'Sai đối tượng! -5 giây' });
            }
          }
        }
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }

      if (activePopup || isGameOver) return;

      const move = (prev: { x: number, y: number }) => {
        let next = { ...prev };
        switch (e.key) {
          case 'ArrowUp': next = { ...prev, y: prev.y - step }; break;
          case 'ArrowDown': next = { ...prev, y: prev.y + step }; break;
          case 'ArrowLeft': next = { ...prev, x: prev.x - step }; break;
          case 'ArrowRight': next = { ...prev, x: prev.x + step }; break;
          default: return prev;
        }
        
        // Check collision after move
        checkCollision(next, selected);
        return next;
      };

      if (selected === 'anh') {
        setPos(move);
      } else if (selected === 'debeers') {
        setPos2(move);
      } else if (selected === 'duc') {
        setPos3(move);
      } else {
        setPos4(move);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePopup, selected, signedOffers, isActive, isGameOver]);

  const resetPosition = () => {
    setPos({ x: -300, y: 0 });
    setPos2({ x: -100, y: 0 });
    setPos3({ x: 100, y: 0 });
    setPos4({ x: 300, y: 0 });
  };

  const handleContinue = () => {
    // Notify the parent system that Phase 2 is complete with the results
    onComplete({
      characterStatus,
      signedOffers,
      isVictory: Object.values(characterStatus).every(status => status === 'signed'),
      remainingTime: timeLeft
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 overflow-hidden font-serif selection:bg-[#a3b18a]/30 bg-cover bg-center bg-no-repeat" style={{ 
      backgroundImage: 'url("https://narrow-moccasin-xhqmhyjooo.edgeone.app/nengamephase2.jpg")' 
    }}>



      {/* Feedback Message */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className={`fixed top-32 left-1/2 z-50 px-6 py-2 rounded-full font-bold shadow-lg border-2 ${
              feedback.type === 'success' ? 'bg-green-500/90 border-green-200 text-white' : 'bg-red-500/90 border-red-200 text-white'
            }`}
          >
            {feedback.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Countdown Timer */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-40">
        <div className="bg-[#344e41]/90 backdrop-blur-md px-8 py-3 rounded-2xl border-2 border-[#fdfcf0]/30 shadow-2xl flex flex-col items-center min-w-[160px]">
          <span className="text-[#fdfcf0]/60 text-[10px] font-bold uppercase tracking-[3px] mb-1">Thời gian còn lại</span>
          <span className={`text-[#fdfcf0] text-4xl font-mono font-bold tabular-nums drop-shadow-sm ${timeLeft <= 30 ? 'text-red-400 animate-pulse' : ''}`}>
            {formatTime(timeLeft)}
          </span>
        </div>
      </div>

      {/* Offer Boxes */}
      {offers.map((offer) => (
        <div 
          key={offer.id}
          id={`offer-${offer.id}`}
          className={`absolute z-10 bg-[#fdfcf0]/95 backdrop-blur-sm p-3 rounded-lg shadow-md border-l-4 w-[220px] transform ${offer.rotate} hover:rotate-0 transition-all cursor-default ${
            signedOffers[offer.id] ? 'opacity-30 grayscale scale-95 border-green-500' : 'border-[#606c38]'
          }`}
          style={offer.pos}
        >
          <h4 className="text-[#344e41] text-[10px] font-bold uppercase tracking-widest mb-1 opacity-60">
            {signedOffers[offer.id] ? 'Signed' : 'Offer'}
          </h4>
          <p className="text-[#1b2a1e] text-base font-bold leading-tight">
            {offer.text}
          </p>
        </div>
      ))}


      {/* Character 1: Đế Quốc Anh */}
      <motion.div
        animate={{ x: pos.x, y: pos.y }}
        transition={{ type: 'spring', stiffness: 150, damping: 20 }}
        className={`absolute inset-0 flex items-center justify-center pointer-events-none ${selected === 'anh' ? 'z-30' : 'z-20'}`}
      >
        <div 
          className={`flex flex-col items-center pointer-events-auto transition-all cursor-pointer ${selected === 'anh' ? 'scale-110' : 'scale-90 opacity-60'}`}
          onClick={() => setSelected('anh')}
        >
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setActivePopup('anh');
            }}
            className={`text-[#fdfcf0] text-lg font-serif font-bold mb-2 tracking-wide drop-shadow-md px-4 py-1 rounded-lg backdrop-blur-sm border italic cursor-pointer transition-all ${
              characterStatus.anh === 'signed' ? 'bg-green-700 border-green-300' : (selected === 'anh' ? 'bg-[#344e41] border-white/40' : 'bg-[#344e41]/60 border-white/10')
            }`}
          >
            {characterStatus.anh === 'signed' ? '✓ Đế Quốc Anh' : 'Đế Quốc Anh'}
          </button>
          <img
            src="https://www.image2url.com/r2/default/images/1776174521224-68649003-dccf-4389-8bb0-139f3074e580.png"
            alt="Đế Quốc Anh"
            className={`w-[120px] h-auto drop-shadow-[0_20px_40px_rgba(0,0,0,0.3)] select-none cursor-grab active:cursor-grabbing ${selected === 'anh' ? 'ring-2 ring-[#fdfcf0]/50 rounded-xl' : ''} ${characterStatus.anh === 'signed' ? 'brightness-110 sepia-[0.3] hue-rotate-[90deg]' : ''}`}
            referrerPolicy="no-referrer"
            draggable={false}
          />
        </div>
      </motion.div>

      {/* Character 2: Nghiệp đoàn De Beers */}
      <motion.div
        animate={{ x: pos2.x, y: pos2.y }}
        transition={{ type: 'spring', stiffness: 150, damping: 20 }}
        className={`absolute inset-0 flex items-center justify-center pointer-events-none ${selected === 'debeers' ? 'z-30' : 'z-20'}`}
      >
        <div 
          className={`flex flex-col items-center pointer-events-auto transition-all cursor-pointer ${selected === 'debeers' ? 'scale-110' : 'scale-90 opacity-60'}`}
          onClick={() => setSelected('debeers')}
        >
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setActivePopup('debeers');
            }}
            className={`text-[#fdfcf0] text-lg font-serif font-bold mb-2 tracking-wide drop-shadow-md px-4 py-1 rounded-lg backdrop-blur-sm border italic cursor-pointer transition-all ${
              characterStatus.debeers === 'signed' ? 'bg-green-700 border-green-300' : (selected === 'debeers' ? 'bg-[#344e41] border-white/40' : 'bg-[#344e41]/60 border-white/10')
            }`}
          >
            {characterStatus.debeers === 'signed' ? '✓ Nghiệp đoàn De Beers' : 'Nghiệp đoàn De Beers'}
          </button>
          <img
            src="https://www.image2url.com/r2/default/images/1776174527863-6543df9b-b8dc-4350-98e3-83c4e0dabd70.png"
            alt="Nghiệp đoàn De Beers"
            className={`w-[120px] h-auto drop-shadow-[0_20px_40px_rgba(0,0,0,0.3)] select-none cursor-grab active:cursor-grabbing ${selected === 'debeers' ? 'ring-2 ring-[#fdfcf0]/50 rounded-xl' : ''} ${characterStatus.debeers === 'signed' ? 'brightness-110 sepia-[0.3] hue-rotate-[90deg]' : ''}`}
            referrerPolicy="no-referrer"
            draggable={false}
          />
        </div>
      </motion.div>

      {/* Character 3: Nhóm Kỹ sư & Ngân hàng Đức */}
      <motion.div
        animate={{ x: pos3.x, y: pos3.y }}
        transition={{ type: 'spring', stiffness: 150, damping: 20 }}
        className={`absolute inset-0 flex items-center justify-center pointer-events-none ${selected === 'duc' ? 'z-30' : 'z-20'}`}
      >
        <div 
          className={`flex flex-col items-center pointer-events-auto transition-all cursor-pointer ${selected === 'duc' ? 'scale-110' : 'scale-90 opacity-60'}`}
          onClick={() => setSelected('duc')}
        >
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setActivePopup('duc');
            }}
            className={`text-[#fdfcf0] text-lg font-serif font-bold mb-2 tracking-wide drop-shadow-md px-4 py-1 rounded-lg backdrop-blur-sm border italic cursor-pointer transition-all ${
              characterStatus.duc === 'signed' ? 'bg-green-700 border-green-300' : (selected === 'duc' ? 'bg-[#344e41] border-white/40' : 'bg-[#344e41]/60 border-white/10')
            }`}
          >
            {characterStatus.duc === 'signed' ? '✓ Nhóm Kỹ sư & Ngân hàng Đức' : 'Nhóm Kỹ sư & Ngân hàng Đức'}
          </button>
          <img
            src="https://www.image2url.com/r2/default/images/1776174523704-05dbc548-29c2-4935-a3c4-acbba76e8daf.png"
            alt="Nhóm Kỹ sư & Ngân hàng Đức"
            className={`w-[120px] h-auto drop-shadow-[0_20px_40px_rgba(0,0,0,0.3)] select-none cursor-grab active:cursor-grabbing ${selected === 'duc' ? 'ring-2 ring-[#fdfcf0]/50 rounded-xl' : ''} ${characterStatus.duc === 'signed' ? 'brightness-110 sepia-[0.3] hue-rotate-[90deg]' : ''}`}
            referrerPolicy="no-referrer"
            draggable={false}
          />
        </div>
      </motion.div>

      {/* Character 4: Liên minh Chủ mỏ Mỹ */}
      <motion.div
        animate={{ x: pos4.x, y: pos4.y }}
        transition={{ type: 'spring', stiffness: 150, damping: 20 }}
        className={`absolute inset-0 flex items-center justify-center pointer-events-none ${selected === 'my' ? 'z-30' : 'z-20'}`}
      >
        <div 
          className={`flex flex-col items-center pointer-events-auto transition-all cursor-pointer ${selected === 'my' ? 'scale-110' : 'scale-90 opacity-60'}`}
          onClick={() => setSelected('my')}
        >
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setActivePopup('my');
            }}
            className={`text-[#fdfcf0] text-lg font-serif font-bold mb-2 tracking-wide drop-shadow-md px-4 py-1 rounded-lg backdrop-blur-sm border italic cursor-pointer transition-all ${
              characterStatus.my === 'signed' ? 'bg-green-700 border-green-300' : (selected === 'my' ? 'bg-[#344e41] border-white/40' : 'bg-[#344e41]/60 border-white/10')
            }`}
          >
            {characterStatus.my === 'signed' ? '✓ Liên minh Chủ mỏ Mỹ' : 'Liên minh Chủ mỏ Mỹ'}
          </button>
          <img
            src="https://www.image2url.com/r2/default/images/1776174525273-e11dcbf0-819f-4335-bf3b-566634068cdb.png"
            alt="Liên minh Chủ mỏ Mỹ"
            className={`w-[120px] h-auto drop-shadow-[0_20px_40px_rgba(0,0,0,0.3)] select-none cursor-grab active:cursor-grabbing ${selected === 'my' ? 'ring-2 ring-[#fdfcf0]/50 rounded-xl' : ''} ${characterStatus.my === 'signed' ? 'brightness-110 sepia-[0.3] hue-rotate-[90deg]' : ''}`}
            referrerPolicy="no-referrer"
            draggable={false}
          />
        </div>
      </motion.div>

      {/* Popup Modal */}
      <AnimatePresence>
        {activePopup === 'anh' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-[#fdfcf0] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border-l-8 border-[#344e41] flex flex-col max-h-[85vh]"
            >
              {/* Close Button */}
              <button 
                onClick={() => setActivePopup(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 transition-colors cursor-pointer text-[#344e41] z-10"
              >
                <X size={24} />
              </button>

              <div className="p-8 pt-10 overflow-y-auto flex-1 custom-scrollbar">
                <h2 className="text-[#344e41] text-2xl font-bold mb-1">Đế Quốc Anh (The British Empire)</h2>
                <p className="text-[#606c38] text-sm font-medium mb-6 italic">Điều khiển bằng các phím mũi tên ←↑↓→</p>
                
                <div className="space-y-6 text-[#1b2a1e] leading-relaxed">
                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Đặc điểm & Điều kiện thuyết phục:
                    </h3>
                    <div className="pl-4 space-y-2">
                      <p><span className="font-bold text-[#606c38]">+ Đặc điểm:</span> Đại diện cho chính phủ thực dân, ưu tiên quyền kiểm soát chính trị và hạ tầng cốt lõi để vận chuyển tài nguyên về chính quốc.</p>
                      <p><span className="font-bold text-[#606c38]">+ Điều kiện thuyết phục:</span> Phải chứng minh được sự trung thành và khả năng kết nối vùng nội địa với cảng biển.</p>
                    </div>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Quyền lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Bảo hộ Hoàng gia"</span> – Tăng 20% sản lượng khai thác ở Phase 3 do có luật pháp ổn định và quân đội bảo vệ mỏ.
                    </p>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Bất lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Thuế thuộc địa"</span> – Trừ 1 kim cương/10 giây trong Phase 3
                    </p>
                  </section>
                </div>
              </div>
              
              <div className="bg-[#344e41] p-4 text-center">
                <button 
                  onClick={() => setActivePopup(null)}
                  className="text-[#fdfcf0] font-bold text-sm tracking-widest uppercase cursor-pointer hover:opacity-80 transition-opacity"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {activePopup === 'debeers' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-[#fdfcf0] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border-l-8 border-[#344e41] flex flex-col max-h-[85vh]"
            >
              {/* Close Button */}
              <button 
                onClick={() => setActivePopup(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 transition-colors cursor-pointer text-[#344e41] z-10"
              >
                <X size={24} />
              </button>

              <div className="p-8 pt-10 overflow-y-auto flex-1 custom-scrollbar">
                <h2 className="text-[#344e41] text-2xl font-bold mb-1">Nghiệp đoàn De Beers (Cecil Rhodes)</h2>
                <p className="text-[#606c38] text-sm font-medium mb-6 italic">Điều khiển bằng các phím mũi tên ←↑↓→</p>
                
                <div className="space-y-6 text-[#1b2a1e] leading-relaxed">
                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Đặc điểm & Điều kiện thuyết phục:
                    </h3>
                    <div className="pl-4 space-y-2">
                      <p><span className="font-bold text-[#606c38]">Đặc điểm:</span> Thực dụng, chỉ quan tâm đến việc thâu tóm toàn bộ thị trường để kiểm soát giá kim cương toàn cầu.</p>
                      <p><span className="font-bold text-[#606c38]">Điều kiện thuyết phục:</span> Chấp nhận sự độc quyền và xóa sổ các đối thủ nhỏ lẻ.</p>
                    </div>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Quyền lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Vốn khổng lồ"</span> – Tặng ngay 50 vàng và 5 kim cương ngay sau khi ký kết
                    </p>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Bất lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Thâu tóm quyền lực"</span> – Giá mua vật phẩm/nâng cấp ở Phase 3 sẽ tăng 1.5 lần.
                    </p>
                  </section>
                </div>
              </div>
              
              <div className="bg-[#344e41] p-4 text-center">
                <button 
                  onClick={() => setActivePopup(null)}
                  className="text-[#fdfcf0] font-bold text-sm tracking-widest uppercase cursor-pointer hover:opacity-80 transition-opacity"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {activePopup === 'duc' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-[#fdfcf0] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border-l-8 border-[#344e41] flex flex-col max-h-[85vh]"
            >
              {/* Close Button */}
              <button 
                onClick={() => setActivePopup(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 transition-colors cursor-pointer text-[#344e41] z-10"
              >
                <X size={24} />
              </button>

              <div className="p-8 pt-10 overflow-y-auto flex-1 custom-scrollbar">
                <h2 className="text-[#344e41] text-2xl font-bold mb-1">Nhóm Kỹ sư & Ngân hàng Đức (German Capital)</h2>
                <p className="text-[#606c38] text-sm font-medium mb-6 italic">Điều khiển bằng các phím mũi tên ←↑↓→</p>
                
                <div className="space-y-6 text-[#1b2a1e] leading-relaxed">
                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Đặc điểm & Điều kiện thuyết phục:
                    </h3>
                    <div className="pl-4 space-y-2">
                      <p><span className="font-bold text-[#606c38]">Đặc điểm:</span> Ưu tiên hiệu suất, máy móc và sự chính xác. Họ muốn biến Nam Phi thành thị trường tiêu thụ thiết bị công nghiệp nặng của Đức.</p>
                      <p><span className="font-bold text-[#606c38]">Điều kiện thuyết phục:</span> Cam kết đầu tư vào công nghệ hiện đại và năng lượng.</p>
                    </div>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Quyền lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Công nghệ vượt trội"</span> – Tốc độ xây/ nâng cấp ở Phase 3 giảm 10 giây
                    </p>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Bất lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Chi phí bảo trì"</span> – Cứ mỗi 30 giây, người chơi thông báo bị trừ 10 vàng phí sửa chữa máy móc, nếu không sẽ bị dừng game 20 giây.
                    </p>
                  </section>
                </div>
              </div>
              
              <div className="bg-[#344e41] p-4 text-center">
                <button 
                  onClick={() => setActivePopup(null)}
                  className="text-[#fdfcf0] font-bold text-sm tracking-widest uppercase cursor-pointer hover:opacity-80 transition-opacity"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {activePopup === 'my' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-[#fdfcf0] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border-l-8 border-[#344e41] flex flex-col max-h-[85vh]"
            >
              {/* Close Button */}
              <button 
                onClick={() => setActivePopup(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 transition-colors cursor-pointer text-[#344e41] z-10"
              >
                <X size={24} />
              </button>

              <div className="p-8 pt-10 overflow-y-auto flex-1 custom-scrollbar">
                <h2 className="text-[#344e41] text-2xl font-bold mb-1">Liên minh Chủ mỏ Mỹ (American Mining Engineers)</h2>
                <p className="text-[#606c38] text-sm font-medium mb-6 italic">Điều khiển bằng các phím mũi tên ←↑↓→</p>
                
                <div className="space-y-6 text-[#1b2a1e] leading-relaxed">
                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Đặc điểm & Điều kiện thuyết phục:
                    </h3>
                    <div className="pl-4 space-y-2">
                      <p><span className="font-bold text-[#606c38]">Đặc điểm:</span> Tập trung vào kỹ thuật đào sâu và an toàn hầm mỏ. Họ mang đến những kỹ sư giỏi nhất thế giới để chinh phục độ sâu 4km.</p>
                      <p><span className="font-bold text-[#606c38]">Điều kiện thuyết phục:</span> Chú trọng vào quản lý nhân sự tay nghề cao và an toàn lao động.</p>
                    </div>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Quyền lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Tầm nhìn địa chất"</span> – Tăng gấp 1.5 lần số kim cương hiện tại
                    </p>
                  </section>

                  <section>
                    <h3 className="font-bold text-[#344e41] border-b border-[#a3b18a] pb-1 mb-2">
                      Bất lợi:
                    </h3>
                    <p className="pl-4">
                      <span className="font-bold text-[#606c38]">"Lương chuyên gia"</span> – Cuối Phase 3 sẽ bị trừ 15% tổng số điểm tích lũy để trả lương cho kỹ sư Mỹ.
                    </p>
                  </section>
                </div>
              </div>
              
              <div className="bg-[#344e41] p-4 text-center">
                <button 
                  onClick={() => setActivePopup(null)}
                  className="text-[#fdfcf0] font-bold text-sm tracking-widest uppercase cursor-pointer hover:opacity-80 transition-opacity"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isGameOver && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-[#fdfcf0] w-full max-w-2xl rounded-[2rem] shadow-2xl overflow-hidden border-t-8 border-[#344e41] flex flex-col max-h-[90vh]"
            >
              <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                <div className="text-center mb-8">
                  <h2 className="text-[#344e41] text-4xl font-bold mb-2">Tổng Kết Ký Kết</h2>
                  <p className="text-[#606c38] font-medium italic">
                    {Object.values(characterStatus).every(status => status === 'signed') 
                      ? "Chúc mừng! Bạn đã thuyết phục thành công tất cả nhà đầu tư."
                      : "Thời gian đã hết! Dưới đây là các nhà đầu tư bạn đã thuyết phục thành công."}
                  </p>
                </div>

                <div className="space-y-6">
                  {Object.entries(characterStatus).filter(([_, status]) => status === 'signed').length > 0 ? (
                    Object.entries(characterStatus)
                      .filter(([_, status]) => status === 'signed')
                      .map(([id, _]) => {
                        const details = investorDetails[id as keyof typeof investorDetails];
                        return (
                          <motion.div 
                            key={id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="bg-white/50 p-6 rounded-2xl border border-[#a3b18a]/30 shadow-sm"
                          >
                            <h3 className="text-[#344e41] text-xl font-bold mb-3 flex items-center gap-2">
                              <span className="w-2 h-6 bg-[#606c38] rounded-full" />
                              {details.name}
                            </h3>
                            <div className="space-y-3 pl-4">
                              <p className="text-[#1b2a1e]">
                                <span className="font-bold text-[#606c38]">Quyền lợi:</span> {details.benefit}
                              </p>
                              <p className="text-[#1b2a1e]">
                                <span className="font-bold text-[#c1121f]">Bất lợi:</span> {details.drawback}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })
                  ) : (
                    <div className="text-center py-12 bg-black/5 rounded-2xl border-2 border-dashed border-[#a3b18a]/30">
                      <p className="text-[#344e41] font-bold text-lg">Bạn chưa ký kết thành công với nhà đầu tư nào.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-[#344e41] p-6 flex gap-4 justify-center">
                <button 
                  onClick={handleContinue}
                  className="bg-[#fdfcf0] text-[#344e41] px-8 py-3 rounded-xl font-bold uppercase tracking-widest hover:bg-white transition-colors cursor-pointer shadow-lg"
                >
                  Tiếp tục
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}



