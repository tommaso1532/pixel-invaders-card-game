import { useEffect, useRef, useState, useCallback } from 'react';

// ── Card & game constants ────────────────────────────────────────────
const CARD_W = 340;
const CARD_H = 210;

const SHIP_X = 33;
const SHIP_W = 24;
const SHIP_H = 42;

const ENEMY_W = 12;
const ENEMY_H = 42;

const SHIP_MIN_Y = 24 + SHIP_H / 2;           // 45  (24 px top margin)
const SHIP_MAX_Y = CARD_H - 24 - SHIP_H / 2;  // 165 (24 px bottom margin)

const SLIDER_TOP = 23;
const SLIDER_H = 162;
const SLIDER_W = 18;
const SLIDER_RIGHT = 31;

// Hitbox shrink (px inward on each side) – slightly forgiving
const HIT_SHRINK = 5;

// ── Types ─────────────────────────────────────────────────────────────
interface Enemy {
  id: number;
  x: number;
  y: number;
  speed: number;
  passed: boolean;
}

type Status = 'idle' | 'playing' | 'over';

// ── Spaceship SVG ────────────────────────────────────────────────────
function SpaceshipSVG() {
  return (
    <svg fill="none" viewBox="0 0 24 42" className="w-full h-full" preserveAspectRatio="none">
      <circle cx="3"  cy="3"  r="3" fill="black" />
      <circle cx="3"  cy="39" r="3" fill="black" />
      <circle cx="9"  cy="9"  r="3" fill="black" />
      <circle cx="9"  cy="33" r="3" fill="black" />
      <circle cx="15" cy="15" r="3" fill="black" />
      <circle cx="15" cy="27" r="3" fill="black" />
      <circle cx="21" cy="21" r="3" fill="black" />
    </svg>
  );
}

// ── Enemy SVG ────────────────────────────────────────────────────────
function EnemySVG() {
  return (
    <svg fill="none" viewBox="0 0 12 42" className="w-full h-full" preserveAspectRatio="none">
      <circle cx="9" cy="15" r="3" fill="black" />
      <circle cx="9" cy="3"  r="3" fill="black" />
      <circle cx="3" cy="9"  r="3" fill="black" />
      <circle cx="3" cy="21" r="3" fill="black" />
      <circle cx="9" cy="27" r="3" fill="black" />
      <circle cx="3" cy="33" r="3" fill="black" />
      <circle cx="9" cy="39" r="3" fill="black" />
    </svg>
  );
}

