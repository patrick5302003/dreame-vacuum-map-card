import type { ChangeEvent } from 'react';
import { ListVideo, Home } from 'lucide-react';
import type { AreaSelectionMode, CleaningSelectionMode, StopAction } from '@/types/homeassistant';
import { useTranslation, useButtonConfig } from '@/hooks';
import { useEntity, useMachineState } from '@/contexts';
import { PauseButton, ResumeButton, StopButton } from './components';

interface ActionButtonsProps {
  selectedMode: CleaningSelectionMode;
  areaSelectionMode: AreaSelectionMode;
  selectedRoomsCount: number;
  selectedSpotsCount: number;
  onClean: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: (action: StopAction) => void;
  onDock: () => void;
}

const SHORTCUT_ENTITY_ID = 'input_select.vacuum_shortcut_mode';

export function ActionButtons({
  onPause,
  onResume,
  onStop,
}: ActionButtonsProps) {
  const { getStopAction } = useButtonConfig();
  const entity = useEntity();
  const { phase, controls } = useMachineState();

  const stopAction = getStopAction();

  // 從 window 或 Home Assistant 全域實例取得 hass 狀態與 callService
  const getHass = (): {
    states?: Record<string, { state?: string; attributes?: { options?: string[] } }>;
    callService?: (domain: string, service: string, data?: Record<string, unknown>) => Promise<unknown>;
  } | undefined => {
    const haEl = document.querySelector('home-assistant') as
      | (HTMLElement & { hass?: ReturnType<typeof getHass> })
      | null;
    return haEl?.hass;
  };

  const hass = getHass();
  const shortcutStateObj = hass?.states?.[SHORTCUT_ENTITY_ID];
  const currentShortcut = shortcutStateObj?.state ?? '';
  const shortcutOptions: string[] = Array.isArray(shortcutStateObj?.attributes?.options)
    ? shortcutStateObj.attributes.options
    : [];

  const handleShortcutChange = (e: ChangeEvent<HTMLSelectElement>): void => {
    const option = e.target.value;
    if (!option || !hass?.callService) return;
    void hass.callService('input_select', 'select_option', {
      entity_id: SHORTCUT_ENTITY_ID,
      option,
    });
  };

  const handleReturnToBase = (): void => {
    if (!hass?.callService) return;
    void hass.callService('vacuum', 'return_to_base', {
      entity_id: entity.entity_id || 'vacuum.l10s_ultra_l10s_ultra',
    });
  };

  const handleStop = () => onStop(stopAction);

  if (phase === 'cleaning') {
    return (
      <div className="action-buttons">
        <PauseButton onClick={onPause} disabled={!controls.canPause} />
        <StopButton onClick={handleStop} action={stopAction} disabled={!controls.canStop} />
      </div>
    );
  }

  if (phase === 'paused') {
    return (
      <div className="action-buttons">
        <ResumeButton onClick={onResume} disabled={!controls.canResume} />
        <StopButton onClick={handleStop} action={stopAction} disabled={!controls.canStop} />
      </div>
    );
  }

  return (
    <div className="action-buttons">
      <div className="action-buttons__shortcut-wrap">
        <ListVideo size={18} className="action-buttons__shortcut-icon" />
        <select
          aria-label="捷徑"
          className="action-buttons__shortcut-select"
          value={currentShortcut}
          onChange={handleShortcutChange}
          disabled={!shortcutStateObj || shortcutStateObj.state === 'unavailable'}
        >
          {!shortcutStateObj || shortcutStateObj.state === 'unavailable' ? (
            <option value="">捷徑</option>
          ) : (
            shortcutOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))
          )}
        </select>
      </div>

      <button
        type="button"
        className="action-buttons__return-dock"
        onClick={handleReturnToBase}
      >
        <Home size={18} className="action-buttons__return-dock-icon" />
        <span>回去充電</span>
      </button>
    </div>
  );
}
