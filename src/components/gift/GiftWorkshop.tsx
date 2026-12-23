import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import qrcode from 'qrcode-generator';
import { useAccount } from '../../core/account';
import { formatDate, todayIso } from '../../core/format';
import {
  buildGiftLink,
  GIFT_LIMITS,
  nextChristmasEve,
  normalizeGift,
  readGiftDraft,
  storeGiftDraft,
} from '../../core/gift';
import type { GiftPayload } from '../../core/gift';
import { dismissToast, showToast } from '../../core/toast';
import { Icon } from '../Icon';
import { PushableButton } from '../PushableButton';
import { GiftBoxArt } from './GiftBoxArt';
import { GiftUnboxing } from './GiftUnboxing';

/** Darüber wird der Code zu fein, um ihn von Papier zuverlässig zu scannen */
const QR_MAX_CHARS = 900;

function QrCode({ text }: { text: string }) {
  const { path, size } = useMemo(() => {
    const code = qrcode(0, 'L');
    code.addData(text);
    code.make();
    const count = code.getModuleCount();
    let d = '';
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (code.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1Z`;
      }
    }
    return { path: d, size: count + 8 };
  }, [text]);
  return (
    <svg className="gift-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR-Code zum Geschenk" shapeRendering="crispEdges">
      <rect width={size} height={size} className="gift-qr-bg" />
      <path d={path} className="gift-qr-fg" />
    </svg>
  );
}

function reachability(hostname: string): string | null {
  if (hostname === 'localhost' || hostname.startsWith('127.') || hostname === '[::1]') {
    return 'Diese Adresse gibt es nur auf diesem Gerät. Öffne die App über deinen Home-Server, bevor du den Link verschickst.';
  }
  if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname) || hostname.endsWith('.local')) {
    return 'Der Link funktioniert nur im selben WLAN.';
  }
  return null;
}

/** Werkbank der schenkenden Person: Inhalt, Probe-Auspacken, Link, QR-Code und Karte */
export function GiftWorkshop() {
  const { accounts, activeAccount } = useAccount();
  const today = todayIso();
  const [form, setForm] = useState<GiftPayload>(
    () =>
      readGiftDraft() ?? {
        to: accounts.find((account) => account.id !== activeAccount?.id)?.name ?? '',
        from: activeAccount?.name ?? '',
        message: '',
        openFrom: nextChristmasEve(today),
        slips: [],
      },
  );
  const [preview, setPreview] = useState(false);

  const gift = useMemo(() => normalizeGift(form), [form]);
  const link = gift ? buildGiftLink(gift, window.location.href) : '';
  const scannable = link.length <= QR_MAX_CHARS;
  const warning = reachability(window.location.hostname);

  function change(patch: Partial<GiftPayload>) {
    const next = { ...form, ...patch };
    setForm(next);
    const valid = normalizeGift(next);
    if (valid) storeGiftDraft(valid);
  }

  async function handleShare() {
    if (!gift) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Für ${gift.to}`, url: link });
      } else {
        await navigator.clipboard.writeText(link);
        showToast({ text: 'Link kopiert.' });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      showToast({ text: 'Teilen nicht möglich. Der Link steht unter dem QR-Code.' });
    }
  }

  return (
    <div className="gift-workshop">
      <form className="form-grid" onSubmit={(event) => event.preventDefault()}>
        <div className="field">
          <label htmlFor="gift-to">Für</label>
          <input id="gift-to" className="input" maxLength={GIFT_LIMITS.name} value={form.to} onChange={(e) => change({ to: e.target.value })} required />
        </div>
        <div className="field">
          <label htmlFor="gift-from">Von</label>
          <input id="gift-from" className="input" maxLength={GIFT_LIMITS.name} value={form.from} onChange={(e) => change({ from: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="gift-open">Öffnen ab</label>
          <input id="gift-open" className="input" type="date" value={form.openFrom} onChange={(e) => change({ openFrom: e.target.value })} />
        </div>
        <div className="field form-wide">
          <label htmlFor="gift-message">Widmung</label>
          <textarea
            id="gift-message"
            className="input"
            rows={4}
            maxLength={GIFT_LIMITS.message}
            placeholder="Damit wir beide mehr Platz im Kopf haben …"
            value={form.message}
            onChange={(e) => change({ message: e.target.value })}
          />
        </div>
        <fieldset className="field form-wide gift-slips">
          <legend>Zettel fürs Ideen-Glas</legend>
          {Array.from({ length: GIFT_LIMITS.slips }, (_, index) => (
            <input
              key={index}
              id={`gift-slip-${index}`}
              className="input"
              aria-label={`Zettel ${index + 1}`}
              maxLength={GIFT_LIMITS.slip}
              placeholder={['Frühstück im Bett', 'Sonntag nur wir zwei', 'Wochenende am Meer'][index]}
              value={form.slips[index] ?? ''}
              onChange={(e) => {
                const slips = Array.from({ length: GIFT_LIMITS.slips }, (__, i) => form.slips[i] ?? '');
                slips[index] = e.target.value;
                change({ slips });
              }}
            />
          ))}
        </fieldset>
      </form>

      {gift && (
        <div className="gift-output">
          {scannable ? (
            <QrCode text={link} />
          ) : (
            <p className="feedback-banner error">Für den QR-Code ist die Widmung zu lang. Der Link funktioniert trotzdem.</p>
          )}
          <input className="input mono gift-link" readOnly aria-label="Geschenk-Link" value={link} onFocus={(e) => e.target.select()} />
          {warning && (
            <p className="gift-warning" role="note">
              {warning}
            </p>
          )}
          <div className="toolbar">
            <PushableButton id="btn-gift-preview" tone="warm" onClick={() => {
                dismissToast();
                setPreview(true);
              }}>
              <Icon name="gift" size={16} />
              Probe-Auspacken
            </PushableButton>
            <PushableButton id="btn-gift-share" onClick={() => void handleShare()}>
              Link teilen
            </PushableButton>
            <button type="button" id="btn-gift-print" className="btn" disabled={!scannable} onClick={() => window.print()}>
              Karte drucken
            </button>
          </div>
        </div>
      )}

      {gift &&
        createPortal(
          <div className="gift-print" aria-hidden="true">
            <div className="gift-print-side">
              <GiftBoxArt to={gift.to} from={gift.from} />
              <strong>Für {gift.to}</strong>
            </div>
            <div className="gift-print-side">
              {scannable && <QrCode text={link} />}
              <span>Scannen und auspacken</span>
              {gift.openFrom && <span className="mono">ab {formatDate(gift.openFrom)}</span>}
            </div>
          </div>,
          document.body,
        )}
      {gift &&
        preview &&
        createPortal(
          <GiftUnboxing
            gift={gift}
            today={today}
            preview
            onMoveIn={() => setPreview(false)}
            onClose={() => setPreview(false)}
          />,
          document.body,
        )}
    </div>
  );
}
