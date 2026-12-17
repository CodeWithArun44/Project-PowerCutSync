import React, { useEffect, useRef, useState } from 'react';
import { generateSyncCode, isValidSyncCode } from '../sync/syncCode';

interface PairingModalProps {
  open: boolean;
  currentCode: string;
  onClose: () => void;
  onApplyCode: (code: string) => void;
}

export const PairingModal: React.FC<PairingModalProps> = ({
  open,
  currentCode,
  onClose,
  onApplyCode,
}) => {
  const [inputCode, setInputCode] = useState(currentCode);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setInputCode(currentCode);
      setError('');
      setCopied(false);
      inputRef.current?.focus();
    }
  }, [open, currentCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputCode.trim();
    if (!isValidSyncCode(trimmed)) {
      setError('Sync code must be 24–128 characters (A-Z, a-z, 0-9, -, _).');
      return;
    }
    onApplyCode(trimmed);
    onClose();
  };

  const handleGenerate = () => {
    const fresh = generateSyncCode();
    setInputCode(fresh);
    setError('');
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pairing-modal-title"
        data-testid="pairing-modal"
      >
        <div className="modal-header">
          <h2 id="pairing-modal-title">Pair Devices</h2>
          <button
            type="button"
            className="btn-mini"
            onClick={onClose}
            aria-label="Close pairing dialog"
          >
            ✕
          </button>
        </div>

        <p className="modal-desc">
          Share this sync code with your other device, or paste an existing code to join its workspace.
        </p>

        <div className="current-code-box">
          <code data-testid="current-sync-code">{currentCode}</code>
          <button type="button" className="btn btn-secondary" onClick={handleCopy}>
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="pairing-form">
          <label htmlFor="sync-code-input">Sync code</label>
          <input
            ref={inputRef}
            id="sync-code-input"
            type="text"
            value={inputCode}
            onChange={(e) => {
              setInputCode(e.target.value);
              setError('');
            }}
            placeholder="Paste 24+ character sync code..."
            data-testid="sync-code-input"
          />
          {error && (
            <p className="form-error" role="alert" data-testid="pairing-error">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleGenerate}
              data-testid="generate-code-btn"
            >
              Generate New Code
            </button>
            <button type="submit" className="btn btn-primary" data-testid="apply-code-btn">
              Connect
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
