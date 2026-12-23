// @vitest-environment jsdom
import '~/i18n/config';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CalamityQuestionTick } from './CalamityQuestionTick';

describe('CalamityQuestionTick', () => {
  it('saves answers ticked in quick succession without cancelling any', async () => {
    const saved: unknown[] = [];
    const cancelled: unknown[] = [];
    const Stub = createRoutesStub([
      {
        path: '/',
        Component: () => (
          <>
            <CalamityQuestionTick questionKey="growth" isNo={false} canEdit />
            <CalamityQuestionTick questionKey="hierarchy" isNo={false} canEdit />
          </>
        ),
        action: async ({ request }) => {
          const questionKey = (await request.formData()).get('questionKey');
          await new Promise((resolve) => setTimeout(resolve, 50));
          (request.signal.aborted ? cancelled : saved).push(questionKey);
          return null;
        },
      },
    ]);
    render(<Stub initialEntries={['/']} />);
    const [growth, hierarchy] = await screen.findAllByRole('checkbox');
    fireEvent.click(growth!);
    fireEvent.click(hierarchy!);

    expect((growth as HTMLInputElement).checked).toBe(true);
    expect((hierarchy as HTMLInputElement).checked).toBe(true);
    await waitFor(() => expect(saved).toEqual(['growth', 'hierarchy']));
    expect(cancelled).toEqual([]);
  });
});
