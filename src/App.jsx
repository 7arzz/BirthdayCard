import { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

// ==========================================
// 1. WEB AUDIO API SYNTHESIZER
// ==========================================
class BirthdayAudioEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.melodyTimeout = null;
    this.isPlaying = false;
    this.tempo = 145; // BPM
    this.activeOscs = [];

    // Notes list for "Happy Birthday"
    this.notesList = [
      { note: 'C4', dur: 0.75 },
      { note: 'C4', dur: 0.25 },
      { note: 'D4', dur: 1.0 },
      { note: 'C4', dur: 1.0 },
      { note: 'F4', dur: 1.0 },
      { note: 'E4', dur: 2.0 },
      
      { note: 'C4', dur: 0.75 },
      { note: 'C4', dur: 0.25 },
      { note: 'D4', dur: 1.0 },
      { note: 'C4', dur: 1.0 },
      { note: 'G4', dur: 1.0 },
      { note: 'F4', dur: 2.0 },
      
      { note: 'C4', dur: 0.75 },
      { note: 'C4', dur: 0.25 },
      { note: 'C5', dur: 1.0 },
      { note: 'A4', dur: 1.0 },
      { note: 'F4', dur: 1.0 },
      { note: 'E4', dur: 1.0 },
      { note: 'D4', dur: 2.0 },
      
      { note: 'Bb4', dur: 0.75 },
      { note: 'Bb4', dur: 0.25 },
      { note: 'A4', dur: 1.0 },
      { note: 'F4', dur: 1.0 },
      { note: 'G4', dur: 1.0 },
      { note: 'F4', dur: 2.0 }
    ];
    this.frequencies = {
      'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00,
      'A4': 440.00, 'Bb4': 466.16, 'C5': 523.25
    };
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.musicGain = this.ctx.createGain();
        this.musicGain.connect(this.ctx.destination);
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playMelodyNote(freq, duration) {
    if (!this.ctx || !this.musicGain || !this.isPlaying) return;
    
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      // Music box bell tone (triangle + soft bell overtone)
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + duration);

      noteGain.gain.setValueAtTime(0, now);
      noteGain.gain.linearRampToValueAtTime(0.18, now + 0.03);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(this.musicGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration);
      osc2.stop(now + duration);

      this.activeOscs.push(osc1, osc2);
      const cleanup = () => {
        this.activeOscs = this.activeOscs.filter(o => o !== osc1 && o !== osc2);
      };
      osc1.onended = cleanup;
      osc2.onended = cleanup;
    } catch {
      // Audio safety
    }
  }

  startMelody() {
    this.init();
    if (this.isPlaying) return;
    this.isPlaying = true;

    if (this.musicGain && this.ctx) {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicGain.gain.setValueAtTime(1, this.ctx.currentTime);
    }

    let noteIndex = 0;
    const playNext = () => {
      if (!this.isPlaying || !this.ctx) return;
      const item = this.notesList[noteIndex];
      const freq = this.frequencies[item.note];
      const duration = item.dur * (60 / this.tempo);

      this.playMelodyNote(freq, duration);

      noteIndex = (noteIndex + 1) % this.notesList.length;
      this.melodyTimeout = setTimeout(playNext, duration * 1000);
    };

    playNext();
  }

  stopMelody() {
    this.isPlaying = false;
    if (this.melodyTimeout) {
      clearTimeout(this.melodyTimeout);
      this.melodyTimeout = null;
    }

    if (this.ctx && this.musicGain) {
      try {
        this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicGain.gain.setValueAtTime(0, this.ctx.currentTime);
      } catch {}
    }

    this.activeOscs.forEach(osc => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {}
    });
    this.activeOscs = [];
  }

  playPop() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.12);
      
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.15);
      
      osc.connect(gain);
      gain.connect(this.sfxGain);
      
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {}
  }

  playBlow() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.22);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = buffer;
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(100, now + 0.22);
      filter.Q.setValueAtTime(1.8, now);
      
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      
      noiseSource.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      
      noiseSource.start(now);
      noiseSource.stop(now + 0.25);
    } catch {}
  }

  playCheer() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime;
      const sparkles = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      sparkles.forEach((freq, idx) => {
        const startTime = now + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.12, startTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);
        
        osc.connect(gain);
        gain.connect(this.sfxGain);
        
        osc.start(startTime);
        osc.stop(startTime + 0.45);
      });
    } catch {}
  }

  playChime() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.15);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {}
  }
}

const audioEngine = new BirthdayAudioEngine();

// ==========================================
// 2. CANVAS CONFETTI COMPONENT (3D FLUTTER)
// ==========================================
const CONFETTI_PALETTE = [
  '#ffd86b', '#fff3b0', '#ff6b9d', '#ff8fab',
  '#c084fc', '#67e8f9', '#fb7185', '#fbbf24', '#34d399'
];

class ConfettiParticle {
  constructor(x, y, isBurst = false) {
    this.x = x;
    this.y = y;
    this.color = CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)];
    this.size = Math.random() * 8 + 5.5;
    const roll = Math.random();
    this.shape = roll < 0.38 ? 'circle' : roll < 0.78 ? 'ribbon' : 'diamond';

    if (isBurst) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 9.5 + 3.5;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed - 3.2;
    } else {
      this.vx = Math.random() * 1.4 - 0.7;
      this.vy = Math.random() * 1.5 + 0.75;
    }

    this.gravity = isBurst ? 0.14 : 0.03;
    this.drag = isBurst ? 0.985 : 0.998;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 5 - 2.5;
    this.flip = Math.random() * Math.PI * 2;
    this.flipSpeed = Math.random() * 0.14 + 0.05;
    this.swayOffset = Math.random() * Math.PI * 2;
    this.opacity = 1;
    this.fadeSpeed = isBurst ? 0.005 + Math.random() * 0.005 : 0;
  }

  update() {
    this.vx *= this.drag;
    this.x += this.vx + Math.sin(this.flip * 0.5 + this.swayOffset) * 0.35;
    this.y += this.vy;
    this.vy = Math.min(this.vy + this.gravity, 4.2);
    this.rotation += this.rotationSpeed;
    this.flip += this.flipSpeed;
    if (this.fadeSpeed > 0) {
      this.opacity -= this.fadeSpeed;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.opacity);
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.scale(1, Math.max(0.22, Math.abs(Math.cos(this.flip))));
    ctx.fillStyle = this.color;

    if (this.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, this.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.shape === 'diamond') {
      ctx.beginPath();
      const s = this.size * 0.55;
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.7, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.7, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-this.size * 0.6, -this.size * 0.32, this.size * 1.2, this.size * 0.64);
    }
    ctx.restore();
  }
}

