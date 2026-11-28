/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PotatoGarden } from "./PotatoGarden";
import { HarvestPotato } from "./HarvestPotato";
import { GameAdvice } from "./GameAdvice";
import { drawRock } from "./drawRock";
import {
  DIRT_GRID_SIZE,
  canGrabPotato,
  createStepClock,
  getStuckness,
  isReadyToPull,
} from "./gameMechanics";
import {
  Shovel,
  Hand,
  BicepsFlexed,
  Trophy,
  AlertTriangle,
  Timer,
  Clock,
  Star,
  Volume2,
  VolumeX,
  Sprout,
  ArrowRight,
  Leaf,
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
  type: "NORMAL" | "LARGE" | "KING";
  color: string;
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

const SweetPotatoIcon = ({
  size = 48,
  className = "",
  color = "#a65c7a",
}: {
  size?: number;
  className?: string;
  color?: string;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M5,50 C15,30 35,25 50,25 C65,25 85,30 95,50 C85,70 65,75 50,75 C35,75 15,70 5,50 Z"
      fill={color}
      stroke="#754353"
      strokeWidth="3"
    />
    <circle cx="40" cy="45" r="3" fill="white" />
    <circle cx="40" cy="45" r="1.5" fill="black" />
    <circle cx="60" cy="45" r="3" fill="white" />
    <circle cx="60" cy="45" r="1.5" fill="black" />
    <path
      d="M45,55 Q50,62 55,55"
      stroke="white"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
    <ellipse
      cx="30"
      cy="35"
      rx="10"
      ry="3"
      fill="white"
      fillOpacity="0.2"
      transform="rotate(-10 30 35)"
    />
    <circle cx="20" cy="55" r="1" fill="#754353" opacity="0.3" />
    <circle cx="80" cy="45" r="1" fill="#754353" opacity="0.3" />
    <circle cx="50" cy="65" r="1" fill="#754353" opacity="0.3" />
  </svg>
);

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>("START");
  const [score, setScore] = useState(0);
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
      gameState === "PLAYING" ||
      gameState === "START" ||
      gameState === "UPGRADE"
    ) {
      playBGM();
    } else {
      stopBGM();
    }
    return () => stopBGM();
  }, [gameState, playBGM, stopBGM]);

  useEffect(() => {
    if (gameState === "GAMEOVER") {
      soundManager.playSE("gameover");
    }
  }, [gameState]);
  const [tensionResistance, setTensionResistance] = useState(1);
  const [pullPower, setPullPower] = useState(4);
  const [availableUpgrades, setAvailableUpgrades] = useState<Upgrade[]>([]);

  const [hasTimeUpgraded, setHasTimeUpgraded] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  // Game state refs
  const dirtRef = useRef<number[][]>([]);
  const rocksRef = useRef<Rock[]>([]);
  const potatoRef = useRef<Potato>({
    x: 160,
    y: 320,
    width: 60,
    height: 120,
    type: "NORMAL",
    color: "#A0522D",
  });
  const mousePosRef = useRef({ x: 0, y: 0, isDown: false });
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const preventDefault = (e: TouchEvent) => {
      if (e.touches.length > 1) return; // Allow pinch-zoom if needed, but usually not for games
      e.preventDefault();
    };
    document.addEventListener("touchmove", preventDefault, { passive: false });
    return () => document.removeEventListener("touchmove", preventDefault);
  }, []);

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
      h = 120,
      color = "#ad6b85"; // Normal: Pinkish-purple
    if (type === "LARGE") {
      w = 80;
      h = 150;
      color = "#a65c7a"; // Large: Deep purple
    }
    if (type === "KING") {
      w = 100;
      h = 180;
      color = "#d5ae57"; // King: Golden!
    }

    const padding = 40;
    potatoRef.current = {
      x: padding + Math.random() * (CANVAS_WIDTH - padding * 2),
      y: 250 + Math.random() * 100,
      width: w,
      height: h,
      type,
      color,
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
    if (gameState !== "PLAYING" || showQuitConfirm) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setGameState("GAMEOVER");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState, showQuitConfirm]);

  // Discard held input whenever a dialog or result interrupts play.
  useEffect(() => {
    if (showQuitConfirm || gameState !== "PLAYING") {
      mousePosRef.current.isDown = false;
      pullingRef.current = false;
    }
  }, [gameState, showQuitConfirm]);

  // Game Loop
  useEffect(() => {
    if (gameState !== "PLAYING" || showQuitConfirm) return;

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

        const rLimit = Math.floor(digRadius);
        for (let dr = -rLimit; dr <= rLimit; dr++) {
          for (let dc = -rLimit; dc <= rLimit; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (dirtRef.current[nr]?.[nc] !== undefined) {
              const rock = rocksRef.current.find(
                (rk) => rk.r === nr && rk.c === nc,
              );
              if (rock && rock.health > 0) {
                rock.health -= 0.08;
                if (Math.random() > 0.7) soundManager.playSE("dig");
              } else if (dirtRef.current[nr][nc] > 0) {
                dirtRef.current[nr][nc] = Math.max(
                  0,
                  dirtRef.current[nr][nc] - 0.25,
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

      // Soft sky and a warm soil bed stay legible throughout the countdown.
      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      sky.addColorStop(0, timeFactor > 0.3 ? "#d9e8cb" : "#edcfaa");
      sky.addColorStop(0.26, "#edf0d8");
      sky.addColorStop(0.27, "#dfc49d");
      sky.addColorStop(1, "#c4a27e");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = "#f3d58b";
      ctx.beginPath();
      ctx.arc(270, 45, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fffbeb";
      for (const [x, y] of [
        [44, 44],
        [194, 75],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, 28, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x - 5, y - 5, 14, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#a4b885";
      ctx.beginPath();
      ctx.moveTo(0, 124);
      ctx.quadraticCurveTo(85, 88, 170, 124);
      ctx.quadraticCurveTo(250, 99, 320, 124);
      ctx.lineTo(320, 140);
      ctx.lineTo(0, 140);
      ctx.fill();

      // Potato
      const potato = potatoRef.current;
      ctx.save();
      ctx.translate(potato.x, potato.y);
      if (tension > 50)
        ctx.translate(
          (Math.random() - 0.5) * (tension / 6),
          (Math.random() - 0.5) * (tension / 6),
        );

      // Potato Body
      ctx.fillStyle = "#5D2906";
      ctx.beginPath();
      ctx.ellipse(0, 0, potato.width / 2, potato.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      const skin = ctx.createLinearGradient(
        -potato.width / 2,
        0,
        potato.width / 2,
        0,
      );
      skin.addColorStop(0, "#c47f92");
      skin.addColorStop(
        0.45,
        potato.type === "KING"
          ? "#dfb65b"
          : potato.type === "LARGE"
            ? "#966080"
            : "#b46a86",
      );
      skin.addColorStop(1, potato.type === "KING" ? "#b9873e" : "#77455f");
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        potato.width / 2 - 4,
        potato.height / 2 - 4,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // A little sprout and soft highlights give each potato a storybook character.
      ctx.strokeStyle = "#60824d";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -potato.height / 2 + 2);
      ctx.lineTo(2, -potato.height / 2 - 14);
      ctx.stroke();
      ctx.fillStyle = "#82a063";
      ctx.beginPath();
      ctx.ellipse(-6, -potato.height / 2 - 12, 10, 5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(10, -potato.height / 2 - 18, 11, 5, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f1b7be77";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.ellipse(
        -potato.width / 5,
        -10,
        potato.width / 8,
        potato.height / 3,
        0,
        Math.PI,
        Math.PI * 1.4,
      );
      ctx.stroke();
      ctx.fillStyle = "#e6a1a1";
      ctx.beginPath();
      ctx.ellipse(-18, 1, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(18, 1, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute Face
      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.arc(-10, -10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "black";
      ctx.beginPath();
      ctx.arc(-10, -10, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -10, 3, 0, Math.PI * 2);
      ctx.fill();

      // Mouth
      ctx.strokeStyle = "black";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (tension > 60) {
        ctx.arc(0, 15, 8, Math.PI, 0); // Sad/Worried
      } else {
        ctx.arc(0, 5, 8, 0, Math.PI); // Happy
      }
      ctx.stroke();

      ctx.restore();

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
            ctx.fillStyle = `rgba(${Math.floor(lerp(165, 110, depthFactor))}, ${Math.floor(lerp(116, 73, depthFactor))}, ${Math.floor(lerp(77, 55, depthFactor))}, ${val})`;
            ctx.fillRect(
              c * DIRT_GRID_SIZE,
              r * DIRT_GRID_SIZE,
              DIRT_GRID_SIZE,
              DIRT_GRID_SIZE,
            );
            // Stable grain, without adding randomness to gameplay or flickering each frame.
            ctx.fillStyle = `rgba(237, 195, 137, ${val * 0.28})`;
            ctx.fillRect(
              c * DIRT_GRID_SIZE + ((r * 7 + c * 3) % 12),
              r * DIRT_GRID_SIZE + ((r * 3 + c * 7) % 12),
              2,
              1,
            );
            if (r === 8) {
              ctx.fillStyle = `rgba(109, 140, 77, ${val})`;
              ctx.fillRect(
                c * DIRT_GRID_SIZE,
                r * DIRT_GRID_SIZE,
                DIRT_GRID_SIZE,
                4 + (c % 3),
              );
            }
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
            Math.abs(rock.r - row) <= Math.floor(digRadius) &&
            Math.abs(rock.c - col) <= Math.floor(digRadius),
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
  }, [gameState, showQuitConfirm, digRadius, tensionResistance, pullPower]);

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState !== "PLAYING" || showQuitConfirm) return;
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
    if (gameState !== "PLAYING" || showQuitConfirm) return;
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
    initLevel(1);
    setGameState("PLAYING");
  };

  const prepareUpgrades = () => {
    const pool: Upgrade[] = [
      {
        id: "radius",
        name: "ひろくほる",
        description: "もっとたくさんほれるよ！",
        icon: <Shovel />,
        effect: () => setDigRadius((prev) => prev + 1),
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

  const getRank = (s: number) => {
    if (s >= 10000)
      return {
        name: "伝説のいもほり神",
        color: "#FFB300",
        desc: "誰も追いつけない伝説の存在！",
      };
    if (s >= 8000)
      return {
        name: "いもほりキング",
        color: "#9C27B0",
        desc: "あなたこそがおいもの王様！",
      };
    if (s >= 5000)
      return {
        name: "いもほり職人",
        color: "#3F51B5",
        desc: "すごい！プロ顔負け！",
      };
    if (s >= 1000)
      return {
        name: "いもほり農家",
        color: "#2E7D32",
        desc: "なかなかの腕前！",
      };
    return {
      name: "みならい農家",
      color: "#5D4037",
      desc: "まだまだこれから！",
    };
  };

  const rank = getRank(score);

  return (
    <main className="farm-app">
      <div className="farm-layout">
        <header className="farm-header">
          <div className="brand-mark">
            <Sprout size={25} />
            <span>ちいさな はたけの だいぼうけん</span>
          </div>
          <h1>
            おいもほり<span>！</span>
          </h1>
          <p className="brand-description">
            ほって、ひっぱって、にっこり。
            <br />
            土のなかには、たからもの。
          </p>
          <div className="field-guide">
            <span className="eyebrow">あそびかた</span>
            <div>
              <span className="guide-number">01</span>
              <Shovel size={21} />
              <p>
                <strong>おいもの まわりを ほろう</strong>
                <small>ゆびや マウスで 土を なぞってね。</small>
              </p>
            </div>
            <div>
              <span className="guide-number">02</span>
              <Hand size={21} />
              <p>
                <strong>おいもを ながおし</strong>
                <small>「ひっぱれるよ！」が あいず。</small>
              </p>
            </div>
            <div>
              <span className="guide-number">03</span>
              <Leaf size={21} />
              <p>
                <strong>あぶなくなったら はなそう</strong>
                <small>あせらず、やさしく。ポキッに ちゅうい！</small>
              </p>
            </div>
            <p className="guide-note">
              <Clock size={15} /> 60びょうで いくつ とれるかな？
            </p>
          </div>
          <span className="side-decoration" aria-hidden="true">
            <SweetPotatoIcon size={54} color="#a65c7a" /> のんびり、でも
            いそいで。
          </span>
        </header>

        <section className="game-column" aria-label="おいもほりゲーム">
          <div className="game-toolbar">
            <div className="field-stats">
              <div>
                <span>はたけ</span>
                <strong>はたけ {level}</strong>
              </div>
              <div>
                <span>スコア</span>
                <strong>スコア: {score}</strong>
              </div>
              <div>
                <span>しゅうかく</span>
                <strong>
                  {harvestCount}
                  <small> こ</small>
                </strong>
              </div>
            </div>
            <button
              className="sound-button"
              onClick={() => setIsMuted(!isMuted)}
              aria-pressed={isMuted}
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              <span>音を{isMuted ? "だす" : "けす"}</span>
            </button>
          </div>

          <div className={`game-board state-${gameState.toLowerCase()}`}>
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
              aria-label="ゆびやマウスで土をほる はたけ"
            />

            {gameState === "PLAYING" && (
              <>
                <div className="play-hud">
                  <div className="hud-top">
                    <span
                      className={`timer-pill ${timeLeft < 10 ? "is-urgent" : ""}`}
                    >
                      <Timer size={17} />
                      <span>
                        あと <b>{timeLeft}</b>びょう
                      </span>
                    </span>
                    <button
                      className="pause-button"
                      onClick={() => setShowQuitConfirm(true)}
                    >
                      やめる
                    </button>
                  </div>
                  <div className="tension-label">
                    <span>
                      {tension > 70 ? "おれちゃう！" : "おれそうゲージ"}
                    </span>
                    <span>{tension > 70 ? "はなしてね" : "やさしくね"}</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="おれそうゲージ"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(tension)}
                    className="tension-track"
                  >
                    <div
                      className={
                        tension > 70 ? "danger" : tension > 40 ? "caution" : ""
                      }
                      style={{ width: `${tension}%` }}
                    />
                  </div>
                </div>
              </>
            )}

            <AnimatePresence>
              {gameState === "START" && (
                <motion.div
                  key="start"
                  className="board-screen welcome-screen"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <span className="season-tag">
                    <Leaf size={13} /> ほりたての わくわく、みつけよう。
                  </span>
                  <PotatoGarden />
                  <span className="eyebrow">きょうは、おいもほり日和。</span>
                  <h2>おいもをほろう！</h2>
                  <p>
                    土のなかで まっているのは、
                    <br />
                    どんな おいもかな？
                  </p>
                  <button className="farm-button primary" onClick={startGame}>
                    あそぶ！
                    <ArrowRight size={20} />
                  </button>
                  <span className="welcome-caption">
                    <Clock size={13} /> 60びょうの しゅうかくチャレンジ
                  </span>
                  <div className="mini-guide">
                    <span>
                      <Shovel size={16} /> ほる
                    </span>
                    <i>→</i>
                    <span>
                      <Hand size={16} /> ながおし
                    </span>
                    <i>→</i>
                    <span>
                      <Sprout size={16} /> しゅうかく
                    </span>
                  </div>
                </motion.div>
              )}

              {gameState === "SUCCESS" && (
                <motion.div
                  key="success"
                  className="board-screen result-screen success-screen"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <div className="celebration-rays" aria-hidden="true" />
                  <span className="season-tag">
                    <Star size={14} /> しゅうかく せいこう！
                  </span>
                  <motion.div
                    className="harvest-potato"
                    animate={{ rotate: [-7, 7, -7], y: [0, -8, 0] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  >
                    <HarvestPotato type={potatoRef.current.type} />
                  </motion.div>
                  <h2>
                    {potatoRef.current.type === "KING"
                      ? "すごすぎる！！"
                      : "やったー！"}
                  </h2>
                  <p>
                    {potatoRef.current.type === "KING"
                      ? "おうごんの キングいもを ゲット！"
                      : potatoRef.current.type === "LARGE"
                        ? "おおきないもを ゲットしたよ！"
                        : "おいもを ゲットしたよ！"}
                  </p>
                  <div className="harvest-receipt">
                    <Sprout size={20} />
                    <span>かごの おいも</span>
                    <strong>
                      {harvestCount}
                      <small> こ</small>
                    </strong>
                  </div>
                  <button
                    className="farm-button primary"
                    onClick={prepareUpgrades}
                  >
                    つぎへ！
                    <ArrowRight size={19} />
                  </button>
                </motion.div>
              )}

              {gameState === "UPGRADE" && (
                <motion.div
                  key="upgrade"
                  className="board-screen upgrade-screen"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <span className="season-tag">
                    <Sprout size={14} /> つぎの はたけの じゅんび
                  </span>
                  <h2>どれを つよくする？</h2>
                  <p>ひとつ えらんで、もっと じょうずに。</p>
                  <div className="upgrade-list">
                    {availableUpgrades.map((up, i) => (
                      <motion.button
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        key={up.id}
                        className={`upgrade-option upgrade-${up.id}`}
                        onClick={() => selectUpgrade(up)}
                      >
                        <span className="upgrade-icon">{up.icon}</span>
                        <span>
                          <strong>{up.name}</strong>
                          <small>{up.description}</small>
                        </span>
                        <ArrowRight size={17} />
                      </motion.button>
                    ))}
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setShowQuitConfirm(true)}
                  >
                    タイトルにもどる
                  </button>
                </motion.div>
              )}

              {gameState === "FAILED" && (
                <motion.div
                  key="failed"
                  className="board-screen result-screen failed-screen"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <span className="result-emblem">
                    <Leaf size={42} />
                  </span>
                  <span className="eyebrow">だいじょうぶ、もういちど。</span>
                  <h2>ざんねん...</h2>
                  <p>{message}</p>
                  <p className="failure-tip">
                    土や石を キレイにほってから、
                    <br />
                    やさしく ひっぱってみよう。
                  </p>
                  <button
                    className="farm-button primary"
                    onClick={() => {
                      initLevel(level);
                      setGameState("PLAYING");
                    }}
                  >
                    おなじ はたけで もういちど！
                  </button>
                </motion.div>
              )}

              {gameState === "GAMEOVER" && (
                <motion.div
                  key="gameover"
                  className="board-screen result-screen gameover-screen"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <span className="result-emblem">
                    <Trophy size={42} />
                  </span>
                  <span className="eyebrow">きょうの しゅうかく</span>
                  <h2>おしまい！</h2>
                  <div className="score-receipt">
                    <span>あなたの かいきゅう</span>
                    <strong className="rank-name" style={{ color: rank.color }}>
                      {rank.name}
                    </strong>
                    <p>{rank.desc}</p>
                    <div className="receipt-divider" />
                    <span>スコア</span>
                    <strong className="final-score">
                      {score}
                      <small>点</small>
                    </strong>
                    <span>おいも: {harvestCount}こ</span>
                  </div>
                  <button className="farm-button primary" onClick={startGame}>
                    もういっかい！
                    <ArrowRight size={19} />
                  </button>
                </motion.div>
              )}

              {showQuitConfirm && (
                <motion.div
                  key="quit"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="quit-title"
                  className="quit-overlay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="quit-card">
                    <span className="quit-icon">
                      <AlertTriangle size={28} />
                    </span>
                    <h2 id="quit-title">やめる？</h2>
                    <p>
                      いままでの スコアが
                      <br />
                      きえちゃうけど いい？
                    </p>
                    <button
                      className="farm-button primary"
                      onClick={() => setShowQuitConfirm(false)}
                    >
                      つづける！
                    </button>
                    <button
                      className="text-button"
                      onClick={() => {
                        setShowQuitConfirm(false);
                        setGameState("START");
                      }}
                    >
                      やめる（さいしょにもどる）
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {gameState === "PLAYING" && (
            <GameAdvice
              tension={tension}
              ready={readyToPull}
              action={activeAction}
              paused={showQuitConfirm}
            />
          )}
          <footer className="game-footer">
            <Sprout size={14} />
            <span>ほって、ひっぱって。あぶなくなったら はなしてね。</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
