'use client';

import { Suspense } from 'react';

import { useSearchParams } from 'next/navigation';

import { ErrorType, errorDetails } from '@/lib/utils/error-redirect';

function ErrorContent() {
  const searchParams = useSearchParams();
  const errorType = (searchParams.get('type') as ErrorType) || 'unknown';
  const customMessage = searchParams.get('message');
  const errorCode = searchParams.get('code');

  const error = errorDetails[errorType] || errorDetails.unknown;

  return (
    <div className="error-page">
      <div className="error-card">
        <div className="error-icon">{error.icon}</div>
        <h1 className="error-title">{error.title}</h1>
        {errorCode && <div className="error-code">Error Code: {errorCode}</div>}
        <p className="error-description">
          {customMessage || error.description}
        </p>
        <div className="error-suggestion">
          <strong>What can you do?</strong>
          <p>{error.suggestion}</p>
        </div>
        <div className="error-actions">
          <button
            onClick={() => window.location.reload()}
            className="error-button error-button-primary"
          >
            Try Again
          </button>
          <button
            onClick={() => window.close()}
            className="error-button error-button-secondary"
          >
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ErrorPage() {
  return (
    <Suspense
      fallback={
        <div className="error-page">
          <div className="error-card">Loading error details...</div>
        </div>
      }
    >
      <ErrorContent />
    </Suspense>
  );
}
