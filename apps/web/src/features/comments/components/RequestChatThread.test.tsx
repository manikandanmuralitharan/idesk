import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RoleName, type RequestCommentItem } from '@idesk/shared';
import { RequestChatThread } from './RequestChatThread';

const sampleComments: RequestCommentItem[] = [
  {
    id: 'c1',
    requestId: 'r1',
    content: 'Hello, can you share a photo of the laptop keyboard?',
    author: {
      id: 'u-support',
      name: 'Alex Rivera (Support)',
      email: 'support@example.com',
      role: RoleName.SUPPORT_AGENT,
    },
    attachments: [],
    createdAt: '2026-12-22T10:00:00.000Z',
    updatedAt: '2026-12-22T10:00:00.000Z',
  },
  {
    id: 'c2',
    requestId: 'r1',
    content: 'Here is the photo of the unresponsive keys.',
    author: {
      id: 'u-emp',
      name: 'Jordan Taylor (Employee)',
      email: 'employee@example.com',
      role: RoleName.EMPLOYEE,
    },
    attachments: [
      {
        id: 'att-1',
        fileName: 'keyboard.png',
        mimeType: 'image/png',
        sizeBytes: 24500,
        url: '/api/v1/requests/r1/comments/attachments/att-1',
        createdAt: '2026-12-22T10:01:00.000Z',
      },
    ],
    createdAt: '2026-12-22T10:01:00.000Z',
    updatedAt: '2026-12-22T10:01:00.000Z',
  },
];

describe('RequestChatThread', () => {
  it('renders lowercase role labels and inline image attachments', () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <RequestChatThread
          requestId="r1"
          comments={sampleComments}
          currentUserId="u-emp"
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Alex Rivera (Support)')).toBeInTheDocument();
    expect(screen.getByText('support agent')).toBeInTheDocument();
    expect(screen.getByText('employee')).toBeInTheDocument();

    const img = screen.getByAltText('keyboard.png') as HTMLImageElement;
    expect(img).toBeInTheDocument();
    expect(img.src).toContain('/api/v1/requests/r1/comments/attachments/att-1');
  });
});
