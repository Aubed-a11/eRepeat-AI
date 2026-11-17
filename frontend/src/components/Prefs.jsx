import React, { useState } from 'react';
import { LANGS, getLang, setLang } from '../lib/i18n.js';
import { THEMES, getPref, setPref } from '../lib/theme.js';
import { api, getAuth } from '../lib/api.js';

/* Choix de la langue (français, anglais) et de l'apparence (automatique, clair, sombre). Gardé sur l'appareil ;
   la langue est aussi enregistrée sur le compte pour que les e-mails arrivent dans la même langue. */
export default function Prefs() {
  const [theme, setTheme] = useState(getPref());
  const lang = getLang();
  async function pickLang(l) {
    if (l === lang) return;
    if (getAuth()) { try { await api('PUT', '/lang', { lang: l }); } catch (e) { /* la langue de l'appareil est tout de même changée */ } }
    setLang(l);
  }
  return (
    <div className="prefs">
      <div className="field">
        <label id="pf-lang">Langue</label>
        <div className="chips" role="group" aria-labelledby="pf-lang">
          {LANGS.map(([id, name]) => <button key={id} type="button" translate="no" className={'chip' + (lang === id ? ' on' : '')} data-a="lang" data-v={id} aria-pressed={lang === id} onClick={() => pickLang(id)} lang={id}>{name}</button>)}
        </div>
      </div>
      <div className="field">
        <label id="pf-theme">Apparence</label>
        <div className="chips" role="group" aria-labelledby="pf-theme">
          {THEMES.map(([id, name]) => <button key={id} type="button" className={'chip' + (theme === id ? ' on' : '')} data-a="theme" data-v={id} aria-pressed={theme === id} onClick={() => { setPref(id); setTheme(id); }}>{name}</button>)}
        </div>
      </div>
    </div>
  );
}
