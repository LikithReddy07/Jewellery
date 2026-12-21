// Keeps hyphenated words ("one-gram", "half-saree") whole at a line break in display copy and
// sub-copy, which the friends edit in content. Neither self-hosted face has U+2011 (the
// non-breaking hyphen), so a fallback face would draw it; each compound is a nowrap span instead.

const COMPOUND = /([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+)/u;

export function KeepHyphens({ text }: { text: string }) {
  const parts = text.split(COMPOUND);
  if (parts.length === 1) return <>{text}</>;
  // split() with one capture group puts the compounds at the odd indices.
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}
