import React, { useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, ToastProvider, useAuth } from './context/App.jsx';
import { StudentProvider } from './context/Student.jsx';
import { IcMail, TAB_ICONS } from './components/ui.jsx';
import mark from './assets/mark.png';
import { Forgot, Login, ResetPassword, Signup, Verify, Welcome } from './screens/Auth.jsx';
import { Coach, Home, Progress, Train } from './screens/StudentMain.jsx';
import Session from './screens/Session.jsx';
import { PrepDetail, PrepEdit, PrepList } from './screens/Prep.jsx';
import { StudentWork } from './screens/Works.jsx';
import { TutorWorkDetail, TutorWorks } from './screens/TutorWorks.jsx';
import { AdultHome, Kids, ParentWork } from './screens/Adult.jsx';
import { Directory, TutorPage } from './screens/Directory.jsx';
import TutorSpace from './screens/TutorSpace.jsx';
import Team from './screens/Team.jsx';
import { AiUse, Contact, Privacy, Terms } from './screens/Legal.jsx';
import { Survey, SurveyHub } from './screens/Survey.jsx';
import Voice from './components/Voice.jsx';
import { Chat, Threads } from './screens/Messages.jsx';
import Profile from './screens/Profile.jsx';
import { GradeSelect } from './components/Focus.jsx';
import { serieMode } from './lib/catalog.js';
import { t } from './lib/i18n.js';

const TABS = {
  student: [['home', t('Accueil'), '/accueil'], ['train', t('Exercices'), '/exercices'], ['coach', t('Coach'), '/coach'], ['prog', t('Résultats'), '/resultats'], ['me', t('Profil'), '/profil']],
  parent: [['home', t('Accueil'), '/accueil'], ['kids', t('Mes enfants'), '/enfants'], ['dir', t('Répétiteurs'), '/repetiteurs'], ['me', t('Profil'), '/profil']],
  tutor: [['home', t('Accueil'), '/accueil'], ['kids', t('Mes élèves'), '/enfants'], ['works', t('Contenus'), '/contenus'], ['dir', t('Annuaire'), '/annuaire'], ['me', t('Profil'), '/profil']]
};

function useOnline() {
  const [on, setOn] = useState(navigator.onLine !== false);
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on;
}

function Layout({ children }) {
  const { user, unread, reqs } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const online = useOnline();
  const main = useRef(null);
  const path = loc.pathname;
  const flex = path === '/coach' || /^\/messages\/.+/.test(path);
  useEffect(() => { if (main.current) main.current.scrollTop = 0; }, [path]);
  const tabs = user ? TABS[user.role] : null;
  const active = t => {
    if (t === 'train') return path.startsWith('/exercices') || path.startsWith('/cours');
    if (t === 'home' && path.startsWith('/preparation')) return true;
    if (t === 'works') return path.startsWith('/contenus');
    if (t === 'dir') return path.startsWith('/repetiteurs') || path.startsWith('/annuaire');
    if (t === 'kids') return path.startsWith('/enfants');
    return TABS[user.role].find(x => x[0] === t)[2] === path;
  };
  return (
    <div id="shell" className={tabs ? 'withtabs' : 'notabs'}>
      <header id="top">
        <div className="brand"><img className="mark" src={mark} alt="" /><div><b>eRepeat <i>AI</i></b><small>Apprendre • Répéter • Réussir</small></div></div>
        <div className="hright">
          {!tabs && path !== '/bienvenue' ? <button className="homebtn" data-a="home" aria-label={t('Accueil')} title={t('Accueil')} onClick={() => nav(user ? '/accueil' : '/bienvenue')}>{TAB_ICONS.home}</button> : null}
          {user ? (
            <button className="mailbtn" data-a="msgs" onClick={() => nav('/messages')} aria-label={t('Messages') + (unread ? ' (' + unread + ' non lu' + (unread > 1 ? 's' : '') + ')' : '')}>
              <IcMail />{unread ? <span className="badge">{unread > 9 ? '9+' : unread}</span> : null}
            </button>
          ) : null}
          <span className={'pill' + (online ? '' : ' off')} title={online ? t('En ligne') : t('Hors connexion')}>●<span className="pt"> {online ? t('En ligne') : t('Hors connexion')}</span></span>
        </div>
      </header>
      <main id="main" ref={main} className={flex ? 'flexmain' : ''}>{children}</main>
      {tabs ? (
        <nav id="tabs" aria-label="Navigation" style={{ '--n': tabs.length }}>
          {tabs.map(t => (
            <button key={t[0]} data-a="tab" data-v={t[0]} className={active(t[0]) ? 'on' : ''} aria-label={t[1]} aria-current={active(t[0]) ? 'page' : undefined} onClick={() => nav(t[2])}>{TAB_ICONS[t[0]]}<span className="tl">{t[1]}</span>{t[0] === 'dir' && user.role === 'tutor' && reqs ? <span className="badge tabbadge">{reqs > 9 ? '9+' : reqs}</span> : null}</button>
          ))}
        </nav>
      ) : null}
    </div>
  );
}

