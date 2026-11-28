export function MaterialIcon({
  name,
  size = 18,
}: {
  name: string;
  size?: number;
}) {
  return (
    <span className="xi" aria-hidden="true" style={{ fontSize: size }}>
      {name}
    </span>
  );
}
