import { useContext, type ReactNode } from 'react';
import { WhoContext } from './AccountMenu';

/** True for players who could sign in but have not. False while that is still unknown. */
export const useIsGuest = (): boolean => useContext(WhoContext)?.account.status === 'guest';

interface Props {
  /** What signing in brings, next to the button. */
  children: ReactNode;
  /** The text on the button. */
  action: string;
  /** The page with the sign-in form. */
  href?: string;
  /** For screens that stay open until they are closed, whatever the address says. */
  onLeave?: () => void;
}

/** Tells guests what an account is good for. Others see nothing. */
export function SignInNote({ children, action, href = '#/account', onLeave }: Props) {
  if (!useIsGuest()) return null;
  return (
    <aside className="sign-in-note">
      <p>{children}</p>
      <a className="btn" href={href} onClick={onLeave}>{action}</a>
    </aside>
  );
}
