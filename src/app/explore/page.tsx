
'use client'

import { useState } from 'react';
import Image from 'next/image';
import { Heart, MessageSquare, Send, Bookmark, Star, MapPin, Users, Flame, Award, Globe, Search, Plus, Camera, Upload, X } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

const stories = [
  { user: 'You', avatar: 'https://picsum.photos/id/237/80/80', isOwn: true },
  { user: 'AlexRides', avatar: 'https://picsum.photos/id/1025/80/80' },
  { user: 'CulinaryCarla', avatar: 'https://picsum.photos/id/1027/80/80' },
  { user: 'BeachBumBen', avatar: 'https://picsum.photos/id/1011/80/80' },
  { user: 'WanderlustEva', avatar: 'https://picsum.photos/seed/WanderlustEva/80/80' },
  { user: 'MarcoPolo', avatar: 'https://picsum.photos/seed/MarcoPolo/80/80' },
  { user: 'GlobeTrotter', avatar: 'https://picsum.photos/seed/GlobeTrotter/80/80' },
  { user: 'SkyScanner', avatar: 'https://picsum.photos/seed/SkyScanner/80/80' },
];

const feedItems = [
  {
    user: 'AlexRides',
    avatar: 'https://picsum.photos/id/1025/40/40',
    aiHint: 'dog portrait',
    image: 'https://picsum.photos/800/1000?random=8',
    imageHint: 'mountain landscape',
    caption: 'AI-Caption: Conquering the peaks of Patagonia! The views were absolutely surreal. 🏔️ #Patagonia #AdventureTravel #Hiking',
    likes: 1247,
    comments: 89,
    location: 'El Chaltén, Argentina'
  },
  {
    user: 'CulinaryCarla',
    avatar: 'https://picsum.photos/id/1027/40/40',
    aiHint: 'woman portrait',
    image: 'https://picsum.photos/800/1000?random=9',
    imageHint: 'food market',
    caption: 'AI-Caption: Eating my way through Bangkok. The street food here is a whole other level of delicious! 🍜 #Thailand #Foodie #StreetFood',
    likes: 2304,
    comments: 213,
    location: 'Bangkok, Thailand'
  },
  {
    user: 'WanderlustEva',
    avatar: 'https://picsum.photos/seed/WanderlustEva/40/40',
    aiHint: 'woman smiling',
    image: 'https://picsum.photos/800/1000?random=10',
    imageHint: 'ancient ruins',
    caption: 'AI-Caption: Lost in the history of Rome. Every corner tells a story. 🏛️ #Rome #Italy #HistoryLover',
    likes: 1890,
    comments: 150,
    location: 'Rome, Italy'
  },
];

const allTravelers = [
    { name: 'LeoTheExplorer', streak: 12, avatar: 'https://picsum.photos/seed/LeoTheExplorer/80/80', distance: '0.5km away' },
    { name: 'WanderlustEva', streak: 5, avatar: 'https://picsum.photos/seed/WanderlustEva/80/80', distance: '1.2km away' },
    { name: 'MarcoPolo', streak: 21, avatar: 'https://picsum.photos/seed/MarcoPolo/80/80', distance: '2.0km away' },
    { name: 'AlexRides', streak: 3, avatar: 'https://picsum.photos/id/1025/80/80', distance: '5.0km away' },
    { name: 'CulinaryCarla', streak: 99, avatar: 'https://picsum.photos/id/1027/80/80', distance: '10km away' },
    { name: 'BeachBumBen', streak: 30, avatar: 'https://picsum.photos/id/1011/80/80', distance: '15km away' },
]

const challenges = [
    { title: 'Try water sports at Maldives', reward: '150 Coins', image: 'https://picsum.photos/600/400?random=15', aiHint: 'maldives water sports' },
    { title: 'Eat local street food in Bangkok', reward: '100 Coins', image: 'https://picsum.photos/600/400?random=16', aiHint: 'bangkok street food' },
    { title: 'Complete 5km trek in Manali', reward: '200 Coins', image: 'https://picsum.photos/600/400?random=17', aiHint: 'manali trek' },
]

const tripSuggestions = [
    { title: 'Cheapest Flight Deal 🔥', description: 'Fly to Milan for $350 round trip next month.', button: 'Book Now' },
    { title: 'Hidden Gem near you 💎', description: 'Explore the secluded cove at Porteau, just a 45-min drive.', button: 'Get Directions' },
    { title: 'Weekend Getaway for under $100 💸', description: 'A cozy cabin retreat awaits you in the mountains.', button: 'View Details' },
]

type Traveler = typeof allTravelers[0];

