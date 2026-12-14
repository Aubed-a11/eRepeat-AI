import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { isEn, t } from '../lib/i18n.js';
import { AI_PACT_EN, AI_PACT_FR } from '../lib/legal.js';
import { useAuth, useToast } from '../context/App.jsx';

/* Charte du bon usage de l'IA : l'élève l'accepte une fois avant d'utiliser le coach ou les indices (retour critique n° 3).
   Le serveur refuse aussi le coach et les indices tant qu'elle n'est pas acceptée. */
export default function AiPact({ onDone, compact }) {
  const { refreshMe } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  async function accept() {
    if (!ok || busy) return;
    setBusy(true);
    try { await api('PUT', '/ai-pact', { accept: true }); await refreshMe(); toast(t('Charte acceptée. Bon travail !')); if (onDone) onDone(); }
    catch (e) { toast(e.message); }
    setBusy(false);
  }
  const rules = isEn ? AI_PACT_EN : AI_PACT_FR;
  return (
    <div className={compact ? 'hintbox' : 'card'} id="aipact">
      <h2>{t('Ma charte du bon usage de l’IA')}</h2>
      <p className="sub">{t('L’IA t’aide à comprendre, elle ne travaille pas à ta place. Avant de l’utiliser, lis ces règles.')}</p>
      <ol className="pact" translate="no">{rules.map((r, i) => <li key={i}>{r}</li>)}</ol>
      <label className="check"><input type="checkbox" data-a="pact-ok" checked={ok} onChange={e => setOk(e.target.checked)} /><span>{t('Je m’engage à respecter cette charte.')}</span></label>
      <div className="actions">
        <button type="button" className="btn ghost sm" data-a="pact-more" onClick={() => nav('/bon-usage-ia')}>{t('En savoir plus')}</button>
        <button type="button" className="btn sm" data-a="pact-accept" disabled={!ok || busy} onClick={accept}>{t('J’accepte')}</button>
      </div>
    </div>
  );
}
