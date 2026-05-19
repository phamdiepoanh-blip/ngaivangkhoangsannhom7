/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from "motion/react";
import React, { useState, useEffect, useRef } from "react";
import { Settings, LogOut, Play, X, Volume2, Trophy, User } from "lucide-react";
import { db, collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp, signInAnonymously, auth, deleteDoc, doc, updateDoc, setDoc, increment } from "./firebase";
import GoldMinerGame from "./components/game1";
import NegotiationGame from "./components/game2";
import IndustrialMazeGame from "./components/game3";
import EraOfEnergyGame from "./components/game4";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  // We don't throw here to avoid crashing the whole app, but we log it clearly
}

interface PlayerData {
  id: string;
  username: string;
  gold: number;
  diamonds: number;
  totalScore: number;
}

export default function App() {
  const [currentScene, setCurrentScene] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [showUI, setShowUI] = useState(false);
  const [showLetter, setShowLetter] = useState(false);
  const [showMission, setShowMission] = useState(false);
  const [username, setUsername] = useState("");
  const [gold, setGold] = useState(0);
  const [diamonds, setDiamonds] = useState(0);
  const [players, setPlayers] = useState<PlayerData[]>([]);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [phase2Results, setPhase2Results] = useState<any>(null);
  
  const audioRef1 = useRef<HTMLAudioElement>(null);
  const audioRef2 = useRef<HTMLAudioElement>(null);
  const audioRef3 = useRef<HTMLAudioElement>(null);
  const audioRef4 = useRef<HTMLAudioElement>(null);
  const stampAudioRef = useRef<HTMLAudioElement>(null);
  const phase2AudioRef = useRef<HTMLAudioElement>(null);

  const cleanupPlayer = async (id: string | null) => {
    const targetId = id || currentPlayerId || localStorage.getItem("currentPlayerId");
    if (targetId) {
      const path = `players/${targetId}`;
      try {
        await deleteDoc(doc(db, "players", targetId));
        localStorage.removeItem("currentPlayerId");
        if (!id) setCurrentPlayerId(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    }
  };

  useEffect(() => {
    // Initial cleanup: check if there's a stale player ID from a previous session/refresh
    // This only runs once when the app starts
    const staleId = localStorage.getItem("currentPlayerId");
    if (staleId) {
      // Use a direct delete call to avoid state updates during mount
      deleteDoc(doc(db, "players", staleId))
        .then(() => localStorage.removeItem("currentPlayerId"))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    // Subscribe to leaderboard
    const q = query(collection(db, "players"), orderBy("totalScore", "desc"), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const playersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PlayerData[];
      setPlayers(playersData);

      // Temporary cleanup for incorrect entry noted by user
      playersData.forEach(p => {
        // Broaden matching to ensure we catch the entry shown in the screenshot
        const isMatch = (p.username === "l" || p.username === "1" || p.username?.trim() === "l") && 
                       (p.totalScore === 39 || p.totalScore === 21);
        
        if (isMatch || (p.gold === 19 && p.diamonds === 2 && p.totalScore === 39)) {
          deleteDoc(doc(db, "players", p.id)).then(() => {
            console.log("Deleted incorrect entry:", p.id);
          }).catch(err => {
            console.error("Failed to delete entry:", err);
          });
        }
      });
    });

    // Handle tab close or refresh
    const handleUnload = () => {
      if (currentPlayerId) {
        const playerRef = doc(db, "players", currentPlayerId);
        deleteDoc(playerRef).catch(() => {});
      }
    };

    window.addEventListener("beforeunload", handleUnload);

    return () => {
      unsubscribe();
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [currentPlayerId]);

  useEffect(() => {
    if (audioRef1.current) audioRef1.current.volume = volume;
    if (audioRef2.current) audioRef2.current.volume = volume;
    if (audioRef3.current) audioRef3.current.volume = volume;
    if (audioRef4.current) audioRef4.current.volume = volume;
    if (stampAudioRef.current) stampAudioRef.current.volume = volume;
    if (phase2AudioRef.current) phase2AudioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    // Show UI after a short delay for dramatic effect
    const timer = setTimeout(() => setShowUI(true), 1000);
    
    // Attempt to auto-play audio based on current scene
    const playCurrentSceneAudio = () => {
      // Background music for scene 1
      if (currentScene === 1 && audioRef1.current) {
        audioRef1.current.play().catch(() => {});
      }
      // Background music for login/intro scenes
      if (currentScene >= 2 && currentScene <= 4 && audioRef2.current) {
        audioRef2.current.play().catch(() => {});
      }
      // Background music for preparation
      if ((currentScene === 5 || currentScene === 6) && audioRef4.current) {
        audioRef4.current.play().catch(() => {});
      }
      // Phase 2 background music
      if ((currentScene === 9 || currentScene === 10) && phase2AudioRef.current) {
        phase2AudioRef.current.play().catch(() => {});
      }
    };

    playCurrentSceneAudio();
    
    // Also listen for first click to overcome browser autoplay blocks
    window.addEventListener('click', playCurrentSceneAudio, { once: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', playCurrentSceneAudio);
    };
  }, [currentScene]);

  const handleStartGame = () => {
    if (audioRef1.current) {
      const startVolume = audioRef1.current.volume;
      const fadeOut = setInterval(() => {
        if (audioRef1.current && audioRef1.current.volume > 0.1) {
          audioRef1.current.volume -= 0.1;
        } else {
          if (audioRef1.current) {
            audioRef1.current.pause();
            audioRef1.current.volume = startVolume;
          }
          clearInterval(fadeOut);
          setCurrentScene(2);
          setShowLetter(true);
          // Play scene 2 music
          setTimeout(() => {
            if (audioRef2.current) {
              audioRef2.current.currentTime = 0;
              audioRef2.current.play().catch(() => {});
            }
          }, 500);
        }
      }, 100);
    } else {
      setCurrentScene(2);
      setShowLetter(true);
    }
  };

  const handleNext = () => {
    setShowLetter(false);
    stopAllMusic();
    setCurrentScene(3);
  };

  const handleLogin = async () => {
    const trimmedName = username.trim();
    if (!trimmedName || isLoggingIn) return;
    
    if (trimmedName.length > 20) {
      alert("Tên quá dài (tối đa 20 ký tự)");
      return;
    }
    
    setIsLoggingIn(true);
    
    if (stampAudioRef.current) {
      stampAudioRef.current.play().catch(() => {});
    }

    try {
      const docRef = await addDoc(collection(db, "players"), {
        username: username.trim(),
        gold: 0,
        diamonds: 0,
        totalScore: 0,
        createdAt: serverTimestamp()
      });
      const newId = docRef.id;
      setCurrentPlayerId(newId);
      localStorage.setItem("currentPlayerId", newId);
      setCurrentScene(4); // Move to next scene (game phase)
      
      // Stop login music if any (though usually it's silent or scene 2 music stopped)
      // Play scene 4 music
      setTimeout(() => {
        if (audioRef3.current) {
          audioRef3.current.play().catch(() => {});
        }
      }, 1000);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "players");
      alert("Có lỗi xảy ra khi đăng ký. Vui lòng thử lại!");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleScene4Click = () => {
    stopAllMusic();
    setCurrentScene(5); // Transition to Scene 5
    setTimeout(() => {
      if (audioRef4.current) {
        audioRef4.current.currentTime = 0;
        audioRef4.current.play().catch(() => {});
      }
    }, 500);
  };

  const handleScene5Click = () => {
    stopAllMusic();
    setCurrentScene(6); // Transition to Scene 6
  };

  const stopAllMusic = () => {
    [audioRef1, audioRef2, audioRef3, audioRef4, phase2AudioRef].forEach(ref => {
      if (ref.current) {
        ref.current.pause();
        ref.current.currentTime = 0;
      }
    });
  };

  const handleStartPhase1 = () => {
    stopAllMusic();
    setCurrentScene(7); // Transition to Scene 7 (actual gameplay)
  };

  const handleScoreUpdate = async (addedGold: number, addedDiamonds: number) => {
    // Update local state independently
    setGold(prev => prev + addedGold);
    setDiamonds(prev => prev + addedDiamonds);
    
    // Update Firebase for leaderboard using the increments to avoid race conditions
    if (currentPlayerId) {
      const playerRef = doc(db, "players", currentPlayerId);
      // We calculate the new total score increment as well
      const addedTotal = addedGold + addedDiamonds;
      
      // Use setDoc with merge: true to ensure the document exists (handles case where it might have been cleaned up)
      setDoc(playerRef, {
        gold: increment(addedGold),
        diamonds: increment(addedDiamonds),
        totalScore: increment(addedTotal),
        username: username || "Player",
        lastUpdate: serverTimestamp()
      }, { merge: true }).catch((err) => {
        console.warn("Leaderboard sync failed:", err);
      });
    }
  };

  const handleGameOver = async (finalGold: number, finalDiamonds: number) => {
    // The finalGold and finalDiamonds from GoldMinerGame are the total accumulated in that session
    setGold(finalGold);
    setDiamonds(finalDiamonds);
    
    // Final update to Firebase
    if (currentPlayerId) {
      try {
        const playerRef = doc(db, "players", currentPlayerId);
        // Use setDoc with merge: true to avoid "No document to update" errors
        await setDoc(playerRef, {
          gold: finalGold,
          diamonds: finalDiamonds,
          totalScore: finalGold + finalDiamonds,
          username: username || "Player",
          lastUpdate: serverTimestamp()
        }, { merge: true });
      } catch (error) {
        // If final update fails, we still show the local summary
        handleFirestoreError(error, OperationType.UPDATE, `players/${currentPlayerId}`);
      }
    }

    // Move to summary scene
    setCurrentScene(8);
  };

  const handlePhase2Complete = (results: any) => {
    stopAllMusic();
    setPhase2Results(results);
    setCurrentScene(12); // Transition directly to Phase 3
    console.log("Phase 2 Complete:", results);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black font-display">
      {/* Resource Display (Visible from Scene 5 onwards, except during Phase 1 gameplay) */}
      <AnimatePresence>
        {currentScene >= 5 && currentScene !== 7 && currentScene !== 10 && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-20 z-[70] flex gap-4"
          >
            <div className="bg-black/60 backdrop-blur-md border border-gold/30 px-4 py-2 rounded-lg flex items-center gap-3 shadow-[0_0_20px_rgba(212,175,55,0.2)]">
              <div className="w-8 h-8 bg-gold/20 rounded-full flex items-center justify-center">
                <div className="w-4 h-4 bg-gold rotate-45 shadow-[0_0_10px_#D4AF37]" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gold/60 uppercase font-bold leading-none mb-1">Vàng</span>
                <span className="text-white font-mono font-bold leading-none">{gold.toLocaleString()}</span>
              </div>
            </div>

            <div className="bg-black/60 backdrop-blur-md border border-blue-400/30 px-4 py-2 rounded-lg flex items-center gap-3 shadow-[0_0_20px_rgba(96,165,250,0.2)]">
              <div className="w-8 h-8 bg-blue-400/20 rounded-full flex items-center justify-center">
                <div className="w-4 h-4 bg-blue-400 rotate-45 shadow-[0_0_10px_#60A5FA]" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-blue-400/60 uppercase font-bold leading-none mb-1">Kim cương</span>
                <span className="text-white font-mono font-bold leading-none">{diamonds.toLocaleString()}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {currentScene === 1 ? (
          <motion.div 
            key="scene1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full h-full"
          >
            {/* Background Image Scene 1 */}
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-[10s] scale-110"
              style={{ 
                backgroundImage: `url('https://bizweb.dktcdn.net/100/020/321/products/nam-phi.png?v=1730966956683')`,
                filter: 'brightness(0.6) contrast(1.2)'
              }}
            />
            
            {/* Overlay for depth */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />

            {/* Title */}
            <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4">
              <motion.div
                initial={{ opacity: 0, y: -50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 2, ease: "easeOut" }}
                className="mb-16"
              >
                <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)]">
                  <span className="block text-gold mb-2">NGAI VÀNG</span>
                  <span className="block text-white">KHOÁNG SẢN</span>
                </h1>
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ delay: 1.5, duration: 1.5 }}
                  className="h-1 bg-gold mx-auto mt-4 shadow-[0_0_15px_#D4AF37]"
                />
              </motion.div>

              {/* Buttons Container */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: showUI ? 1 : 0 }}
                transition={{ duration: 1.5 }}
                className="flex flex-col gap-6 w-full max-w-xs"
              >
                <MenuButton 
                  onClick={handleStartGame}
                  icon={<Play className="w-5 h-5" />}
                  label="START GAME"
                  primary
                />
                <MenuButton 
                  onClick={() => setShowSettings(true)}
                  icon={<Settings className="w-5 h-5" />}
                  label="CÀI ĐẶT"
                />
                <MenuButton 
                  onClick={() => {
                    cleanupPlayer(null);
                    // In a real web app, we can't truly "exit" the browser tab easily, 
                    // but we can reset the game state.
                    window.location.reload();
                  }}
                  icon={<LogOut className="w-5 h-5" />}
                  label="THOÁT"
                />
              </motion.div>
            </div>
          </motion.div>
        ) : currentScene === 2 ? (
          <motion.div 
            key="scene2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full h-full"
          >
            {/* Background Image Scene 2 */}
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ 
                backgroundImage: `url('https://nhatotravel.vn/wp-content/uploads/2024/11/thung-lung-dep-o-chau-phi.jpg')`,
                filter: 'brightness(0.8)'
              }}
            />

            <AnimatePresence>
              {showLetter && (
                <motion.div 
                  initial={{ scale: 0, rotate: -45, y: 500, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, y: 0, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0, y: -200 }}
                  transition={{ type: "spring", damping: 15, stiffness: 100, duration: 1.5 }}
                  className="relative z-30 flex items-center justify-center h-full p-4"
                >
                  <div className="relative w-full max-w-2xl bg-[#f4e4bc] p-8 md:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-8 border-[#d4c49c] rounded-sm">
                    {/* Letter Content */}
                    <div className="font-letter text-[#3d2b1f] leading-relaxed">
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.5, duration: 1 }}
                      >
                        <p className="text-xl md:text-2xl mb-6 italic font-bold text-center border-b border-[#3d2b1f]/20 pb-4 tracking-wide">
                          THƯ NGỎ GỬI CÁC LÃNH ĐẠO ĐẶC KHU
                        </p>
                        <p className="text-lg md:text-xl mb-4 text-justify">
                          Người chơi vào vai các <span className="font-bold">"Lãnh đạo Đặc khu"</span>. Nhiệm vụ của bạn là dẫn dắt khu vực của mình thoát khỏi cảnh nghèo đói, vượt qua các cuộc xung đột sắc tộc và địa chính trị để chiếm lĩnh <span className="font-bold">"ngai vàng"</span> khoáng sản toàn cầu.
                        </p>
                        <p className="text-lg md:text-xl text-justify">
                          Nhóm chiến thắng là nhóm không chỉ đào được nhiều quặng nhất, mà còn phải xây dựng được một đế chế công nghiệp bền vững nhất.
                        </p>
                      </motion.div>
                    </div>

                    {/* Next Button */}
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 3, duration: 0.5 }}
                      className="mt-10 flex justify-center"
                    >
                      <button 
                        onClick={handleNext}
                        className="px-10 py-3 bg-[#3d2b1f] text-[#f4e4bc] hover:bg-[#5a4030] transition-colors tracking-[0.3em] font-bold text-sm shadow-lg"
                      >
                        NEXT
                      </button>
                    </motion.div>

                    {/* Decorative Stamp */}
                    <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-[#a63d2d] rounded-full flex items-center justify-center border-4 border-[#8a2e22] shadow-lg rotate-12">
                      <span className="text-white font-bold text-xs text-center leading-tight">OFFICIAL<br/>SEAL</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : currentScene === 3 ? (
          <motion.div 
            key="scene3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full h-full flex items-center justify-center"
          >
            {/* Background Image Scene 3 */}
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ 
                backgroundImage: `url('https://pixabay.com/images/download/cocoparisienne-elephant-skin-245071_1920.jpg')`,
                filter: 'brightness(0.7)'
              }}
            />

            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="relative z-10 w-full max-w-md p-8"
            >
              <div className="bg-[#2a1a0a]/80 backdrop-blur-sm border-4 border-[#4a3a2a] p-8 shadow-2xl rounded-lg">
                <h2 className="text-2xl text-gold mb-6 text-center tracking-widest font-bold">ĐĂNG KÝ DANH TÍNH</h2>
                <p className="text-white/70 text-sm mb-4 text-center italic">Nhập danh xưng Lãnh đạo Đặc khu của bạn</p>
                
                <div className="relative group mb-8">
                  <input 
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Tên lãnh đạo..."
                    className="w-full bg-[#1a0a00] border-4 border-[#3d2b1f] p-4 text-white font-letter text-xl focus:outline-none focus:border-gold transition-colors placeholder:text-white/20"
                  />
                  {/* Wood texture simulation with borders */}
                  <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-white/20" />
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-white/20" />
                </div>

                <div className="flex justify-center">
                  <motion.button
                    whileHover={!isLoggingIn ? { scale: 1.1, rotate: 5 } : {}}
                    whileTap={!isLoggingIn ? { scale: 0.9 } : {}}
                    onClick={handleLogin}
                    disabled={isLoggingIn}
                    className={`relative w-24 h-24 group ${isLoggingIn ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {/* Wax Stamp Button */}
                    <div className="absolute inset-0 bg-[#a63d2d] rounded-full border-4 border-[#8a2e22] shadow-[0_5_15_rgba(0,0,0,0.5)] flex items-center justify-center">
                      <span className="text-white font-black text-lg tracking-tighter">
                        {isLoggingIn ? "..." : "START"}
                      </span>
                    </div>
                    {/* Stamp texture */}
                    <div className="absolute inset-2 border-2 border-white/10 rounded-full pointer-events-none" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : currentScene === 4 ? (
          <motion.div 
            key="scene4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleScene4Click}
            className="relative w-full h-full flex items-center justify-center cursor-pointer"
          >
            {/* Background Image Scene 4 */}
            <motion.div 
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              transition={{ duration: 10, ease: "linear" }}
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ 
                backgroundImage: `url('https://convenient-blue-1zcsrd6lq9.edgeone.app/nen_scene4.png')`,
              }}
            />
            
            {/* Dark overlay for text readability */}
            <div className="absolute inset-0 bg-black/30" />

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 2 }}
              className="relative z-10 w-full h-full flex flex-col justify-end items-center pb-24 px-6 pointer-events-none"
            >
              <h2 className="text-2xl md:text-4xl text-white font-letter italic tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] text-center max-w-4xl">
                "Nam Phi nghèo khó, hoang sơ trước năm 1867"
              </h2>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ delay: 4, duration: 2, repeat: Infinity }}
                className="mt-8 text-white/40 text-[10px] tracking-[0.4em] uppercase font-sans"
              >
                Chạm để tiếp tục
              </motion.p>
            </motion.div>
          </motion.div>
        ) : currentScene === 5 ? (
          <motion.div 
            key="scene5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleScene5Click}
            className="relative w-full h-full flex items-center justify-center cursor-pointer"
          >
            {/* Background Image Scene 5 */}
            <motion.div 
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              transition={{ duration: 10, ease: "linear" }}
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ 
                backgroundImage: `url('https://evolutionary-black-hche1i7vuh.edgeone.app/nen-scene5.png')`,
              }}
            />
            
            {/* Dark overlay for text readability */}
            <div className="absolute inset-0 bg-black/40" />

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 2 }}
              className="relative z-10 w-full h-full flex flex-col justify-end items-center pb-24 px-6 pointer-events-none"
            >
              <h2 className="text-2xl md:text-3xl text-white font-letter italic tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] text-center max-w-5xl leading-relaxed">
                “Sự kiện phát hiện kim cương tại Kimberley (1867) và vàng tại Witwatersrand (1886) đã thay đổi số phận của Nam Phi”
              </h2>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ delay: 5, duration: 2, repeat: Infinity }}
                className="mt-8 text-white/40 text-[10px] tracking-[0.4em] uppercase font-sans"
              >
                Chạm để tiếp tục
              </motion.p>
            </motion.div>
          </motion.div>
        ) : currentScene === 6 ? (
          <motion.div 
            key="scene6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full h-full flex flex-col items-center justify-center"
          >
            {/* Background Image Scene 6 */}
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ 
                backgroundImage: `url('https://nhatotravel.vn/wp-content/uploads/2024/11/Khoang-san-chinh-cua-Cong-hoa-Nam-Phi-Vang.jpg')`,
                filter: 'brightness(0.6)'
              }}
            />
            
            {/* Overlay */}
            <div className="absolute inset-0 bg-black/40" />

            <div className="relative z-10 flex flex-col items-center text-center px-4">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1 }}
                className="mb-12"
              >
                <h2 className="text-gold text-2xl md:text-3xl tracking-[0.5em] font-bold mb-4 drop-shadow-[0_0_15px_rgba(212,175,55,0.5)]">PHASE 1</h2>
                <h1 className="text-white text-5xl md:text-7xl font-black tracking-tighter drop-shadow-[0_5px_15px_rgba(0,0,0,0.8)]">
                  CƠN SỐT KHOÁNG SẢN
                </h1>
                <div className="h-1 w-full bg-gradient-to-r from-transparent via-gold to-transparent mt-6" />
              </motion.div>

              <div className="flex flex-col gap-6 w-full max-w-xs">
                <MenuButton 
                  onClick={() => setShowMission(true)}
                  icon={<Settings className="w-5 h-5" />}
                  label="NHIỆM VỤ"
                />
                <MenuButton 
                  onClick={handleStartPhase1}
                  icon={<Play className="w-5 h-5" />}
                  label="SẴN SÀNG"
                  primary
                />
              </div>
            </div>

            {/* Mission Modal */}
            <AnimatePresence>
              {showMission && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    className="relative w-full max-w-2xl bg-[#1a1a1a] border-2 border-gold/30 p-8 md:p-12 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-y-auto max-h-[90vh]"
                  >
                    <button 
                      onClick={() => setShowMission(false)}
                      className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>

                    <h3 className="text-3xl text-gold mb-8 tracking-widest text-center font-bold">CHI TIẾT NHIỆM VỤ</h3>

                    <div className="space-y-6 text-white/90 font-sans leading-relaxed">
                      <p className="text-lg italic text-gold/80 border-l-4 border-gold pl-4">
                        "Trong vai Lãnh đạo Đặc khu, hãy khai thác tối đa tài nguyên để xây dựng đế chế."
                      </p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                          <h4 className="text-gold font-bold flex items-center gap-2">
                            <div className="w-2 h-2 bg-gold rotate-45" />
                            ĐIỀU KHIỂN
                          </h4>
                          <p className="text-sm">Nhấn Chuột trái (hoặc chạm màn hình) tại bất kỳ vị trí nào để phóng móc gắp.</p>
                          
                          <h4 className="text-gold font-bold flex items-center gap-2">
                            <div className="w-2 h-2 bg-gold rotate-45" />
                            MỤC TIÊU
                          </h4>
                          <p className="text-sm">Nhắm chuẩn xác vào Vàng và Kim cương để kéo chúng lên.</p>
                        </div>

                        <div className="space-y-4">
                          <h4 className="text-gold font-bold flex items-center gap-2">
                            <div className="w-2 h-2 bg-gold rotate-45" />
                            ĐIỂM SỐ
                          </h4>
                          <ul className="text-sm space-y-2">
                            <li className="flex items-center gap-2">💎 <span className="font-bold text-blue-400">Kim cương:</span> +2 kim cương</li>
                            <li className="flex items-center gap-2">💰 <span className="font-bold text-gold">Vàng to:</span> +5 vàng</li>
                            <li className="flex items-center gap-2">🪙 <span className="font-bold text-gold/80">Vàng nhỏ:</span> +3 vàng</li>
                            <li className="flex items-center gap-2">🪨 <span className="font-bold text-gray-400">Đá vụn:</span> +1 vàng (Nặng, kéo chậm)</li>
                          </ul>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-white/10">
                        <p className="text-sm"><span className="text-gold font-bold">Thời gian:</span> Bạn chỉ có 120 giây để thu thập.</p>
                        <p className="text-sm mt-2 italic text-white/60">
                          <span className="text-gold font-bold not-italic">Lưu ý:</span> Hãy ưu tiên Kim cương để tích lũy ngân sách cho các cuộc đàm phán chính trị ở Phase sau!
                        </p>
                      </div>
                    </div>

                    <div className="mt-10">
                      <button 
                        onClick={() => setShowMission(false)}
                        className="w-full py-4 bg-gold text-black font-bold hover:bg-white transition-all duration-300 tracking-[0.3em] text-sm"
                      >
                        ĐÃ HIỂU
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : currentScene === 7 ? (
          <motion.div 
            key="scene7"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full h-full"
          >
            <GoldMinerGame 
              volume={volume} 
              onGameOver={handleGameOver}
              onScoreUpdate={handleScoreUpdate}
            />
          </motion.div>
        ) : currentScene === 8 ? (
          <motion.div 
            key="scene8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative w-full h-full flex flex-col items-center justify-center bg-black/90"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center"
            >
              <Trophy className="w-20 h-20 text-gold mx-auto mb-6" />
              <h2 className="text-4xl text-gold mb-2 uppercase tracking-widest font-bold">KẾT THÚC GIAI ĐOẠN 1</h2>
              <p className="text-white/60 mb-12 italic">Bạn đã hoàn thành việc tích lũy tài nguyên ban đầu.</p>
              
              <div className="flex gap-8 justify-center mb-12">
                <div className="flex flex-col items-center">
                  <span className="text-gold/60 text-xs uppercase mb-2">Tổng Vàng</span>
                  <span className="text-white text-4xl font-mono font-bold">{gold}</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-blue-400/60 text-xs uppercase mb-2">Tổng Kim Cương</span>
                  <span className="text-white text-4xl font-mono font-bold">{diamonds}</span>
                </div>
              </div>

              <button 
                onClick={() => {
                  // Stop all previous music
                  [audioRef1, audioRef2, audioRef3, audioRef4].forEach(ref => {
                    if (ref.current) {
                      ref.current.pause();
                      ref.current.currentTime = 0;
                    }
                  });
                  
                  // Start Phase 2 music immediately
                  if (phase2AudioRef.current) {
                    phase2AudioRef.current.currentTime = 0;
                    phase2AudioRef.current.play().catch(() => {});
                  }
                  
                  setCurrentScene(9);
                }}
                className="px-12 py-4 bg-gold text-black font-bold hover:bg-white transition-all duration-300 tracking-[0.3em] text-sm mb-6"
              >
                TIẾP TỤC
              </button>

              <button 
                onClick={() => {
                  cleanupPlayer(null);
                  setCurrentScene(1);
                  setUsername("");
                  setGold(0);
                  setDiamonds(0);
                }}
                className="block mx-auto text-white/30 hover:text-white transition-colors text-xs tracking-widest uppercase"
              >
                QUAY LẠI MENU CHÍNH
              </button>
            </motion.div>
          </motion.div>
        ) : currentScene === 9 ? (
          <motion.div 
            key="scene9"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full h-full flex flex-col items-center justify-center"
          >
            {/* Background Image */}
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: 'url("https://mere-violet-x87jdb1py1.edgeone.app/nen_dan_vao_phase2.jpg")' }}
            />
            <div className="absolute inset-0 bg-black/60" />

            <div className="relative z-10 max-w-3xl px-8 text-center">
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 2 }}
                className="text-white text-2xl md:text-3xl italic font-serif leading-relaxed mb-12 drop-shadow-lg"
              >
                "Trên bàn cờ quyền lực, sự kết nối ngoại giao và những bản hợp đồng đầu tư chiến lược chính là bệ phóng đưa khoáng sản Nam Phi vươn tầm đế chế."
              </motion.p>

              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 3, duration: 1 }}
                onClick={() => {
                  setCurrentScene(10);
                }}
                className="px-10 py-4 border-2 border-gold text-gold hover:bg-gold hover:text-black transition-all duration-500 font-bold tracking-[0.2em] uppercase"
              >
                tiến vào phase 2: Bàn cờ ngoại giao
              </motion.button>
            </div>
          </motion.div>
        ) : currentScene === 10 ? (
          <motion.div 
            key="scene10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative w-full h-full"
          >
            <NegotiationGame 
              isActive={true} 
              onComplete={handlePhase2Complete} 
              volume={volume}
              players={players}
              currentPlayerId={currentPlayerId}
            />
          </motion.div>
        ) : currentScene === 11 ? (
          <motion.div 
            key="scene11"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative w-full h-full flex flex-col items-center justify-center bg-[#1b2a1e] p-8"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-4xl w-full bg-[#fdfcf0] rounded-[2rem] shadow-2xl overflow-hidden border-t-8 border-[#344e41] flex flex-col max-h-[90vh]"
            >
              <div className="p-8 overflow-y-auto custom-scrollbar">
                <div className="text-center mb-8">
                  <h2 className="text-[#344e41] text-4xl font-bold mb-2 uppercase tracking-wide">Kết Quả Đàm Phán</h2>
                  <p className="text-[#606c38] font-medium italic">
                    {phase2Results?.isVictory 
                      ? "Bạn đã thuyết phục thành công tất cả nhà đầu tư!"
                      : "Giai đoạn đàm phán kết thúc. Dưới đây là các liên minh bạn đã thiết lập."}
                  </p>
                </div>

                <div className="space-y-4">
                  {Object.entries(phase2Results?.characterStatus || {})
                    .filter(([_, status]) => status === 'signed')
                    .map(([id]) => {
                      const displayNames: Record<string, string> = {
                        anh: "Đế Quốc Anh",
                        debeers: "Nghiệp đoàn De Beers",
                        duc: "Nhóm Kỹ sư & Ngân hàng Đức",
                        my: "Liên minh Chủ mỏ Mỹ"
                      };
                      return (
                        <div key={id} className="bg-white/50 p-4 rounded-xl border border-[#a3b18a]/30">
                          <h3 className="text-[#344e41] font-bold uppercase tracking-widest text-sm mb-1">{displayNames[id] || id}</h3>
                          <p className="text-[#1b2a1e] text-xs opacity-70">Hợp đồng đã được ký kết và chuẩn bị triển khai cho Phase 3.</p>
                        </div>
                      );
                    })
                  }
                  {Object.entries(phase2Results?.characterStatus || {}).filter(([_, status]) => status === 'signed').length === 0 && (
                    <p className="text-center text-[#344e41] opacity-50 italic">Chưa có hợp đồng nào được ký kết.</p>
                  )}
                </div>

                <div className="mt-10 pt-8 border-t border-[#344e41]/10">
                  <h3 className="text-[#344e41] text-xl font-bold mb-4 uppercase tracking-wider flex items-center gap-2">
                    <Trophy className="w-5 h-5" /> Kết quả thi đua khai thác
                  </h3>
                  <div className="bg-[#344e41]/5 rounded-2xl p-4">
                    {players.slice(0, 3).map((player, idx) => (
                      <div key={player.id} className="flex items-center justify-between py-2 border-b border-[#344e41]/10 last:border-0">
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold text-[#344e41]/40">#{idx + 1}</span>
                          <span className={`font-bold ${player.id === currentPlayerId ? 'text-[#344e41]' : 'text-[#344e41]/70'}`}>
                            {player.username} {player.id === currentPlayerId && "(Bạn)"}
                          </span>
                        </div>
                        <span className="font-mono text-sm font-bold text-[#606c38]">{player.totalScore.toLocaleString()} pts</span>
                      </div>
                    ))}
                    {players.findIndex(p => p.id === currentPlayerId) > 2 && (
                      <div className="mt-2 text-center text-xs text-[#344e41]/50 italic">
                        Bạn xếp hạng #{players.findIndex(p => p.id === currentPlayerId) + 1} với {players.find(p => p.id === currentPlayerId)?.totalScore.toLocaleString()} điểm
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="bg-[#344e41] p-6 flex flex-col md:flex-row gap-4 justify-center">
                <button 
                  onClick={() => setCurrentScene(1)}
                  className="bg-[#344e41] border border-[#fdfcf0]/30 text-[#fdfcf0] px-6 py-3 rounded-xl font-bold uppercase tracking-widest hover:bg-[#3d5a4a] transition-all text-sm"
                >
                  TRỞ VỀ MENU
                </button>
                <button 
                  onClick={() => setCurrentScene(12)}
                  className="bg-[#fdfcf0] text-[#344e41] px-10 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-white transition-all shadow-lg flex-grow max-w-md"
                >
                  TIẾN VÀO PHASE 3: MÊ CUNG CÔNG NGHIỆP
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : currentScene === 12 ? (
          <motion.div 
            key="scene12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative w-full h-full flex flex-col items-center justify-center bg-[#1a110a] p-4 md:p-8"
          >
             <div className="w-full h-full max-w-6xl max-h-[90vh]">
               <IndustrialMazeGame 
                 gold={gold}
                 diamonds={diamonds}
                 username={username}
                 onUpdateScore={handleScoreUpdate}
                 onComplete={() => setCurrentScene(13)}
               />
             </div>
          </motion.div>
        ) : currentScene === 13 ? (
          <motion.div 
            key="scene13"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative w-full h-full flex flex-col items-center justify-center bg-slate-950 p-0"
          >
             <div className="w-full h-full">
               <EraOfEnergyGame 
                 initialGold={gold}
                 initialDiamonds={diamonds}
                 onUpdateScore={handleScoreUpdate}
               />
             </div>
          </motion.div>
        ) : (
          <div />
        )}
      </AnimatePresence>

      {/* Live Leaderboard Tab */}
      <div className="fixed top-20 right-0 z-[60] flex items-start">
        <motion.button
          onClick={() => setShowLeaderboard(!showLeaderboard)}
          className="bg-gold p-3 rounded-l-xl shadow-[-5px_0_15px_rgba(0,0,0,0.3)] group"
          whileHover={{ x: -5 }}
        >
          <Trophy className={`w-6 h-6 ${showLeaderboard ? 'text-black' : 'text-black/80 group-hover:text-black'}`} />
        </motion.button>

        <AnimatePresence>
          {showLeaderboard && (
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 20, stiffness: 100 }}
              className="w-72 h-[80vh] bg-[#1a1a1a]/95 backdrop-blur-md border-l-2 border-gold/50 shadow-[-10px_0_30px_rgba(0,0,0,0.5)] p-6 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-gold font-bold tracking-widest flex items-center gap-2">
                  <Trophy className="w-4 h-4" />
                  THI ĐUA KHAI THÁC
                </h3>
                <button onClick={() => setShowLeaderboard(false)}>
                  <X className="w-4 h-4 text-white/40 hover:text-white" />
                </button>
              </div>

              <div className="space-y-4">
                {players.map((player, index) => (
                  <motion.div 
                    key={player.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`flex flex-col p-3 rounded-lg border ${player.id === currentPlayerId ? 'bg-gold/20 border-gold' : 'bg-white/5 border-white/10'}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-bold w-5 ${index < 3 ? 'text-gold' : 'text-white/40'}`}>
                          {index + 1}
                        </span>
                        <div className="flex flex-col">
                          <span className={`text-sm font-bold truncate max-w-[120px] ${player.id === currentPlayerId ? 'text-gold' : 'text-white/90'}`}>
                            {player.username}
                          </span>
                        </div>
                      </div>
                      {player.id === currentPlayerId && <span className="text-[8px] text-gold/60 uppercase font-bold">Bạn</span>}
                    </div>
                    
                    <div className="flex justify-between items-center pl-8 gap-4">
                      <div className="flex flex-col">
                        <span className="text-[9px] text-gold/60 uppercase">Vàng</span>
                        <span className="text-gold font-mono text-[10px] font-bold">{(player.gold || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-blue-400/60 uppercase">KC</span>
                        <span className="text-blue-400 font-mono text-[10px] font-bold">{(player.diamonds || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex flex-col text-right">
                        <span className="text-[9px] text-white/40 uppercase">Tổng</span>
                        <span className="text-white font-mono text-[10px] font-bold">{(player.totalScore || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
                
                {players.length === 0 && (
                  <div className="text-center py-10">
                    <p className="text-white/20 text-xs italic">Chưa có lãnh đạo nào ghi danh...</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="relative w-full max-w-md bg-[#1a1a1a] border border-gold/30 p-8 shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              <button 
                onClick={() => setShowSettings(false)}
                className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-3xl text-gold mb-8 tracking-widest text-center">CÀI ĐẶT</h2>

              <div className="space-y-8">
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-white/60 text-sm tracking-widest">
                    <div className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4" />
                      <span>ÂM LƯỢNG NHẠC</span>
                    </div>
                    <span>{Math.round(volume * 100)}%</span>
                  </div>
                  
                  <div className="relative h-2 bg-white/10 rounded-full overflow-hidden group cursor-pointer">
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.01" 
                      value={volume}
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <motion.div 
                      className="absolute top-0 left-0 h-full bg-gold shadow-[0_0_10px_#D4AF37]"
                      style={{ width: `${volume * 100}%` }}
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    onClick={() => setShowSettings(false)}
                    className="w-full py-3 border border-gold/50 text-gold hover:bg-gold hover:text-black transition-all duration-300 tracking-widest text-sm"
                  >
                    ĐÓNG
                  </button>
                </div>
              </div>

              {/* Decorative corners */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-gold/40" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-gold/40" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-gold/40" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-gold/40" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Audio Elements */}
      <audio 
        ref={audioRef1}
        src="https://excessive-brown-rhefzopjhb.edgeone.app/bgm_preparation_drums.mp3"
        loop
        preload="auto"
      />
      <audio 
        ref={audioRef2}
        src="https://variable-black-tlv04vqyfg.edgeone.app/chribonn-nature-216798.mp3"
        loop
        preload="auto"
      />
      <audio 
        ref={audioRef3}
        src="https://image2url.com/r2/default/audio/1775891464903-f6fee347-cfb0-4368-bdb0-17fdd6e33c68.mp3"
        loop
        preload="auto"
      />
      <audio 
        ref={audioRef4}
        src="https://image2url.com/r2/default/audio/1775894955606-cb973cd5-6358-4a56-b59c-0568a60f68e2.mp3"
        preload="auto"
      />
      <audio 
        ref={stampAudioRef}
        src="https://rainy-maroon-bb4treq5ma.edgeone.app/freesound_community-traditional-stamp-44189.mp3"
        preload="auto"
      />
      <audio 
        ref={phase2AudioRef}
        src="https://www.image2url.com/r2/default/audio/1776002051534-3fd09f37-b299-4e58-81da-73664f8452f3.mp3"
        loop
        preload="auto"
      />

      {/* Vignette effect */}
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(0,0,0,0.8)]" />
    </div>
  );
}

function MenuButton({ 
  label, 
  icon, 
  onClick, 
  primary = false 
}: { 
  label: string; 
  icon: React.ReactNode; 
  onClick?: () => void;
  primary?: boolean;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.05, x: 10 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`
        relative group flex items-center justify-center gap-3 py-4 px-8 
        border-2 transition-all duration-300 overflow-hidden
        ${primary 
          ? "bg-gold border-gold text-black font-bold shadow-[0_0_20px_rgba(212,175,55,0.3)]" 
          : "bg-white/5 border-white/20 text-white hover:bg-white/10 hover:border-white/40"
        }
      `}
    >
      {/* Ripple/Wave effect background */}
      <motion.div
        className="absolute inset-0 bg-white/20"
        initial={{ scale: 0, opacity: 0 }}
        whileHover={{ 
          scale: [1, 1.5, 2], 
          opacity: [0.3, 0.1, 0],
          transition: { repeat: Infinity, duration: 1.5 }
        }}
      />
      
      <span className="relative z-10">{icon}</span>
      <span className="relative z-10 tracking-[0.2em] text-sm">{label}</span>
      
      {/* Decorative corner */}
      <div className={`absolute top-0 right-0 w-2 h-2 border-t border-r ${primary ? 'border-black' : 'border-white/50'}`} />
      <div className={`absolute bottom-0 left-0 w-2 h-2 border-b border-l ${primary ? 'border-black' : 'border-white/50'}`} />
    </motion.button>
  );
}
