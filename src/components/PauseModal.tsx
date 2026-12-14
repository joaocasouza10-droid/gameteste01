import type { MultiplayerHudSnapshot } from '../game/RangeEngine';
import type { HudSnapshot } from '../game/weapons';
import { getArenaMapById } from '../shared/arenas';

interface PauseModalProps {
  hud: HudSnapshot;
  mpHud: MultiplayerHudSnapshot;
  onResume: () => void;
  onOpenArsenal: () => void;
  onOpenSettings: () => void;
  onReturnToTitle: () => void;
}

export function PauseModal({
  hud,
  mpHud,
  onResume,
  onOpenArsenal,
  onOpenSettings,
  onReturnToTitle,
}: PauseModalProps) {
  const activeArena = getArenaMapById(mpHud.mapId);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center px-6 bg-[#070a10]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      data-testid="pause-modal"
    >
      <div
        className="w-full max-w-md rounded-xl border border-white/15 bg-[#0e1420] p-7 text-center"
        style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.65)' }}
      >
        <h2
          id="pause-title"
          className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-white uppercase mb-1"
        >
          Partida Pausada
        </h2>
        <p className="text-sm text-slate-400 mb-6">
          {activeArena.name} · SALA {mpHud.roomCode} · {mpHud.players.length} jogadores online
        </p>

        <div className="grid grid-cols-3 gap-3 mb-7">
          <div className="rounded-lg border border-white/10 bg-[#141c2b] py-3 px-2">
            <div className="text-[11px] font-semibold text-slate-400">ABATES</div>
            <div className="font-display text-2xl font-bold text-[#ffaa00] tabular-nums">
              {Math.round(hud.kills)}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#141c2b] py-3 px-2">
            <div className="text-[11px] font-semibold text-slate-400">MORTES</div>
            <div className="font-display text-2xl font-bold text-slate-200 tabular-nums">
              {Math.round(mpHud.deaths)}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#141c2b] py-3 px-2">
            <div className="text-[11px] font-semibold text-slate-400">DANO</div>
            <div className="font-display text-2xl font-bold text-[#00ff88] tabular-nums">
              {Math.round(hud.totalDamage)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onResume}
            className="w-full py-3 px-5 rounded-lg bg-[#00ff88] text-[#081018] font-display font-bold text-sm tracking-wider uppercase hover:bg-[#2dff9d] transition-colors cursor-pointer"
          >
            Continuar
          </button>
          <button
            type="button"
            onClick={onOpenArsenal}
            className="w-full py-2.5 px-4 rounded-lg border border-[#00ff88]/40 bg-[#142034] text-[#00ff88] font-semibold text-sm hover:bg-[#192842] transition-colors cursor-pointer"
          >
            Personalizar Arsenal [B]
          </button>
          <button
            type="button"
            data-testid="open-settings-pause-btn"
            onClick={onOpenSettings}
            className="w-full py-2.5 px-4 rounded-lg border border-white/20 bg-[#141d2e] text-slate-100 font-semibold text-sm hover:bg-[#19253b] transition-colors cursor-pointer"
          >
            Configurações [O]
          </button>
          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-transparent text-slate-300 font-semibold text-sm hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
          >
            Voltar ao Lobby
          </button>
        </div>
      </div>
    </div>
  );
}
