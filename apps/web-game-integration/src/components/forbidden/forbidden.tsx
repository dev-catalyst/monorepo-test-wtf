type ForbiddenProps = Readonly<{
  reason?: string;
}>;

export default function Forbidden({ reason }: ForbiddenProps) {
  return (
    <div className="forbidden">
      <div className="card">
        <h1>403 — Forbidden</h1>
        <p>{reason}</p>
      </div>
    </div>
  );
}
