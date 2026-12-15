export function JsxInVarComponent({ label }: { label: string }) {
  const badge = <span>{label}</span>;
  return <div>{badge}</div>;
}
