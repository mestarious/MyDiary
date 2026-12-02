import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  title: string;
  dark: boolean;
  children: ReactNode;
  onClose: () => void;
}

export function DiaryDialog({ title, dark, children, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={dialog} aria-label={title} className="diary-dialog" data-theme={dark ? 'dark' : 'light'}
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
