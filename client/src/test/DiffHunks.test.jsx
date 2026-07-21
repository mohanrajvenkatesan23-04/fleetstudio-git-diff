import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import DiffHunks from '../components/DiffHunks.jsx';

const hunks = [
  {
    header: '@@ -5,7 +5,7 @@ import {',
    lines: [
      { baseLineNumber: 5, headLineNumber: 5, content: ' "database/sql"' },
      { baseLineNumber: 6, headLineNumber: null, content: '-"old"' },
      { baseLineNumber: null, headLineNumber: 6, content: '+"new"' },
    ],
  },
];

describe('DiffHunks', () => {
  it('renders the hunk header', () => {
    render(<DiffHunks hunks={hunks} />);
    expect(screen.getByText('@@ -5,7 +5,7 @@ import {')).toBeInTheDocument();
  });

  it('colour-codes added and deleted rows', () => {
    const { container } = render(<DiffHunks hunks={hunks} />);
    expect(container.querySelectorAll('.diff-row--add')).toHaveLength(1);
    expect(container.querySelectorAll('.diff-row--del')).toHaveLength(1);
    expect(container.querySelectorAll('.diff-row--context')).toHaveLength(1);
  });

  it('shows a placeholder when there is no diff', () => {
    render(<DiffHunks hunks={[]} />);
    expect(screen.getByText(/No textual diff/i)).toBeInTheDocument();
  });
});
