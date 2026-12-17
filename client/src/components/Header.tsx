import React from 'react';
import type { SyncStatus } from '../sync/docStore';

interface HeaderProps {
  status: SyncStatus;
  powerCut: boolean;
  darkMode: boolean;
  onTogglePowerCut: () => void;
  onToggleDarkMode: () => void;
  onOpenPairing: () => void;
}

const STATUS_LABELS: Record<SyncStatus, string> = {
  offline: 'Offline',
  syncing: 'Syncing',
  synced: 'Synced',
};

export const Header: React.FC<HeaderProps> = ({
  status,
  powerCut,
  darkMode,
  onTogglePowerCut,
  onToggleDarkMode,
  onOpenPairing,
}) => {
  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">⚡</span>
        <h1>PowerCut Sync</h1>
      </div>

      <div className="header-controls">
        <span
          className={`status-badge status-${status}`}
          role="status"
          aria-live="polite"
          data-testid="sync-status"
        >
          <span className="status-dot" aria-hidden="true" />
          {STATUS_LABELS[status]}
        </span>

        <button
          type="button"
          className={`btn ${powerCut ? 'btn-danger-active' : 'btn-secondary'}`}
          onClick={onTogglePowerCut}
          aria-pressed={powerCut}
          data-testid="power-cut-btn"
        >
          {powerCut ? 'Restore Sync' : 'Power Cut'}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onOpenPairing}
          data-testid="pair-btn"
        >
          Pair Device
        </button>

        <button
          type="button"
          className="btn btn-icon"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Light mode' : 'Dark mode'}
          data-testid="theme-toggle-btn"
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </div>
    </header>
  );
};
