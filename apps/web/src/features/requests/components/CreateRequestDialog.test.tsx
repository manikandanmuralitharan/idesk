import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CreateRequestDialog } from './CreateRequestDialog';

function renderDialog() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <CreateRequestDialog />
    </QueryClientProvider>,
  );
}

describe('CreateRequestDialog', () => {
  it('opens dialog and validates required title and description', async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('button', { name: /new request/i }));
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(
      await screen.findByText(/title must be at least 3 characters/i),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/description must be at least 10 characters/i),
    ).toBeInTheDocument();
  });
});
