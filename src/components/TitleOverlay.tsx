import { ARENA_MAPS, getArenaMapById, type ArenaMapId } from '../shared/arenas';
import type { RoomSummary } from '../shared/multiplayer';

interface TitleOverlayProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  roomCode: string;
  onRoomCodeChange: (code: string) => void;
  selectedMapId: ArenaMapId;
  onSelectMap: (mapId: ArenaMapId) => void;
  rooms: RoomSummary[];
  onSelectRoom: (room: RoomSummary) => void;
  isConnecting: boolean;
  connectionError: string | null;
  onJoinMatch: () => void;
  onOpenArsenal: () => void;
  onOpenOperator: () => void;
  onOpenSettings: () => void;
}

export function TitleOverlay({
  playerName,
  onPlayerNameChange,
  roomCode,
  onRoomCodeChange,
  selectedMapId,
  onSelectMap,
  rooms,
  onSelectRoom,
  isConnecting,
  connectionError,
  onJoinMatch,
  onOpenArsenal,
  onOpenOperator,
  onOpenSettings,
}: TitleOverlayProps) {
  const normalizedSelected = roomCode.trim().toUpperCase() || 'SHIPMENT-1';

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col items-center justify-between px-4 sm:px-6 py-4 sm:py-6 bg-gradient-to-b from-[#0b0e14]/76 via-[#0b0e14]/42 to-[#0b0e14]/82 overflow-y-auto"
      data-testid="title-overlay"
    >
      <div className="h-1 sm:h-2 shrink-0" aria-hidden="true" />

      <div className="flex flex-col items-center text-center w-full max-w-2xl my-auto">
        <svg
          viewBox="0 0 360 88"
          className="w-60 sm:w-72 h-auto mb-1.5"
          role="img"
          aria-label="TKK Arena Online"
        >
          <g transform="translate(46, 44)">
            <circle cx="0" cy="0" r="32" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
            <circle cx="0" cy="0" r="22" fill="none" stroke="#00ff88" strokeWidth="2" strokeOpacity="0.85" />
            <line x1="-36" y1="0" x2="-13" y2="0" stroke="#00ff88" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="13" y1="0" x2="36" y2="0" stroke="#00ff88" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="0" y1="-36" x2="0" y2="-13" stroke="#00ff88" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="0" y1="13" x2="0" y2="36" stroke="#00ff88" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="0" cy="0" r="3.5" fill="#ffaa00" />
          </g>

          <text
            x="100"
            y="44"
            fill="#f8fafc"
            fontFamily="'Chakra Petch', sans-serif"
            fontWeight="700"
            fontSize="38"
            letterSpacing="4"
          >
            TKK ARENA
          </text>
          <text
            x="102"
            y="67"
            fill="#94a3b8"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="600"
            fontSize="12"
            letterSpacing="2.2"
          >
            ARENAS &amp; ARMEIRO 3D
          </text>
        </svg>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white mb-1">
          Combate Online na Arena
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-lg mb-4">
          Escolha o mapa de combate, monte seu armamento no Armeiro e entre na partida multiplayer.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onJoinMatch();
          }}
          className="w-full rounded-xl border border-white/14 bg-[#0e1522]/94 p-4 sm:p-5 text-left"
          style={{ boxShadow: '0 22px 54px rgba(0,0,0,0.62)' }}
        >
          {/* CoD Arena Map Selector */}
          <div className="mb-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Arena de Combate
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" data-testid="arena-selector">
              {ARENA_MAPS.map((arena) => {
                const selected = arena.id === selectedMapId;
                return (
                  <button
                    key={arena.id}
                    type="button"
                    data-testid={`arena-card-${arena.id}`}
                    onClick={() => onSelectMap(arena.id)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#00ff88] bg-[#132924] text-white'
                        : 'border-white/12 bg-[#121a2a] text-slate-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <div className="font-display font-bold text-xs sm:text-[13px] tracking-wide leading-snug text-white">
                      {arena.name}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {arena.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3.5">
            <div>
              <label
                htmlFor="player-name-input"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Codinome
              </label>
              <input
                id="player-name-input"
                data-testid="player-name-input"
                type="text"
                maxLength={16}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="Operador"
                className="w-full h-10 px-3 rounded-lg border border-white/15 bg-[#090d15] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00ff88]"
              />
            </div>

            <div>
              <label
                htmlFor="room-code-input"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Código da Sala
              </label>
              <input
                id="room-code-input"
                data-testid="room-code-input"
                type="text"
                maxLength={16}
                value={roomCode}
                onChange={(e) => onRoomCodeChange(e.target.value.toUpperCase())}
                placeholder="SHIPMENT-1"
                className="w-full h-10 px-3 rounded-lg border border-white/15 bg-[#090d15] font-mono-hud text-sm text-[#00ff88] uppercase placeholder:text-slate-500 focus:outline-none focus:border-[#00ff88]"
              />
            </div>
          </div>

          {rooms.length > 0 && (
            <div className="mb-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Salas Ativas
              </div>
              <div className="flex flex-wrap gap-2" data-testid="active-rooms-list">
                {rooms.map((room) => {
                  const selected = room.code === normalizedSelected;
                  const arenaShort = getArenaMapById(room.mapId).shortName;
                  return (
                    <button
                      key={room.code}
                      type="button"
                      onClick={() => onSelectRoom(room)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-mono-hud transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'border-[#00ff88] bg-[#132924] text-[#00ff88]'
                          : 'border-white/12 bg-[#141d2e] text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {room.code} · {arenaShort} · {room.playerCount}/{room.maxPlayers}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {connectionError && (
            <div
              role="alert"
              data-testid="lobby-error"
              className="mb-4 rounded-lg border border-[#ff4d4d]/40 bg-[#2a1015] px-3 py-2 text-xs text-[#ff9b9b]"
            >
              {connectionError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="submit"
              data-start="true"
              data-testid="join-match-btn"
              disabled={isConnecting}
              className="flex-1 py-3 px-6 rounded-lg bg-[#00ff88] text-[#081018] font-display font-bold text-sm sm:text-base tracking-wider uppercase transition-transform duration-150 hover:bg-[#2dff9d] active:scale-[0.99] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {isConnecting ? 'Conectando...' : 'Entrar na Partida Online'}
            </button>
            <button
              type="button"
              data-testid="open-arsenal-title-btn"
              onClick={onOpenArsenal}
              className="py-3 px-4 rounded-lg border border-white/20 bg-[#141d2e] text-white font-display font-bold text-xs sm:text-sm tracking-wider uppercase hover:border-[#00ff88]/60 hover:bg-[#19253b] transition-colors cursor-pointer whitespace-nowrap"
            >
              Armeiro [B]
            </button>
            <button
              type="button"
              data-testid="open-operator-title-btn"
              onClick={onOpenOperator}
              className="py-3 px-4 rounded-lg border border-white/20 bg-[#141d2e] text-white font-display font-bold text-xs sm:text-sm tracking-wider uppercase hover:border-[#00ff88]/60 hover:bg-[#19253b] transition-colors cursor-pointer whitespace-nowrap"
            >
              Operador
            </button>
            <button
              type="button"
              data-testid="open-settings-title-btn"
              onClick={onOpenSettings}
              className="py-3 px-4 rounded-lg border border-white/20 bg-[#141d2e] text-slate-200 font-display font-bold text-xs sm:text-sm tracking-wider uppercase hover:border-[#00ff88]/60 hover:text-white hover:bg-[#19253b] transition-colors cursor-pointer whitespace-nowrap"
            >
              Config [O]
            </button>
          </div>
        </form>
      </div>

      <p className="text-[11px] sm:text-xs text-slate-300 text-center max-w-4xl leading-relaxed pt-3 shrink-0">
        WASD Mover · Espaço Pular · Shift Correr · Clique Esq. Atirar · Clique Dir. Mirar · R Recarregar · V Câmera 1ª/3ª · B Armeiro · O Config · Tab Placar
      </p>
    </div>
  );
}
