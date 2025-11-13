

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  LayoutDashboard,
  Map,
  Star,
  User,
  Plane,
  Coins,
  Languages,
  HeartPulse,
  Camera,
  Shield,
  Users,
  Ticket,
  Bot,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Logo } from './icons';
import { Button } from './ui/button';
import { useAuth } from '@/hooks/use-auth';

interface MainSidebarProps {
  isMobile?: boolean;
}

export function MainSidebar({ isMobile = false }: MainSidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const navItems = [
    { href: '/', label: 'Home', icon: LayoutDashboard },
    { href: '/plan', label: 'Plan a Trip', icon: Plane },
    { href: '/trips', label: 'My Trips', icon: Map },
    { href: '/bookings', label: 'Bookings', icon: Ticket },
    { href: '/explore', label: 'Explore', icon: Compass },
    { href: '/challenges', label: 'Challenges', icon: Star },
    { href: '/friends', label: 'Friends', icon: Users },
    { href: `/profile`, label: 'Profile', icon: User },
  ];

  const toolItems = [
    { href: '/tools', query: 'converter', label: 'Converter', icon: Coins },
    { href: '/tools', query: 'translator', label: 'Translator', icon: Languages },
    { href: '/tools', query: 'health', label: 'Health Assist', icon: HeartPulse },
    { href: '/tools', query: 'ar', label: 'AR Navigation', icon: Camera },
    { href: '/tools', query: 'personal-ai', label: 'Personal AI', icon: Bot },
  ];

  const NavLink = ({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) => {
    // Special check for dynamic profile routes
    const isActive = pathname.startsWith('/profile') && href.startsWith('/profile') ? true : pathname === href;

    return (
        <Link
        href={href}
        className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
            isActive ? 'bg-muted text-primary' : ''
        )}
        >
        <Icon className="h-4 w-4" />
        {label}
        </Link>
    )
  };

  return (
    <div className="flex h-full max-h-screen flex-col gap-2">
      <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold font-headline">
          <Logo className="h-6 w-6 text-primary" />
          <span className="">RoamAI</span>
        </Link>
      </div>
      <div className='p-4'>
        <Link href="/sos">
          <Button size="sm" className="w-full bg-red-600 hover:bg-red-700 text-white">
            <Shield className="mr-2 h-4 w-4" />
            Dynamic SOS
          </Button>
        </Link>
      </div>
      <div className="flex-1">
        <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
          <h3 className="px-3 py-2 text-xs font-semibold text-muted-foreground/80 tracking-wider">MENU</h3>
          {navItems.map((item) => (
             <NavLink key={item.href} href={item.href === '/profile' && user ? `/profile` : item.href} label={item.label} icon={item.icon} />
          ))}
          <h3 className="px-3 pt-4 pb-2 text-xs font-semibold text-muted-foreground/80 tracking-wider">TOOLS</h3>
          {toolItems.map((item) => (
             <Link
                key={item.label}
                href={`${item.href}?tab=${item.query}`}
                className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                    pathname === item.href && 'bg-muted text-primary'
                )}
                >
                <item.icon className="h-4 w-4" />
                {item.label}
                </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
