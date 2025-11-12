
'use client';

import { usePathname, useRouter } from 'next/navigation';
import { MainSidebar } from './main-sidebar';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle, SheetDescription } from './ui/sheet';
import {
  Bell,
  Menu,
  Mic,
  Search,
  Plane,
  BadgeCheck,
  AlertTriangle,
  Award,
  LogOut,
  Settings,
  HelpCircle,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Input } from './ui/input';
import Image from 'next/image';
import Link from 'next/link';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AuthProvider, useAuth } from '@/hooks/use-auth.tsx';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase/client';

const notifications = [
  {
    icon: BadgeCheck,
    color: 'text-green-500',
    title: 'Booking Confirmed!',
    description: 'Your flight to Paris (CDG) is confirmed for Dec 10.',
  },
  {
    icon: AlertTriangle,
    color: 'text-yellow-500',
    title: 'Flight Delayed',
    description: 'Your flight to Tokyo (HND) is delayed by 30 minutes.',
  },
  {
    icon: Award,
    color: 'text-blue-500',
    title: 'New Challenge!',
    description: 'You\'ve unlocked the \'Culinary Explorer\' challenge in Rome.',
  },
];

function MainLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/');
  };

  return (
    <SidebarProvider>
      <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
        <div className="hidden border-r bg-card md:block">
          <MainSidebar />
        </div>
        <div className="flex flex-col">
          <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 md:hidden"
                >
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle navigation menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex flex-col p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation Menu</SheetTitle>
                  <SheetDescription>
                    Navigate through the app sections like planning, trips, explore, and more.
                  </SheetDescription>
                </SheetHeader>
                <MainSidebar isMobile={true} />
              </SheetContent>
            </Sheet>
            <div className="w-full flex-1">
              <form>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search..."
                    className="w-full appearance-none bg-background pl-8 shadow-none md:w-2/3 lg:w-1/3"
                  />
                  <Button variant="ghost" size="icon" className="absolute right-0 top-0 h-full rounded-l-none">
                    <Mic className="h-4 w-4" />
                    <span className="sr-only">Voice Assistant</span>
                  </Button>
                </div>
              </form>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full relative">
                  <Bell className="h-5 w-5" />
                  <span className="sr-only">Toggle notifications</span>
                   <span className="absolute top-1 right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.map((item, index) => {
                    const Icon = item.icon;
                    return (
                        <DropdownMenuItem key={index} className="flex items-start gap-3">
                           <Icon className={`${item.color} h-5 w-5 mt-1`} />
                           <div>
                                <p className="font-semibold">{item.title}</p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                           </div>
                        </DropdownMenuItem>
                    )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="rounded-full">
                  <Image
                    src={user?.photoURL || `https://picsum.photos/id/237/32/32`}
                    width={32}
                    height={32}
                    alt="Avatar"
                    data-ai-hint="user avatar"
                    className="rounded-full"
                  />
                  <span className="sr-only">Toggle user menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <Link href="/profile">
                  <DropdownMenuItem>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuItem>
                  <HelpCircle className="mr-2 h-4 w-4" />
                  <span>Support</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
            <div className="container mx-auto px-0">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const noUiRoutes = ['/', '/signup'];
  const showUi = !noUiRoutes.includes(pathname);

  return (
    <AuthProvider>
      {showUi ? <MainLayout>{children}</MainLayout> : children}
    </AuthProvider>
  );
}
