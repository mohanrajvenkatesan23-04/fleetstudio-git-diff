import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import CommitHeader from '../components/CommitHeader.jsx';

const base = {
  oid: 'a1bf367b3af680b1182cc52bb77ba095764a11f9',
  subject: 'Remove some wrappers (#14142)',
  body: 'This is body text.',
  parents: [{ oid: 'ab003b92b05f0f517a5125a2bc78cda806329017' }],
  author: { name: 'eseliger', email: 'e@x.com', date: '2020-10-18T10:00:00Z', avatarUrl: '' },
  committer: { name: 'eseliger', email: 'e@x.com', date: '2020-10-18T10:00:00Z', avatarUrl: '' },
};

describe('CommitHeader', () => {
  it('renders subject, author and both SHAs', () => {
    render(<CommitHeader commit={base} />);
    expect(screen.getByText('Remove some wrappers (#14142)')).toBeInTheDocument();
    expect(screen.getByText('eseliger')).toBeInTheDocument();
    expect(screen.getByText(base.oid)).toBeInTheDocument();
    expect(screen.getByText(base.parents[0].oid)).toBeInTheDocument();
  });

  it('hides "Committed by" when committer matches author', () => {
    render(<CommitHeader commit={base} />);
    expect(screen.queryByText(/Committed by/i)).not.toBeInTheDocument();
  });

  it('shows "Committed by" when committer differs', () => {
    const commit = {
      ...base,
      committer: { name: 'renovate-bot', date: '2020-10-19T10:00:00Z', avatarUrl: '' },
    };
    render(<CommitHeader commit={commit} />);
    expect(screen.getByText(/Committed by/i)).toBeInTheDocument();
    expect(screen.getByText('renovate-bot')).toBeInTheDocument();
  });
});
