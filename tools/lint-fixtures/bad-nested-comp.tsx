export function OuterComponent() {
  function NestedComponent() {
    return <span>Nested</span>;
  }
  return (
    <div>
      <NestedComponent />
    </div>
  );
}
