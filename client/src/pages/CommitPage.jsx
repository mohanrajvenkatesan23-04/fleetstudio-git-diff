import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { fetchCommit, fetchDiff } from '../api.js';
import CommitHeader from '../components/CommitHeader.jsx';
import FileDiff from '../components/FileDiff.jsx';

export default function CommitPage() {
  const { owner, repository, commitSHA } = useParams();
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    Promise.all([
      fetchCommit(owner, repository, commitSHA),
      fetchDiff(owner, repository, commitSHA),
    ])
      .then(([commit, files]) => {
        if (!cancelled) setState({ status: 'ready', commit, files });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: 'error', message: error.message });
      });

    return () => {
      cancelled = true;
    };
  }, [owner, repository, commitSHA]);

  if (state.status === 'loading') {
    return (
      <main className="page">
        <p className="text-muted">Loading commit…</p>
      </main>
    );
  }

  if (state.status === 'error') {
    return (
      <main className="page">
        <div className="error-box" role="alert">
          <strong>Could not load this commit.</strong>
          <p>{state.message}</p>
        </div>
      </main>
    );
  }

  const { commit, files } = state;

  return (
    <main className="page">
      <CommitHeader commit={commit} />
      <div className="file-list">
        {files.map((file, i) => (
          <FileDiff key={`${file.headFile?.path ?? file.baseFile?.path}-${i}`} file={file} />
        ))}
      </div>
    </main>
  );
}