const ConfettiCanvas = ({ active, triggerBurst }) => {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const requestRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = window.innerWidth;
    let height = window.innerHeight;
    
    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      particlesRef.current = particlesRef.current.filter(
        p => p.opacity > 0 && p.y < height + 30 && p.x > -30 && p.x < width + 30
      );

      particlesRef.current.forEach(p => {
        p.update();
        p.draw(ctx);
      });

      if (active && Math.random() < 0.08) {
        particlesRef.current.push(new ConfettiParticle(Math.random() * width, -10, false));
      }

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(requestRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [active]);

  useEffect(() => {
    if (triggerBurst > 0) {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2 - 40;
      for (let i = 0; i < 110; i++) {
        particlesRef.current.push(new ConfettiParticle(centerX, centerY, true));
      }
    }
  }, [triggerBurst]);

  return (
    <canvas 
      ref={canvasRef} 
      className="confetti-canvas" 
      style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 120 }} 
    />
  );
};

// ==========================================
// 3. PURE CSS + JS 2-TIER CHOCOLATE CAKE
// ==========================================
const TOP_TIER_DRIPS = [
  { x: 0, w: 24, h: 36, radius: '12px 0 14px 18px' },
  { x: 32, w: 26, h: 50, radius: '0 0 13px 13px' },
  { x: 68, w: 22, h: 42, radius: '0 0 11px 11px' },
  { x: 100, w: 32, h: 64, radius: '0 0 16px 16px' },
  { x: 144, w: 18, h: 38, radius: '0 0 9px 9px' },
  { x: 170, w: 22, h: 44, radius: '0 12px 18px 12px' }
];
const TOP_VALLEY_TOPS = [15, 19, 19, 17, 15];

const BOTTOM_TIER_DRIPS = [
  { x: 0, w: 34, h: 48, radius: '16px 0 18px 22px' },
  { x: 44, w: 22, h: 46, radius: '0 0 11px 11px' },
  { x: 76, w: 46, h: 80, radius: '0 0 23px 23px' },
  { x: 138, w: 22, h: 52, radius: '0 0 11px 11px' },
  { x: 170, w: 32, h: 68, radius: '0 0 16px 16px' },
  { x: 216, w: 34, h: 72, radius: '0 0 17px 17px' },
  { x: 260, w: 24, h: 50, radius: '0 16px 20px 14px' }
];
const BOTTOM_VALLEY_TOPS = [26, 28, 32, 32, 28, 24];

const TOP_GLOSS_SPOTS = [
  { left: 5, top: 38, w: 6, h: 15, rot: -16 },
  { left: 37, top: 61, w: 9, h: 5, rot: 34 },
  { left: 77, top: 56, w: 8, h: 4.5, rot: -28 },
  { left: 113, top: 73, w: 14, h: 6, rot: -38 },
  { left: 180, top: 44, w: 6, h: 17, rot: 14 }
];

const BOTTOM_GLOSS_SPOTS = [
  { left: 6, top: 55, w: 7, h: 22, rot: -12 },
  { left: 84, top: 99, w: 15, h: 6.5, rot: 38 },
  { left: 184, top: 95, w: 13, h: 5.5, rot: -32 },
  { left: 232, top: 98, w: 13, h: 6, rot: -34 },
  { left: 270, top: 72, w: 6.5, h: 14, rot: 12 }
];

const CREAM_SWIRLS = [
  { left: 23, top: 10, scale: 0.94 },
  { left: 81, top: 16, scale: 1 },
  { left: 139, top: 9, scale: 0.96 }
];

const CANDLE_CONFIG = [
  { left: 61, top: 23, tilt: 3.5 },
  { left: 115, top: 22, tilt: 1 }
];

function computeDripValleys(drips, valleyTops) {
  const valleys = [];
  for (let i = 0; i < drips.length - 1; i++) {
    const d1 = drips[i];
    const d2 = drips[i + 1];
    const gapLeft = d1.x + d1.w;
    const gapWidth = d2.x - gapLeft;
    const r = gapWidth / 2;
    const archTop = valleyTops[i];
    valleys.push({
      left: gapLeft - 1,
      width: gapWidth + 2,
      archTop,
      radius: r
    });
  }
  return valleys;
}

const TOP_VALLEYS = computeDripValleys(TOP_TIER_DRIPS, TOP_VALLEY_TOPS);
const BOTTOM_VALLEYS = computeDripValleys(BOTTOM_TIER_DRIPS, BOTTOM_VALLEY_TOPS);

