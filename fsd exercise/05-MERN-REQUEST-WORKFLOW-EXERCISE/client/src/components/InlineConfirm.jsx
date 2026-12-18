export default function InlineConfirm({ prompt, onConfirm, onCancel, disabled }) {
  return (
    <span className="inline-confirm">
      <span>{prompt}</span>
      <button type="button" disabled={disabled} onClick={onConfirm}>Yes</button>
      <button type="button" disabled={disabled} onClick={onCancel}>No</button>
    </span>
  );
}