export default function ExplorePage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState<Traveler[]>([]);

    const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
        const term = event.target.value;
        setSearchTerm(term);
        if (term.trim() === '') {
            setSearchResults([]);
            return;
        }
        const results = allTravelers.filter(traveler =>
            traveler.name.toLowerCase().includes(term.toLowerCase())
        );
        setSearchResults(results);
    };

  return (
    <Dialog>
      <div className="text-white min-h-full explore-bg relative">
        <Tabs defaultValue="global" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-transparent border-b border-white/10 rounded-none mb-4">
            <TabsTrigger value="global" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Global Feed</TabsTrigger>
            <TabsTrigger value="nearby" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Nearby</TabsTrigger>
            <TabsTrigger value="challenges" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Challenges</TabsTrigger>
            <TabsTrigger value="trending" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Trending</TabsTrigger>
          </TabsList>

          <TabsContent value="global">
             <div className="max-w-4xl mx-auto px-4">
                 <div className="mb-6">
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/50" />
                        <Input
                            type="text"
                            placeholder="Search for travelers by ID..."
                            value={searchTerm}
                            onChange={handleSearch}
                            className="w-full bg-white/10 border-white/20 rounded-full pl-12 h-12 text-lg focus:ring-accent"
                        />
                        {searchTerm && <Button variant="ghost" size="icon" className="absolute right-4 top-1/2 -translate-y-1/2" onClick={() => {setSearchTerm(''); setSearchResults([])}}><X className="h-5 w-5"/></Button>}
                    </div>
                </div>

                {searchResults.length > 0 && (
                    <Card className="mb-6 bg-white/5 border-white/10 backdrop-blur-sm">
                        <CardHeader><CardTitle>Search Results</CardTitle></CardHeader>
                        <CardContent className="grid md:grid-cols-2 gap-4">
                            {searchResults.map(traveler => (
                                <div key={traveler.name} className="flex items-center justify-between p-3 rounded-lg bg-white/10">
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-12 w-12"><AvatarImage src={traveler.avatar}/><AvatarFallback>{traveler.name[0]}</AvatarFallback></Avatar>
                                        <div>
                                            <p className="font-bold flex items-center gap-1.5">{traveler.name} <Star className="h-4 w-4 text-yellow-400 fill-yellow-400"/> </p>
                                            <p className="text-xs text-muted-foreground">🔥 {traveler.streak} days streak</p>
                                        </div>
                                    </div>
                                    <Button size="sm" variant="outline" className="bg-transparent border-accent text-accent hover:bg-accent hover:text-accent-foreground">View Profile</Button>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                    {/* Center Column: Stories & Main Feed */}
                    <main className="lg:col-span-4 lg:col-start-1 xl:col-span-2 xl:col-start-2 space-y-6">
                        {/* Travel Stories */}
                        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardContent className="p-4">
                                <div className="flex space-x-4 overflow-x-auto pb-2">
                                {stories.map((story, i) => (
                                    <div key={i} className="text-center shrink-0 flex flex-col items-center">
                                        <button className="relative">
                                            <Avatar className={`h-16 w-16 border-2 ${story.isOwn ? 'border-muted' : 'border-accent'}`}>
                                                <AvatarImage src={story.avatar} data-ai-hint="person portrait"/>
                                                <AvatarFallback>{story.user.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            {story.isOwn && <div className="absolute bottom-0 right-0 bg-primary rounded-full p-0.5"><Plus className="h-4 w-4 text-primary-foreground"/></div>}
                                        </button>
                                        <p className="text-xs mt-1 w-16 truncate">{story.user}</p>
                                    </div>
                                ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Reels Feed */}
                        <div className="space-y-6">
                            {feedItems.map((item, index) => (
                            <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm overflow-hidden">
                                <CardContent className="p-0">
                                <div className="flex items-center p-4">
                                    <Avatar>
                                        <AvatarImage src={item.avatar} data-ai-hint={item.aiHint} />
                                        <AvatarFallback>{item.user.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="ml-3">
                                        <span className="font-semibold">{item.user}</span>
                                        <div className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3"/>{item.location}</div>
                                    </div>
                                </div>
                                <div className="relative aspect-[4/5] w-full bg-black">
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
                                        <span className="font-semibold">{item.user}</span> <span className="text-white/80">{item.caption}</span>
                                    </p>
                                    <Button variant="outline" className="w-full bg-transparent border-accent text-accent hover:bg-accent hover:text-accent-foreground">Add to My Wishlist</Button>
                                </div>
                                </CardContent>
                            </Card>
                            ))}
                        </div>
                    </main>

                    {/* Left Column: Streaks */}
                    <aside className="hidden xl:block xl:col-span-1 xl:col-start-1 space-y-6">
                        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Flame className="text-orange-500" /> Travel Streaks</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-3 rounded-lg bg-white/10">
                                    <div>
                                        <p className="font-bold text-lg">Your Streak</p>
                                        <p className="text-xs text-muted-foreground">3 Challenges, 2 Activities Today</p>
                                    </div>
                                    <p className="text-4xl font-bold">🔥 12</p>
                                </div>
                                <div>
                                    <h4 className="font-semibold mb-2">Friends Leaderboard</h4>
                                    <div className="space-y-2">
                                    {allTravelers.slice(0,3).map(t => (
                                        <div key={t.name} className="flex items-center justify-between text-sm">
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-8 w-8"><AvatarImage src={t.avatar}/><AvatarFallback>{t.name[0]}</AvatarFallback></Avatar>
                                                <span>{t.name}</span>
                                            </div>
                                            <span className="font-bold">🔥 {t.streak}</span>
                                        </div>
                                    ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </aside>
                    
                    {/* Right Column: Challenges */}
                    <aside className="hidden xl:block xl:col-span-1 xl:col-start-4 space-y-6">
                        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Award /> Spot Challenges</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {challenges.slice(0,2).map(c => (
                                    <div key={c.title} className="relative rounded-lg overflow-hidden h-24">
                                        <Image src={c.image} alt={c.title} layout="fill" objectFit="cover" className="opacity-40" data-ai-hint={c.aiHint}/>
                                        <div className="absolute inset-0 bg-black/40 p-3 flex flex-col justify-end">
                                            <p className="font-bold text-sm">{c.title}</p>
                                            <p className="text-xs text-yellow-400">Reward: {c.reward}</p>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    </aside>
                </div>
             </div>
          </TabsContent>
          
          <TabsContent value="nearby">
              <div className="max-w-2xl mx-auto">
                  <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                      <CardHeader>
                          <CardTitle className="flex items-center gap-2"><Users /> Nearby Travelers</CardTitle>
                          <CardDescription className="text-white/60">Connect with people traveling near you. Verified travelers have a ✅ badge.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          {allTravelers.slice(0,3).map(traveler => (
                              <div key={traveler.name} className="flex items-center justify-between p-3 rounded-lg bg-white/10">
                                  <div className="flex items-center gap-3">
                                      <Avatar className="h-12 w-12"><AvatarImage src={traveler.avatar}/><AvatarFallback>{traveler.name[0]}</AvatarFallback></Avatar>
                                      <div>
                                          <p className="font-bold flex items-center gap-1.5">{traveler.name} <Star className="h-4 w-4 text-yellow-400 fill-yellow-400"/> </p>
                                          <p className="text-xs text-muted-foreground">{traveler.distance} | 🔥 {traveler.streak} days streak</p>
                                      </div>
                                  </div>
                                  <Button size="sm" variant="outline" className="bg-transparent border-accent text-accent hover:bg-accent hover:text-accent-foreground">Connect</Button>
                              </div>
                          ))}
                      </CardContent>
                  </Card>
              </div>
          </TabsContent>

          <TabsContent value="challenges">
              <div className="max-w-4xl mx-auto">
                  <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                      <CardHeader>
                          <CardTitle className="flex items-center gap-2"><Award /> Challenges</CardTitle>
                          <CardDescription className="text-white/60">Complete challenges to earn rewards and climb the leaderboard.</CardDescription>
                      </CardHeader>
                      <CardContent className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {challenges.map(c => (
                              <div key={c.title} className="relative rounded-lg overflow-hidden h-40 group">
                                  <Image src={c.image} alt={c.title} layout="fill" objectFit="cover" className="group-hover:scale-105 transition-transform duration-300" data-ai-hint={c.aiHint}/>
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent p-3 flex flex-col justify-end">
                                      <p className="font-bold text-sm">{c.title}</p>
                                      <p className="text-xs text-yellow-400">Reward: {c.reward}</p>
                                  </div>
                              </div>
                          ))}
                      </CardContent>
                  </Card>
              </div>
          </TabsContent>

          <TabsContent value="trending">
              <div className="max-w-2xl mx-auto">
                  <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                      <CardHeader>
                          <CardTitle className="flex items-center gap-2"><Globe /> AI Suggested Trips</CardTitle>
                          <CardDescription className="text-white/60">Personalized travel ideas, just for you.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          {tripSuggestions.map(suggestion => (
                              <div key={suggestion.title} className="flex items-center justify-between p-4 rounded-lg bg-white/10">
                                  <div>
                                      <p className="font-bold">{suggestion.title}</p>
                                      <p className="text-sm text-muted-foreground">{suggestion.description}</p>
                                  </div>
                                  <Button size="sm" variant="secondary">{suggestion.button}</Button>
                              </div>
                          ))}
                      </CardContent>
                  </Card>
              </div>
          </TabsContent>
        </Tabs>
        
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
          <DialogTrigger asChild>
            <Button size="lg" className="rounded-full h-16 w-16 bg-primary shadow-lg shadow-primary/50 hover:bg-primary/90 flex items-center justify-center">
              <Plus className="h-8 w-8" />
            </Button>
          </DialogTrigger>
        </div>
      </div>
      
      <DialogContent className="sm:max-w-[425px] bg-gray-900 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-headline">Create a New Post</DialogTitle>
          <DialogDescription className="text-white/60">
            Share your travel moments with the community.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <Button variant="outline" className="h-24 flex-col gap-2 bg-white/5 border-white/20 hover:bg-white/10 hover:text-white">
            <Camera className="h-8 w-8" />
            <span>Use Camera</span>
          </Button>
          <Button variant="outline" className="h-24 flex-col gap-2 bg-white/5 border-white/20 hover:bg-white/10 hover:text-white">
            <Upload className="h-8 w-8" />
            <span>Upload</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

    
