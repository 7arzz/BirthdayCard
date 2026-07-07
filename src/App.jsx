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
        viewBox="0 0 400 400"
        className="cake-svg"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="cake-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7a523a"/>
            <stop offset="50%" stopColor="#a1755a"/>
            <stop offset="100%" stopColor="#5d3924"/>
          </linearGradient>
          <linearGradient id="drip-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3d1d11"/>
            <stop offset="50%" stopColor="#5d2f1f"/>
            <stop offset="100%" stopColor="#2c1209"/>
          </linearGradient>
          <linearGradient id="candle-pink" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff80ab"/>
            <stop offset="50%" stopColor="#ff4081"/>
            <stop offset="100%" stopColor="#c51162"/>
          </linearGradient>
          <radialGradient id="flame" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff"/>
            <stop offset="20%" stopColor="#ffeb3b"/>
            <stop offset="60%" stopColor="#ff9800"/>
            <stop offset="100%" stopColor="#f44336" stopOpacity="0"/>
          </radialGradient>
        </defs>

        {/* Shadow */}
        <ellipse cx="200" cy="340" rx="140" ry="25" fill="rgba(0,0,0,0.2)"/>

        {/* BOTTOM TIER */}
        {/* Wall */}
        <path d="M 80 230 A 120 28 0 0 0 320 230 L 320 315 A 120 32 0 0 1 80 315 Z" fill="url(#cake-grad)"/>
        {/* Top Surface */}
        <ellipse cx="200" cy="230" rx="120" ry="28" fill="#8c5d43"/>
        {/* Chocolate dripping frosting */}
        <path d="
          M 80 230 
          A 120 28 0 0 0 320 230 
          c 0 0 -5 12 -15 14
          c -10 2 -15 -12 -25 -6
          c -10 6 -11 25 -25 28
          c -12 3 -16 -13 -25 -8
          c -8 5 -12 32 -25 34
          c -12 2 -17 -18 -25 -13
          c -8 5 -10 17 -20 20
          c -10 3 -15 -9 -25 -6
          c -10 3 -15 25 -25 22
          c -10 -3 -15 -20 -25 -15
          c -10 5 -15 -8 -15 -8 Z" fill="url(#drip-grad)"/>
        {/* Frosting top boundary */}
        <ellipse cx="200" cy="230" rx="118" ry="26" fill="#3d1d11" opacity="0.6"/>

        {/* TOP TIER */}
        {/* Wall */}
        <path d="M 120 130 A 80 18 0 0 0 280 130 L 280 195 A 80 22 0 0 1 120 195 Z" fill="url(#cake-grad)"/>
        {/* Top Surface */}
        <ellipse cx="200" cy="130" rx="80" ry="18" fill="#8c5d43"/>
        {/* Chocolate dripping frosting */}
        <path d="
          M 120 130 
          A 80 18 0 0 0 280 130 
          c 0 0 -5 8 -10 10
          c -5 2 -10 -8 -18 -4
          c -8 4 -10 20 -18 22
          c -8 2 -12 -12 -18 -8
          c -6 4 -10 22 -18 24
          c -8 2 -12 -15 -18 -10
          c -6 5 -10 12 -18 14
          c -8 2 -10 -5 -18 -2
          c -8 3 -10 15 -18 10
          c -8 -5 -6 -18 -16 -12
          c -10 6 -10 -12 -10 -12 Z" fill="url(#drip-grad)"/>
        <ellipse cx="200" cy="130" rx="78" ry="16" fill="#3d1d11" opacity="0.6"/>

        {/* Cream Dollops */}
        {/* Dollop 1 (Left) */}
        <g transform="translate(142, 120)">
          <ellipse cx="10" cy="10" rx="14" ry="7" fill="#fcf9f2"/>
          <path d="M 3 8 C 3 2, 7 0, 10 0 C 13 0, 17 2, 17 8 C 17 11, 14 12, 10 12 C 6 12, 3 11, 3 8 Z" fill="#ffffff"/>
          <path d="M 10 0 C 11 0, 12 3, 10 6 C 8 9, 6 11, 10 12 C 10 12, 8 10, 10 0" fill="#fcf9f2"/>
        </g>
        
        {/* Dollop 2 (Center) */}
        <g transform="translate(190, 126)">
          <ellipse cx="10" cy="10" rx="14" ry="7" fill="#fcf9f2"/>
          <path d="M 3 8 C 3 2, 7 0, 10 0 C 13 0, 17 2, 17 8 C 17 11, 14 12, 10 12 C 6 12, 3 11, 3 8 Z" fill="#ffffff"/>
          <path d="M 10 0 C 11 0, 12 3, 10 6 C 8 9, 6 11, 10 12 C 10 12, 8 10, 10 0" fill="#fcf9f2"/>
        </g>
        
        {/* Dollop 3 (Right) */}
        <g transform="translate(236, 120)">
          <ellipse cx="10" cy="10" rx="14" ry="7" fill="#fcf9f2"/>
          <path d="M 3 8 C 3 2, 7 0, 10 0 C 13 0, 17 2, 17 8 C 17 11, 14 12, 10 12 C 6 12, 3 11, 3 8 Z" fill="#ffffff"/>
          <path d="M 10 0 C 11 0, 12 3, 10 6 C 8 9, 6 11, 10 12 C 10 12, 8 10, 10 0" fill="#fcf9f2"/>
        </g>

        {/* CANDLES */}
        {/* Candle 1 (Left) */}
        <g className="candle-group" onClick={() => onCandleClick(0)} cursor="pointer">
          <rect x="171" y="65" width="8" height="52" rx="2" fill="url(#candle-pink)"/>
          {/* Diagonal white stripes */}
          <path d="M 171 72 L 179 67 M 171 82 L 179 77 M 171 92 L 179 87 M 171 102 L 179 97 M 171 112 L 179 107" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round"/>
          <line x1="175" y1="65" x2="175" y2="58" stroke="#424242" strokeWidth="1.5"/>
          
          {/* Flame 1 */}
          {!candlesBlown[0] && (
            <g className="flame-group">
              <path d="M 175 58 Q 170 48 175 35 Q 180 48 175 58 Z" fill="url(#flame)"/>
              <ellipse cx="175" cy="50" rx="2" ry="4" fill="#ffffff" opacity="0.8"/>
            </g>
          )}
        </g>

        {/* Candle 2 (Right) */}
        <g className="candle-group" onClick={() => onCandleClick(1)} cursor="pointer">
          <rect x="221" y="65" width="8" height="52" rx="2" fill="url(#candle-pink)"/>
          {/* Diagonal white stripes */}
          <path d="M 221 72 L 229 67 M 221 82 L 229 77 M 221 92 L 229 87 M 221 102 L 229 97 M 221 112 L 229 107" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round"/>
          <line x1="225" y1="65" x2="225" y2="58" stroke="#424242" strokeWidth="1.5"/>
          
          {/* Flame 2 */}
          {!candlesBlown[1] && (
            <g className="flame-group">
              <path d="M 225 58 Q 220 48 225 35 Q 230 48 225 58 Z" fill="url(#flame)"/>
              <ellipse cx="225" cy="50" rx="2" ry="4" fill="#ffffff" opacity="0.8"/>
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
  const [theme, setTheme] = useState('red'); // 'red' | 'blue' | 'pink' | 'purple'

  const [giftOpen, setGiftOpen] = useState(false);
  const [candlesBlown, setCandlesBlown] = useState([false, false]);
  const [soundOn, setSoundOn] = useState(true);
  const [confettiBurst, setConfettiBurst] = useState(0);
  const [toast, setToast] = useState('');
  const [smokePuffs, setSmokePuffs] = useState([]);
  const [mouseRot, setMouseRot] = useState({ x: -15, y: 45 });

  // Read URL parameters on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramTo = params.get('to');
    const paramFrom = params.get('from');
    const paramMsg = params.get('msg');
    const paramTheme = params.get('theme');

    let hasParams = false;
    if (paramTo) { setTo(paramTo); hasParams = true; }
    if (paramFrom) { setFrom(paramFrom); hasParams = true; }
    if (paramMsg) { setMsg(paramMsg); hasParams = true; }
    if (paramTheme) { setTheme(paramTheme); hasParams = true; }

    if (hasParams) {
      setPage('card');
    }
  }, []);

  // Update sound engine target state
  useEffect(() => {
    if (giftOpen && soundOn) {
      audioEngine.startMelody();
    } else {
      audioEngine.stopMelody();
    }
    return () => audioEngine.stopMelody();
  }, [giftOpen, soundOn]);

  // Handle gift box 3D hover tilt
  const handleMouseMove = (e) => {
    if (giftOpen) return;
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
    if (giftOpen) return;
    setGiftOpen(true);
    setConfettiBurst(prev => prev + 1);
    audioEngine.playPop();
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

  const handleShare = () => {
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?to=${encodeURIComponent(to)}&from=${encodeURIComponent(from)}&msg=${encodeURIComponent(msg)}&theme=${theme}`;
    
    // Clipboard copy
    navigator.clipboard.writeText(shareUrl).then(() => {
      setToast('Link kado berhasil disalin! 🔗 Kirim ke orang terdekatmu.');
      setTimeout(() => setToast(''), 4000);
    }).catch(() => {
      // Fallback
      setToast('Gagal menyalin link secara otomatis.');
      setTimeout(() => setToast(''), 3000);
    });
  };

  const handleReset = () => {
    setGiftOpen(false);
    setCandlesBlown([false, false]);
    setMouseRot({ x: -15, y: 45 });
  };

  const toggleSound = () => {
    setSoundOn(prev => !prev);
  };

  const getThemeClass = () => {
    return `theme-${theme}`;
  };

  return (
    <div className={`app-container ${getThemeClass()}`}>
      {/* Background stars & colorful ambient falling particles */}
      <ConfettiCanvas active={giftOpen} triggerBurst={confettiBurst} />

      {/* Audio Engine controller toggle */}
      {giftOpen && (
        <button className={`music-toggle ${soundOn ? 'playing' : ''}`} onClick={toggleSound}>
          {soundOn ? (
            <>
              <span>🔊 Musik: ON</span>
            </>
          ) : (
            <>
              <span>🔇 Musik: OFF</span>
            </>
          )}
        </button>
      )}

      {toast && <div className="toast">{toast}</div>}

      {/* Screen 1: SETUP CUSTOMIZATION */}
      {page === 'setup' && (
        <div className="config-panel">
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
            <div className="theme-selector">
              {['red', 'blue', 'pink', 'purple'].map((t) => (
                <button
                  key={t}
                  className={`theme-btn ${t} ${theme === t ? 'active' : ''}`}
                  onClick={() => setTheme(t)}
                />
              ))}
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
                  className={`gift-box-wrapper closed`}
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
              <div className="hint-text">
                🎁 Klik Kotak Kado untuk Membuka! ✨
              </div>
            </div>
          )}

          {/* Open State Revealed Contents */}
          {giftOpen && (
            <div className="revealed-content">
              
              {/* Double-Tier Chocolate Cake */}
              <div className="cake-container">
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
              <div className="card-container">
                <div className={`greeting-card ${candlesBlown[0] && candlesBlown[1] ? 'expanded' : ''}`}>
                  {/* Decorative corners */}
                  <div className="card-corner corner-tl" />
                  <div className="card-corner corner-tr" />
                  <div className="card-corner corner-bl" />
                  <div className="card-corner corner-br" />

                  <div className="card-header">Happy Birthday</div>
                  <div className="card-to">Dear {to},</div>
                  <div className="card-body">{msg}</div>
                  <div className="card-from">
                    <span>Penuh kasih sayang,</span>
                    {from}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Controls to share, reset, or edit the greeting */}
          <div className="scene-actions">
            <button className="btn-secondary" onClick={() => setPage('setup')}>
              ✏️ {giftOpen ? 'Edit Pesan' : 'Kembali & Edit'}
            </button>
            
            {giftOpen && (
              <button className="btn-secondary" onClick={handleReset}>
                🔄 Tutup Kado Lagi
              </button>
            )}

            <button className="btn-accent" onClick={handleShare}>
              🔗 Salin Link & Bagikan Card
            </button>
          </div>

        </div>
      )}
    </div>
  );
}

export default App;
