import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { AccountHookState, AccountRole } from '../core/account';
import { PERSON_TONES } from '../core/types';
import type { PersonTone } from '../core/types';
import { Icon } from './Icon';
import { PushableButton } from './PushableButton';

type AccountModalTab = 'switch' | 'login' | 'register';

interface AccountModalProps {
  open: boolean;
  account: AccountHookState;
  onClose: () => void;
}

const ROLE_LABELS: Record<AccountRole, string> = {
  admin: 'Admin',
  member: 'Mitglied',
};

const TONE_LABELS: Record<PersonTone, string> = {
  'person-1': 'Himmel',
  'person-2': 'Koralle',
  'person-3': 'Minze',
  'person-4': 'Lavendel',
};

export function AccountModal({ open, account, onClose }: AccountModalProps) {
  const [tab, setTab] = useState<AccountModalTab>('switch');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState<AccountRole>('member');
  const [regTone, setRegTone] = useState<PersonTone>(PERSON_TONES[0]);
  const [notice, setNotice] = useState<string | null>(null);

  // Escape schließt das Modal (außer im abgemeldeten Modus → dort Gast-Fallback)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (account.signedOut) account.continueAsGuest();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, account, onClose]);

  if (!open) return null;

  function handleSelectAccount(id: string) {
    account.switchAccount(id);
    setNotice(null);
    onClose();
  }

  function handleMockLogin(event: FormEvent) {
    event.preventDefault();
    if (!loginEmail.trim()) return;
    const { account: signedIn, created } = account.signInWithEmail(loginEmail);
    setLoginEmail('');
    setLoginPassword('');
    setNotice(
      created
        ? `Mock-Konto „${signedIn.name}“ angelegt und angemeldet.`
        : `Angemeldet als ${signedIn.name}.`,
    );
    onClose();
  }

  async function handleRegister(event: FormEvent) {
    event.preventDefault();
    if (!regName.trim()) return;
    await account.createAccount({
      name: regName,
      email: regEmail,
      role: regRole,
      tone: regTone,
    });
    setRegName('');
    setRegEmail('');
    setRegRole('member');
    setNotice(null);
    onClose();
  }

  function handleBackdropClick() {
    if (account.signedOut) {
      account.continueAsGuest();
    }
    onClose();
  }

  return (
    <div
      className="account-modal-backdrop"
      role="presentation"
      onClick={handleBackdropClick}
    >
      <div
        className="card card-framed tone-1 account-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Haushalts-Konten (Mock)"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-titlebar">
          <div className="account-modal-title">
            <h2>{account.signedOut ? 'Konto anmelden' : 'Konto wechseln'}</h2>
            <span className="badge badge-tone-2 mono">Mock · Lokal</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Schließen"
            onClick={handleBackdropClick}
          >
            ✕
          </button>
        </div>

        <div className="card-body stack-sm">
          <div className="segmented" role="tablist" aria-label="Konto-Aktion">
            <button
              type="button"
              role="tab"
              className="segmented-btn"
              aria-selected={tab === 'switch'}
              aria-pressed={tab === 'switch'}
              onClick={() => {
                setTab('switch');
                setNotice(null);
              }}
            >
              Konten ({account.accounts.length})
            </button>
            <button
              type="button"
              role="tab"
              className="segmented-btn"
              aria-selected={tab === 'login'}
              aria-pressed={tab === 'login'}
              onClick={() => {
                setTab('login');
                setNotice(null);
              }}
            >
              Anmelden
            </button>
            <button
              type="button"
              role="tab"
              className="segmented-btn"
              aria-selected={tab === 'register'}
              aria-pressed={tab === 'register'}
              onClick={() => {
                setTab('register');
                setNotice(null);
              }}
            >
              Neu
            </button>
          </div>

          {notice && (
            <div className="feedback-banner ok" role="status">
              {notice}
            </div>
          )}

          {tab === 'switch' && (
            <div className="stack-sm">
              <div className="account-list">
                {account.accounts.map((item) => {
                  const isActive = account.activeAccount?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`account-card ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleSelectAccount(item.id)}
                    >
                      <span className={`account-avatar mono tone-${item.tone}`} aria-hidden="true">
                        {item.initials}
                      </span>
                      <span className="account-card-info">
                        <span className="account-card-name">
                          <strong>{item.name}</strong>
                          <span className="badge">{ROLE_LABELS[item.role]}</span>
                          {isActive && <span className="badge badge-ok">Aktiv</span>}
                        </span>
                        <span className="mono muted account-card-email">{item.email}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="account-modal-footer">
                {account.activeAccount ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => account.signOut()}
                  >
                    Abmelden (Mock)
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      account.continueAsGuest();
                      onClose();
                    }}
                  >
                    Als Gast fortfahren
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'login' && (
            <form className="stack-sm" onSubmit={handleMockLogin}>
              <div className="field">
                <label htmlFor="mock-login-email">E-Mail oder Name</label>
                <input
                  id="mock-login-email"
                  className="input"
                  type="text"
                  placeholder="z. B. leon@haushalt.local"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="field">
                <label htmlFor="mock-login-password">Passwort (Mock, beliebig)</label>
                <input
                  id="mock-login-password"
                  className="input"
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>

              <div className="toolbar" aria-label="Schnell-Zugänge">
                {account.accounts.slice(0, 3).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setLoginEmail(acc.email);
                      setLoginPassword('demo1234');
                    }}
                  >
                    {acc.email}
                  </button>
                ))}
              </div>

              <PushableButton type="submit" id="btn-mock-login-submit" fullWidth>
                <Icon name="user" size={16} />
                Anmelden
              </PushableButton>
            </form>
          )}

          {tab === 'register' && (
            <form className="stack-sm" onSubmit={(e) => void handleRegister(e)}>
              <div className="field">
                <label htmlFor="mock-reg-name">Name</label>
                <input
                  id="mock-reg-name"
                  className="input"
                  type="text"
                  placeholder="z. B. Jonas"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="field">
                <label htmlFor="mock-reg-email">E-Mail (optional)</label>
                <input
                  id="mock-reg-email"
                  className="input"
                  type="email"
                  placeholder="wird sonst lokal ergänzt"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
              </div>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="mock-reg-role">Rolle</label>
                  <select
                    id="mock-reg-role"
                    className="select"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as AccountRole)}
                  >
                    <option value="member">Mitglied</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="field">
                  <label>Avatar-Farbe</label>
                  <div className="account-tone-picker" role="radiogroup" aria-label="Avatar-Farbe">
                    {PERSON_TONES.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        role="radio"
                        aria-checked={regTone === tone}
                        aria-label={TONE_LABELS[tone]}
                        className={`account-tone-swatch tone-${tone} ${regTone === tone ? 'is-selected' : ''}`}
                        onClick={() => setRegTone(tone)}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <PushableButton type="submit" id="btn-mock-register-submit" fullWidth>
                <Icon name="plus" size={16} />
                Konto anlegen
              </PushableButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
