import { useEffect, useRef, useState } from 'react';
import type { DamageSensorSnapshot } from '../game/damageSensor';
import type { DamageFeedback, MultiplayerHudSnapshot } from '../game/RangeEngine';
import {
  getWeaponSpecById,
  MAGAZINE_SPECS,
  MUZZLE_SPECS,
  OPTIC_SPECS,
  type HudSnapshot,
} from '../game/weapons';
import { getArenaMapById } from '../shared/arenas';
import type { CameraPerspectiveMode } from '../shared/settings';

interface GameHudProps {
  hud: HudSnapshot;
  mpHud: MultiplayerHudSnapshot;
  damageFeedback: DamageFeedback | null;
  damageSensor: DamageSensorSnapshot;
  cameraMode: CameraPerspectiveMode;
  isMuted: boolean;
  onToggleCameraMode: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenArsenal: () => void;
  onSelectSlot: (slotIndex: 0 | 1) => void;
  onReload: () => void;
}

export function GameHud({
  hud,
  mpHud,
  damageFeedback,
  damageSensor,
  cameraMode,
  isMuted,
  onToggleCameraMode,
  onOpenSettings,
  onToggleMute,
  onPause,
  onOpenArsenal,
  onSelectSlot,
  onReload,
}: GameHudProps) {
  const [incomingFlash, setIncomingFlash] = useState(false);
  const [hpTrailPct, setHpTrailPct] = useState(100);
  const prevHpRef = useRef(mpHud.hp);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const nextPct = Math.max(0, Math.min(100, (mpHud.hp / Math.max(1, mpHud.maxHp)) * 100));
    if (mpHud.hp >= prevHpRef.current) {
      setHpTrailPct(nextPct);
    } else {
      const id = window.setTimeout(() => setHpTrailPct(nextPct), 220);
      prevHpRef.current = mpHud.hp;
      return () => window.clearTimeout(id);
    }
    prevHpRef.current = mpHud.hp;
  }, [mpHud.hp, mpHud.maxHp]);

  useEffect(() => {
    if (mpHud.incomingHitId <= 0) return;
    setIncomingFlash(true);
    const id = window.setTimeout(() => setIncomingFlash(false), 260);
    return () => window.clearTimeout(id);
  }, [mpHud.incomingHitId]);

  useEffect(() => {
    if (mpHud.alive) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 120);
    return () => window.clearInterval(id);
  }, [mpHud.alive, mpHud.respawnAtMs]);

  const activeArena = getArenaMapById(mpHud.mapId);
  const activeWeapon = getWeaponSpecById(hud.activeWeaponId);
  const slot0Weapon = getWeaponSpecById(hud.slots[0]);
  const slot1Weapon = getWeaponSpecById(hud.slots[1]);

  const isHitActive = damageFeedback !== null;
  const isLowAmmo = !hud.isReloading && hud.ammo <= Math.ceil(hud.maxAmmo * 0.25);
  const isShotgun = activeWeapon.category === 'shotgun';
  const showSniperScope = mpHud.alive && hud.isAiming && hud.activeOptic === 'sniper_scope';
  const showAcogScope = mpHud.alive && hud.isAiming && hud.activeOptic === 'acog';
  const reticleColor = isHitActive
    ? 'bg-[#ff3333]'
    : hud.activeOptic === 'red_dot' && hud.isAiming
      ? 'bg-[#ff2e4c]'
      : 'bg-[#00ff88]';

  const hpPct = Math.max(0, Math.min(100, (mpHud.hp / Math.max(1, mpHud.maxHp)) * 100));
  const hpBarColor =
    hpPct > 55 ? 'bg-[#00ff88]' : hpPct > 28 ? 'bg-[#ffaa00]' : 'bg-[#ff4d4d]';

  const respawnSec = Math.max(0, Math.ceil((mpHud.respawnAtMs - nowMs) / 1000));
  const sortedPlayers = [...mpHud.players].sort((a, b) => {
    if (b.kills !== a.kills) return b.kills - a.kills;
    if (a.deaths !== b.deaths) return a.deaths - b.deaths;
    return b.damageDealt - a.damageDealt;
  });

  return (
    <div className="fixed inset-0 z-10 pointer-events-none" data-testid="game-hud">
      {/* Incoming Damage Vignette Flash */}
      {incomingFlash && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{ boxShadow: 'inset 0 0 90px rgba(255, 45, 45, 0.55)' }}
        />
      )}

      {/* Zoomed Optic ADS Overlay (Sniper 6x / ACOG 2.5x) */}
      {(showSniperScope || showAcogScope) && (
        <div
          aria-hidden="true"
          data-testid="ads-scope-overlay"
          className="fixed inset-0 pointer-events-none flex items-center justify-center"
        >
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full"
          >
            <defs>
              <mask id="scope-lens-mask">
                <rect width="1000" height="1000" fill="white" />
                <circle cx="500" cy="500" r={showSniperScope ? 250 : 210} fill="black" />
              </mask>
            </defs>
            <rect
              width="1000"
              height="1000"
              fill={showSniperScope ? 'rgba(4, 7, 12, 0.94)' : 'rgba(6, 10, 16, 0.62)'}
              mask="url(#scope-lens-mask)"
            />
            <circle
              cx="500"
              cy="500"
              r={showSniperScope ? 250 : 210}
              fill="none"
              stroke="#0f172a"
              strokeWidth="12"
            />
            <circle
              cx="500"
              cy="500"
              r={showSniperScope ? 244 : 204}
              fill="none"
              stroke="#334155"
              strokeWidth="2"
            />
            {/* Mil-Dot Stadia / Tactical Reticle Lines */}
            <line x1="255" y1="500" x2="472" y2="500" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="528" y1="500" x2="745" y2="500" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="500" y1="255" x2="500" y2="472" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="500" y1="528" x2="500" y2="745" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="472" y1="500" x2="528" y2="500" stroke={isHitActive ? '#ff3333' : '#00ff88'} strokeWidth="1.6" />
            <line x1="500" y1="472" x2="500" y2="528" stroke={isHitActive ? '#ff3333' : '#00ff88'} strokeWidth="1.6" />
            <circle cx="500" cy="500" r="3" fill={isHitActive ? '#ff3333' : '#ff2e4c'} />
            {[-120, -80, -40, 40, 80, 120].map((d) => (
              <g key={d}>
                <circle cx={500 + d} cy="500" r="2.2" fill="#0f172a" />
                <circle cx="500" cy={500 + d} r="2.2" fill="#0f172a" />
              </g>
            ))}
          </svg>
        </div>
      )}

      {/* 360° Directional Incoming Damage Sensor Ring */}
      {mpHud.alive && damageSensor.arcs.length > 0 && (
        <div
          aria-hidden="true"
          data-testid="damage-sensor-ring"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[250px] h-[250px] sm:w-[320px] sm:h-[320px] pointer-events-none"
        >
          <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible">
            <circle
              cx="120"
              cy="120"
              r="94"
              fill="none"
              stroke="rgba(255, 77, 77, 0.16)"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
            {damageSensor.arcs.map((arc) => {
              const strokeColor =
                arc.severity === 'critical'
                  ? '#ffaa00'
                  : arc.severity === 'heavy'
                    ? '#ff2e4c'
                    : '#ff5252';
              const strokeW = arc.severity === 'critical' ? 9 : arc.severity === 'heavy' ? 7 : 5.5;
              return (
                <g
                  key={arc.id}
                  data-testid="damage-sensor-arc"
                  data-angle={Math.round(arc.angleDeg)}
                  data-direction={arc.directionLabel}
                  style={{
                    opacity: arc.opacity,
                    transform: `rotate(${arc.angleDeg}deg)`,
                    transformOrigin: '120px 120px',
                  }}
                >
                  {/* Curved directional arc wedge at top (0 deg before rotation) */}
                  <path
                    d="M 74 38 A 94 94 0 0 1 166 38"
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeW}
                    strokeLinecap="round"
                  />
                  {/* Threat origin chevron */}
                  <polygon points="120,14 113,26 127,26" fill={strokeColor} />
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Active Incoming Threat Tag below crosshair */}
      {mpHud.alive && damageSensor.lastHit?.active && (
        <div
          role="status"
          aria-live="polite"
          data-testid="incoming-damage-callout"
          className={`fixed left-1/2 top-[calc(50%+36px)] -translate-x-1/2 font-mono-hud text-[11px] sm:text-xs font-bold uppercase tracking-wider whitespace-nowrap pointer-events-none ${
            damageSensor.lastHit.severity === 'critical' ? 'text-[#fbbf24]' : 'text-[#ff7878]'
          }`}
          style={{ textShadow: '0 1px 3px rgba(0,0,0,1), 0 0 10px rgba(0,0,0,0.95)' }}
        >
          -{damageSensor.lastHit.amount}
          {damageSensor.lastHit.isHeadshot ? ' CRÍTICO' : ''} · {damageSensor.lastHit.directionLabel} ·{' '}
          {damageSensor.lastHit.distanceM}m
        </div>
      )}

      {/* Exact (0, 0) Center Reticle */}
      {mpHud.alive && !showSniperScope && !showAcogScope && (
        <div
          aria-hidden="true"
          className={`fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-75 ${
            hud.isAiming
              ? 'scale-75'
              : isHitActive
                ? 'scale-125'
                : isShotgun
                  ? 'scale-150'
                  : 'scale-100'
          }`}
          style={{ width: 22, height: 22 }}
        >
          <span
            className={`absolute left-0 top-[10px] w-[22px] h-[2px] ${reticleColor}`}
            style={{ boxShadow: '0 0 3px rgba(0,0,0,0.9)' }}
          />
          <span
            className={`absolute top-0 left-[10px] w-[2px] h-[22px] ${reticleColor}`}
            style={{ boxShadow: '0 0 3px rgba(0,0,0,0.9)' }}
          />
        </div>
      )}

      {/* Outgoing Hitmarker X at Exact Center */}
      {mpHud.alive && isHitActive && (
        <svg
          aria-hidden="true"
          data-testid="hitmarker-cross"
          viewBox="0 0 32 32"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 pointer-events-none"
        >
          <path
            d="M6 6 L12 12 M26 6 L20 12 M6 26 L12 20 M26 26 L20 20"
            stroke={damageFeedback?.isHeadshot ? '#ffaa00' : '#ffffff'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* Floating Damage Readout adjacent to crosshair */}
      {damageFeedback && (
        <div
          key={damageFeedback.id}
          role="status"
          aria-live="polite"
          data-testid="damage-popup"
          className={`fixed top-1/2 left-[calc(50%+28px)] -translate-y-1/2 font-display font-bold text-lg tracking-wide pointer-events-none ${
            damageFeedback.isHeadshot ? 'text-[#ffaa00]' : 'text-[#ff4d4d]'
          }`}
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}
        >
          {damageFeedback.isHeadshot
            ? `CRÍTICO -${damageFeedback.amount}!`
            : `-${damageFeedback.amount}`}
        </div>
      )}

      {/* Top Perimeter Bar: Match Telemetry (left) + Utility Controls & Killfeed (right) */}
      <div className="fixed inset-x-3 top-3 sm:inset-x-7 sm:top-6 flex items-start justify-between gap-2 pointer-events-none">
        {/* Top-Left Perimeter Cluster: Match Telemetry & Room Info */}
        <div
          className="rounded-lg border border-white/12 bg-[#0c111b]/90 px-2.5 py-1.5 sm:px-5 sm:py-3 shrink-0"
          style={{ boxShadow: '0 10px 28px rgba(0,0,0,0.45)' }}
        >
          <div className="flex items-center gap-1 sm:gap-2 text-[10px] sm:text-[11px] font-mono-hud text-slate-300 mb-1 sm:mb-1.5 whitespace-nowrap">
            <span className="text-[#00ff88] font-bold" data-testid="hud-room-code">
              SALA {mpHud.roomCode}
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-200 hidden sm:inline" data-testid="hud-arena-name">
              {activeArena.shortName}
            </span>
            <span className="text-slate-500 hidden sm:inline">·</span>
            <span data-testid="hud-players-count">{mpHud.players.length} ONLINE</span>
          </div>

          <div className="flex items-baseline gap-2 sm:gap-5">
            <div>
              <div className="text-[9px] sm:text-[11px] font-semibold tracking-wider text-slate-400">
                ABATES
              </div>
              <div
                data-testid="kills-count"
                className="font-display font-bold text-lg sm:text-3xl text-[#ffaa00] tabular-nums leading-tight"
              >
                {Math.round(hud.kills)}
              </div>
            </div>

            <div className="h-6 sm:h-7 w-px bg-white/10" aria-hidden="true" />

            <div>
              <div className="text-[9px] sm:text-[11px] font-semibold tracking-wider text-slate-400">
                MORTES
              </div>
              <div
                data-testid="deaths-count"
                className="font-display font-bold text-lg sm:text-3xl text-slate-200 tabular-nums leading-tight"
              >
                {Math.round(mpHud.deaths)}
              </div>
            </div>

            <div className="h-6 sm:h-7 w-px bg-white/10" aria-hidden="true" />

            <div>
              <div className="text-[9px] sm:text-[11px] font-semibold tracking-wider text-slate-400">
                DANO
              </div>
              <div
                data-testid="total-damage"
                className="font-display font-bold text-lg sm:text-3xl text-slate-100 tabular-nums leading-tight"
              >
                {Math.round(hud.totalDamage)}
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right Utility Controls + Compact Killfeed */}
        <div className="flex flex-col items-end gap-2 min-w-0">
          <div className="flex flex-wrap sm:flex-nowrap justify-end items-center gap-1 sm:gap-1.5 max-w-[168px] sm:max-w-none pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              data-testid="camera-mode-toggle-btn"
              aria-label={
                cameraMode === 'third_person'
                  ? 'Alternar para 1ª Pessoa (V)'
                  : 'Alternar para 3ª Pessoa (V)'
              }
              title="Alternar Câmera 1ª / 3ª Pessoa [V]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCameraMode();
              }}
              className={`h-8 sm:h-10 px-2 sm:px-3 rounded-lg border transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                cameraMode === 'third_person'
                  ? 'border-[#00ff88]/55 bg-[#122624]/95 text-[#00ff88]'
                  : 'border-white/12 bg-[#0c111b]/90 text-slate-200 hover:text-white hover:border-white/25'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
              <span className="text-[11px] sm:text-xs font-semibold">
                {cameraMode === 'third_person' ? '3ªP' : '1ªP'}
              </span>
              <span className="hidden sm:inline font-mono-hud text-xs text-slate-400">V</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Personalizar Arsenal (B)"
              title="Personalizar Arsenal [B]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenArsenal();
              }}
              className="h-8 sm:h-10 px-2 sm:px-3 rounded-lg border border-[#00ff88]/40 bg-[#0c111b]/90 text-[#00ff88] hover:bg-[#132234] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
              </svg>
              <span className="hidden sm:inline text-xs font-semibold">Arsenal</span>
              <span className="font-mono-hud text-[11px] sm:text-xs text-slate-400">B</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="open-settings-hud-btn"
              aria-label="Configurações (O)"
              title="Configurações [O]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="h-8 sm:h-10 px-2 sm:px-2.5 rounded-lg border border-white/12 bg-[#0c111b]/90 text-slate-200 hover:text-white hover:border-white/25 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
              </svg>
              <span className="hidden md:inline font-mono-hud text-xs text-slate-400">O</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={isMuted ? 'Ativar som (M)' : 'Silenciar som (M)'}
              title={isMuted ? 'Ativar som [M]' : 'Silenciar [M]'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="h-8 sm:h-10 px-2 sm:px-2.5 rounded-lg border border-white/12 bg-[#0c111b]/90 text-slate-200 hover:text-white hover:border-white/25 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinejoin="round" />
                {isMuted ? (
                  <path d="M22 9l-6 6M16 9l6 6" strokeLinecap="round" />
                ) : (
                  <path d="M15.5 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" strokeLinecap="round" />
                )}
              </svg>
              <span className="hidden sm:inline font-mono-hud text-xs text-slate-400">M</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pausar jogo (P)"
              title="Pausar [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="h-8 sm:h-10 px-2 sm:px-2.5 rounded-lg border border-white/12 bg-[#0c111b]/90 text-slate-200 hover:text-white hover:border-white/25 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
              <span className="hidden sm:inline font-mono-hud text-xs text-slate-400">P</span>
            </button>
          </div>

        {/* Live Killfeed (up to 4 recent eliminations) */}
        {mpHud.killFeed.length > 0 && (
          <div className="flex flex-col items-end gap-1 mt-1" data-testid="killfeed">
            {mpHud.killFeed.slice(-4).map((entry) => (
              <div
                key={entry.id}
                className="rounded border border-white/10 bg-[#0c111b]/90 px-2.5 py-1 text-[11px] font-medium text-slate-200 flex items-center gap-1.5"
              >
                <span className="text-[#00ff88] font-semibold">{entry.killerName}</span>
                <span className="font-mono-hud text-[10px] text-slate-400">
                  [{entry.weaponShortName}{entry.isHeadshot ? ' HS' : ''}]
                </span>
                <span className="text-[#ff6b6b] font-semibold">{entry.victimName}</span>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Eliminated / Respawn Overlay */}
      {!mpHud.alive && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-[#18070a]/55 px-4"
          data-testid="eliminated-overlay"
        >
          <div className="rounded-xl border border-[#ff4d4d]/45 bg-[#120b10]/95 px-6 py-5 text-center max-w-sm">
            <div className="text-xs font-mono-hud uppercase tracking-widest text-[#ff6b6b] mb-1">
              Operador Abatido
            </div>
            <div className="font-display text-2xl font-bold text-white mb-2">
              Eliminado por {mpHud.killedBy ?? 'Adversário'}
            </div>
            <div className="text-sm text-slate-300">
              Retornando à arena em{' '}
              <span className="font-display font-bold text-[#00ff88] tabular-nums">
                {respawnSec}s
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab Scoreboard Overlay */}
      {mpHud.scoreboardOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-[#070a10]/70 px-4"
          data-testid="scoreboard-overlay"
        >
          <div className="w-full max-w-xl rounded-xl border border-white/15 bg-[#0e1420]/96 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold tracking-wider text-white uppercase">
                Placar da Partida · {mpHud.roomCode}
              </h2>
              <span className="text-xs font-mono-hud text-slate-400">
                {mpHud.players.length} ONLINE
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                    <th className="py-2 pr-3">Operador</th>
                    <th className="py-2 px-2">Arma</th>
                    <th className="py-2 px-2 text-right">Abates</th>
                    <th className="py-2 px-2 text-right">Mortes</th>
                    <th className="py-2 px-2 text-right">Dano</th>
                    <th className="py-2 pl-2 text-right">Vida</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPlayers.map((p) => {
                    const isSelf = p.id === mpHud.selfId;
                    const w = getWeaponSpecById(p.weaponId);
                    return (
                      <tr
                        key={p.id}
                        className={`border-b border-white/5 ${
                          isSelf ? 'bg-[#132924]/50 text-white font-semibold' : 'text-slate-300'
                        }`}
                      >
                        <td className="py-2 pr-3 flex items-center gap-2">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: p.accentColor }}
                          />
                          <span>{p.name}{isSelf ? ' (Você)' : ''}</span>
                        </td>
                        <td className="py-2 px-2 font-mono-hud text-slate-400">{w.shortName}</td>
                        <td className="py-2 px-2 text-right tabular-nums text-[#ffaa00]">{p.kills}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{p.deaths}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{Math.round(p.damageDealt)}</td>
                        <td className="py-2 pl-2 text-right tabular-nums">
                          {p.alive ? `${Math.round(p.hp)}` : 'ABATIDO'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Left Perimeter Cluster: Player Health Bar & Damage Sensor */}
      <div
        data-testid="damage-sensor-panel"
        className="fixed bottom-3 left-3 sm:bottom-5 sm:left-7 w-[166px] sm:w-64 rounded-lg border border-white/12 bg-[#0c111b]/90 px-2.5 py-2 sm:px-4 sm:py-3"
        style={{ boxShadow: '0 10px 28px rgba(0,0,0,0.45)' }}
      >
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-slate-400">
            VIDA
          </span>
          <span
            data-testid="hp-display"
            className="font-display font-bold text-lg sm:text-2xl text-white tabular-nums leading-none"
          >
            {Math.round(mpHud.hp)}
            <span className="text-xs text-slate-400 font-normal"> / {mpHud.maxHp}</span>
          </span>
        </div>
        <div className="relative w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-[#ff4d4d]/65 transition-all duration-700"
            style={{ width: `${Math.max(hpPct, hpTrailPct)}%` }}
          />
          <div
            className={`relative h-full transition-all duration-150 ${hpBarColor}`}
            style={{ width: `${hpPct}%` }}
          />
        </div>

        {/* Sensor de Dano Telemetry */}
        <div className="mt-1.5 pt-1.5 sm:mt-2 sm:pt-2 border-t border-white/10">
          {damageSensor.lastHit ? (
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-hud uppercase tracking-wider whitespace-nowrap">
                <span className="flex items-center gap-1 text-[#ff7878] font-semibold shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" strokeLinecap="round" />
                  </svg>
                  <span className="sm:hidden">Dano</span>
                  <span className="hidden sm:inline">Sensor de Dano</span>
                </span>
                <span
                  data-testid="sensor-direction-label"
                  className={`truncate ${
                    damageSensor.lastHit.severity === 'critical'
                      ? 'text-[#fbbf24] font-bold'
                      : 'text-[#ff7878] font-bold'
                  }`}
                >
                  {damageSensor.lastHit.directionLabel}
                </span>
              </div>
              <div
                data-testid="sensor-detail-line"
                className="text-[10px] sm:text-[11px] text-slate-200 tabular-nums truncate"
              >
                -{damageSensor.lastHit.amount}
                {damageSensor.lastHit.isHeadshot ? ' CRÍTICO' : ''} · {damageSensor.lastHit.attackerName} (
                {damageSensor.lastHit.weaponShortName}) · {damageSensor.lastHit.distanceM}m
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[10px] font-mono-hud text-slate-400 whitespace-nowrap">
              <span className="flex items-center gap-1 uppercase tracking-wider truncate">
                <svg viewBox="0 0 24 24" className="w-3 h-3 shrink-0 text-[#00ff88]" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span className="sm:hidden">Sensor · Seguro</span>
                <span className="hidden sm:inline">Sensor de Dano · Seguro</span>
              </span>
              {damageSensor.totalHitsTaken > 0 && (
                <span className="tabular-nums ml-1 shrink-0">{damageSensor.totalHitsTaken} imp.</span>
              )}
            </div>
          )}
        </div>

        <div className="hidden sm:block mt-1.5 text-[10px] font-mono-hud text-slate-400">
          [Tab] Placar · [R] Recarregar
        </div>
      </div>

      {/* Bottom-Right Perimeter Cluster: Weapon Slots & Ammo */}
      <div
        className="fixed bottom-3 right-3 sm:bottom-5 sm:right-6 max-w-[186px] sm:max-w-none rounded-lg border border-white/12 bg-[#0c111b]/90 px-2.5 py-2 sm:px-4 sm:py-3 pointer-events-auto"
        style={{ boxShadow: '0 10px 28px rgba(0,0,0,0.45)' }}
      >
        <div className="flex items-center justify-end gap-1.5 mb-1.5 sm:mb-2">
          {[slot0Weapon, slot1Weapon].map((w, idx) => {
            const active = idx === hud.currentSlotIndex;
            const slotIdx = idx as 0 | 1;
            return (
              <button
                key={`${slotIdx}-${w.id}`}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectSlot(slotIdx);
                }}
                className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#162235] border-[#00ff88]/60 text-white'
                    : 'bg-transparent border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold">
                  <span className="font-mono-hud text-[10px] sm:text-[11px] text-[#00ff88]">
                    [{idx + 1}]
                  </span>
                  <span>{w.shortName}</span>
                </div>
                <div className="hidden sm:block text-[10px] text-slate-400">{w.categoryLabel}</div>
              </button>
            );
          })}
        </div>

        <div className="text-right">
          <div
            data-testid="weapon-name"
            className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-slate-300 uppercase truncate"
          >
            {activeWeapon.name}
          </div>
          <div className="hidden sm:block text-[10px] text-slate-400 mb-0.5">
            {OPTIC_SPECS[hud.activeOptic].shortLabel} · {MUZZLE_SPECS[hud.activeMuzzle].shortLabel} ·{' '}
            {MAGAZINE_SPECS[hud.activeMagazine].shortLabel}
          </div>

          {hud.isReloading ? (
            <div
              data-testid="ammo-display"
              className="font-display font-bold text-lg sm:text-2xl text-[#ffaa00] tracking-wide leading-tight"
            >
              RECARREGANDO...
            </div>
          ) : (
            <div className="flex items-baseline justify-end gap-1.5">
              <span
                data-testid="ammo-display"
                className={`font-display font-bold text-2xl sm:text-4xl tabular-nums leading-tight ${
                  isLowAmmo ? 'text-[#ffaa00]' : 'text-white'
                }`}
              >
                {Math.round(hud.ammo)}
              </span>
              <span className="font-display text-sm sm:text-lg text-slate-400 tabular-nums">
                / {Math.round(hud.maxAmmo)}
              </span>
              {isLowAmmo && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onReload();
                  }}
                  className="ml-1.5 font-mono-hud text-xs text-[#ffaa00] underline cursor-pointer"
                >
                  [R]
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
