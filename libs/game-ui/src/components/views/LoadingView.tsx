'use client';

export function LoadingView() {
  return (
    <div className="loading-view flex flex-col items-center justify-center p-8">
      <div className="animate-pulse">
        <h2 className="text-2xl font-bold mb-4 text-gray-700">
          Loading Game...
        </h2>
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    </div>
  );
}
