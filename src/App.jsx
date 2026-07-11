import { useState, useEffect, useRef } from 'react'
import './App.css'

// ==========================================
// 1. WEB AUDIO API SYNTHESIZER
// ==========================================
class BirthdayAudioEngine {
  constructor() {
    this.ctx = null;
    this.melodyTimeout = null;
    this.isPlaying = false;
    this.tempo = 140; // BPM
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
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playNote(freq, startTime, duration) {
    if (!this.ctx) return;
    
    // Play dual oscillator chime (triangle wave + soft sine)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, startTime);
    filter.frequency.exponentialRampToValueAtTime(150, startTime + duration);

    // Audio envelope
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(0.12, startTime + 0.05); // Attack
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration - 0.02); // Decay/Release

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration);
    osc2.stop(startTime + duration);
  }

  startMelody() {
    this.init();
    if (this.isPlaying) return;
    this.isPlaying = true;
    
    const playLoop = () => {
      if (!this.isPlaying) return;
      let time = this.ctx.currentTime + 0.05;
      
      this.notesList.forEach(item => {
        const freq = this.frequencies[item.note];
        const duration = item.dur * (60 / this.tempo);
        this.playNote(freq, time, duration);
        time += duration;
      });

      const totalDuration = this.notesList.reduce((acc, item) => acc + item.dur * (60 / this.tempo), 0);
      this.melodyTimeout = setTimeout(playLoop, totalDuration * 1000);
    };

    playLoop();
  }

  stopMelody() {
    this.isPlaying = false;
    if (this.melodyTimeout) {
      clearTimeout(this.melodyTimeout);
      this.melodyTimeout = null;
    }
  }

  playPop() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(700, now + 0.12);
    
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playBlow() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    const bufferSize = this.ctx.sampleRate * 0.2; // 0.2 seconds whoosh noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(350, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.2);
    filter.Q.setValueAtTime(1.5, now);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    
    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    noiseSource.start(now);
    noiseSource.stop(now + 0.25);
  }

  playCheer() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Sparkle chord/arpeggio
    const sparkles = [523.25, 659.25, 783.99, 1046.50];
    sparkles.forEach((freq, idx) => {
      const startTime = now + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.08, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + 0.4);
    });
  }
}

const audioEngine = new BirthdayAudioEngine();

// ==========================================
// 2. CANVAS CONFETTI COMPONENT
// ==========================================
class ConfettiParticle {
  constructor(x, y, isBurst = false) {
    this.x = x;
    this.y = y;
    this.color = `hsl(${Math.random() * 360}, ${85 + Math.random() * 15}%, ${60 + Math.random() * 15}%)`;
    this.size = Math.random() * 8 + 5;
    this.shape = Math.random() > 0.4 ? 'circle' : 'rect';
    
    if (isBurst) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 7 + 4;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed - 1.5; // Slight upward push
    } else {
      // Gentle falling
      this.vx = Math.random() * 1.2 - 0.6;
      this.vy = Math.random() * 1.5 + 0.6;
    }
    
    this.gravity = 0.12;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 3 - 1.5;
    this.opacity = 1;
    this.fadeSpeed = isBurst ? 0.007 + Math.random() * 0.005 : 0;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.rotation += this.rotationSpeed;
    if (this.fadeSpeed > 0) {
      this.opacity -= this.fadeSpeed;
    }
  }
  
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.fillStyle = this.color;
    
    if (this.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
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

      // Filter active particles
      particlesRef.current = particlesRef.current.filter(
        p => p.opacity > 0 && p.y < height + 20 && p.x > -20 && p.x < width + 20
      );

      particlesRef.current.forEach(p => {
        p.update();
        p.draw(ctx);
      });

      // Spawn normal ambient particles
      if (active && Math.random() < 0.06) {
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

  // Burst trigger listener
  useEffect(() => {
    if (triggerBurst > 0) {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2 - 50;
      // Spawn burst particles
      for (let i = 0; i < 90; i++) {
        particlesRef.current.push(new ConfettiParticle(centerX, centerY, true));
      }
    }
  }, [triggerBurst]);

  return <canvas ref={canvasRef} className="confetti-canvas" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 100 }} />;
};

