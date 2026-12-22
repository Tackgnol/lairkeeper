// @vitest-environment jsdom
import i18n from '~/i18n/config';
import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, expect, it } from 'vitest';
import { RootErrorBoundary } from './RootErrorBoundary';

afterEach(async () => {
  cleanup();
  window.localStorage.clear();
  await i18n.changeLanguage('en');
});

it('shows a missing page in the saved language', async () => {
  window.localStorage.setItem('wo_lang', 'pl');
  const error = { status: 404, statusText: '', internal: false, data: 'Not found' };
  const router = createMemoryRouter([{ path: '/', element: <RootErrorBoundary error={error} /> }]);
  render(<RouterProvider router={router} />);
  expect(await screen.findByText('Nie znaleziono')).toBeTruthy();
});
