import { useEffect, useRef, type ReactNode } from "react";
export function Sheet({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <section>{children}</section>
    </dialog>
  );
}
export default function ConsentSheet({
  accept,
  close,
}: {
  accept: (adult: boolean) => void;
  close: () => void;
}) {
  return (
    <Sheet close={close}>
      <h2>开始练习前</h2>
      <p>
        这里的角色都是 AI
        虚构的成年人，陪你练职场英语。聊天和好感度只保存在这台设备。
      </p>
      <button className="primary" onClick={() => accept(true)}>
        我已满 18 岁，开始
      </button>
      <button onClick={() => accept(false)}>未满 18 岁，进入专注模式</button>
      <button onClick={close}>取消</button>
    </Sheet>
  );
}
