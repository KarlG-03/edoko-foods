import { Link, useNavigate } from 'react-router-dom';
import { CircleUserRound, LogOut, UserRound } from 'lucide-react';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@repo/ui';
import { useAuth } from '@/contexts/AuthContext';

const ITEM_CLASS = 'h-11 cursor-pointer gap-2 [&_svg]:size-4';

function MenuItems({ email, onSignOut }: { email?: string; onSignOut: () => void }) {
  return (
    <DropdownMenuContent align="end" className="w-60 min-w-60">
      <DropdownMenuLabel className="font-normal">
        <p className="text-xs text-muted-foreground">Signed in as</p>
        <p className="truncate font-medium">{email}</p>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild className={ITEM_CLASS}>
        <Link to="/profile">
          <UserRound aria-hidden="true" /> Profile
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem className={ITEM_CLASS} onSelect={onSignOut}>
        <LogOut aria-hidden="true" /> Sign out
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

export function ProfileMenu() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    logout();
    navigate('/login');
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="size-11 rounded-full p-0" aria-label="Open profile menu">
          <CircleUserRound className="size-7" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <MenuItems email={admin?.email} onSignOut={handleSignOut} />
    </DropdownMenu>
  );
}
