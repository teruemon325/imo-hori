/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { HarvestPotato } from "./HarvestPotato";
import { PotatoPatch } from "./PotatoPatch";
import { ScoreRankGuide } from "./ScoreRankGuide";
import { GameDialog } from "./GameDialog";
import { getScoreRank } from "./scoreRanks";
import { loadBestScore, saveBestScore } from "./scoreStorage";
import { drawPotato } from "./drawPotato";
import type { PotatoType } from "./potatoArtwork";
import { GameAdvice } from "./GameAdvice";
import { drawRock } from "./drawRock";
import {
  DIRT_GRID_SIZE,
  DIG_RADIUS_INCREMENT,
  getDigCoverage,
  canGrabPotato,
  createStepClock,
  getStuckness,
  isReadyToPull,
} from "./gameMechanics";
import {
  Shovel,
  Hand,
  BicepsFlexed,
  AlertTriangle,
  Timer,
  Clock,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";

// --- Sound Manager ---

const soundManager = {
  ctx: null as AudioContext | null,
  isMuted: false,

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  playSE(type: "dig" | "pull" | "success" | "fail" | "gameover", params?: any) {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (type === "dig") {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150 + Math.random() * 100, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.05);
    }

    if (type === "pull") {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(200 + (params?.tension || 0) * 3, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.1);
    }

    if (type === "success") {
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.frequency.setValueAtTime(f, now + i * 0.1);
        gain.gain.setValueAtTime(0.1, now + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.4);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.4);
      });
    }

    if (type === "fail") {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.5);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.5);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.5);
    }

    if (type === "gameover") {
      const freqs = [392.0, 349.23, 329.63, 261.63];
      freqs.forEach((f, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.frequency.setValueAtTime(f, now + i * 0.2);
        gain.gain.setValueAtTime(0.1, now + i * 0.2);
        gain.gain.linearRampToValueAtTime(0, now + i * 0.2 + 0.5);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + i * 0.2);
        osc.stop(now + i * 0.2 + 0.5);
      });
    }
  },
};

// --- Types & Constants ---

type GameState =
  | "START"
  | "PLAYING"
  | "SUCCESS"
  | "FAILED"
  | "GAMEOVER"
  | "UPGRADE";

const CANVAS_WIDTH = 320;
const CANVAS_HEIGHT = 480;

interface Potato {
  x: number;
  y: number;
  width: number;
  height: number;
  type: PotatoType;
}

