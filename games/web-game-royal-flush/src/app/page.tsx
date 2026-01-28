interface PageProps {
  searchParams: Promise<{ hash?: string }>;
}

export default async function Index({ searchParams }: PageProps) {
  try {
    return <div>content here</div>;
  } catch (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">
            Game Initialization Error
          </h1>
          <p className="mt-2 text-gray-600">
            {error instanceof Error
              ? error.message
              : 'Failed to initialize the game'}
          </p>
        </div>
      </div>
    );
  }
}