// ==========================================
// 3. SVG DOUBLE-TIER CHOCOLATE CAKE
// ==========================================
const Cake = ({ candlesBlown, onCandleClick }) => {
  return (
    <div className="cake-wrapper">
      <svg
        viewBox="0 0 400 420"
        className="cake-svg"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Cake body gradients */}
          <linearGradient id="cake-bottom" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c9956b"/>
            <stop offset="35%" stopColor="#a87048"/>
            <stop offset="70%" stopColor="#8b5635"/>
            <stop offset="100%" stopColor="#6d3f22"/>
          </linearGradient>
          <linearGradient id="cake-top" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d4a07a"/>
            <stop offset="40%" stopColor="#b87d52"/>
            <stop offset="100%" stopColor="#7a5030"/>
          </linearGradient>
          <linearGradient id="cake-surface-bottom" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d4a882"/>
            <stop offset="100%" stopColor="#b88a62"/>
          </linearGradient>
          <linearGradient id="cake-surface-top" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ddb892"/>
            <stop offset="100%" stopColor="#c49a70"/>
          </linearGradient>

          {/* Pink frosting gradient */}
          <linearGradient id="frosting-pink" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f48fb1"/>
            <stop offset="50%" stopColor="#e91e90"/>
            <stop offset="100%" stopColor="#f06292"/>
          </linearGradient>
          <linearGradient id="frosting-pink-top" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8bbd0"/>
            <stop offset="100%" stopColor="#f48fb1"/>
          </linearGradient>

          {/* Chocolate drip */}
          <linearGradient id="choco-drip" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#5d2f1f"/>
            <stop offset="100%" stopColor="#3d1508"/>
          </linearGradient>

          {/* Candle gradients */}
          <linearGradient id="candle-body-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff80ab"/>
            <stop offset="40%" stopColor="#f06292"/>
            <stop offset="100%" stopColor="#e91e63"/>
          </linearGradient>
          <linearGradient id="candle-body-2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#90caf9"/>
            <stop offset="40%" stopColor="#42a5f5"/>
            <stop offset="100%" stopColor="#1e88e5"/>
          </linearGradient>

          {/* Flame gradients - outer glow */}
          <radialGradient id="flame-glow" cx="50%" cy="60%" r="50%">
            <stop offset="0%" stopColor="#ffeb3b" stopOpacity="0.6"/>
            <stop offset="50%" stopColor="#ff9800" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#ff5722" stopOpacity="0"/>
          </radialGradient>
          {/* Flame body - outer */}
          <linearGradient id="flame-outer" x1="0.5" y1="1" x2="0.5" y2="0">
            <stop offset="0%" stopColor="#ff6d00"/>
            <stop offset="40%" stopColor="#ff9100"/>
            <stop offset="70%" stopColor="#ffc107"/>
            <stop offset="100%" stopColor="#ffeb3b"/>
          </linearGradient>
          {/* Flame body - inner */}
          <linearGradient id="flame-inner" x1="0.5" y1="1" x2="0.5" y2="0">
            <stop offset="0%" stopColor="#fff176"/>
            <stop offset="60%" stopColor="#ffffff"/>
            <stop offset="100%" stopColor="#fffde7"/>
          </linearGradient>

          {/* Plate gradient */}
          <linearGradient id="plate-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fafafa"/>
            <stop offset="100%" stopColor="#e0e0e0"/>
          </linearGradient>

          {/* Shadow filter */}
          <filter id="shadow-filter" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="4"/>
            <feOffset dx="0" dy="6" result="offsetblur"/>
            <feFlood floodColor="rgba(0,0,0,0.35)"/>
            <feComposite in2="offsetblur" operator="in"/>
            <feMerge>
              <feMergeNode/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>

          {/* Glow filter for flames */}
          <filter id="flame-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* ===== PLATE ===== */}
        <ellipse cx="200" cy="355" rx="155" ry="30" fill="url(#plate-grad)" opacity="0.15"/>

        {/* ===== BOTTOM TIER ===== */}
        {/* Side wall */}
        <path d="M 70 235 A 130 32 0 0 0 330 235 L 330 325 A 130 36 0 0 1 70 325 Z" fill="url(#cake-bottom)" filter="url(#shadow-filter)"/>
        {/* Bottom ellipse (base rim) */}
        <ellipse cx="200" cy="325" rx="130" ry="36" fill="#6d3f22"/>
        {/* Top surface */}
        <ellipse cx="200" cy="235" rx="130" ry="32" fill="url(#cake-surface-bottom)"/>
        
        {/* Pink frosting band on bottom tier */}
        <path d="M 70 245 A 130 32 0 0 0 330 245 L 330 260 A 130 32 0 0 1 70 260 Z" fill="url(#frosting-pink)" opacity="0.85"/>
        {/* Frosting drips on bottom tier */}
        <path d="M 100 260 Q 102 285 108 290 Q 114 260 118 260" fill="#e91e90" opacity="0.8"/>
        <path d="M 145 263 Q 148 298 155 302 Q 162 263 166 263" fill="#f06292" opacity="0.75"/>
        <path d="M 200 265 Q 203 305 210 308 Q 217 265 221 265" fill="#e91e90" opacity="0.8"/>
        <path d="M 255 263 Q 258 292 265 296 Q 272 263 276 263" fill="#f06292" opacity="0.75"/>
        <path d="M 295 260 Q 297 280 302 284 Q 307 260 310 260" fill="#e91e90" opacity="0.7"/>

        {/* Cream rosettes on bottom tier top rim */}
        {[130, 160, 190, 210, 240, 270].map((x, i) => (
          <g key={`rosette-b-${i}`} transform={`translate(${x}, ${220 + Math.sin(i * 1.2) * 8})`}>
            <circle r="7" fill="#fff8e1" opacity="0.9"/>
            <circle r="4" fill="#ffffff"/>
            <circle r="1.5" fill="#ffecb3"/>
          </g>
        ))}

        {/* ===== TOP TIER ===== */}
        {/* Side wall */}
        <path d="M 115 140 A 85 20 0 0 0 285 140 L 285 210 A 85 24 0 0 1 115 210 Z" fill="url(#cake-top)" filter="url(#shadow-filter)"/>
        {/* Bottom ellipse */}
        <ellipse cx="200" cy="210" rx="85" ry="24" fill="#7a5030"/>
        {/* Top surface */}
        <ellipse cx="200" cy="140" rx="85" ry="20" fill="url(#cake-surface-top)"/>

        {/* Chocolate frosting on top tier */}
        <ellipse cx="200" cy="140" rx="80" ry="17" fill="#5d2f1f" opacity="0.7"/>
        {/* Chocolate drips on top tier */}
        <path d="M 130 155 Q 132 175 137 180 Q 142 155 145 155" fill="url(#choco-drip)" opacity="0.9"/>
        <path d="M 165 157 Q 167 190 173 195 Q 179 157 182 157" fill="url(#choco-drip)" opacity="0.85"/>
        <path d="M 210 157 Q 213 185 219 190 Q 225 157 228 157" fill="url(#choco-drip)" opacity="0.9"/>
        <path d="M 250 155 Q 252 178 257 182 Q 262 155 265 155" fill="url(#choco-drip)" opacity="0.85"/>

        {/* Cream rosettes on top tier rim */}
        {[155, 178, 200, 222, 245].map((x, i) => (
          <g key={`rosette-t-${i}`} transform={`translate(${x}, ${132 + Math.sin(i * 1.5) * 5})`}>
            <circle r="6" fill="#fff8e1" opacity="0.9"/>
            <circle r="3.5" fill="#ffffff"/>
            <circle r="1.2" fill="#ffecb3"/>
          </g>
        ))}

        {/* Cherry on top */}
        <circle cx="200" cy="125" r="8" fill="#d50000"/>
        <circle cx="200" cy="125" r="7" fill="#e53935"/>
        <ellipse cx="198" cy="122" rx="3" ry="2" fill="#ff8a80" opacity="0.7"/>
        <path d="M 200 117 Q 203 110 208 108" stroke="#2e7d32" strokeWidth="1.5" fill="none"/>
        <ellipse cx="208" cy="108" rx="4" ry="2.5" fill="#4caf50" opacity="0.8"/>

        {/* ===== CANDLES ===== */}
        {/* Candle 1 (Left) */}
        <g className="candle-group" onClick={() => onCandleClick(0)} cursor="pointer">
          <rect x="168" y="70" width="10" height="58" rx="3" fill="url(#candle-body-1)"/>
          {/* White stripes */}
          <path d="M 168 78 L 178 73 M 168 88 L 178 83 M 168 98 L 178 93 M 168 108 L 178 103 M 168 118 L 178 113" stroke="rgba(255,255,255,0.6)" strokeWidth="2.5" strokeLinecap="round"/>
          {/* Wick */}
          <line x1="173" y1="70" x2="173" y2="60" stroke="#333" strokeWidth="1.8" strokeLinecap="round"/>
          
          {/* Flame 1 */}
          {!candlesBlown[0] && (
            <g className="flame-group">
              {/* Glow halo - pulsing */}
              <ellipse cx="173" cy="46" rx="18" ry="24" fill="url(#flame-glow)" filter="url(#flame-blur)">
                <animate attributeName="rx" values="16;20;14;18;16" dur="0.6s" repeatCount="indefinite"/>
                <animate attributeName="ry" values="22;26;20;24;22" dur="0.5s" repeatCount="indefinite"/>
                <animate attributeName="opacity" values="0.7;1;0.6;0.9;0.7" dur="0.4s" repeatCount="indefinite"/>
              </ellipse>
              {/* Outer flame - dancing shape */}
              <path fill="url(#flame-outer)" opacity="0.95">
                <animate attributeName="d" dur="0.35s" repeatCount="indefinite" values="
                  M 173 62 C 164 50 162 38 173 22 C 184 38 182 50 173 62 Z;
                  M 173 62 C 166 52 160 36 173 20 C 182 36 180 52 173 62 Z;
                  M 173 62 C 163 48 164 34 173 18 C 185 34 183 48 173 62 Z;
                  M 173 62 C 167 51 161 37 173 21 C 181 37 179 51 173 62 Z;
                  M 173 62 C 164 50 162 38 173 22 C 184 38 182 50 173 62 Z
                "/>
              </path>
              {/* Inner flame - independent morph */}
              <path fill="url(#flame-inner)" opacity="0.9">
                <animate attributeName="d" dur="0.28s" repeatCount="indefinite" values="
                  M 173 60 C 168 52 167 42 173 30 C 179 42 178 52 173 60 Z;
                  M 173 60 C 169 53 165 40 173 28 C 178 40 177 53 173 60 Z;
                  M 173 60 C 167 50 168 38 173 26 C 180 38 179 50 173 60 Z;
                  M 173 60 C 170 54 166 41 173 29 C 177 41 176 54 173 60 Z;
                  M 173 60 C 168 52 167 42 173 30 C 179 42 178 52 173 60 Z
                "/>
              </path>
              {/* Hot core - wobbling */}
              <ellipse cx="173" cy="54" fill="#ffffff" opacity="0.95">
                <animate attributeName="rx" values="2.5;3.5;2;3;2.5" dur="0.25s" repeatCount="indefinite"/>
                <animate attributeName="ry" values="5;6;4;5.5;5" dur="0.3s" repeatCount="indefinite"/>
                <animate attributeName="cy" values="54;52;55;53;54" dur="0.35s" repeatCount="indefinite"/>
              </ellipse>
            </g>
          )}
        </g>

        {/* Candle 2 (Right) */}
        <g className="candle-group" onClick={() => onCandleClick(1)} cursor="pointer">
          <rect x="222" y="70" width="10" height="58" rx="3" fill="url(#candle-body-2)"/>
          {/* White stripes */}
          <path d="M 222 78 L 232 73 M 222 88 L 232 83 M 222 98 L 232 93 M 222 108 L 232 103 M 222 118 L 232 113" stroke="rgba(255,255,255,0.6)" strokeWidth="2.5" strokeLinecap="round"/>
          {/* Wick */}
          <line x1="227" y1="70" x2="227" y2="60" stroke="#333" strokeWidth="1.8" strokeLinecap="round"/>
          
          {/* Flame 2 */}
          {!candlesBlown[1] && (
            <g className="flame-group flame-group-2">
              {/* Glow halo - pulsing */}
              <ellipse cx="227" cy="46" rx="18" ry="24" fill="url(#flame-glow)" filter="url(#flame-blur)">
                <animate attributeName="rx" values="18;14;20;16;18" dur="0.55s" repeatCount="indefinite"/>
                <animate attributeName="ry" values="24;20;26;22;24" dur="0.45s" repeatCount="indefinite"/>
                <animate attributeName="opacity" values="0.6;0.9;0.7;1;0.6" dur="0.38s" repeatCount="indefinite"/>
              </ellipse>
              {/* Outer flame - dancing shape */}
              <path fill="url(#flame-outer)" opacity="0.95">
                <animate attributeName="d" dur="0.32s" repeatCount="indefinite" values="
                  M 227 62 C 218 50 216 38 227 22 C 238 38 236 50 227 62 Z;
                  M 227 62 C 221 52 215 36 227 19 C 235 36 233 52 227 62 Z;
                  M 227 62 C 217 48 218 34 227 20 C 239 34 237 48 227 62 Z;
                  M 227 62 C 220 51 216 37 227 21 C 236 37 234 51 227 62 Z;
                  M 227 62 C 218 50 216 38 227 22 C 238 38 236 50 227 62 Z
                "/>
              </path>
              {/* Inner flame - independent morph */}
              <path fill="url(#flame-inner)" opacity="0.9">
                <animate attributeName="d" dur="0.26s" repeatCount="indefinite" values="
                  M 227 60 C 222 52 221 42 227 30 C 233 42 232 52 227 60 Z;
                  M 227 60 C 224 54 220 40 227 27 C 231 40 230 54 227 60 Z;
                  M 227 60 C 221 50 222 38 227 28 C 234 38 233 50 227 60 Z;
                  M 227 60 C 223 53 219 41 227 29 C 232 41 231 53 227 60 Z;
                  M 227 60 C 222 52 221 42 227 30 C 233 42 232 52 227 60 Z
                "/>
              </path>
              {/* Hot core - wobbling */}
              <ellipse cx="227" cy="54" fill="#ffffff" opacity="0.95">
                <animate attributeName="rx" values="3;2;3.5;2.5;3" dur="0.22s" repeatCount="indefinite"/>
                <animate attributeName="ry" values="5.5;4;6;5;5.5" dur="0.28s" repeatCount="indefinite"/>
                <animate attributeName="cy" values="53;55;52;54;53" dur="0.32s" repeatCount="indefinite"/>
              </ellipse>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};

// ==========================================
// 4. MAIN APP COMPONENT
// ==========================================
function App() {
  const [page, setPage] = useState('setup'); // 'setup' | 'card'
  const [to, setTo] = useState('Sahabat Terbaik');
  const [from, setFrom] = useState('Teman Dekatmu');
  const [msg, setMsg] = useState(
    'Selamat ulang tahun! 🎂 Penambahan usia adalah berkah, semoga hari-harimu selalu diiringi kebahagiaan, kesehatan yang prima, kelancaran rezeki, serta terkabulnya rencana indahmu. Semoga kado dan kue ini bisa membuat harimu makin spesial! 🎉✨'
  );
  const [boxColor, setBoxColor] = useState('#d32f2f'); // Hex color picker state

  const [giftOpen, setGiftOpen] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [candlesBlown, setCandlesBlown] = useState([false, false]);
  const [confettiBurst, setConfettiBurst] = useState(0);
  const [toast, setToast] = useState('');
  const [smokePuffs, setSmokePuffs] = useState([]);
  const [mouseRot, setMouseRot] = useState({ x: -15, y: 45 });

  // Read URL parameters on mount
  useEffect(() => {
    let hasParams = false;

    // New compact format: #d=BASE64(to|from|msg|themeCode)
    const hash = window.location.hash;
    if (hash.startsWith('#d=')) {
      try {
        const raw = atob(hash.slice(3));
        const decoded = new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0)));
        const parts = decoded.split('|');
        if (parts.length >= 3) {
          setTo(parts[0]);
          setFrom(parts[1]);
          setMsg(parts.slice(2, -1).join('|')); // handle msg containing pipes
          let tc = parts[parts.length - 1];
          if (tc === 'r' || tc === 'red') tc = '#d32f2f';
          if (tc === 'b' || tc === 'blue') tc = '#1976d2';
          if (tc === 'k' || tc === 'pink') tc = '#e91e63';
          if (tc === 'p' || tc === 'purple') tc = '#7b1fa2';
          if (!tc.startsWith('#')) tc = '#d32f2f';
          setBoxColor(tc);
          hasParams = true;
        }
      } catch (e) { /* ignore decode errors */ }
    }

    // Backward compat: old query param format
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



  // Handle gift box 3D hover tilt
  const handleMouseMove = (e) => {
    if (giftOpen || isOpening) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    // Map bounds to small tilting degree
    const rotX = -15 - (y / rect.height) * 35;
    const rotY = 45 + (x / rect.width) * 45;
    setMouseRot({ x: rotX, y: rotY });
  };

  const handleMouseLeave = () => {
    setMouseRot({ x: -15, y: 45 });
  };

  // Open gift box trigger
  const handleOpenGift = () => {
    if (giftOpen || isOpening) return;
    setIsOpening(true);
    setConfettiBurst(prev => prev + 1);
    audioEngine.playPop();
    
    setTimeout(() => {
      setGiftOpen(true);
      setIsOpening(false);
    }, 1200);
  };

  // Blow candle toggle
  const handleCandleClick = (index) => {
    if (candlesBlown[index]) return;
    
    // Play blow sound
    audioEngine.playBlow();
    
    // Add smoke particle
    const wickX = index === 0 ? '43%' : '56%';
    const wickY = '33%'; // Adjust to match candle height position
    const newPuff = {
      id: Date.now(),
      x: wickX,
      y: wickY
    };
    setSmokePuffs(prev => [...prev, newPuff]);
    // Clear smoke puffs later
    setTimeout(() => {
      setSmokePuffs(prev => prev.filter(p => p.id !== newPuff.id));
    }, 850);

    // Update candles blown state
    const nextStates = [...candlesBlown];
    nextStates[index] = true;
    setCandlesBlown(nextStates);

    // If both candles blown, trigger celebration cheer & particles!
    if (nextStates[0] && nextStates[1]) {
      setTimeout(() => {
        audioEngine.playCheer();
        setConfettiBurst(prev => prev + 1);
      }, 400);
    }
  };

  const handleShare = async () => {
    const baseUrl = window.location.origin + window.location.pathname;
    // Pack data: to|from|msg|boxColor
    const payload = `${to}|${from}|${msg}|${boxColor}`;
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(payload)));
    const longUrl = `${baseUrl}#d=${encoded}`;
    
    setToast('⏳ Membuat link pendek...');

    let shortUrl = longUrl; // fallback
    try {
      // Try is.gd shortener
      const res = await fetch(`https://is.gd/create.php?format=json&url=${encodeURIComponent(longUrl)}`);
      const data = await res.json();
      if (data.shorturl) {
        shortUrl = data.shorturl;
      }
    } catch {
      try {
        // Fallback: tinyurl
        const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(longUrl)}`);
        const text = await res.text();
        if (text.startsWith('http')) {
          shortUrl = text.trim();
        }
      } catch {
        // Use full link as last resort
      }
    }

    // Clipboard copy
    navigator.clipboard.writeText(shortUrl).then(() => {
      setToast('Link kado berhasil disalin! 🔗 Kirim ke orang terdekatmu.');
      setTimeout(() => setToast(''), 4000);
    }).catch(() => {
      setToast('Gagal menyalin link secara otomatis.');
      setTimeout(() => setToast(''), 3000);
    });
  };

  const handleReset = () => {
    setGiftOpen(false);
    setCandlesBlown([false, false]);
    setMouseRot({ x: -15, y: 45 });
  };



  return (
    <div className={`app-container`} style={{ '--box-color': boxColor }}>
      {/* Background stars & colorful ambient falling particles */}
      <ConfettiCanvas active={giftOpen} triggerBurst={confettiBurst} />



      {toast && <div className="toast">{toast}</div>}

      {/* Screen 1: SETUP CUSTOMIZATION */}
      {page === 'setup' && (
        <div className="config-panel w-[92%] md:w-full p-5 md:p-[30px]">
          <h2>Siapkan Kado Spesial 🎁</h2>
          
          <div className="form-group">
            <label>Kirim Kepada (Nama):</label>
            <input 
              type="text" 
              value={to} 
              onChange={(e) => setTo(e.target.value)} 
              placeholder="Contoh: Sahabatku Budi"
            />
          </div>

          <div className="form-group">
            <label>Pesan Ucapan Selamat:</label>
            <textarea 
              value={msg} 
              onChange={(e) => setMsg(e.target.value)} 
              placeholder="Tuliskan harapan dan doa terbaik..."
            />
          </div>

          <div className="form-group">
            <label>Dari Pengirim (Nama):</label>
            <input 
              type="text" 
              value={from} 
              onChange={(e) => setFrom(e.target.value)} 
              placeholder="Contoh: Teman Dekatmu"
            />
          </div>

          <div className="form-group">
            <label>Warna Kotak Kado:</label>
            <div className="flex items-center gap-4">
              <input 
                type="color" 
                value={boxColor} 
                onChange={(e) => setBoxColor(e.target.value)}
                className="w-12 h-12 p-1 rounded cursor-pointer bg-transparent border border-white/20 hover:border-[#ffd700] transition-colors"
              />
              <span className="text-white/80 text-sm">Pilih warna sesukamu</span>
            </div>
          </div>

          <button className="btn-primary" onClick={() => setPage('card')}>
            Bungkus Kado 💝
          </button>
        </div>
      )}

      {/* Screen 2: INTERACTIVE PRESENTATION */}
      {page === 'card' && (
        <div className="scene-container">
          
          {/* Closed State Presentation */}
          {!giftOpen && (
            <div className="closed-gift-scene">
              <div 
                className="gift-box-area"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
              >
                <div 
                  className={`gift-box-wrapper ${isOpening ? 'open' : 'closed'}`}
                  style={{ transform: `rotateX(${mouseRot.x}deg) rotateY(${mouseRot.y}deg)` }}
                  onClick={handleOpenGift}
                >
                  <div className="gift-box">
                    {/* Cube faces */}
                    <div className="box-face face-front">
                      <div className="box-ribbon-v"></div>
                    </div>
                    <div className="box-face face-back">
                      <div className="box-ribbon-v"></div>
                    </div>
                    <div className="box-face face-left">
                      <div className="box-ribbon-v"></div>
                    </div>
                    <div className="box-face face-right">
                      <div className="box-ribbon-v"></div>
                    </div>
                    <div className="box-face face-bottom"></div>
                  </div>

                  {/* Lid sitting slightly wider on top */}
                  <div className="gift-box-lid">
                    <div className="lid-face face-lid-top">
                      <div className="lid-ribbon-h"></div>
                      <div className="lid-ribbon-v"></div>
                      {/* Gold Ribbon Bow Riblets */}
                      <div className="ribbon-bow">
                        <div className="bow-loop-container">
                          <div className="bow-loop loop-1"></div>
                          <div className="bow-loop loop-2"></div>
                          <div className="bow-loop loop-3"></div>
                          <div className="bow-loop loop-4"></div>
                          <div className="bow-loop loop-5"></div>
                          <div className="bow-loop loop-6"></div>
                          <div className="bow-loop loop-7"></div>
                          <div className="bow-loop loop-8"></div>
                          {/* Inner double loops */}
                          <div className="bow-loop-small sloop-1"></div>
                          <div className="bow-loop-small sloop-2"></div>
                          <div className="bow-loop-small sloop-3"></div>
                          <div className="bow-loop-small sloop-4"></div>
                        </div>
                        <div className="bow-center"></div>
                      </div>
                    </div>
                    <div className="lid-face face-lid-front">
                      <div className="lid-side-ribbon"></div>
                    </div>
                    <div className="lid-face face-lid-back">
                      <div className="lid-side-ribbon"></div>
                    </div>
                    <div className="lid-face face-lid-left">
                      <div className="lid-side-ribbon"></div>
                    </div>
                    <div className="lid-face face-lid-right">
                      <div className="lid-side-ribbon"></div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="hint-text text-base md:text-[20px] px-5 md:px-0">
                🎁 Klik Kotak Kado untuk Membuka! ✨
              </div>
            </div>
          )}

          {/* Open State Revealed Contents */}
          {giftOpen && (
            <div className="revealed-content flex-col md:flex-row gap-[30px] md:gap-[50px] -mt-[10px] md:-mt-[30px]">
              
              {/* Double-Tier Chocolate Cake */}
              <div className="cake-container max-w-[250px] md:max-w-[320px]">
                <Cake 
                  candlesBlown={candlesBlown} 
                  onCandleClick={handleCandleClick} 
                />
                
                {/* Smoke puffs from blown candles */}
                {smokePuffs.map(puff => (
                  <div 
                    key={puff.id}
                    className="smoke-puff" 
                    style={{ left: puff.x, top: puff.y }}
                  />
                ))}

                {/* State description text based on blown candle count */}
                {(!candlesBlown[0] || !candlesBlown[1]) ? (
                  <div className="candles-status">
                    🕯️ Tiup Lilinnya! Klik pada apinya. ({candlesBlown.filter(Boolean).length}/2 ditiup)
                  </div>
                ) : (
                  <div className="candles-status" style={{ borderColor: '#2be27b', color: '#2be27b' }}>
                    🎉 Make a wish! Semoga harinya menyenangkan!
                  </div>
                )}
              </div>

              {/* Greeting Card parchment layout */}
              <div className="card-container max-w-full md:max-w-[420px]">
                <div className={`greeting-card p-5 md:p-[30px] border-[6px] md:border-[8px] ${candlesBlown[0] && candlesBlown[1] ? 'expanded' : ''}`}>
                  {/* Decorative corners */}
                  <div className="card-corner corner-tl" />
                  <div className="card-corner corner-tr" />
                  <div className="card-corner corner-bl" />
                  <div className="card-corner corner-br" />

                  <div className="card-header">Happy Birthday</div>
                  <div className="card-to text-[32px] md:text-[38px]">Dear {to},</div>
                  <div className="card-body text-[22px] md:text-[26px]">{msg}</div>
                  <div className="card-from text-[28px] md:text-[32px]">
                    <span>Penuh kasih sayang,</span>
                    {from}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Controls to share or reset the greeting */}
          <div className="scene-actions flex-col md:flex-row w-full px-5 md:px-0 gap-2.5 md:gap-[15px]">
            {giftOpen && (
              <button className="btn-secondary w-full md:w-auto" onClick={handleReset}>
                🔄 Tutup Kado Lagi
              </button>
            )}

            <button className="btn-accent w-full md:w-auto" onClick={handleShare}>
              🔗 Salin Link & Bagikan Card
            </button>
          </div>

        </div>
      )}
    </div>
  );
}

export default App;
