import { AlertTriangle, Clock, Hand, Mountain, Shovel } from "lucide-react";

export function GameAdvice({
  tension,
  ready,
  action,
  paused = false,
}: {
  tension: number;
  ready: boolean;
  action: "dig" | "rock" | "pull";
  paused?: boolean;
}) {
  const advice = paused
    ? {
        mode: "pause",
        Icon: Clock,
        title: "ひとやすみ中",
        detail: "「つづける！」で はたけに もどれるよ。",
      }
    : tension > 70
      ? {
          mode: "danger",
          Icon: AlertTriangle,
          title: "いったん はなして！",
          detail: "おいもが おれそう！ 指やマウスを はなそう。",
        }
      : action === "pull"
        ? {
            mode: "pull",
            Icon: Hand,
            title: "ひっぱってるよ！",
            detail: "ゲージが 赤くなったら、すぐに はなそう。",
          }
        : action === "rock"
          ? {
              mode: "rock",
              Icon: Mountain,
              title: "石は 長押しで こわそう！",
              detail: "そのまま長押し！\n石がきえるまでこわそう。",
            }
          : ready
            ? {
                mode: "ready",
                Icon: Hand,
                title: "ひっぱれるよ！",
                detail: "いちど はなして、おいもを 長押ししよう。",
              }
            : {
                mode: "dig",
                Icon: Shovel,
                title: "まずは 土を ほろう！",
                detail: "土をなぞろう。\n石は長押しでこわせるよ。",
              };
  const { Icon } = advice;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`game-advice advice-${advice.mode}`}
    >
      <span className="advice-icon" aria-hidden="true">
        <Icon size={25} />
      </span>
      <div>
        <strong>{advice.title}</strong>
        <p>{advice.detail}</p>
      </div>
    </div>
  );
}