interface Rock {
  r: number;
  c: number;
  health: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface Upgrade {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  effect: () => void;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>("START");
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number | null>(loadBestScore);
  const bestScoreRef = useRef(bestScore);
  const [scoreSaved, setScoreSaved] = useState(true);
  const [tension, setTension] = useState(0);
  const pullingRef = useRef(false);
  const tensionRef = useRef(0);
  const [readyToPull, setReadyToPull] = useState(false);
  const [activeAction, setActiveAction] = useState<"dig" | "rock" | "pull">(
    "dig",
  );
  const [message, setMessage] = useState("");
  const [timeLeft, setTimeLeft] = useState(60);
  const timeLeftRef = useRef(timeLeft);
  timeLeftRef.current = timeLeft;
  const [harvestCount, setHarvestCount] = useState(0);
  const [level, setLevel] = useState(1);

  // Upgrades state
  const [digRadius, setDigRadius] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const autoPausedRef = useRef(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const bgmIntervalRef = useRef<number | null>(null);

  const playBGM = useCallback(() => {
    soundManager.init();
    if (bgmIntervalRef.current) return;

    const notes = [261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63];
    let step = 0;
    bgmIntervalRef.current = window.setInterval(() => {
      if (soundManager.isMuted || !soundManager.ctx) return;
      const now = soundManager.ctx.currentTime;
      const osc = soundManager.ctx.createOscillator();
      const gain = soundManager.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(soundManager.ctx.destination);
      osc.start();
      osc.stop(now + 0.4);
      step++;
    }, 300);
  }, []);

  const stopBGM = useCallback(() => {
    if (bgmIntervalRef.current) {
      clearInterval(bgmIntervalRef.current);
      bgmIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    soundManager.isMuted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (
      (gameState === "PLAYING" && !isAutoPaused && !showQuitConfirm) ||
      gameState === "START" ||
      gameState === "UPGRADE"
    ) {
      playBGM();
    } else {
      stopBGM();
    }
    return () => stopBGM();
  }, [gameState, isAutoPaused, showQuitConfirm, playBGM, stopBGM]);

  useEffect(() => {
    if (gameState === "GAMEOVER") {
      soundManager.playSE("gameover");
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState !== "GAMEOVER") return;
    const result = saveBestScore(score, bestScoreRef.current);
    bestScoreRef.current = result.bestScore;
    setBestScore(result.bestScore);
    setScoreSaved(result.saved);
  }, [gameState, score]);
  const [tensionResistance, setTensionResistance] = useState(1);
  const [pullPower, setPullPower] = useState(4);
  const [availableUpgrades, setAvailableUpgrades] = useState<Upgrade[]>([]);

  const [hasTimeUpgraded, setHasTimeUpgraded] = useState(false);

  // Game state refs
  const dirtRef = useRef<number[][]>([]);
  const rocksRef = useRef<Rock[]>([]);
  const potatoRef = useRef<Potato>({
    x: 160,
    y: 320,
    width: 60,
    height: 120,
    type: "NORMAL",
  });
  const mousePosRef = useRef({ x: 0, y: 0, isDown: false });
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    if (gameState !== "PLAYING") return;
    const pause = () => {
      mousePosRef.current.isDown = false;
      pullingRef.current = false;
      if (!showQuitConfirm) {
        autoPausedRef.current = true;
        setIsAutoPaused(true);
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", onVisibilityChange);
    onVisibilityChange();
    return () => {
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [gameState, showQuitConfirm]);

  const resumeGame = () => {
    mousePosRef.current.isDown = false;
    pullingRef.current = false;
    autoPausedRef.current = false;
    setIsAutoPaused(false);
  };

  const initLevel = useCallback((currentLevel: number) => {
    const rows = Math.ceil(CANVAS_HEIGHT / DIRT_GRID_SIZE);
    const cols = Math.ceil(CANVAS_WIDTH / DIRT_GRID_SIZE);
    const grid: number[][] = [];
    for (let r = 0; r < rows; r++) {
      grid[r] = [];
      for (let c = 0; c < cols; c++) {
        if (r > rows / 4) grid[r][c] = 1.0;
        else grid[r][c] = 0;
      }
    }
    dirtRef.current = grid;

    // Determine potato type based on level with some randomness
    let type: Potato["type"] = "NORMAL";
    const rand = Math.random();

    if (currentLevel === 1) {
      // Level 1: Mostly normal, rare large
      type = rand > 0.9 ? "LARGE" : "NORMAL";
    } else if (currentLevel === 2) {
      // Level 2: Normal, Large, very rare King
      if (rand > 0.95) type = "KING";
      else if (rand > 0.6) type = "LARGE";
      else type = "NORMAL";
    } else {
      // Level 3+: All types possible, King becomes more common
      const kingChance = Math.min(0.4, 0.1 + currentLevel * 0.05);
      if (rand < kingChance) type = "KING";
      else if (rand < 0.6) type = "LARGE";
      else type = "NORMAL";
    }

    let w = 60,
      h = 120;
    if (type === "LARGE") {
      w = 80;
      h = 150;
    }
    if (type === "KING") {
      w = 100;
      h = 180;
    }

    const padding = 40;
    potatoRef.current = {
      x: padding + Math.random() * (CANVAS_WIDTH - padding * 2),
      y: 250 + Math.random() * 100,
      width: w,
      height: h,
      type,
    };

    const rocks: Rock[] = [];
    const numRocks = Math.floor(currentLevel * 1.2);
    for (let i = 0; i < numRocks; i++) {
      rocks.push({
        r: Math.floor(rows / 2 + Math.random() * (rows / 2)),
        c: Math.floor(Math.random() * cols),
        health: 3.0,
      });
    }
    rocksRef.current = rocks;
    particlesRef.current = [];
    tensionRef.current = 0;
    setTension(0);
    setReadyToPull(false);
    setActiveAction("dig");
    pullingRef.current = false;
    mousePosRef.current.isDown = false;
  }, []);

  useEffect(() => {
    if (gameState !== "PLAYING" || showQuitConfirm || isAutoPaused) return;
    const timer = setInterval(() => {
      if (autoPausedRef.current || document.hidden) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setGameState("GAMEOVER");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState, showQuitConfirm, isAutoPaused]);

  // Discard held input whenever a dialog or result interrupts play.
  useEffect(() => {
    if (showQuitConfirm || isAutoPaused || gameState !== "PLAYING") {
      mousePosRef.current.isDown = false;
      pullingRef.current = false;
    }
  }, [gameState, showQuitConfirm, isAutoPaused]);

  // Game Loop
  useEffect(() => {
    if (gameState !== "PLAYING" || showQuitConfirm || isAutoPaused) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;

    const step = () => {
      const isPulling = pullingRef.current;
      const { x: mx, y: my, isDown } = mousePosRef.current;

      // 1. Digging & Particles
      if (isDown && !isPulling) {
        const r = Math.floor(my / DIRT_GRID_SIZE);
        const c = Math.floor(mx / DIRT_GRID_SIZE);

        const rLimit = Math.ceil(digRadius);
        for (let dr = -rLimit; dr <= rLimit; dr++) {
          for (let dc = -rLimit; dc <= rLimit; dc++) {
            const coverage = getDigCoverage(dr, dc, digRadius);
            if (coverage === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (dirtRef.current[nr]?.[nc] !== undefined) {
              const rock = rocksRef.current.find(
                (rk) => rk.r === nr && rk.c === nc,
              );
              if (rock && rock.health > 0) {
                rock.health = Math.max(0, rock.health - 0.08 * coverage);
                if (Math.random() > 0.7) soundManager.playSE("dig");
              } else if (dirtRef.current[nr][nc] > 0) {
                dirtRef.current[nr][nc] = Math.max(
                  0,
                  dirtRef.current[nr][nc] - 0.25 * coverage,
                );
                if (Math.random() > 0.7) soundManager.playSE("dig");
                if (Math.random() > 0.6) {
                  particlesRef.current.push({
                    x: mx + (Math.random() - 0.5) * 15,
                    y: my + (Math.random() - 0.5) * 15,
                    vx: (Math.random() - 0.5) * 5,
                    vy: (Math.random() - 2) * 4,
                    life: 1.0,
                    color: "#795548",
                  });
                }
              }
            }
          }
        }
      }

      // 2. Particles update
      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25;
        p.life -= 0.03;
      });
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

      // 3. Potato Physics
      const potato = potatoRef.current;
      const normalizedStuck = getStuckness(
        potato,
        dirtRef.current,
        rocksRef.current,
      );

      if (isPulling && isDown) {
        const resistance = normalizedStuck * 7;
        const netForce = pullPower - resistance;
        potato.y -= netForce;

        if (Math.random() > 0.85)
          soundManager.playSE("pull", { tension: tensionRef.current });

        if (resistance > 1.2) {
          tensionRef.current = Math.min(
            100,
            tensionRef.current + (resistance * 0.5) / tensionResistance,
          );
        } else {
          tensionRef.current = Math.max(0, tensionRef.current - 0.8);
        }
      } else {
        if (potato.y < 280 && normalizedStuck > 0.1) potato.y += 2;
        tensionRef.current = Math.max(0, tensionRef.current - 2);
      }

      if (potato.y < 80) {
        setGameState("SUCCESS");
        soundManager.playSE("success");
        const bonus =
          potato.type === "KING" ? 500 : potato.type === "LARGE" ? 200 : 100;
        setScore((prev) => prev + Math.floor(100 - tensionRef.current + bonus));
        setHarvestCount((prev) => prev + 1);
        return false;
      }

      if (tensionRef.current >= 100) {
        setGameState("FAILED");
        soundManager.playSE("fail");
        setMessage("ポキッ！おれちゃった...");
        return false;
      }

      return true;
    };

    const draw = () => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      const timeFactor = Math.min(1, timeLeftRef.current / 60);
      const tension = tensionRef.current;
      const isPulling = pullingRef.current;

      // Sky
      const skyR = Math.floor(lerp(255, 33, timeFactor));
      const skyG = Math.floor(lerp(215, 150, timeFactor));
      const skyB = Math.floor(lerp(0, 243, timeFactor));
      ctx.fillStyle = `rgb(${skyR}, ${skyG}, ${skyB})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Sun/Moon
      ctx.fillStyle = timeFactor > 0.3 ? "#FFEB3B" : "#FFF9C4";
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH - 50, 50, 20, 0, Math.PI * 2);
      ctx.fill();

      drawPotato(ctx, potatoRef.current, tension);

      // Dirt & Rocks
      const grid = dirtRef.current;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          const val = grid[r][c];
          const rock = rocksRef.current.find((rk) => rk.r === r && rk.c === c);
          if (rock && rock.health > 0) {
            drawRock(
              ctx,
              c * DIRT_GRID_SIZE,
              r * DIRT_GRID_SIZE,
              DIRT_GRID_SIZE,
              rock.health,
            );
          } else if (val > 0) {
            const depthFactor = r / grid.length;
            ctx.fillStyle = `rgba(${Math.floor(lerp(121, 78, depthFactor))}, ${Math.floor(lerp(85, 52, depthFactor))}, ${Math.floor(lerp(72, 46, depthFactor))}, ${val})`;
            ctx.fillRect(
              c * DIRT_GRID_SIZE,
              r * DIRT_GRID_SIZE,
              DIRT_GRID_SIZE,
              DIRT_GRID_SIZE,
            );
          }
        }
      }

      // Draw Particles
      particlesRef.current.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      if (!isPulling) {
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(
          mousePosRef.current.x,
          mousePosRef.current.y,
          (digRadius + 0.5) * DIRT_GRID_SIZE,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };

    const advance = createStepClock(performance.now());
    const update = (now: number) => {
      if (autoPausedRef.current || document.hidden) return;
      let playing = true;
      const steps = advance(now);
      for (let i = 0; i < steps && playing; i++) playing = step();
      setTension(tensionRef.current);
      const pointer = mousePosRef.current;
      const row = Math.floor(pointer.y / DIRT_GRID_SIZE);
      const col = Math.floor(pointer.x / DIRT_GRID_SIZE);
      const touchingRock =
        pointer.isDown &&
        rocksRef.current.some(
          (rock) =>
            rock.health > 0 &&
            rocksRef.current.find(
              (other) => other.r === rock.r && other.c === rock.c,
            ) === rock &&
            getDigCoverage(rock.r - row, rock.c - col, digRadius) > 0,
        );
      setActiveAction(
        pullingRef.current && pointer.isDown
          ? "pull"
          : touchingRock
            ? "rock"
            : "dig",
      );
      setReadyToPull(
        isReadyToPull(potatoRef.current, dirtRef.current, rocksRef.current),
      );
      draw();
      if (playing) animationFrameId = requestAnimationFrame(update);
    };
    draw();
    animationFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrameId);
  }, [
    gameState,
    showQuitConfirm,
    isAutoPaused,
    digRadius,
    tensionResistance,
    pullPower,
  ]);

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState !== "PLAYING" || showQuitConfirm || autoPausedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const x = ((clientX - rect.left) * CANVAS_WIDTH) / rect.width;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const y = ((clientY - rect.top) * CANVAS_HEIGHT) / rect.height;
    mousePosRef.current = { x, y, isDown: true };
    const potato = potatoRef.current;
    pullingRef.current = canGrabPotato(
      x,
      y,
      potato,
      dirtRef.current,
      rocksRef.current,
    );
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState !== "PLAYING" || showQuitConfirm || autoPausedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const x = ((clientX - rect.left) * CANVAS_WIDTH) / rect.width;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const y = ((clientY - rect.top) * CANVAS_HEIGHT) / rect.height;
    mousePosRef.current = { ...mousePosRef.current, x, y };
  };

  const handleMouseUp = () => {
    mousePosRef.current.isDown = false;
    pullingRef.current = false;
  };

  const startGame = () => {
    soundManager.init();
    setLevel(1);
    setScore(0);
    setHarvestCount(0);
    setTimeLeft(60);
    setDigRadius(1);
    setTensionResistance(1);
    setPullPower(4);
    setHasTimeUpgraded(false);
    setShowQuitConfirm(false);
    resumeGame();
    setScoreSaved(true);
    initLevel(1);
    setGameState("PLAYING");
  };

  const prepareUpgrades = () => {
    const pool: Upgrade[] = [
      {
        id: "radius",
        name: "ひろくほる",
        description: "すこしひろくほれるよ！",
        icon: <Shovel />,
        effect: () => setDigRadius((prev) => prev + DIG_RADIUS_INCREMENT),
      },
      {
        id: "tension",
        name: "やさしい手",
        description: "いもがおれにくくなるよ！",
        icon: <Hand />,
        effect: () => setTensionResistance((prev) => prev + 0.2),
      },
      {
        id: "power",
        name: "ちからもち",
        description: "ひっぱる力がつよくなるよ！",
        icon: <BicepsFlexed />,
        effect: () => setPullPower((prev) => prev + 0.4),
      },
    ];

    if (!hasTimeUpgraded) {
      pool.push({
        id: "time",
        name: "おひさま",
        description: "じかんがふえるよ！",
        icon: <Clock />,
        effect: () => {
          setTimeLeft((prev) => prev + 10);
          setHasTimeUpgraded(true);
        },
      });
    }

    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    setAvailableUpgrades(shuffled.slice(0, 3));
    setGameState("UPGRADE");
  };

  const selectUpgrade = (upgrade: Upgrade) => {
    upgrade.effect();
    const nextLvl = level + 1;
    setLevel(nextLvl);
    initLevel(nextLvl);
    setGameState("PLAYING");
  };

  const rank = getScoreRank(score);

  return (
    <div className="pop-game">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="pop-header"
      >
        <h1 className="text-3xl font-black mb-1 text-[#FF5722] drop-shadow-sm">
          おいもほり！
        </h1>
        <div className="flex gap-4 justify-center text-sm font-bold text-[#795548]">
          <span className="flex items-center gap-1 bg-white/50 px-2 py-0.5 rounded-full">
            はたけ {level}
          </span>
          <span className="flex items-center gap-1 bg-white/50 px-2 py-0.5 rounded-full">
            スコア: {score}
          </span>
        </div>
        {gameState === "START" && (
          <p className="home-record">
            ベスト：{bestScore === null ? (
              "まだ記録がないよ"
            ) : (
              <>
                <b>{bestScore.toLocaleString("ja-JP")}点</b>
                {" · "}{getScoreRank(bestScore).name}
              </>
            )}
          </p>
        )}
        <button
          onClick={() => setIsMuted(!isMuted)}
          className="pop-sound"
          aria-pressed={isMuted}
        >
          {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          <span className="text-sm font-black whitespace-nowrap">
            音を{isMuted ? "だす" : "けす"}
          </span>
        </button>
      </motion.div>

      {gameState !== "PLAYING" && gameState !== "START" && (
        <p className="pop-hint">土をほる → おいもを長押し！</p>
      )}

      <div className={`pop-board state-${gameState.toLowerCase()}`}>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchMove={handleMouseMove}
          onTouchEnd={handleMouseUp}
          onTouchCancel={handleMouseUp}
          className="pop-canvas"
          aria-label="ゆびやマウスで土をほる はたけ"
        />

        {gameState === "PLAYING" && (
          <div className="pop-hud">
            <div className="flex justify-between items-center">
              <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-black flex items-center gap-1 text-[#FF9800]">
                <Timer
                  size={16}
                  className={timeLeft < 10 ? "text-red-500 animate-pulse" : ""}
                />
                <span className="pop-timer">
                  あと <b>{timeLeft}</b>びょう
                </span>
              </div>
              <button
                onClick={() => setShowQuitConfirm(true)}
                className="pointer-events-auto bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-black text-[#B71C1C] hover:bg-red-50 active:scale-95 transition-all"
              >
                やめる
              </button>
              <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-black text-[#8BC34A]">
                とった数: {harvestCount}
              </div>
            </div>
            <div
              role="progressbar"
              aria-label="おれそうゲージ"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(tension)}
              className="w-full h-3 bg-black/20 rounded-full overflow-hidden border-2 border-white/50"
            >
              <motion.div
                className={`h-full ${tension > 70 ? "bg-[#F44336]" : tension > 40 ? "bg-[#FF9800]" : "bg-[#8BC34A]"}`}
                animate={{ width: `${tension}%` }}
              />
            </div>
          </div>
        )}

        {gameState === "PLAYING" && (
          <GameAdvice
            tension={tension}
            ready={readyToPull}
            action={activeAction}
            paused={showQuitConfirm || isAutoPaused}
          />
        )}

        {showQuitConfirm && (
          <GameDialog title="やめる？" onDismiss={() => setShowQuitConfirm(false)}>
            <p>
              いままでのスコアが
              <br />
              きえちゃうけど いい？
            </p>
            <div className="game-dialog-actions">
              <button
                onClick={() => {
                  setShowQuitConfirm(false);
                  resumeGame();
                  setGameState("START");
                }}
                className="dialog-quit"
              >
                やめる
              </button>
              <button data-resume onClick={() => setShowQuitConfirm(false)}>
                つづける！
              </button>
            </div>
          </GameDialog>
        )}

        {isAutoPaused && !showQuitConfirm && gameState === "PLAYING" && (
          <GameDialog title="ひとやすみ中" onDismiss={resumeGame}>
            <p>
              じかんを とめているよ。
              <br />
              つづきから あそぼう！
            </p>
            <div className="game-dialog-actions">
              <button data-resume onClick={resumeGame}>
                つづける！
              </button>
            </div>
          </GameDialog>
        )}

        <AnimatePresence>
          {gameState === "START" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#FFEB3B]/60 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="home-card bg-white p-6 rounded-[40px] shadow-2xl border-4 border-[#FF9800]">
                <PotatoPatch />
                <h2 className="text-2xl font-black mb-2 text-[#FF5722]">
                  おいもをほろう！
                </h2>
                <p className="text-sm mb-6 font-bold text-[#795548] leading-relaxed">
                  ゆびでつちをほって、
                  <br />
                  「ひっぱれるよ！」が でたら
                  <br />
                  おいもを おしつづけよう！
                  <br />
                  あぶなくなったら はなしてね！
                </p>
                <button
                  onClick={startGame}
                  className="bg-[#FF9800] text-[#482908] px-8 py-3 rounded-full font-black text-xl shadow-lg hover:scale-105 active:scale-95 transition-transform border-b-4 border-[#E65100]"
                >
                  あそぶ！
                </button>
                <ScoreRankGuide />
              </div>
            </motion.div>
          )}

          {gameState === "SUCCESS" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
            >
              <motion.div
                className="harvest-potato"
                animate={{ rotate: [-5, 5, -5] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <HarvestPotato type={potatoRef.current.type} />
              </motion.div>
              <h2 className="text-3xl font-black mb-2 text-[#4CAF50]">
                {potatoRef.current.type === "KING"
                  ? "すごすぎる！！"
                  : "やったー！"}
              </h2>
              <p className="text-sm font-bold text-[#795548] mb-6">
                {potatoRef.current.type === "KING" ? (
                  <span className="text-[#FF9800]">
                    おうごんの キングいもを ゲット！
                  </span>
                ) : potatoRef.current.type === "LARGE" ? (
                  "おおきないもを ゲットしたよ！"
                ) : (
                  "おいもを ゲットしたよ！"
                )}
              </p>
              <button
                onClick={prepareUpgrades}
                className="bg-[#8BC34A] text-[#482908] px-8 py-3 rounded-full font-black text-lg shadow-lg border-b-4 border-[#388E3C]"
              >
                つぎへ！
              </button>
            </motion.div>
          )}

          {gameState === "UPGRADE" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-[#E1F5FE] flex flex-col items-center justify-center p-4 text-center"
            >
              <h2 className="text-2xl font-black mb-6 text-[#0288D1]">
                どれを つよくする？
              </h2>
              <div className="grid gap-3 w-full max-w-[240px]">
                {availableUpgrades.map((up) => (
                  <button
                    key={up.id}
                    onClick={() => selectUpgrade(up)}
                    className="bg-white p-3 rounded-3xl border-4 border-transparent hover:border-[#03A9F4] shadow-md flex items-center gap-3 text-left active:scale-95 transition-all"
                  >
                    <div className="bg-[#03A9F4] text-white p-2 rounded-2xl">
                      {up.icon}
                    </div>
                    <div>
                      <div className="font-black text-sm text-[#01579B]">
                        {up.name}
                      </div>
                      <div className="text-sm font-bold text-[#01579B]">
                        {up.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowQuitConfirm(true)}
                className="mt-8 text-sm font-bold text-[#01579B] underline"
              >
                タイトルにもどる
              </button>
            </motion.div>
          )}

          {gameState === "FAILED" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-white text-center"
            >
              <AlertTriangle size={64} className="text-[#FF5252] mb-4" />
              <h2 className="text-2xl font-black mb-2">ざんねん...</h2>
              <p className="text-sm font-bold mb-2">{message}</p>
              <p className="text-sm font-bold mb-8 opacity-90">
                土や石をキレイに、ほってから、おいもをひっぱろう！
              </p>
              <button
                onClick={() => {
                  initLevel(level);
                  setGameState("PLAYING");
                }}
                className="bg-white text-[#B71C1C] px-8 py-3 rounded-full font-black text-lg shadow-xl"
              >
                おなじ はたけで もういちど！
              </button>
            </motion.div>
          )}

          {gameState === "GAMEOVER" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-[#FF9800] flex flex-col items-center justify-center p-6 text-white text-center"
            >
              <h2 className="text-4xl font-black mb-4">おしまい！</h2>
              <div className="result-card mb-6 bg-white/90 p-4 rounded-3xl shadow-xl border-2 border-white/50 text-[#5D4037]">
                <div className="text-sm font-bold uppercase tracking-widest mb-1 opacity-60">
                  あなたの かいきゅう
                </div>
                <div
                  className="text-3xl font-black mb-1 drop-shadow-sm"
                  style={{ color: rank.color }}
                >
                  {rank.name}
                </div>
                <div className="text-sm font-bold mb-2 opacity-80">
                  {rank.desc}
                </div>
                <div className="h-px bg-[#5D4037]/10 w-full mb-2" />
                <div className="text-sm font-bold uppercase tracking-widest mb-1 opacity-60">
                  スコア
                </div>
                <div className="text-5xl font-black text-[#FF9800] drop-shadow-sm">
                  {score}点
                </div>
                <p className="result-record" aria-live="polite">
                  ベスト：{(bestScore ?? score).toLocaleString("ja-JP")}点
                  {!scoreSaved && <small>この端末に保存できませんでした</small>}
                </p>
              </div>
              <p className="mb-8 font-bold">おいも: {harvestCount}こ</p>
              <button
                onClick={startGame}
                className="bg-white text-[#482908] px-10 py-4 rounded-full font-black text-xl shadow-2xl border-b-4 border-gray-200"
              >
                もういっかい！
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
