import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Trophy } from "lucide-react";
import { SCORE_RANKS, scoreRankRange } from "./scoreRanks";

export function ScoreRankGuide() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [triggerHost, setTriggerHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // Keep the guide reachable beside the field on short landscape screens.
    const media = window.matchMedia(
      "(orientation: landscape) and (max-height: 500px)",
    );
    const update = () =>
      setTriggerHost(
        media.matches
          ? document.querySelector<HTMLElement>(".pop-header")
          : null,
      );
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      className="rank-guide-trigger"
      aria-haspopup="dialog"
      onClick={() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        dialog?.querySelector("h2")?.focus({ preventScroll: true });
        if (dialog) dialog.scrollTop = 0;
      }}
    >
      <Trophy size={18} aria-hidden="true" />
      スコア階級を見る
    </button>
  );
  return (
    <>
      {triggerHost ? createPortal(trigger, triggerHost) : trigger}
      {createPortal(
        <dialog
          ref={dialogRef}
          className="rank-guide-dialog"
          aria-labelledby={titleId}
          onClose={() => triggerRef.current?.focus({ preventScroll: true })}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < bounds.left ||
              event.clientX > bounds.right ||
              event.clientY < bounds.top ||
              event.clientY > bounds.bottom
            )
              event.currentTarget.close();
          }}
        >
          <h2 id={titleId} tabIndex={-1}>
            <Trophy size={24} aria-hidden="true" />
            スコア階級
          </h2>
          <p>
            ゲーム終了時のスコアで、
            <br />
            あなたの階級が決まります。
          </p>
          <table>
            <thead>
              <tr>
                <th scope="col">階級</th>
                <th scope="col">スコア</th>
              </tr>
            </thead>
            <tbody>
              {SCORE_RANKS.map((rank, index) => (
                <tr key={rank.minScore}>
                  <th scope="row">{rank.name}</th>
                  <td>{scoreRankRange(index)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <form method="dialog">
            <button type="submit">とじる</button>
          </form>
        </dialog>,
        document.body,
      )}
    </>
  );
}
