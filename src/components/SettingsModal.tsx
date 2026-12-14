import { useState } from 'react';
import {
  DEFAULT_GAME_SETTINGS,
  type CameraPerspectiveMode,
  type GameSettings,
  type GraphicsQualityPreset,
  type ThirdPersonShoulder,
} from '../shared/settings';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

type SettingsTab = 'controls' | 'camera' | 'graphics';

export function SettingsModal({
  settings,
  onChange,
  onResetDefaults,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('controls');

  const updateField = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'controls', label: 'Controles e Mira' },
    { id: 'camera', label: 'Câmera' },
    { id: 'graphics', label: 'Gráficos e Áudio' },
  ];

  const cameraModes: Array<{ id: CameraPerspectiveMode; label: string; desc: string }> = [
    { id: 'first_person', label: '1ª Pessoa', desc: 'Visão tática com mãos e mira direta' },
    { id: 'third_person', label: '3ª Pessoa', desc: 'Visão por cima do ombro do operador' },
  ];

  const shoulders: Array<{ id: ThirdPersonShoulder; label: string }> = [
    { id: 'right', label: 'Ombro Direito' },
    { id: 'left', label: 'Ombro Esquerdo' },
  ];

  const qualityOptions: Array<{ id: GraphicsQualityPreset; label: string; hint: string }> = [
    { id: 'performance', label: 'Desempenho', hint: '1x DPR · Sem sombras dinâmicas' },
    { id: 'balanced', label: 'Equilibrado', hint: '1.5x DPR · Sombras suaves' },
    { id: 'high', label: 'Alta Qualidade', hint: '2x DPR · Nitidez máxima' },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center px-4 py-6 bg-[#070a10]/82 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      data-testid="settings-modal"
    >
      <div
        className="w-full max-w-xl rounded-xl border border-white/15 bg-[#0e1522] p-5 sm:p-6 my-auto"
        style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.7)' }}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-wider text-white uppercase"
            >
              Configurações
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Ajuste sensibilidade, câmera em 1ª/3ª pessoa, campo de visão e desempenho gráfico.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar configurações"
            data-testid="settings-close-x"
            onClick={onClose}
            className="h-9 w-9 rounded-lg border border-white/15 bg-[#141c2c] text-slate-300 hover:text-white hover:border-white/30 transition-colors flex items-center justify-center cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#090d16] p-1 border border-white/10 mb-5">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`settings-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-2.5 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#162838] text-[#00ff88] border border-[#00ff88]/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div className="space-y-4 min-h-[250px]">
          {activeTab === 'controls' && (
            <div className="space-y-4" data-testid="settings-panel-controls">
              <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="sens-range"
                    className="text-xs sm:text-sm font-semibold text-slate-200"
                  >
                    Sensibilidade do Mouse
                  </label>
                  <span
                    data-testid="sens-value"
                    className="font-mono-hud text-sm font-bold text-[#00ff88] tabular-nums"
                  >
                    {settings.mouseSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="sens-range"
                  data-testid="sens-slider"
                  type="range"
                  min={0.2}
                  max={3.0}
                  step={0.05}
                  value={settings.mouseSensitivity}
                  onChange={(e) => updateField('mouseSensitivity', Number(e.target.value))}
                  className="w-full accent-[#00ff88] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>0.20x (Precisa)</span>
                  <span>1.00x</span>
                  <span>3.00x (Rápida)</span>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="ads-sens-range"
                    className="text-xs sm:text-sm font-semibold text-slate-200"
                  >
                    Sensibilidade ao Mirar (ADS)
                  </label>
                  <span
                    data-testid="ads-sens-value"
                    className="font-mono-hud text-sm font-bold text-[#00ff88] tabular-nums"
                  >
                    {settings.adsSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="ads-sens-range"
                  data-testid="ads-sens-slider"
                  type="range"
                  min={0.25}
                  max={1.5}
                  step={0.05}
                  value={settings.adsSensitivity}
                  onChange={(e) => updateField('adsSensitivity', Number(e.target.value))}
                  className="w-full accent-[#00ff88] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>0.25x</span>
                  <span>0.75x</span>
                  <span>1.50x</span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-200">
                    Inverter Eixo Vertical (Y)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Mover o mouse para cima inclina a mira para baixo.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.invertY}
                  data-testid="invert-y-toggle"
                  onClick={() => updateField('invertY', !settings.invertY)}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    settings.invertY
                      ? 'border-[#00ff88] bg-[#132924] text-[#00ff88]'
                      : 'border-white/15 bg-[#090d16] text-slate-300'
                  }`}
                >
                  {settings.invertY ? 'Ativado' : 'Desativado'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'camera' && (
            <div className="space-y-4" data-testid="settings-panel-camera">
              <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-200">
                    Perspectiva de Câmera
                  </span>
                  <span className="font-mono-hud text-[11px] text-slate-400">Atalho [V]</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {cameraModes.map((m) => {
                    const selected = settings.cameraMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={`camera-mode-${m.id}`}
                        onClick={() => updateField('cameraMode', m.id)}
                        className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#00ff88] bg-[#132924] text-white'
                            : 'border-white/12 bg-[#0b101b] text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <div className="font-display font-bold text-sm text-white">{m.label}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="fov-range"
                    className="text-xs sm:text-sm font-semibold text-slate-200"
                  >
                    Campo de Visão (FOV)
                  </label>
                  <span
                    data-testid="fov-value"
                    className="font-mono-hud text-sm font-bold text-[#00ff88] tabular-nums"
                  >
                    {settings.fov}°
                  </span>
                </div>
                <input
                  id="fov-range"
                  data-testid="fov-slider"
                  type="range"
                  min={60}
                  max={105}
                  step={1}
                  value={settings.fov}
                  onChange={(e) => updateField('fov', Number(e.target.value))}
                  className="w-full accent-[#00ff88] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>60° (Fechado)</span>
                  <span>75°</span>
                  <span>105° (Amplo)</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="tp-dist-range"
                      className="text-xs font-semibold text-slate-200"
                    >
                      Distância 3ª Pessoa
                    </label>
                    <span
                      data-testid="tp-dist-value"
                      className="font-mono-hud text-xs font-bold text-[#00ff88] tabular-nums"
                    >
                      {settings.thirdPersonDistance.toFixed(1)}m
                    </span>
                  </div>
                  <input
                    id="tp-dist-range"
                    data-testid="tp-dist-slider"
                    type="range"
                    min={2.0}
                    max={4.5}
                    step={0.1}
                    value={settings.thirdPersonDistance}
                    onChange={(e) => updateField('thirdPersonDistance', Number(e.target.value))}
                    className="w-full accent-[#00ff88] cursor-pointer"
                  />
                </div>

                <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                  <div className="text-xs font-semibold text-slate-200 mb-2">
                    Ombro em 3ª Pessoa
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {shoulders.map((sh) => {
                      const active = settings.thirdPersonShoulder === sh.id;
                      return (
                        <button
                          key={sh.id}
                          type="button"
                          data-testid={`shoulder-${sh.id}`}
                          onClick={() => updateField('thirdPersonShoulder', sh.id)}
                          className={`py-1.5 px-2 rounded border text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#00ff88] bg-[#132924] text-[#00ff88]'
                              : 'border-white/12 bg-[#0b101b] text-slate-300'
                          }`}
                        >
                          {sh.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-200">
                    Mostrar Mãos em 1ª Pessoa
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Exibe braços e luvas do operador segurando a arma ativa.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showFirstPersonHands}
                  data-testid="show-hands-toggle"
                  onClick={() => updateField('showFirstPersonHands', !settings.showFirstPersonHands)}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    settings.showFirstPersonHands
                      ? 'border-[#00ff88] bg-[#132924] text-[#00ff88]'
                      : 'border-white/15 bg-[#090d16] text-slate-300'
                  }`}
                >
                  {settings.showFirstPersonHands ? 'Visíveis' : 'Ocultas'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'graphics' && (
            <div className="space-y-4" data-testid="settings-panel-graphics">
              <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div className="text-xs sm:text-sm font-semibold text-slate-200 mb-2">
                  Qualidade Gráfica e Fluidez
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {qualityOptions.map((q) => {
                    const active = settings.graphicsQuality === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        data-testid={`quality-${q.id}`}
                        onClick={() => updateField('graphicsQuality', q.id)}
                        className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#00ff88] bg-[#132924] text-white'
                            : 'border-white/12 bg-[#0b101b] text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <div className="font-display font-bold text-xs sm:text-sm text-white">
                          {q.label}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{q.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="volume-range"
                    className="text-xs sm:text-sm font-semibold text-slate-200"
                  >
                    Volume Geral
                  </label>
                  <span
                    data-testid="volume-value"
                    className="font-mono-hud text-sm font-bold text-[#00ff88] tabular-nums"
                  >
                    {settings.masterVolume}%
                  </span>
                </div>
                <input
                  id="volume-range"
                  data-testid="volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={settings.masterVolume}
                  onChange={(e) => updateField('masterVolume', Number(e.target.value))}
                  className="w-full accent-[#00ff88] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#121a29] p-3.5">
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-200">
                    Tremor de Câmera em Impactos
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Vibração sutil ao disparar armas pesadas ou sofrer dano.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.cameraShake}
                  data-testid="camera-shake-toggle"
                  onClick={() => updateField('cameraShake', !settings.cameraShake)}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    settings.cameraShake
                      ? 'border-[#00ff88] bg-[#132924] text-[#00ff88]'
                      : 'border-white/15 bg-[#090d16] text-slate-300'
                  }`}
                >
                  {settings.cameraShake ? 'Ativado' : 'Desativado'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="settings-reset-btn"
            onClick={() => {
              onResetDefaults();
              onChange({ ...DEFAULT_GAME_SETTINGS });
            }}
            className="py-2.5 px-4 rounded-lg border border-white/15 bg-transparent text-slate-300 hover:text-white hover:bg-white/5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            Restaurar Padrões
          </button>
          <button
            type="button"
            data-testid="settings-done-btn"
            onClick={onClose}
            className="py-2.5 px-6 rounded-lg bg-[#00ff88] text-[#081018] font-display font-bold text-sm tracking-wider uppercase hover:bg-[#2dff9d] transition-colors cursor-pointer"
          >
            Aplicar e Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
