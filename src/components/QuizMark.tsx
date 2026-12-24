/** A tick or a cross. The words next to it say the same. */
export function QuizMark({ right }: { right: boolean }) {
  return (
    <svg className={`quiz-mark${right ? ' right' : ''}`} viewBox="0 0 32 32" aria-hidden="true">
      <path d={right ? 'M9.500 16.500l4.500 4.500 9-10' : 'M11 11l10 10M21 11 11 21'} />
    </svg>
  );
}
