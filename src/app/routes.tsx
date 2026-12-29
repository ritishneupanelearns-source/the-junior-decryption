import { Link, Route, Routes } from 'react-router-dom';
import { BinaryPage } from '../features/binary';
import { HomePage } from '../features/home';
import { MorsePage } from '../features/morse';
import { PaintPage } from '../features/paint';
import { PasswordPage } from '../features/password';
import { PomodoroPage } from '../features/pomodoro';
import { APP_COPY, StateFeedback } from '../shared';

function NotFoundPage() {
  return (
    <main style={{ maxWidth: '640px', margin: '3rem auto', padding: '0 1.25rem' }}>
      <StateFeedback
        kind="empty"
        title={APP_COPY.notFoundTitle}
        description={APP_COPY.notFoundDescription}
        extra={
          <div style={{ marginTop: '1rem' }}>
            <Link
              to="/"
              style={{
                display: 'inline-block',
                padding: '0.65rem 1.25rem',
                borderRadius: '16px',
                background: 'var(--purple-600)',
                color: '#ffffff',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              {APP_COPY.backHomeLabel}
            </Link>
          </div>
        }
      />
    </main>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/binary" element={<BinaryPage />} />
      <Route path="/morse" element={<MorsePage />} />
      <Route path="/password-labs" element={<PasswordPage />} />
      <Route path="/paint-studio" element={<PaintPage />} />
      <Route path="/pomodoro-timer" element={<PomodoroPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
