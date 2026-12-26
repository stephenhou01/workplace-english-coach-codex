import { useState } from "react";
import { Ellipsis, ScanEye, EyeOff } from "lucide-react";
import { Sheet } from "./ConsentSheet";
export default function MoreMenu({
  focus,
  locked,
  edit,
  toggle,
  auto,
  setAuto,
  rate,
  setRate,
  restart,
  clear,
}: {
  focus: boolean;
  locked: boolean;
  edit: () => void;
  toggle: () => void;
  auto: boolean;
  setAuto: (v: boolean) => void;
  rate: number;
  setRate: (n: number) => void;
  restart: () => void;
  clear: () => void;
}) {
  const [open, show] = useState(false);
  const close = () => show(false);
  const label = focus ? "关闭专注模式" : "开启专注模式";
  return (
    <nav>
      {!locked && (
        <button aria-label={label} title={label} onClick={toggle}>
          {focus ? <ScanEye size={19} /> : <EyeOff size={19} />}
        </button>
      )}
      <button aria-label="更多" onClick={() => show(true)}>
        <Ellipsis />
      </button>
      {open && (
        <Sheet close={close}>
          <h2>练习设置</h2>
          <button
            disabled={locked}
            onClick={() => {
              toggle();
              close();
            }}
          >
            {locked ? "专注模式已锁定" : label}
          </button>
          <label>
            语速{" "}
            <select
              aria-label="语速"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            >
              {[0.75, 1, 1.25].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          </label>
          <button aria-pressed={auto} onClick={() => setAuto(!auto)}>
            自动朗读 · {auto ? "开" : "关"}
          </button>
          {!locked && !focus && (
            <button
              onClick={() => {
                close();
                edit();
              }}
            >
              编辑我的档案
            </button>
          )}
          <button onClick={restart}>重新开始对话</button>
          <button
            onClick={() => {
              if (confirm("确定清除本机的聊天和练习进度？")) clear();
            }}
          >
            清除本机数据
          </button>
          <details>
            <summary>关于 AI 角色与隐私</summary>角色均为 AI
            虚构的成年人，回答可能有误。练习记录保存在本机。实时模式会将练习内容发送给语音或语言模型服务，浏览器语音功能也可能使用在线服务。
          </details>
          <button onClick={close}>完成</button>
        </Sheet>
      )}
    </nav>
  );
}
