import { useState } from 'react';
import {
  Copy,
  Check,
  ShieldCheck,
  RefreshCw,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import { Modal } from './Modal';
import {
  buildShareLink,
  getConfiguredPublicUrl,
  isRunningLocally,
} from '../utils/accessToken';

export function ShareLinkModal({
  open,
  onClose,
  accessToken,
  weddingName,
  onCreateNewWorkspace,
  onSwitchWorkspace,
  isFirebaseLive,
}) {
  const [copied, setCopied] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [switchError, setSwitchError] = useState('');

  const runningLocal = isRunningLocally();
  const configuredPublicUrl = getConfiguredPublicUrl();
  const shareUrl = buildShareLink(accessToken);
  const localDevUrl = runningLocal
    ? buildShareLink(accessToken, { preferLocal: true })
    : '';
  const usingPublicFromLocal = runningLocal && Boolean(configuredPublicUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const whatsappText = encodeURIComponent(
    `Join our family wedding expense tracker for ${weddingName || 'our wedding'}:\n${shareUrl}\n\nPlease keep this private link within the family.`
  );

  const handleSwitch = (e) => {
    e.preventDefault();
    setSwitchError('');
    const ok = onSwitchWorkspace(pasteInput);
    if (!ok) {
      setSwitchError('Please paste a valid family share link or access code.');
    } else {
      setPasteInput('');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Private Family Share Link"
      subtitle="Anyone with this secret link can view and update this wedding ledger."
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-gold/50 bg-cream/70 p-4 space-y-3">
          <div className="flex items-start gap-2.5 text-xs text-maroon-dark">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Your access key is a 256-bit secret kept in the URL fragment (
              <code className="bg-white/80 px-1 rounded">#k=...</code>). It is never sent in HTTP headers and Firestore stores only its SHA-256 hash.
              {!isFirebaseLive && (
                <span className="block mt-1 font-medium text-amber-800">
                  Note: You are currently in Local Mode. Configure Firebase in .env / Vercel for real-time sharing across family phones.
                </span>
              )}
            </p>
          </div>

          {runningLocal && !configuredPublicUrl && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <p>
                You are viewing on <strong>localhost</strong>. This link only works on this computer. Set <code className="bg-white/80 px-1 rounded">VITE_PUBLIC_APP_URL</code> in <code className="bg-white/80 px-1 rounded">.env</code> or open the live Vercel website to generate a shareable family link.
              </p>
            </div>
          )}

          {usingPublicFromLocal && (
            <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
              Generated using your live production URL (<strong>{configuredPublicUrl}</strong>) with your exact secret key preserved.
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="input-warm text-xs font-mono bg-white flex-1"
              onFocus={(e) => e.target.select()}
              aria-label="Private family share link"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" /> Copy Link
                </>
              )}
            </button>
          </div>

          {usingPublicFromLocal && localDevUrl && (
            <p className="text-[11px] text-ink-soft font-mono truncate">
              Local dev URL: {localDevUrl}
            </p>
          )}

          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Share via WhatsApp
          </a>
        </div>

        <form onSubmit={handleSwitch} className="space-y-2.5 pt-2 border-t border-border-warm">
          <label className="block text-xs font-semibold text-ink">
            Switch to another family wedding link
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              className="input-warm text-xs flex-1"
              placeholder="Paste family share link or access code..."
              value={pasteInput}
              onChange={(e) => setPasteInput(e.target.value)}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl border border-border-warm bg-cream text-xs font-medium text-ink hover:bg-gold-soft transition-colors shrink-0"
            >
              Open
            </button>
          </div>
          {switchError && (
            <p className="text-xs text-rose-700">{switchError}</p>
          )}
        </form>

        <div className="flex items-center justify-between pt-2 border-t border-border-warm">
          <button
            type="button"
            onClick={() => {
              onCreateNewWorkspace();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-maroon hover:text-maroon-dark underline underline-offset-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Start a fresh separate tracker
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-cream border border-border-warm text-xs font-medium text-ink hover:bg-gold-soft transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
