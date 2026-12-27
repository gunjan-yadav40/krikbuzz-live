import { useMemo } from 'react';
import { MatchPage } from './pages/MatchPage';
import { AuthProvider } from './hooks/useAuth';
import { ToastProvider } from './components/Toasts';

function parseMatchId(): { id: string; title: string } {
  const path = window.location.pathname;
  const m = /^\/match\/([^/]+)/.exec(path);
  const id = m ? decodeURIComponent(m[1]) : 'demo';
  return {
    id,
    title: id === 'demo' ? 'India vs Pakistan — Live Demo' : `Match ${id}`,
  };
}

export default function App(): JSX.Element {
  const { id, title } = useMemo(parseMatchId, []);
  return (
    <ToastProvider>
      <AuthProvider>
        <MatchPage matchId={id} title={title} />
      </AuthProvider>
    </ToastProvider>
  );
}