const Cake = ({ candlesBlown, onCandleClick, smokePuffs = [] }) => {
  const stageRef = useRef(null);
  const lastPointerXRef = useRef(null);
  const windAccumRef = useRef(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [flameWind, setFlameWind] = useState(0);
  const [bouncing, setBouncing] = useState(false);
  const [embers, setEmbers] = useState([]);

  // Smooth decay for wind effect on candle flames
  useEffect(() => {
    if (Math.abs(flameWind) < 0.2) return;
    const timer = requestAnimationFrame(() => {
      setFlameWind(prev => prev * 0.88);
    });
    return () => cancelAnimationFrame(timer);
  }, [flameWind]);

  const spawnEmbers = useCallback((candleIdx) => {
    const baseLeft = candleIdx === 0 ? 41 : 58;
    const batch = Array.from({ length: 6 }, (_, i) => ({
      id: `${Date.now()}-${candleIdx}-${i}-${Math.random()}`,
      left: `${baseLeft + (Math.random() * 4 - 2)}%`,
      top: '10%',
      dx: `${(Math.random() - 0.5) * 34}px`,
      dy: `${-18 - Math.random() * 28}px`
    }));
    setEmbers(prev => [...prev, ...batch]);
    setTimeout(() => {
      setEmbers(prev => prev.filter(item => !batch.some(b => b.id === item.id)));
    }, 700);
  }, []);

  const triggerCandleBlow = useCallback((idx) => {
    if (candlesBlown[idx]) return;
    spawnEmbers(idx);
    onCandleClick(idx);
  }, [candlesBlown, onCandleClick, spawnEmbers]);

  // JS interactive tilt + cursor "blow/fan" wind physics across flames
  const handleStagePointerMove = (e) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const nx = (clientX - rect.left) / rect.width - 0.5;
    const ny = (clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 8, ry: nx * 10 });

    const relY = (clientY - rect.top) / rect.height;
    if (lastPointerXRef.current !== null && relY < 0.34) {
      const vx = clientX - lastPointerXRef.current;
      const clampedWind = Math.max(-26, Math.min(26, vx * 1.35));
      setFlameWind(clampedWind);

      if (Math.abs(vx) > 14) {
        windAccumRef.current += Math.abs(vx);
        if (windAccumRef.current > 120) {
          windAccumRef.current = 0;
          const relX = (clientX - rect.left) / rect.width;
          if (relX < 0.5 && !candlesBlown[0]) triggerCandleBlow(0);
          else if (relX >= 0.5 && !candlesBlown[1]) triggerCandleBlow(1);
        }
      }
    }
    lastPointerXRef.current = clientX;
  };

  const handleStagePointerLeave = () => {
    lastPointerXRef.current = null;
    windAccumRef.current = 0;
    setTilt({ rx: 0, ry: 0 });
  };

  const handleCakeBodyClick = () => {
    setBouncing(false);
    requestAnimationFrame(() => setBouncing(true));
    audioEngine.playPop();
  };

  return (
    <div
      ref={stageRef}
      className="cake-wrapper"
      onMouseMove={handleStagePointerMove}
      onTouchMove={handleStagePointerMove}
      onMouseLeave={handleStagePointerLeave}
      onTouchEnd={handleStagePointerLeave}
    >
      <div
        className={`css-cake-stage ${bouncing ? 'cake-jelly-bounce' : ''}`}
        onAnimationEnd={() => setBouncing(false)}
        style={{
          '--cake-rx': `${tilt.rx}deg`,
          '--cake-ry': `${tilt.ry}deg`,
          '--flame-wind': `${flameWind}deg`
        }}
      >
        {/* Soft ground contact shadow */}
        <div className="css-cake-ground-shadow" />

        {/* ===== BOTTOM TIER ===== */}
        <div className="cake-tier-bottom" onClick={handleCakeBodyClick}>
          {/* Cocoa Sponge Cylinder */}
          <div className="bottom-sponge">
            <div className="sponge-light-body bottom-light-body" />
            {/* Cel-shaded drip cast shadow on sponge */}
            <div className="drip-cast-shadow bottom-drip-shadow">
              <div className="shadow-collar bottom-shadow-collar" />
              {BOTTOM_TIER_DRIPS.map((d, i) => (
                <div
                  key={`bs-drip-${i}`}
                  className="glaze-drip-piece shadow-piece"
                  style={{
                    left: `${d.x}px`,
                    width: `${d.w}px`,
                    height: `${d.h}px`,
                    borderRadius: d.radius
                  }}
                />
              ))}
            </div>
          </div>

          {/* Dark Chocolate Frosting & Seamless Wavy Drips */}
          <div className="tier-glaze bottom-glaze">
            <div className="glaze-top-ellipse bottom-glaze-top" />
            <div className="glaze-collar bottom-glaze-collar" />

            {BOTTOM_TIER_DRIPS.map((d, i) => (
              <div
                key={`b-drip-${i}`}
                className="glaze-drip-piece"
                style={{
                  left: `${d.x}px`,
                  top: '42px',
                  width: `${d.w}px`,
                  height: `${d.h}px`,
                  borderRadius: d.radius
                }}
              />
            ))}

            {BOTTOM_VALLEYS.map((v, i) => (
              <div
                key={`b-val-${i}`}
                className="glaze-valley-piece"
                style={{
                  left: `${v.left}px`,
                  top: '41px',
                  width: `${v.width}px`,
                  height: `${v.archTop + v.radius + 1}px`,
                  background: `
                    linear-gradient(#492e1d, #492e1d) 0 0 / 100% ${v.archTop + 1}px no-repeat,
                    radial-gradient(circle ${v.radius}px at 50% 100%, transparent 96%, #492e1d 100%) 0 ${v.archTop}px / 100% ${v.radius + 1}px no-repeat
                  `
                }}
              />
            ))}

            {/* Rim & Drip Cream Gloss Highlights */}
            <div className="rim-highlight bottom-rim-left" />
            <div className="rim-highlight-dash bottom-rim-mid" />
            <div className="rim-highlight bottom-rim-right" />

            {BOTTOM_GLOSS_SPOTS.map((g, i) => (
              <span
                key={`b-gloss-${i}`}
                className="drip-gloss-spot"
                style={{
                  left: `${g.left}px`,
                  top: `${g.top}px`,
                  width: `${g.w}px`,
                  height: `${g.h}px`,
                  transform: `rotate(${g.rot}deg)`
                }}
              />
            ))}
          </div>
        </div>

        {/* ===== TOP TIER ===== */}
        <div className="cake-tier-top" onClick={handleCakeBodyClick}>
          {/* Contact shadow on bottom tier */}
          <div className="top-tier-base-shadow" />

          {/* Cocoa Sponge Cylinder */}
          <div className="top-sponge">
            <div className="sponge-light-body top-light-body" />
            <div className="drip-cast-shadow top-drip-shadow">
              <div className="shadow-collar top-shadow-collar" />
              {TOP_TIER_DRIPS.map((d, i) => (
                <div
                  key={`ts-drip-${i}`}
                  className="glaze-drip-piece shadow-piece"
                  style={{
                    left: `${d.x}px`,
                    width: `${d.w}px`,
                    height: `${d.h}px`,
                    borderRadius: d.radius
                  }}
                />
              ))}
            </div>
          </div>

          {/* Dark Chocolate Frosting & Seamless Wavy Drips */}
          <div className="tier-glaze top-glaze">
            <div className="glaze-top-ellipse top-glaze-top" />
            <div className="glaze-collar top-glaze-collar" />

            {TOP_TIER_DRIPS.map((d, i) => (
              <div
                key={`t-drip-${i}`}
                className="glaze-drip-piece"
                style={{
                  left: `${d.x}px`,
                  top: '27px',
                  width: `${d.w}px`,
                  height: `${d.h}px`,
                  borderRadius: d.radius
                }}
              />
            ))}

            {TOP_VALLEYS.map((v, i) => (
              <div
                key={`t-val-${i}`}
                className="glaze-valley-piece"
                style={{
                  left: `${v.left}px`,
                  top: '26px',
                  width: `${v.width}px`,
                  height: `${v.archTop + v.radius + 1}px`,
                  background: `
                    linear-gradient(#492e1d, #492e1d) 0 0 / 100% ${v.archTop + 1}px no-repeat,
                    radial-gradient(circle ${v.radius}px at 50% 100%, transparent 96%, #492e1d 100%) 0 ${v.archTop}px / 100% ${v.radius + 1}px no-repeat
                  `
                }}
              />
            ))}

            {/* Rim & Drip Cream Gloss Highlights */}
            <div className="rim-highlight top-rim-left" />
            <div className="rim-highlight top-rim-right" />

            {TOP_GLOSS_SPOTS.map((g, i) => (
              <span
                key={`t-gloss-${i}`}
                className="drip-gloss-spot"
                style={{
                  left: `${g.left}px`,
                  top: `${g.top}px`,
                  width: `${g.w}px`,
                  height: `${g.h}px`,
                  transform: `rotate(${g.rot}deg)`
                }}
              />
            ))}
          </div>

          {/* 3 Piped Whipped Cream Swirls */}
          {CREAM_SWIRLS.map((swirl, idx) => (
            <div
              key={`swirl-${idx}`}
              className="cream-swirl"
              style={{
                left: `${swirl.left}px`,
                top: `${swirl.top}px`,
                transform: `scale(${swirl.scale})`
              }}
            >
              <span className="cream-peak" />
              <span className="cream-lobe cream-lobe-left" />
              <span className="cream-lobe cream-lobe-right" />
              <span className="cream-lobe cream-lobe-center" />
              <span className="cream-ridge cream-ridge-1" />
              <span className="cream-ridge cream-ridge-2" />
            </div>
          ))}

          {/* 2 Interactive Pink Diagonal-Striped Candles */}
          {CANDLE_CONFIG.map((c, idx) => (
            <div
              key={`candle-${idx}`}
              className={`css-candle ${candlesBlown[idx] ? 'is-blown' : 'is-lit'}`}
              style={{
                left: `${c.left}px`,
                top: `${c.top}px`,
                '--candle-tilt': `${c.tilt}deg`
              }}
              onClick={(e) => {
                e.stopPropagation();
                triggerCandleBlow(idx);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerCandleBlow(idx);
                }
              }}
              aria-label={`Lilin ulang tahun ${idx + 1}`}
            >
              {/* Base shadow on chocolate */}
              <span className="candle-base-shadow" />

              {/* Striped wax body */}
              <div className="candle-wax-body">
                <span className="candle-wax-top" />
              </div>

              {/* Wick */}
              <span className="candle-wick">
                {candlesBlown[idx] && <span className="wick-ember-dot" />}
              </span>

              {/* Pure CSS Dual-Tone Illustrated Flame */}
              {!candlesBlown[idx] && (
                <div className={`css-flame css-flame-${idx}`}>
                  <span className="css-flame-glow" />
                  <span className="css-flame-outer">
                    <span className="css-flame-inner" />
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Smoke puffs anchored directly in cake stage coordinates */}
        {smokePuffs.map(puff => (
          <div
            key={puff.id}
            className="smoke-puff"
            style={{ left: puff.x, top: puff.y }}
          />
        ))}

        {/* JS-spawned ember sparks when candle is blown out */}
        {embers.map(emb => (
          <span
            key={emb.id}
            className="cake-ember-spark"
            style={{
              left: emb.left,
              top: emb.top,
              '--dx': emb.dx,
              '--dy': emb.dy
            }}
          />
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 4. PRESETS DATA
// ==========================================
const MESSAGE_PRESETS = [
  {
    label: '🎂 Sahabat',
    to: 'Sahabat Terbaikku',
    msg: 'Selamat ulang tahun sahabat terbaikku! 🎉 Terima kasih sudah selalu ada dalam suka dan duka. Semoga panjang umur, sehat selalu, rezeki melimpah ruah, dan segala impian hebatmu tercapai tahun ini! Teruslah bersinar! ✨'
  },
  {
    label: '💖 Pasangan',
    to: 'Kekasih Hatiku',
    msg: 'Selamat ulang tahun untuk orang paling spesial di hatiku! ❤️ Semoga harimu seindah senyummu dan tahun ini membawa berjuta kebahagiaan serta berkah untuk kita berdua. Terima kasih sudah hadir dalam hidupku. Love you always! 🌹'
  },
  {
    label: '🌸 Keluarga',
    to: 'Keluarga Tercinta',
    msg: 'Barakallah fii umrik! 🤲 Semoga senantiasa diberikan kesehatan, keberkahan umur, dimudahkan dalam segala urusan, dan selalu dalam lindungan-Nya. Selamat ulang tahun dan bahagia selalu! 🎁✨'
  },
  {
    label: '✨ Singkat & Manis',
    to: 'Teman Terbaik',
    msg: 'Happy Birthday! 🥳 Wish you all the best, makin sukses kariernya, sehat dan bahagia selalu, serta penuh keberuntungan di setiap langkah hidupmu! Enjoy your special day! 🌟🍰'
  }
];

const THEME_PRESETS = [
  { color: '#d32f2f', name: 'Ruby Merah' },
  { color: '#1976d2', name: 'Sapphire Biru' },
  { color: '#e91e63', name: 'Rose Pink' },
  { color: '#7b1fa2', name: 'Amethyst Ungu' },
  { color: '#0f766e', name: 'Emerald Hijau' },
  { color: '#b45309', name: 'Amber Gold' },
  { color: '#262626', name: 'Obsidian Hitam' }
];

const AMBIENT_STARS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 96 + 2}%`,
  top: `${(i * 29 + 11) % 92 + 4}%`,
  size: (i % 3) + 2,
  delay: `${(i * 0.37) % 4}s`,
  duration: `${2.8 + (i % 4) * 0.85}s`
}));

// ==========================================
// 5. MAIN APP COMPONENT
// ==========================================
function App() {
  const [page, setPage] = useState('setup'); // 'setup' | 'card'
  const [to, setTo] = useState('Sahabat Terbaik');
  const [from, setFrom] = useState('Teman Dekatmu');
  const [msg, setMsg] = useState(
    'Selamat ulang tahun! 🎂 Penambahan usia adalah berkah, semoga hari-harimu selalu diiringi kebahagiaan, kesehatan prima, kelancaran rezeki, serta terkabulnya rencana indahmu. Semoga kado dan kue ini membuat harimu makin spesial! 🎉✨'
  );
  const [boxColor, setBoxColor] = useState('#d32f2f');

  const [giftOpen, setGiftOpen] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [candlesBlown, setCandlesBlown] = useState([false, false]); // 2 candles
  const [confettiBurst, setConfettiBurst] = useState(0);
  const [toast, setToast] = useState('');
  const [smokePuffs, setSmokePuffs] = useState([]);
  const [mouseRot, setMouseRot] = useState({ x: -12, y: 38 });
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [userMuted, setUserMuted] = useState(false);
  const shortUrlCache = useRef({ key: '', url: '' });

  // URL parameters decoding
  useEffect(() => {
    let hasParams = false;

    // Check hash (#d=...) or search query (?d=...)
    let encodedData = '';
    const hash = window.location.hash;
    if (hash.startsWith('#d=')) {
      encodedData = hash.slice(3);
    } else if (hash.length > 1 && !hash.includes('=')) {
      encodedData = hash.slice(1);
    }

    if (!encodedData) {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('d')) encodedData = searchParams.get('d');
    }

    if (encodedData) {
      try {
        let str = encodedData.replace(/-/g, '+').replace(/_/g, '/');
        while (str.length % 4) str += '=';
        const raw = atob(str);
        const decoded = new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0)));
        const parts = decoded.split('|');
        if (parts.length >= 3) {
          setTo(parts[0]);
          setFrom(parts[1]);

          let rawMsg = parts.slice(2, -1).join('|');
          if (rawMsg.startsWith('@')) {
            const idx = parseInt(rawMsg.slice(1), 10);
            if (!isNaN(idx) && MESSAGE_PRESETS[idx]) {
              rawMsg = MESSAGE_PRESETS[idx].msg;
            }
          }
          setMsg(rawMsg);

          let tc = parts[parts.length - 1];
          const numIdx = parseInt(tc, 10);
          if (!isNaN(numIdx) && tc.length === 1 && THEME_PRESETS[numIdx]) {
            tc = THEME_PRESETS[numIdx].color;
          } else if (tc === 'r' || tc === 'red') tc = '#d32f2f';
          else if (tc === 'b' || tc === 'blue') tc = '#1976d2';
          else if (tc === 'k' || tc === 'pink') tc = '#e91e63';
          else if (tc === 'p' || tc === 'purple') tc = '#7b1fa2';
          else if (!tc.startsWith('#')) tc = `#${tc}`;

          setBoxColor(tc);
          hasParams = true;
        }
      } catch {}
    }

    if (!hasParams) {
      const params = new URLSearchParams(window.location.search);
      const paramTo = params.get('to');
      const paramFrom = params.get('from');
      const paramMsg = params.get('msg');
      const paramTheme = params.get('theme');

      if (paramTo) { setTo(paramTo); hasParams = true; }
      if (paramFrom) { setFrom(paramFrom); hasParams = true; }
      if (paramMsg) { setMsg(paramMsg); hasParams = true; }
      if (paramTheme) {
        let tc = paramTheme;
        if (tc === 'red') tc = '#d32f2f';
        if (tc === 'blue') tc = '#1976d2';
        if (tc === 'pink') tc = '#e91e63';
        if (tc === 'purple') tc = '#7b1fa2';
        setBoxColor(tc);
        hasParams = true;
      }
    }

    if (hasParams) {
      setPage('card');
    }
  }, []);

  // Music toggle handler (immediate start and stop)
  const toggleMusic = useCallback(() => {
    if (isMusicPlaying) {
      audioEngine.stopMelody();
      setIsMusicPlaying(false);
      setUserMuted(true);
      setToast('🔇 Musik dimatikan');
      setTimeout(() => setToast(''), 2500);
    } else {
      audioEngine.startMelody();
      setIsMusicPlaying(true);
      setUserMuted(false);
      setToast('🎵 Musik dinyalakan');
      setTimeout(() => setToast(''), 2500);
    }
  }, [isMusicPlaying]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      audioEngine.stopMelody();
    };
  }, []);

  // 3D Gift Box mouse & touch tilt handler
  const handleMouseMove = (e) => {
    if (giftOpen || isOpening) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const rotX = -12 - (y / rect.height) * 28;
    const rotY = 38 + (x / rect.width) * 36;
    setMouseRot({ x: rotX, y: rotY });
  };

  const handleTouchMove = (e) => {
    if (giftOpen || isOpening || !e.touches[0]) return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const x = touch.clientX - rect.left - rect.width / 2;
    const y = touch.clientY - rect.top - rect.height / 2;
    const rotX = -12 - (y / rect.height) * 24;
    const rotY = 38 + (x / rect.width) * 30;
    setMouseRot({ x: rotX, y: rotY });
  };

  const handlePointerLeave = () => {
    setMouseRot({ x: -12, y: 38 });
  };

  // Open gift box trigger
  const handleOpenGift = () => {
    if (giftOpen || isOpening) return;
    setIsOpening(true);
    setConfettiBurst(prev => prev + 1);
    audioEngine.playPop();

    // Start background music if not deliberately muted by user
    if (!userMuted && !isMusicPlaying) {
      audioEngine.startMelody();
      setIsMusicPlaying(true);
    }
    
    setTimeout(() => {
      setGiftOpen(true);
      setIsOpening(false);
    }, 1100);
  };

  // Candle blowing handler (2 candles)
  const handleCandleClick = (index) => {
    if (candlesBlown[index]) return;
    
    audioEngine.playBlow();
    
    const wickCoords = [
      { x: '135px', y: '34px' }, // Candle 0 (left) in 320x346 stage
      { x: '189px', y: '33px' }  // Candle 1 (right) in 320x346 stage
    ];

    const newPuff = {
      id: Date.now() + Math.random(),
      x: wickCoords[index].x,
      y: wickCoords[index].y
    };
    setSmokePuffs(prev => [...prev, newPuff]);
    setTimeout(() => {
      setSmokePuffs(prev => prev.filter(p => p.id !== newPuff.id));
    }, 850);

    const nextStates = [...candlesBlown];
    nextStates[index] = true;
    setCandlesBlown(nextStates);

    // If both candles are blown, trigger grand celebration!
    if (nextStates.every(Boolean)) {
      setTimeout(() => {
        audioEngine.playCheer();
        setConfettiBurst(prev => prev + 1);
      }, 350);
    }
  };

  // Relight candles
  const handleRelight = () => {
    audioEngine.playChime();
    setCandlesBlown([false, false]);
    setToast('🔥 Lilin dinyalakan kembali!');
    setTimeout(() => setToast(''), 2500);
  };

  // Build ultra-compact raw share link
  const buildShareUrl = () => {
    const baseUrl = window.location.origin + window.location.pathname;

    // Check if message matches any template
    const pIdx = MESSAGE_PRESETS.findIndex(p => p.msg.trim() === msg.trim());
    const msgCode = pIdx >= 0 ? `@${pIdx}` : msg;

    // Check if box color matches any theme preset
    const cIdx = THEME_PRESETS.findIndex(t => t.color.toLowerCase() === boxColor.toLowerCase());
    const colorCode = cIdx >= 0 ? `${cIdx}` : boxColor.replace(/^#/, '');

    const payload = `${to}|${from}|${msgCode}|${colorCode}`;
    const bytes = new TextEncoder().encode(payload);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const encoded = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${baseUrl}#d=${encoded}`;
  };

  // Get shortest possible URL using multi-provider shortener APIs with instant fallback
  const getShortLink = async () => {
    const longUrl = buildShareUrl();
    const cacheKey = `${to}|${from}|${msg}|${boxColor}`;
    if (shortUrlCache.current.key === cacheKey && shortUrlCache.current.url) {
      return shortUrlCache.current.url;
    }

    let result = longUrl;

    // Strategy 1: da.gd (CORS-enabled, clean ~19 characters)
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3200);
      const res = await fetch(`https://da.gd/s?url=${encodeURIComponent(longUrl)}`, {
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (res.ok) {
        const text = (await res.text()).trim();
        if (text.startsWith('http')) {
          result = text;
        }
      }
    } catch {}

    // Strategy 2: spoo.me (CORS-enabled, clean ~21 characters)
    if (result === longUrl) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 3200);
        const res = await fetch('https://spoo.me/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json'
          },
          body: `url=${encodeURIComponent(longUrl)}`,
          signal: ctrl.signal
        });
        clearTimeout(tid);
        if (res.ok) {
          const data = await res.json();
          if (data && data.short_url) {
            result = data.short_url.replace(/^http:/, 'https:');
          }
        }
      } catch {}
    }

    // Strategy 3: clck.ru
    if (result === longUrl) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 3200);
        const res = await fetch(`https://clck.ru/--?url=${encodeURIComponent(longUrl)}`, {
          signal: ctrl.signal
        });
        clearTimeout(tid);
        if (res.ok) {
          const text = (await res.text()).trim();
          if (text.startsWith('http')) {
            result = text;
          }
        }
      } catch {}
    }

    shortUrlCache.current = { key: cacheKey, url: result };
    return result;
  };

  // Copy share link
  const handleShare = async () => {
    setToast('⏳ Menyiapkan link pendek...');
    try {
      const shortUrl = await getShortLink();
      await navigator.clipboard.writeText(shortUrl);
      audioEngine.playChime();
      setToast('✨ Link pendek berhasil disalin ke clipboard!');
    } catch {
      setToast('Gagal menyalin link otomatis.');
    }
    setTimeout(() => setToast(''), 4000);
  };

  // WhatsApp direct share
  const handleWhatsAppShare = async () => {
    setToast('⏳ Menyiapkan link pendek...');
    const shortUrl = await getShortLink();
    const text = `Halo ${to}! 🎁 Ada kado dan kartu ucapan spesial ulang tahun untukmu nih, yuk buka kadonya di sini:\n\n${shortUrl}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  const handleReset = () => {
    setGiftOpen(false);
    setCandlesBlown([false, false]);
    setMouseRot({ x: -12, y: 38 });
  };

  const blownCount = candlesBlown.filter(Boolean).length;
  const activeThemeObj = THEME_PRESETS.find(
    t => t.color.toLowerCase() === boxColor.toLowerCase()
  );
  const activeThemeLabel = activeThemeObj ? activeThemeObj.name : `Kustom ${boxColor.toUpperCase()}`;

  return (
    <div className="app-container" style={{ '--box-color': boxColor }}>
      {/* Ambient Bokeh Orbs & Starlight Background */}
      <div className="ambient-bg">
        <div className="bokeh-orb bokeh-1" />
        <div className="bokeh-orb bokeh-2" />
        <div className="bokeh-orb bokeh-3" />
        <div className="bokeh-orb bokeh-theme" />
        {AMBIENT_STARS.map(star => (
          <span
            key={star.id}
            className="ambient-star"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
              animationDuration: star.duration
            }}
          />
        ))}
      </div>

      {/* Confetti Particle Canvas */}
      <ConfettiCanvas active={giftOpen} triggerBurst={confettiBurst} />

      {/* Top Bar with Brand Pill & Music Visualizer */}
      <header className="top-nav">
        <div className="brand-chip">
          <span className="brand-dot" />
          <span>Birthday Atelier</span>
        </div>

        <button 
          className={`music-toggle ${isMusicPlaying ? 'playing' : 'muted'}`}
          onClick={toggleMusic}
          title={isMusicPlaying ? "Matikan Musik" : "Nyalakan Musik"}
          aria-label={isMusicPlaying ? "Matikan Musik" : "Nyalakan Musik"}
        >
          {isMusicPlaying ? (
            <>
              <div className="audio-waves">
                <span className="wave-bar" />
                <span className="wave-bar" />
                <span className="wave-bar" />
                <span className="wave-bar" />
              </div>
              <span>Musik ON</span>
            </>
          ) : (
            <>
              <span className="music-off-icon">♪</span>
              <span>Musik OFF</span>
            </>
          )}
        </button>
      </header>

      {/* Toast Notification */}
      {toast && <div className="toast">{toast}</div>}

      {/* =========================================================
          SCREEN 1: SETUP CUSTOMIZATION STUDIO
         ========================================================= */}
      {page === 'setup' && (
        <section className="config-panel">
          <div className="config-glow-orb" />

          <div className="panel-header">
            <div className="panel-badge">✦ Luxury Birthday Studio</div>
            <h2>Rancang Kejutan <span>Istimewa</span></h2>
            <p className="panel-subtitle">
              Personalisasi kartu ucapan eksklusif, kotak kado 3D interaktif, dan kue ulang tahun cokelat berlapis.
            </p>
          </div>
          
          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="input-to">
                <span>Kepada (Penerima)</span>
              </label>
              <input 
                id="input-to"
                type="text" 
                value={to} 
                onChange={(e) => setTo(e.target.value)} 
                placeholder="Contoh: Sahabatku Budi"
                maxLength={40}
              />
            </div>

            <div className="form-group">
              <label htmlFor="input-from">
                <span>Dari (Pengirim)</span>
              </label>
              <input 
                id="input-from"
                type="text" 
                value={from} 
                onChange={(e) => setFrom(e.target.value)} 
                placeholder="Contoh: Teman Dekatmu"
                maxLength={40}
              />
            </div>
          </div>

          <div className="form-group">
            <label>
              <span>Pesan & Doa Terbaik</span>
              <span className="label-meta">{msg.length} karakter</span>
            </label>
            
            {/* Quick preset chips */}
            <div className="preset-templates">
              {MESSAGE_PRESETS.map((p, idx) => {
                const isSelected = msg === p.msg;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`preset-chip ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setTo(p.to);
                      setMsg(p.msg);
                      audioEngine.playChime();
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <textarea 
              value={msg} 
              onChange={(e) => setMsg(e.target.value)} 
              placeholder="Tuliskan doa dan harapan terindahmu..."
              rows={4}
            />
          </div>

          <div className="form-group">
            <label>
              <span>Warna Pita & Kotak Kado</span>
              <span className="theme-name-pill">{activeThemeLabel}</span>
            </label>
            <div className="theme-selector">
              {THEME_PRESETS.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`theme-swatch ${boxColor.toLowerCase() === t.color.toLowerCase() ? 'active' : ''}`}
                  style={{ backgroundColor: t.color }}
                  onClick={() => setBoxColor(t.color)}
                  title={t.name}
                  aria-label={t.name}
                />
              ))}

              <label className="custom-color-wrap" title="Pilih warna kustom">
                <input 
                  type="color" 
                  value={boxColor} 
                  onChange={(e) => setBoxColor(e.target.value)}
                  className="custom-color-input"
                  aria-label="Pilih warna kustom"
                />
                <span className="custom-color-label">Kustom</span>
              </label>
            </div>
          </div>

          <button 
            type="button" 
            className="btn-primary" 
            onClick={() => {
              audioEngine.playChime();
              setPage('card');
            }}
          >
            <span className="btn-shimmer" />
            <span>Bungkus & Lihat Kejutan</span>
            <span>🎁</span>
          </button>
        </section>
      )}

      {/* =========================================================
          SCREEN 2: INTERACTIVE PRESENTATION
         ========================================================= */}
      {page === 'card' && (
        <main className="scene-container">
          
          {/* Closed State: 3D Gift Box */}
          {!giftOpen && (
            <div className="closed-gift-scene">
              <div className="recipient-spotlight">
                <span className="recipient-eyebrow">✦ Kejutan Ulang Tahun Spesial ✦</span>
                <h1 className="recipient-heading">Untuk <span>{to || 'Kamu'}</span></h1>
                {from && <p className="recipient-sub">Kiriman hangat dari <strong>{from}</strong></p>}
              </div>

              <div 
                className="gift-box-area"
                onMouseMove={handleMouseMove}
                onTouchMove={handleTouchMove}
                onMouseLeave={handlePointerLeave}
                onTouchEnd={handlePointerLeave}
                onClick={handleOpenGift}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenGift();
                  }
                }}
                aria-label="Klik untuk membuka kotak kado ulang tahun"
              >
                {/* Ambient spotlight & floor shadow */}
                <div className="gift-aura-ring" />
                <div className="box-pedestal-shadow" />

                <div 
                  className={`gift-box-wrapper ${isOpening ? 'open' : 'closed'}`}
                  style={{ transform: `rotateX(${mouseRot.x}deg) rotateY(${mouseRot.y}deg)` }}
                >
                  <div className="gift-box">
                    <div className="box-inner-glow" />
                    <div className="box-face face-front">
                      <div className="box-ribbon-v" />
                    </div>
                    <div className="box-face face-back">
                      <div className="box-ribbon-v" />
                    </div>
                    <div className="box-face face-left">
                      <div className="box-ribbon-v" />
                    </div>
                    <div className="box-face face-right">
                      <div className="box-ribbon-v" />
                    </div>
                    <div className="box-face face-bottom" />
                  </div>

                  {/* Lid */}
                  <div className="gift-box-lid">
                    <div className="lid-face face-lid-top">
                      <div className="lid-ribbon-h" />
                      <div className="lid-ribbon-v" />
                      
                      {/* Ribbon Bow */}
                      <div className="ribbon-bow">
                        <div className="bow-loop-container">
                          <div className="bow-loop loop-1" />
                          <div className="bow-loop loop-2" />
                          <div className="bow-loop loop-3" />
                          <div className="bow-loop loop-4" />
                          <div className="bow-loop loop-5" />
                          <div className="bow-loop loop-6" />
                          <div className="bow-loop loop-7" />
                          <div className="bow-loop loop-8" />
                          <div className="bow-loop-small sloop-1" />
                          <div className="bow-loop-small sloop-2" />
                          <div className="bow-loop-small sloop-3" />
                          <div className="bow-loop-small sloop-4" />
                        </div>
                        <div className="bow-center" />
                      </div>
                    </div>
                    <div className="lid-face face-lid-front"><div className="lid-side-ribbon" /></div>
                    <div className="lid-face face-lid-back"><div className="lid-side-ribbon" /></div>
                    <div className="lid-face face-lid-left"><div className="lid-side-ribbon" /></div>
                    <div className="lid-face face-lid-right"><div className="lid-side-ribbon" /></div>
                  </div>
                </div>
              </div>

              <button 
                type="button"
                className="hint-badge" 
                onClick={handleOpenGift}
              >
                <span>🎁</span>
                <span>Ketuk Kotak Kado untuk Membuka</span>
                <span>✨</span>
              </button>
            </div>
          )}

          {/* Open State: Cake & Greeting Card */}
          {giftOpen && (
            <div className="revealed-content">
              
              {/* CSS + JS 2-Tier Chocolate Cake Stage */}
              <div className="cake-container">
                <div className="cake-stage-aura" />

                <Cake 
                  candlesBlown={candlesBlown} 
                  onCandleClick={handleCandleClick}
                  smokePuffs={smokePuffs}
                />

                {/* Candles status indicator */}
                {!candlesBlown.every(Boolean) ? (
                  <div className="candles-status">
                    <div className="candle-dots" aria-hidden="true">
                      {candlesBlown.map((blown, i) => (
                        <span key={i} className={`candle-dot ${blown ? 'off' : 'lit'}`} />
                      ))}
                    </div>
                    <span>Tiup lilin! Klik atau kipas apinya ({blownCount}/{candlesBlown.length})</span>
                  </div>
                ) : (
                  <div className="candles-status success">
                    <span>🎉 Make a wish! Semoga semua impianmu terkabul ✨</span>
                  </div>
                )}

                {/* Relight button */}
                <div className="cake-action-wrap">
                  <button 
                    type="button" 
                    className="btn-relight"
                    onClick={handleRelight}
                    title="Nyalakan lilin kue kembali"
                  >
                    <span>🔥</span>
                    <span>Nyalakan Lilin Lagi</span>
                  </button>
                </div>
              </div>

              {/* Greeting Card (Editorial Luxury Cotton Parchment) */}
              <div className="card-container">
                <article className={`greeting-card ${candlesBlown.every(Boolean) ? 'expanded' : ''}`}>
                  {/* Filigree decorative corners */}
                  <div className="card-corner corner-tl" />
                  <div className="card-corner corner-tr" />
                  <div className="card-corner corner-bl" />
                  <div className="card-corner corner-br" />

                  {/* Embossed Wax Seal */}
                  <div className="wax-stamp" aria-hidden="true">
                    <span>🎂</span>
                  </div>

                  <div className="card-header">
                    <span className="card-ornament-line" />
                    <span className="card-header-text">Happy Birthday</span>
                    <span className="card-ornament-line" />
                  </div>

                  <div className="card-to">Dear {to},</div>
                  <div className="card-body">{msg}</div>

                  <div className="card-footer-divider" />

                  <div className="card-from">
                    <span>Dengan penuh kehangatan,</span>
                    {from}
                  </div>
                </article>
              </div>

            </div>
          )}

          {/* Bottom Floating Glass Action Dock */}
          <footer className="scene-actions">
            {giftOpen && (
              <button 
                type="button" 
                className="btn-action btn-secondary" 
                onClick={handleReset}
              >
                <span>🔄</span>
                <span>Tutup Kado</span>
              </button>
            )}

            <button 
              type="button" 
              className={`btn-action btn-secondary ${isMusicPlaying ? 'is-active-music' : ''}`} 
              onClick={toggleMusic}
            >
              <span>{isMusicPlaying ? '🔇' : '🎵'}</span>
              <span>{isMusicPlaying ? 'Musik ON' : 'Putar Musik'}</span>
            </button>

            <button 
              type="button" 
              className="btn-action btn-secondary" 
              onClick={() => {
                audioEngine.playChime();
                setPage('setup');
              }}
            >
              <span>✏️</span>
              <span>Edit Kartu</span>
            </button>

            <button 
              type="button" 
              className="btn-action btn-accent" 
              onClick={handleShare}
            >
              <span>🔗</span>
              <span>Salin Link</span>
            </button>

            <button 
              type="button" 
              className="btn-action btn-whatsapp" 
              onClick={handleWhatsAppShare}
            >
              <span>📲</span>
              <span>Kirim WA</span>
            </button>
          </footer>

        </main>
      )}
    </div>
  );
}

export default App;