/* Compte élève créé avant l'ajout des classes : on demande la classe avant tout. */
function PickGrade() {
  const { setGrade, logout } = useAuth();
  const [g, setG] = useState('');
  const [sr, setSr] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!g) { setErr(t('Choisis ta classe.')); return; }
    if (serieMode(g) === 'required' && !sr) { setErr(t('Choisis ta série.')); return; }
    setBusy(true); setErr('');
    try { await setGrade(g, sr); } catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <Layout>
      <h1>Choisis ta classe</h1>
      <p className="sub">Les exercices et le coach sont adaptés à ta classe. Tu pourras la changer dans ton profil.</p>
      <GradeSelect id="pick-grade" value={g} onChange={setG} serie={sr} onSerie={setSr} />
      <div id="au-err" className={'err' + (err ? ' on' : '')} role="alert">{err}</div>
      <button className="btn big block" data-a="grade-save" disabled={busy} onClick={save}>Continuer</button>
      <button className="btn ghost block" style={{ marginTop: 8 }} data-a="logout" onClick={logout}>Se déconnecter</button>
    </Layout>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  if (!user) {
    return (
      <Layout>
        <Routes>
          <Route path="/bienvenue" element={<Welcome />} />
          <Route path="/inscription" element={<Signup />} />
          <Route path="/connexion" element={<Login />} />
          <Route path="/verification" element={<Verify />} />
          <Route path="/mot-de-passe-oublie" element={<Forgot />} />
          <Route path="/nouveau-mot-de-passe" element={<ResetPassword />} />
          <Route path="/confidentialite" element={<Privacy />} />
          <Route path="/conditions" element={<Terms />} />
          <Route path="/bon-usage-ia" element={<AiUse />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/enquete" element={<SurveyHub />} />
          <Route path="/enquete/:kind" element={<Survey />} />
          <Route path="*" element={<Navigate to="/bienvenue" replace />} />
        </Routes>
      </Layout>
    );
  }
  const student = user.role === 'student';
  if (student && (!user.grade || (serieMode(user.grade) === 'required' && !user.serie))) return <PickGrade />;
  const body = (
    <Layout>
      <Routes>
        <Route path="/accueil" element={student ? <Home /> : <AdultHome />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="/confidentialite" element={<Privacy />} />
        <Route path="/conditions" element={<Terms />} />
          <Route path="/bon-usage-ia" element={<AiUse />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/enquete" element={<SurveyHub />} />
        <Route path="/enquete/:kind" element={<Survey />} />
        <Route path="/messages" element={<Threads />} />
        <Route path="/messages/:uid" element={<Chat />} />
        {student ? <Route path="/exercices" element={<Train />} /> : null}
        {student ? <Route path="/exercices/seance" element={<Session />} /> : null}
        {student ? <Route path="/coach" element={<Coach />} /> : null}
        {student ? <Route path="/preparation" element={<PrepList />} /> : null}
        {student ? <Route path="/preparation/nouvelle" element={<PrepEdit />} /> : null}
        {student ? <Route path="/preparation/:id" element={<PrepDetail />} /> : null}
        {student ? <Route path="/preparation/:id/modifier" element={<PrepEdit />} /> : null}
        {student ? <Route path="/resultats" element={<Progress />} /> : null}
        {student ? <Route path="/cours/:id" element={<StudentWork />} /> : null}
        {!student ? <Route path="/enfants" element={<Kids />} /> : null}
        {user.role === 'parent' ? <Route path="/enfants/travail/:id" element={<ParentWork />} /> : null}
        {user.role === 'parent' ? <Route path="/repetiteurs" element={<Directory />} /> : null}
        {user.role === 'parent' ? <Route path="/repetiteurs/:id" element={<TutorPage />} /> : null}
        {user.role === 'tutor' ? <Route path="/annuaire" element={<TutorSpace />} /> : null}
        {user.admin ? <Route path="/equipe" element={<Team />} /> : null}
        {user.role === 'tutor' ? <Route path="/contenus" element={<TutorWorks />} /> : null}
        {user.role === 'tutor' ? <Route path="/contenus/:id" element={<TutorWorkDetail />} /> : null}
        <Route path="*" element={<Navigate to="/accueil" replace />} />
      </Routes>
    </Layout>
  );
  return student ? <StudentProvider key={user.id}>{body}</StudentProvider> : body;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppRoutes />
        <Voice />
      </AuthProvider>
    </ToastProvider>
  );
}
