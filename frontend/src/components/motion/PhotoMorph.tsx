import { ViewTransition, type ReactNode } from 'react';

/**
 * 같은 사진이 다른 페이지에서 다시 나올 때, 작은 칸에서 큰 칸으로 이어지게 한다
 * (React `<ViewTransition>` + View Transitions API). 이름은 사진 id라 한 화면에
 * 같은 사진이 두 번 나오면 안 된다.
 *
 * `default="none"`: 이 사진과 상관없는 이동에서는 움직이지 않는다. 그러면 `share`를
 * 꼭 적어야 짝이 맞는다 — 빼면 조용히 전환이 사라진다.
 * 지원하지 않는 브라우저에서는 그냥 바로 바뀐다.
 */
export default function PhotoMorph({ id, children }: { id: number; children: ReactNode }) {
  return (
    <ViewTransition name={`photo-${id}`} share="photo-morph" default="none">
      {children}
    </ViewTransition>
  );
}
