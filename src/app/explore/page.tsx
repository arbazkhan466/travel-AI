import Image from 'next/image';
import { Heart, MessageSquare, Search, Send, Bookmark } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const feedItems = [
  {
    user: 'AlexRides',
    avatar: 'https://picsum.photos/id/1025/40/40',
    aiHint: 'dog portrait',
    image: 'https://picsum.photos/800/1000?random=8',
    imageHint: 'mountain landscape',
    caption: 'Conquered the peaks of Patagonia! The views were absolutely surreal. 🏔️ #Patagonia #AdventureTravel #Hiking',
    likes: 1247,
    comments: 89,
  },
  {
    user: 'CulinaryCarla',
    avatar: 'https://picsum.photos/id/1027/40/40',
    aiHint: 'woman portrait',
    image: 'https://picsum.photos/800/1000?random=9',
    imageHint: 'food market',
    caption: 'Eating my way through Bangkok. The street food here is a whole other level of delicious! 🍜 #Thailand #Foodie #StreetFood',
    likes: 2304,
    comments: 213,
  },
  {
    user: 'BeachBumBen',
    avatar: 'https://picsum.photos/id/1011/40/40',
    aiHint: 'man portrait',
    image: 'https://picsum.photos/800/1000?random=10',
    imageHint: 'tropical beach',
    caption: 'Found paradise in the Maldives. Can I just stay here forever? 🏝️☀️ #Maldives #BeachLife #Travel',
    likes: 3102,
    comments: 450,
  },
];

const trendingTags = ['#SoloTravel', '#DigitalNomad', '#Summer2024', '#EcoTravel', '#HiddenGems'];

export default function ExplorePage() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
      {/* Left Column: Stories & Tags */}
      <aside className="hidden lg:block lg:col-span-1 space-y-6">
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold font-headline mb-4">Travel Stories</h3>
            <div className="flex space-x-3 overflow-x-auto pb-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="text-center shrink-0">
                  <Avatar className="h-16 w-16 border-2 border-accent">
                    <AvatarImage src={`https://picsum.photos/id/${1040 + i}/64/64`} data-ai-hint="person portrait"/>
                    <AvatarFallback>S{i}</AvatarFallback>
                  </Avatar>
                  <p className="text-xs mt-1">Story {i}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold font-headline mb-4">Trending Hashtags</h3>
            <div className="flex flex-wrap gap-2">
              {trendingTags.map((tag) => (
                <Badge key={tag} variant="secondary" className="cursor-pointer hover:bg-muted">{tag}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Center Column: Main Feed */}
      <main className="lg:col-span-2 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Explore Feed</h1>
        {feedItems.map((item, index) => (
          <Card key={index}>
            <CardContent className="p-0">
              <div className="flex items-center p-4">
                <Avatar>
                  <AvatarImage src={item.avatar} data-ai-hint={item.aiHint} />
                  <AvatarFallback>{item.user.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="ml-3 font-semibold">{item.user}</span>
              </div>
              <div className="relative aspect-[4/5] w-full">
                <Image src={item.image} layout="fill" objectFit="cover" alt={`Post by ${item.user}`} data-ai-hint={item.imageHint}/>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex justify-between items-center">
                    <div className="flex gap-4">
                        <button><Heart className="h-6 w-6" /></button>
                        <button><MessageSquare className="h-6 w-6" /></button>
                        <button><Send className="h-6 w-6" /></button>
                    </div>
                    <button><Bookmark className="h-6 w-6" /></button>
                </div>
                <p className="font-semibold text-sm">{item.likes.toLocaleString()} likes</p>
                <p className="text-sm">
                  <span className="font-semibold">{item.user}</span> {item.caption}
                </p>
                 <p className="text-sm text-muted-foreground cursor-pointer">View all {item.comments} comments</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </main>

      {/* Right Column: Suggestions */}
      <aside className="hidden lg:block lg:col-span-1 space-y-6">
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold font-headline mb-4">Suggested for you</h3>
            <div className="space-y-4">
              {['MarcoPolo', 'WanderlustEva', 'LeoTheExplorer'].map((user) => (
                <div key={user} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={`https://picsum.photos/seed/${user}/40/40`} data-ai-hint="person face" />
                      <AvatarFallback>{user.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span className="font-semibold text-sm">{user}</span>
                  </div>
                  <Button size="sm" variant="outline">Follow</Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
