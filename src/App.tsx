import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { useHashRoute } from './hooks/useHashRoute';
import { Analysis } from './pages/Analysis';
import { CaseStudy } from './pages/CaseStudy';
import { Documentation } from './pages/Documentation';
import { Experiment } from './pages/Experiment';

export default function App() {
  const [route] = useHashRoute();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-surface focus:p-2">
        Lewati ke konten
      </a>
      <Header route={route} />
      <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-4 sm:px-6">
        {route === 'studi-kasus' && <CaseStudy />}
        {route === 'eksperimen' && <Experiment />}
        {route === 'analisis' && <Analysis />}
        {route === 'dokumentasi' && <Documentation />}
      </main>
      <Footer />
    </div>
  );
}