// ── Main component ────────────────────────────────────────────────────
export function SpaceGame() {
  // ── Render state ────────────────────────────────────────────────────
  const [shipY, setShipY]         = useState(CARD_H / 2);
  const [enemies, setEnemies]     = useState<Enemy[]>([]);
  const [score, setScore]         = useState(0);
  const [lives, setLives]         = useState(3);
  const [sliderPct, setSliderPct] = useState(0.5);
  const [status, setStatus]       = useState<Status>('idle');
  const [hiScore, setHiScore]     = useState(0);
  const [isPressed, setIsPressed] = useState(false);

  // ── Mutable game refs (no re-render) ─────────────────────────────────
  const shipYRef      = useRef(CARD_H / 2);
  const velRef        = useRef(0);
  const sliderPctRef  = useRef(0.5);
  const enemiesRef    = useRef<Enemy[]>([]);
  const scoreRef      = useRef(0);
  const livesRef      = useRef(3);
  const statusRef     = useRef<Status>('idle');
  const rafRef        = useRef<number>(0);
  const lastTimeRef   = useRef(0);
  const enemyIdRef    = useRef(0);
  const spawnTimerRef = useRef(0);

  const sliderRef  = useRef<HTMLDivElement>(null);
  const dragging   = useRef(false);

  // ── Helpers ──────────────────────────────────────────────────────────
  const spawnInterval = () => Math.max(32, 90 - scoreRef.current * 1.2);

  const resetRefs = () => {
    shipYRef.current      = CARD_H / 2;
    velRef.current        = 0;
    sliderPctRef.current  = 0.5;
    enemiesRef.current    = [];
    scoreRef.current      = 0;
    livesRef.current      = 3;
    spawnTimerRef.current = 0;
    enemyIdRef.current    = 0;
    lastTimeRef.current   = 0;
  };

  // ── Game loop ────────────────────────────────────────────────────────
  const gameLoop = useCallback((ts: number) => {
    if (statusRef.current !== 'playing') return;

    const rawDt = lastTimeRef.current ? ts - lastTimeRef.current : 16.67;
    lastTimeRef.current = ts;
    const dt = Math.min(rawDt, 50) / 16.67; // normalise to 60 fps

    // ── Spaceship – pure exponential easing, no velocity accumulation ────
    const targetY = sliderPctRef.current * (SHIP_MAX_Y - SHIP_MIN_Y) + SHIP_MIN_Y;
    const ease = 1 - Math.pow(0.88, dt); // ~0.12 per frame @ 60fps – smooth & relaxed
    shipYRef.current = Math.max(
      SHIP_MIN_Y,
      Math.min(SHIP_MAX_Y, shipYRef.current + (targetY - shipYRef.current) * ease),
    );

    // ── Spawn enemies ─────────────────────────────────────────────────
    spawnTimerRef.current += dt;
    if (spawnTimerRef.current >= spawnInterval()) {
      spawnTimerRef.current = 0;
      const newEnemy: Enemy = {
        id:     enemyIdRef.current++,
        x:      CARD_W + 5,
        y:      24 + Math.random() * (CARD_H - 48 - ENEMY_H),
        speed:  1.6 + Math.random() * 1.2 + scoreRef.current * 0.04,
        passed: false,
      };
      enemiesRef.current = [...enemiesRef.current, newEnemy];
    }

    // ── Move enemies & check collisions ───────────────────────────────
    let hit = false;
    const next: Enemy[] = [];

    const shipTop    = shipYRef.current - SHIP_H / 2 + HIT_SHRINK;
    const shipBottom = shipYRef.current + SHIP_H / 2 - HIT_SHRINK;
    const shipLeft   = SHIP_X               + HIT_SHRINK;
    const shipRight  = SHIP_X + SHIP_W      - HIT_SHRINK;

    for (const e of enemiesRef.current) {
      const nx = e.x - e.speed * dt;

      // Remove when fully off the left edge
      if (nx + ENEMY_W < 0) continue;

      // Collision
      const collides =
        nx         < shipRight &&
        nx + ENEMY_W > shipLeft &&
        e.y        < shipBottom &&
        e.y + ENEMY_H > shipTop;

      if (collides) { hit = true; continue; }

      // Score: first time enemy passes behind spaceship
      let passed = e.passed;
      if (!passed && nx + ENEMY_W < SHIP_X) {
        passed = true;
        scoreRef.current += 1;
      }

      next.push({ ...e, x: nx, passed });
    }

    enemiesRef.current = next;

    // ── Handle hit ────────────────────────────────────────────────────
    if (hit) {
      livesRef.current -= 1;
      if (livesRef.current <= 0) {
        statusRef.current = 'over';
        setHiScore(prev => Math.max(prev, scoreRef.current));
        setStatus('over');
        setLives(0);
        setScore(scoreRef.current);
        setShipY(shipYRef.current);
        setEnemies([...enemiesRef.current]);
        return;
      }
      setLives(livesRef.current);
    }

    // ── Batch render ────────────────────────────────────────────
    setShipY(shipYRef.current);
    setEnemies([...enemiesRef.current]);
    setScore(scoreRef.current);

    rafRef.current = requestAnimationFrame(gameLoop);
  }, []); // eslint-disable-line

  // ── Start / restart ─────────────────────────────────────────────────
  const startGame = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    resetRefs();
    setShipY(CARD_H / 2);
    setEnemies([]);
    setScore(0);
    setLives(3);
    setSliderPct(0.5);
    statusRef.current = 'playing';
    setStatus('playing');
    rafRef.current = requestAnimationFrame(gameLoop);
  }, [gameLoop]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // ── Slider drag ──────────────────────────────────────────────────────
  const updateSlider = useCallback((clientY: number) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    sliderPctRef.current = pct;
    setSliderPct(pct);
  }, []);

  useEffect(() => {
    const onMove  = (e: MouseEvent)  => { if (dragging.current) updateSlider(e.clientY); };
    const onUp    = ()               => { dragging.current = false; setIsPressed(false); };
    const onTouch = (e: TouchEvent) => { if (dragging.current) updateSlider(e.touches[0].clientY); };
    const onTEnd  = ()               => { dragging.current = false; setIsPressed(false); };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchend', onTEnd);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', onTEnd);
    };
  }, [updateSlider]);

  // ── Handle visual position (clamp so knob stays inside track) ────────
  // Handle is 42 px, track is 162 px → center range [21, 141]
  const handleCenter = Math.max(21, Math.min(141, sliderPct * SLIDER_H));

  return (
    <div
      className="relative select-none overflow-hidden rounded-[24px] shadow-[0px_162px_45px_0px_rgba(0,0,0,0),0px_104px_41px_0px_rgba(0,0,0,0.01),0px_58px_35px_0px_rgba(0,0,0,0.02),0px_26px_26px_0px_rgba(0,0,0,0.03),0px_6px_14px_0px_rgba(0,0,0,0.04)]"
      style={{ width: CARD_W, height: CARD_H }}
    >
      {/* ── Card shell ────────────────────────────────────────────────── */}
      <div className="absolute inset-0 bg-gradient-to-b from-white to-[#fafafa] border border-[#f3f3f3] rounded-[24px] overflow-clip" />

      {/* ── HUD ───────────────────────────────────────────────────────── */}
      {status !== 'idle' && (
      <div className="absolute top-[9px] left-[24px] flex items-center gap-2.5 pointer-events-none z-10">
        <span className="text-[9px] text-black/25 tracking-[0.15em] font-mono tabular-nums">
          {String(score).padStart(4, '0')}
        </span>
        <div className="flex gap-[5px]">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="rounded-full transition-colors duration-200"
              style={{
                width: 5,
                height: 5,
                background: i < lives ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.1)',
              }}
            />
          ))}
        </div>
      </div>
      )}

      {/* ── Spaceship ─────────────────────────────────────────────────── */}
      {status !== 'idle' && (
      <div
        className="absolute"
        style={{ left: SHIP_X, top: shipY - SHIP_H / 2, width: SHIP_W, height: SHIP_H }}
      >
        <SpaceshipSVG />
      </div>
      )}

      {/* ── Enemies ───────────────────────────────────────────────────── */}
      {status !== 'idle' && enemies.map(e => (
        <div
          key={e.id}
          className="absolute"
          style={{ left: e.x, top: e.y, width: ENEMY_W, height: ENEMY_H }}
        >
          <EnemySVG />
        </div>
      ))}

      {/* ── Shader / progressive blur guard ──────────────────────────── */}
      {([
        { blur: 0.5, from: 0,  to: 30  },
        { blur: 1.5, from: 15, to: 50  },
        { blur: 3,   from: 35, to: 70  },
        { blur: 6,   from: 55, to: 85  },
        { blur: 10,  from: 75, to: 100 },
      ] as const).map(({ blur, from, to }, i) => (
        <div
          key={i}
          className="absolute pointer-events-none z-10"
          style={{
            left: 190, top: -1,
            width: CARD_W - 190, height: CARD_H + 2,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            maskImage: `linear-gradient(to right, transparent ${from}%, black ${to}%)`,
            WebkitMaskImage: `linear-gradient(to right, transparent ${from}%, black ${to}%)`,
          }}
        />
      ))}
      {/* Colour fade overlay – transparent → card bg */}
      <div
        className="absolute pointer-events-none z-10"
        style={{
          left: 190, top: -1,
          width: CARD_W - 190, height: CARD_H + 2,
          background: 'linear-gradient(to right, rgba(252,252,252,0) 0%, rgba(252,252,252,0.6) 50%, #fcfcfc 100%)',
        }}
      />

      {/* ── Vertical slider ───────────────────────────────────────────── */}
      {status !== 'idle' && (
      <div
        ref={sliderRef}
        className="absolute z-20 cursor-pointer"
        style={{
          right:  SLIDER_RIGHT,
          top:    SLIDER_TOP,
          width:  SLIDER_W,
          height: SLIDER_H,
        }}
        onMouseDown={e => { e.preventDefault(); dragging.current = true; setIsPressed(true); }}
        onTouchStart={e => { dragging.current = true; setIsPressed(true); }}
      >
        {/* Track */}
        <div className="absolute inset-0 rounded-[70px] bg-gradient-to-b from-[#f5f5f5] to-[#f0f0f0] border border-white shadow-[inset_0px_2px_5px_0px_rgba(0,0,0,0.03)]" />

        {/* Knob */}
        <div
          className="absolute w-[42px] h-[42px] transition-transform duration-100"
          style={{
            left: '50%',
            top: handleCenter,
            transform: `translateX(-50%) translateY(-50%) scale(${isPressed ? 0.92 : 1})`,
          }}
        >
          <div
            className="w-[42px] h-[42px] overflow-clip rounded-[41.167px] border-[0.792px] border-solid border-white transition-shadow duration-100"
            style={{
              backgroundImage: "url('data:image/svg+xml;utf8,<svg viewBox=\\'0 0 38 38\\' xmlns=\\'http://www.w3.org/2000/svg\\' preserveAspectRatio=\\'none\\'><rect x=\\'0\\' y=\\'0\\' height=\\'100%\\' width=\\'100%\\' fill=\\'url(%23grad)\\' opacity=\\'0.07999999821186066\\'/><defs><radialGradient id=\\'grad\\' gradientUnits=\\'userSpaceOnUse\\' cx=\\'0\\' cy=\\'0\\' r=\\'10\\' gradientTransform=\\'matrix(1.2667 1.5042 -1.5042 1.2667 15.042 16.229)\\'><stop stop-color=\\'rgba(255,255,255,1)\\' offset=\\'0\\'/><stop stop-color=\\'rgba(255,255,255,0)\\' offset=\\'1\\'/></radialGradient></defs></svg>'), linear-gradient(rgb(51, 51, 51) 0%, rgb(35, 35, 35) 100%)",
              boxShadow: isPressed
                ? '0px 0px 15.833px 0px rgba(0,0,0,0.08), 0px 15.042px 14.25px 0px rgba(0,0,0,0.05), 0px 8.708px 10.925px 0px rgba(0,0,0,0.05), 0px 3.958px 6.65px 0px rgba(0,0,0,0.05), 0px 0.792px 2.771px 0px rgba(0,0,0,0.05)'
                : '0px 0px 20px 0px rgba(0,0,0,0.2), 0px 19px 18px 0px rgba(0,0,0,0.1), 0px 11px 13.8px 0px rgba(0,0,0,0.12), 0px 5px 8.4px 0px rgba(0,0,0,0.16), 0px 1px 3.5px 0px rgba(0,0,0,0.25)',
            }}
          />
        </div>
      </div>
      )}

      {/* ── Start overlay ─────────────────────────────────────────────── */}
      {status === 'idle' && (
        <div className="absolute inset-0 rounded-[24px] z-30 overflow-clip">
          {/* Frosted glass */}
          <div className="absolute inset-0 backdrop-blur-[15.65px] bg-[rgba(255,255,255,0.4)]" />

          {/* Decorative enemy – top-right, very faint */}
          <div className="absolute w-[68px] h-[238px]" style={{ left: 258, top: -36 }}>
            <svg className="absolute block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 68 238">
              <g opacity="0.02">
                <circle cx="51" cy="85"  r="17" fill="black" />
                <circle cx="51" cy="17"  r="17" fill="black" />
                <circle cx="17" cy="51"  r="17" fill="black" />
                <circle cx="17" cy="119" r="17" fill="black" />
                <circle cx="51" cy="153" r="17" fill="black" />
                <circle cx="17" cy="187" r="17" fill="black" />
                <circle cx="51" cy="221" r="17" fill="black" />
              </g>
            </svg>
          </div>

          {/* Centred content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[16px]">
            {/* Title */}
            <div className="flex flex-col items-center pl-[10px]">
              <div
                className="flex flex-col justify-center text-center text-black"
                style={{
                  fontFamily: "'Bitcount Prop Single', sans-serif",
                  fontWeight: 356,
                  fontStyle: 'normal',
                  fontVariationSettings: "'ELXP' 0, 'ELSH' 0, 'CRSV' 0",
                  fontSize: 54,
                  lineHeight: 0.8,
                  letterSpacing: '0.01em',
                  height: 82,
                }}
              >
                <p style={{ margin: 0 }}>
                  <span>PI</span>
                  <span style={{ color: '#d24343' }}>X</span>
                  <span>EL</span>
                </p>
                <p style={{ margin: 0 }}>INVADERS</p>
              </div>
            </div>

            {/* START button */}
            <button
              onClick={startGame}
              className="cursor-pointer active:scale-95 transition-transform"
            >
              <div
                className="rounded-[52px] border-[0.792px] border-solid border-white/10 overflow-clip"
                style={{
                  backgroundImage: "url('data:image/svg+xml;utf8,<svg viewBox=\\'0 0 105 42\\' xmlns=\\'http://www.w3.org/2000/svg\\' preserveAspectRatio=\\'none\\'><rect x=\\'0\\' y=\\'0\\' height=\\'100%\\' width=\\'100%\\' fill=\\'url(%23grad)\\' opacity=\\'0.13\\'/><defs><radialGradient id=\\'grad\\' gradientUnits=\\'userSpaceOnUse\\' cx=\\'0\\' cy=\\'0\\' r=\\'10\\' gradientTransform=\\'matrix(3.5 1.6625 -4.1563 1.4 41.563 17.937)\\'><stop stop-color=\\'%23ffffff\\' offset=\\'0\\'/><stop stop-color=\\'%23ffffff\\' stop-opacity=\\'0\\' offset=\\'1\\'/></radialGradient></defs></svg>'), linear-gradient(rgb(42, 42, 42) 0%, rgb(0, 0, 0) 100%)",
                  boxShadow: '0px 0px 20px 0px rgba(0,0,0,0.2), 0px 19px 18px 0px rgba(0,0,0,0.1), 0px 11px 13.8px 0px rgba(0,0,0,0.12), 0px 5px 8.4px 0px rgba(0,0,0,0.16), 0px 1px 3.5px 0px rgba(0,0,0,0.25)',
                }}
              >
                <div className="flex items-center justify-center px-[24px] py-[12px]">
                  <span
                    className="text-white whitespace-nowrap"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: 13, letterSpacing: '1.95px', lineHeight: 'normal' }}
                  >
                    START
                  </span>
                </div>
              </div>
            </button>

            {/* Hint */}
            <p
              className="whitespace-nowrap"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: 12, color: '#9E9E9E', letterSpacing: '0.96px', lineHeight: 'normal' }}
            >
              Drag the slider to dodge
            </p>
          </div>
        </div>
      )}

      {/* ── Game-over overlay ─────────────────────────────────────────── */}
      {status === 'over' && (
        <div className="absolute inset-0 rounded-[24px] z-30 overflow-clip">
          {/* Frosted glass */}
          <div className="absolute inset-0 backdrop-blur-[15.65px] bg-[rgba(255,255,255,0.4)]" />

          {/* Centred content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[16px]">
            {/* GAME OVER + score */}
            <div className="flex flex-col items-center leading-[0] not-italic whitespace-nowrap">
              <div
                className="flex flex-col justify-center text-black text-center"
                style={{
                  fontFamily: "'Bitcount Prop Single', sans-serif",
                  fontWeight: 356,
                  fontStyle: 'normal',
                  fontVariationSettings: "'ELXP' 0, 'ELSH' 0, 'CRSV' 0",
                  fontSize: 48,
                  lineHeight: 0.8,
                  letterSpacing: '1.92px',
                }}
              >
                <p style={{ margin: 0 }}>GAME</p>
                <p style={{ margin: 0 }}>OVER</p>
              </div>
              <div
                className="flex flex-col justify-center mt-[10px]"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: 12, color: '#9E9E9E', letterSpacing: '0.96px', lineHeight: 'normal' }}
              >
                <p style={{ margin: 0 }}>{score} pts · best {hiScore}</p>
              </div>
            </div>

            {/* RETRY button */}
            <button
              onClick={startGame}
              className="cursor-pointer active:scale-95 transition-transform"
            >
              <div
                className="rounded-[52px] border-[0.792px] border-solid border-white/10 overflow-clip"
                style={{
                  backgroundImage: "url('data:image/svg+xml;utf8,<svg viewBox=\\'0 0 105 42\\' xmlns=\\'http://www.w3.org/2000/svg\\' preserveAspectRatio=\\'none\\'><rect x=\\'0\\' y=\\'0\\' height=\\'100%\\' width=\\'100%\\' fill=\\'url(%23grad)\\' opacity=\\'0.13\\'/><defs><radialGradient id=\\'grad\\' gradientUnits=\\'userSpaceOnUse\\' cx=\\'0\\' cy=\\'0\\' r=\\'10\\' gradientTransform=\\'matrix(3.5 1.6625 -4.1563 1.4 41.563 17.937)\\'><stop stop-color=\\'%23ffffff\\' offset=\\'0\\'/><stop stop-color=\\'%23ffffff\\' stop-opacity=\\'0\\' offset=\\'1\\'/></radialGradient></defs></svg>'), linear-gradient(rgb(42, 42, 42) 0%, rgb(0, 0, 0) 100%)",
                  boxShadow: '0px 0px 20px 0px rgba(0,0,0,0.2), 0px 19px 18px 0px rgba(0,0,0,0.1), 0px 11px 13.8px 0px rgba(0,0,0,0.12), 0px 5px 8.4px 0px rgba(0,0,0,0.16), 0px 1px 3.5px 0px rgba(0,0,0,0.25)',
                }}
              >
                <div className="flex items-center justify-center px-[24px] py-[12px]">
                  <span
                    className="text-white whitespace-nowrap"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: 13, letterSpacing: '1.95px', lineHeight: 'normal' }}
                  >
                    RETRY
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}