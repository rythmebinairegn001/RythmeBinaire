import { trackInfo, TRACKS } from '../../lib/tracks';
import React, { Suspense, lazy, useState } from 'react';
import './home.css';
import {
  Code2,
  FileSpreadsheet,
  Sparkles,
  Bot,
  GraduationCap,
  Users2,
  ArrowRight,
  CheckCircle2,
  Layers,
  Terminal,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { PreferredLanguage, CourseTrack } from '../../types/database';
import { ProjectArt, PROJECTS } from './homeProjects';

const HomeProjectsStrip = lazy(() => import('../projects/HomeProjectsStrip').then((m) => ({ default: m.HomeProjectsStrip })));
import { HeroScene } from './HeroScene';
import { TryPrompt } from './TryPrompt';
import { tiltHandlers } from '../ui/tilt';
import { BRAND } from '../../lib/brand';
import { getTranslation } from '../../lib/i18n';
import { PublicCourseItem } from '../../data/coursesData';

interface Props {
  lang: PreferredLanguage;
  onNavigate: (view: string, filter?: CourseTrack) => void;
  onSelectCourse: (course: PublicCourseItem) => void;
  featuredCourses: PublicCourseItem[];
  /** Vrais cours pas encore arrivés : on montre des cartes vides plutôt que les cours d'exemple */
  loading?: boolean;
}

export const HomePage: React.FC<Props> = ({
  lang,
  onNavigate,
  onSelectCourse,
  featuredCourses: allCourses,
  loading = false,
}) => {
  const featuredCourses = loading ? [] : allCourses;
  const t = getTranslation(lang);
  const fr = lang === 'fr';
  // Filtre des formations phares (« Tout » ou un parcours présent dans la liste)
  const [trackFilter, setTrackFilter] = useState<'all' | CourseTrack>('all');
  const availableTracks = TRACKS.filter((tr) => featuredCourses.some((c) => c.track === tr.id));
  // L'IA d'abord (et le niveau débutant avant les autres) ; l'ordre d'origine est gardé pour le reste
  const rank = (c: PublicCourseItem) => (c.track === 'ia' ? 0 : 2) + (c.level === 'debutant' ? 0 : 1);
  const shownCourses = featuredCourses
    .filter((c) => trackFilter === 'all' || c.track === trackFilter)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 3);

  const goToTry = () => {
    const smooth = document.documentElement.getAttribute('data-fx') === 'full';
    document.getElementById('try-prompt')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    document.getElementById('try-prompt-input')?.focus({ preventScroll: true });
  };

  const openProject = (courseId: string, track: CourseTrack) => {
    const course = featuredCourses.find((c) => c.id === courseId);
    if (course) onSelectCourse(course);
    else onNavigate('catalog', track);
  };

  return (
    <div id="home-page" className="w-full space-y-16 sm:space-y-24 pb-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-10 sm:pt-16 pb-12 sm:pb-20 border-b border-slate-200/80 bg-white">
        {/* Lueur douce (décor, ignorée par les lecteurs d'écran) */}
        <div className="rb-hero-glow" aria-hidden="true" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-6 items-center">
          <div className="max-w-3xl mx-auto lg:mx-0 text-center lg:text-left space-y-6">
            {/* Pastille « Nouveau » avec point vert */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold tracking-wide shadow-2xs">
              <span className="rb-dot" aria-hidden="true" />
              <span className="font-bold uppercase tracking-wider">{fr ? 'Nouveau' : 'New'}</span>
              <span className="w-px h-3 bg-emerald-300" aria-hidden="true" />
              <span>{t.home.heroBadge}</span>
            </div>

            {/* Titre en deux tons : phrase forte + fin de phrase en gris */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-5xl xl:text-6xl font-bold tracking-tight text-slate-900 leading-[1.15]">
              {t.home.heroTitlePrefix}{' '}
              <span className="text-slate-500 block mt-1">
                {t.home.heroTitleHighlight}
              </span>
            </h1>

            {/* Tagline / Subtitle */}
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
              {t.home.heroSubtitle}
            </p>

            {/* Un bouton principal, et l'essai sans compte */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                id="hero-btn-register"
                type="button"
                onClick={() => onNavigate('register')}
                className="rb-cta"
              >
                <span>{t.home.ctaRegister}</span>
                <span className="rb-cta-arrow" aria-hidden="true">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
              <button type="button" id="hero-btn-try" onClick={goToTry} className="rb-cta-2">
                {fr ? 'Essayer sans compte' : 'Try without an account'}
              </button>
            </div>

            {/* Liens discrets pour les autres publics */}
            <p className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-1.5">
              <button
                id="hero-link-parent"
                type="button"
                onClick={() => onNavigate('register')}
                className="rb-sublink"
              >
                {fr ? 'Tu es parent ? Suis ton enfant' : 'Are you a parent? Follow your child'}
              </button>
              <button
                id="hero-link-school"
                type="button"
                onClick={() => onNavigate('pricing')}
                className="rb-sublink"
              >
                {fr ? 'École ou professeur ? Voir l\u2019offre établissements' : 'School or teacher? See the schools offer'}
              </button>
              <button
                id="hero-btn-catalog"
                type="button"
                onClick={() => onNavigate('catalog')}
                className="rb-sublink"
              >
                {t.home.ctaCatalog}
              </button>
            </p>

            {/* Micro value badges */}
            <div className="pt-8 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-600 border-t border-slate-100">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{t.home.statTracks}</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{t.home.statTutor}</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{t.home.statBilingual}</span>
              </div>
            </div>
          </div>

          {/* Scène 3D (ordinateur) */}
          <div className="hidden md:block">
            <HeroScene lang={lang} />
          </div>
        </div>
      </section>

      {/* MINI-ATELIER SANS COMPTE */}
      <TryPrompt key={lang} lang={lang} onRegister={() => onNavigate('register')} />

      {/* SECTION 1: L'IA EN PREMIER, PUIS LES AUTRES DOMAINES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.home.tracksTitle}
          </h2>
          <p className="text-sm text-slate-600">
            {t.home.tracksSubtitle}
          </p>
        </div>

        {/* DOMAINE PRINCIPAL : IA */}
        <div id="card-track-ia" className="rb-lead mb-8">
          <div className="space-y-4">
            <span className="rb-lead-tag">{t.home.trackIaBadge}</span>
            <h3 className="font-display text-2xl sm:text-3xl font-bold">{t.home.trackIaTitle}</h3>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: '#cbd5e1' }}>{t.home.trackIaDesc}</p>
            <button type="button" id="btn-goto-track-ia" onClick={() => onNavigate('catalog', 'ia')} className="rb-lead-btn">
              <span>{t.home.trackIaCta}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <ul>
            {t.home.trackIaPoints.map((point) => (
              <li key={point}>
                <CheckCircle2 className="w-5 h-5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* TRACK 1: CODER */}
          <div
            id="card-track-coder"
            {...tiltHandlers}
            className="rb-tilt bg-white rounded-3xl p-7 sm:p-9 border border-slate-200/90 shadow-sm hover:shadow-md flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100">
                  <Code2 className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/80">
                  {t.home.trackCoderBadge}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {t.home.trackCoderTitle}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {t.home.trackCoderDesc}
                </p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                {t.home.trackCoderPoints.map((point, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs text-slate-700 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8">
              <button
                type="button"
                id="btn-goto-track-coder"
                onClick={() => onNavigate('catalog', 'coder')}
                className="w-full py-3.5 px-5 rounded-2xl bg-blue-50 hover:bg-blue-100/80 text-blue-900 font-semibold text-xs transition flex items-center justify-center gap-2 border border-blue-200/80"
              >
                <span>{t.home.trackCoderCta}</span>
                <ArrowRight className="w-4 h-4 text-blue-700" />
              </button>
            </div>
          </div>

          {/* TRACK 2: BUREAUTIQUE ET DESIGN */}
          <div
            id="card-track-culture"
            {...tiltHandlers}
            className="rb-tilt bg-white rounded-3xl p-7 sm:p-9 border border-slate-200/90 shadow-sm hover:shadow-md flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {t.home.trackCultureBadge}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {t.home.trackCultureTitle}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {t.home.trackCultureDesc}
                </p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                {t.home.trackCulturePoints.map((point, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs text-slate-700 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8">
              <button
                type="button"
                id="btn-goto-track-culture"
                onClick={() => onNavigate('catalog', 'bureautique')}
                className="w-full py-3.5 px-5 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 font-semibold text-xs transition flex items-center justify-center gap-2 border border-emerald-200/80"
              >
                <span>{t.home.trackCultureCta}</span>
                <ArrowRight className="w-4 h-4 text-emerald-700" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1 bis : CE QUE TU VAS CONSTRUIRE (illustrations légères en SVG, sans image ni vidéo) */}
      <section id="home-projects" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {fr ? 'Ce que tu vas créer' : "What you'll create"}
          </h2>
          <p className="text-sm text-slate-600">
            {fr
              ? 'Des projets concrets, à ton rythme. Chacun mène à quelque chose que tu peux montrer.'
              : 'Hands-on projects, at your own pace. Each one ends with something you can show.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROJECTS.map((p) => {
            const info = trackInfo(p.track);
            return (
              <button
                key={p.id}
                id={`project-card-${p.id}`}
                type="button"
                onClick={() => openProject(p.courseId, p.track)}
                {...tiltHandlers}
                className="rb-proj rb-tilt"
              >
                <div className="rb-proj-art" aria-hidden="true">
                  <ProjectArt kind={p.id} />
                </div>
                <div className="p-5 space-y-2 flex-1">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${info.badge}`}
                  >
                    {fr ? info.fr : info.en}
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {fr ? p.titleFr : p.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {fr ? p.descFr : p.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Derniers projets publiés par les élèves (rien tant qu'il n'y en a aucun) */}
      <Suspense fallback={null}>
        <HomeProjectsStrip
          lang={lang}
          onAll={() => onNavigate('projects')}
          onOpen={(id) => {
            window.history.replaceState(null, '', `/?projet=${id}`);
            onNavigate('projects');
          }}
        />
      </Suspense>

      {/* SECTION 2: LES TROIS MODES D'ACCOMPAGNEMENT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.home.modesTitle}
          </h2>
          <p className="text-sm text-slate-600">
            {t.home.modesSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* MODE 1: TUTEUR IA (ACTUELLEMENT DISPONIBLE) */}
          <div
            id="mode-card-ai"
            className="bg-white rounded-3xl p-7 border-2 border-emerald-500/80 shadow-md shadow-emerald-500/5 relative flex flex-col justify-between"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Bot className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white shadow-2xs">
                  {t.home.modeAiStatus}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t.home.modeAiTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {t.home.modeAiDesc}
                </p>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{fr ? 'Inclus dans les exercices de code' : 'Included in coding exercises'}</span>
            </div>
          </div>

          {/* MODE 2: COURS AVEC PROFESSEUR (À VENIR) */}
          <div
            id="mode-card-tutor"
            className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col justify-between opacity-95"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                  {t.home.modeTutorStatus}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t.home.modeTutorTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {t.home.modeTutorDesc}
                </p>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 text-xs text-slate-600 font-medium">
              {fr ? 'Bientôt disponible' : 'Coming soon'}
            </div>
          </div>

          {/* MODE 3: CLASSES COLLECTIVES (À VENIR) */}
          <div
            id="mode-card-class"
            className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col justify-between opacity-95"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
                  <Users2 className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                  {t.home.modeClassStatus}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t.home.modeClassTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {t.home.modeClassDesc}
                </p>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 text-xs text-slate-600 font-medium">
              {fr ? 'Bientôt disponible' : 'Coming soon'}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: APERÇU DES COURS POPULAIRES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              {fr ? 'Pour commencer' : 'Where to start'}
            </span>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {fr ? 'Choisis ton premier cours' : 'Pick your first course'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-xs font-semibold text-slate-900 hover:text-blue-700 flex items-center gap-1 transition"
          >
            <span>{fr ? 'Voir tout le catalogue' : 'See the full catalog'}{loading ? '' : ` (${featuredCourses.length})`}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Filtres en pilules */}
        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label={fr ? 'Filtrer par parcours' : 'Filter by track'}>
          <button
            type="button"
            id="home-filter-all"
            className="rb-pill"
            aria-pressed={trackFilter === 'all'}
            onClick={() => setTrackFilter('all')}
          >
            {fr ? 'Tout' : 'All'}
          </button>
          {availableTracks.map((tr) => (
            <button
              key={tr.id}
              type="button"
              id={`home-filter-${tr.id}`}
              className="rb-pill"
              aria-pressed={trackFilter === tr.id}
              onClick={() => setTrackFilter(tr.id)}
            >
              {fr ? tr.fr : tr.en}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loading && [0, 1, 2].map((i) => <div key={i} className="rb-skel" aria-hidden="true" />)}
          {shownCourses.map((course) => {
            const translation = course.translations[lang] || course.translations.fr;
            const tr = trackInfo(course.track);
            return (
              <div
                key={course.id}
                onClick={() => onSelectCourse(course)}
                {...tiltHandlers}
                className="rb-tilt cursor-pointer bg-white rounded-3xl p-6 border border-slate-200/90 hover:border-slate-300 shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${tr.badge}`}
                  >
                    {lang === 'en' ? tr.en : tr.fr}
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 line-clamp-2">
                    {translation.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {translation.summary}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span>{course.modules.length} modules</span>
                  <span className="font-semibold text-slate-900">{fr ? 'Voir le cours' : 'See the course'} →</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: CALL TO ACTION PILOT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-3xl p-8 sm:p-12 shadow-xl relative overflow-hidden">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.home.pilotCardTitle}</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {fr ? 'Prêt à faire de l’IA ton meilleur outil ?' : 'Ready to make AI your best tool?'}
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              {t.home.pilotCardDesc}
            </p>

            <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                id="btn-pilot-register-cta"
                onClick={() => onNavigate('register')}
                className="rb-lead-btn"
              >
                {t.home.pilotCardCta}
              </button>

              <button
                type="button"
                id="btn-pilot-login-cta"
                onClick={() => onNavigate('login')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-800/80 text-slate-200 hover:text-white border border-slate-700 font-semibold text-xs transition"
              >
                {t.nav.login}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* MINIMAL PUBLIC FOOTER */}
      <footer className="border-t border-slate-200/80 pt-10 text-xs text-slate-600 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-slate-800">
              {BRAND.name}
            </span>
            <span>—</span>
            <span>{t.brand.tagline}</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-slate-900 transition"
            >
              {t.nav.home}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="hover:text-slate-900 transition"
            >
              {t.nav.catalog}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="hover:text-slate-900 transition"
            >
              {lang === 'fr' ? 'Tarifs' : 'Pricing'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="hover:text-slate-900 transition font-semibold text-slate-800"
            >
              {t.nav.register}
            </button>
          </div>
        </div>
        <p className="mt-4 text-[11px] text-slate-600 flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1">
          <button type="button" onClick={() => onNavigate('terms')} className="hover:text-slate-900 underline-offset-2 hover:underline">
            {lang === 'fr' ? "Conditions d'utilisation" : 'Terms of use'}
          </button>
          <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-slate-900 underline-offset-2 hover:underline">
            {lang === 'fr' ? 'Confidentialité' : 'Privacy'}
          </button>
          <button type="button" onClick={() => onNavigate('refund')} className="hover:text-slate-900 underline-offset-2 hover:underline">
            {lang === 'fr' ? 'Remboursement' : 'Refunds'}
          </button>
          <button type="button" onClick={() => onNavigate('legal')} className="hover:text-slate-900 underline-offset-2 hover:underline">
            {lang === 'fr' ? 'Mentions légales' : 'Legal notice'}
          </button>
          <button type="button" onClick={() => onNavigate('verify')} className="hover:text-slate-900 underline-offset-2 hover:underline">
            {lang === 'fr' ? 'Vérifier un certificat' : 'Verify a certificate'}
          </button>
        </p>
        <p className="mt-2 text-[11px] text-slate-600 text-center sm:text-left">
          {lang === 'fr'
            ? 'Conçu pour l’Afrique de l’Ouest et tous les apprenants francophones et anglophones.'
            : 'Built for West Africa and for all French- and English-speaking learners.'}
        </p>
      </footer>
    </div>
  );
};
