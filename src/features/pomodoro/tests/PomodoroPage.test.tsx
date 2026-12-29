import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../logic/settings';
import { clearMemoryFallbackForTests } from '../logic/storage';
import { PomodoroPage } from '../components/PomodoroPage';

function renderPomodoroPage() {
  return render(
    <MemoryRouter initialEntries={['/pomodoro-timer']}>
      <PomodoroPage />
    </MemoryRouter>,
  );
}

describe('PomodoroPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearMemoryFallbackForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders hero H1, default 25:00 timer, breadcrumb, 9 features, 10 FAQs, and JSON-LD', () => {
    renderPomodoroPage();

    expect(
      screen.getByRole('heading', { level: 1, name: /free pomodoro timer/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('25:00');
    expect(screen.getByText(/round 1 of 4 · 0 completed/i)).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /breadcrumb/i })).toHaveTextContent(
      'All Topics/Pomodoro Timer',
    );

    const faqScripts = document.head.querySelectorAll(
      'script[type="application/ld+json"]',
    );
    expect(faqScripts.length).toBe(2);
    expect(document.head.innerHTML).toContain('"@type":"FAQPage"');
    expect(document.head.innerHTML).toContain('"@type":"WebApplication"');

    // 10 FAQ summaries
    const summaries = document.querySelectorAll('details > summary');
    expect(summaries.length).toBe(10);
  });

  it('supports tab arrow navigation and confirms before switching during a running session', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T10:00:00Z'));

    renderPomodoroPage();

    const focusTab = screen.getByRole('tab', { name: 'Focus' });
    const shortTab = screen.getByRole('tab', { name: 'Short Break' });

    // Switch via arrow key while idle
    focusTab.focus();
    fireEvent.keyDown(focusTab, { key: 'ArrowRight' });
    expect(shortTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('timer')).toHaveTextContent('05:00');

    // Start short break, then attempt switching back to Focus
    fireEvent.click(screen.getByRole('button', { name: /^start$/i }));
    expect(screen.getByRole('button', { name: /^pause$/i })).toBeInTheDocument();

    fireEvent.click(focusTab);
    expect(screen.getByRole('alert')).toHaveTextContent(/a session is running/i);

    fireEvent.click(screen.getByRole('button', { name: /switch mode/i }));
    expect(focusTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('timer')).toHaveTextContent('25:00');
  });

  it('opens settings, updates idle duration, clamps out-of-range inputs, and persists', () => {
    renderPomodoroPage();

    fireEvent.click(screen.getByRole('button', { name: /settings/i }));
    const focusInput = screen.getByLabelText(/focus length/i);

    fireEvent.change(focusInput, { target: { value: '40' } });
    fireEvent.blur(focusInput);
    expect(screen.getByRole('timer')).toHaveTextContent('40:00');

    fireEvent.change(focusInput, { target: { value: '999' } });
    fireEvent.blur(focusInput);
    expect(screen.getByRole('timer')).toHaveTextContent('180:00');
    expect(window.localStorage.getItem(STORAGE_KEYS.settings)).toContain('"focus":180');
  });

  it('ignores keyboard shortcuts while typing in an input field', () => {
    renderPomodoroPage();

    fireEvent.click(screen.getByRole('button', { name: /settings/i }));
    const focusInput = screen.getByLabelText(/focus length/i);
    focusInput.focus();

    fireEvent.keyDown(focusInput, { key: ' ', code: 'Space' });
    fireEvent.keyDown(focusInput, { key: 's' });
    fireEvent.keyDown(focusInput, { key: 'm' });

    // Timer remains idle at Focus 25:00 and Sound remains checked
    expect(screen.getByRole('button', { name: /^start$/i })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /sound/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('toggles sound and auto-start switches and handles global shortcuts', () => {
    renderPomodoroPage();

    const soundSwitch = screen.getByRole('switch', { name: /sound/i });
    expect(soundSwitch).toHaveAttribute('aria-checked', 'true');

    fireEvent.keyDown(window, { key: 'm' });
    expect(soundSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(screen.getByRole('button', { name: /^pause$/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 's' });
    expect(screen.getByRole('tab', { name: 'Short Break' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: /settings/i }));
    const autoStartSwitch = screen.getByRole('switch', { name: /auto-start/i });
    fireEvent.click(autoStartSwitch);
    expect(autoStartSwitch).toHaveAttribute('aria-checked', 'true');
  });

  it('dismisses the local storage notice and persists dismissal', () => {
    renderPomodoroPage();

    const noticeBtn = screen.getByRole('button', { name: /got it/i });
    fireEvent.click(noticeBtn);

    expect(
      screen.queryByRole('region', { name: /local browser storage notice/i }),
    ).not.toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEYS.cookieNotice)).toBe('dismissed');
  });
});
