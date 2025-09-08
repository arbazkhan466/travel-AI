import Image from "next/image"
import {
  Bot,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Coins,
  Download,
  Leaf,
  MapPin,
  Share2,
  User,
  Users,
  WifiOff,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"

const trip = {
  id: 1,
  title: "Parisian Dreams",
  destination: "Paris, France",
  dates: "Oct 15 - Oct 22, 2024",
  image: "https://picsum.photos/1600/400",
  aiHint: "paris skyline",
};

const itinerary = `
**Day 1: Arrival and Montmartre**
- Arrive at Charles de Gaulle Airport (CDG).
- Check into your hotel in Le Marais.
- Afternoon: Explore the charming streets of Montmartre.
- Evening: Visit the Sacré-Cœur Basilica for sunset views and have dinner at a local bistro.

**Day 2: Art and History**
- Morning: Visit the Louvre Museum (pre-book tickets!). See the Mona Lisa and Venus de Milo.
- Afternoon: Stroll through the Tuileries Garden to Place de la Concorde.
- Evening: Enjoy a relaxing dinner cruise on the Seine River.

... (rest of the itinerary)
`

export default function TripDetailPage({ params }: { params: { id: string } }) {
  return (
    <>
      <div className="relative h-64 w-full rounded-lg overflow-hidden mb-6">
        <Image
          src={trip.image}
          alt={trip.title}
          layout="fill"
          objectFit="cover"
          className="dark:brightness-75"
          data-ai-hint={trip.aiHint}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-6 left-6 text-white">
          <h1 className="text-4xl font-bold font-headline">{trip.title}</h1>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4"/> {trip.destination}</div>
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4"/> {trip.dates}</div>
          </div>
        </div>
        <div className="absolute top-4 right-4 flex gap-2">
            <Button variant="secondary" size="icon"><Share2 className="h-4 w-4" /></Button>
            <Link href="/trips"><Button variant="secondary" size="icon"><ChevronLeft className="h-4 w-4" /> Back</Button></Link>
        </div>
      </div>
      
      <Tabs defaultValue="itinerary" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="itinerary">Itinerary</TabsTrigger>
          <TabsTrigger value="summary">Trip Summary</TabsTrigger>
          <TabsTrigger value="group">Group Mode</TabsTrigger>
        </TabsList>
        
        <TabsContent value="itinerary" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Your AI-Generated Itinerary</CardTitle>
              <CardDescription>A day-by-day guide to your adventure.</CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap font-body text-sm">{itinerary}</pre>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="summary" className="mt-4 grid gap-6 md:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Auto-Marked Map</CardTitle>
                    <CardDescription>All the places you've been and are going to.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Image src="https://picsum.photos/800/600" data-ai-hint="city map" width={800} height={600} className="rounded-md" alt="Map of Paris"/>
                </CardContent>
            </Card>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Expense Tracker</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">$1,250 / $2,000</p>
                        <Progress value={62.5} className="mt-2" />
                        <div className="flex justify-between text-sm text-muted-foreground mt-1">
                            <span>Spent</span>
                            <span>Budget</span>
                        </div>
                        <Button className="mt-4 w-full"><Bot className="h-4 w-4 mr-2" /> AI Bill Splitter</Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Challenge Stats</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-4">
                            <CheckCircle2 className="h-8 w-8 text-green-500" />
                            <div>
                                <p className="font-bold">8 / 10 Challenges Completed</p>
                                <p className="text-sm text-muted-foreground">You've earned the 'Parisian Explorer' badge!</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Downloads & More</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="offline-mode" className="flex items-center gap-2"><WifiOff className="h-4 w-4"/> Save for Offline</Label>
                            <Switch id="offline-mode"/>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                            <p className="flex items-center gap-2 text-sm"><Leaf className="h-4 w-4 text-green-600"/> Your Eco-Score</p>
                            <Badge variant="outline" className="text-green-600 border-green-600">8.5/10</Badge>
                        </div>
                        <Button className="w-full"><Download className="h-4 w-4 mr-2"/> Download Trip Diary</Button>
                    </CardContent>
                </Card>
            </div>
        </TabsContent>
        
        <TabsContent value="group" className="mt-4">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Group Travel: The Parisian Crew</CardTitle>
                    <CardDescription>Manage your group trip details here.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="mb-6">
                        <h3 className="font-semibold mb-2">Group Members (4)</h3>
                        <div className="flex items-center space-x-4">
                            <Avatar>
                                <AvatarImage src="https://picsum.photos/id/237/40/40" data-ai-hint="user avatar"/>
                                <AvatarFallback>U</AvatarFallback>
                            </Avatar>
                            <Avatar>
                                <AvatarImage src="https://picsum.photos/id/238/40/40" data-ai-hint="user avatar"/>
                                <AvatarFallback>A</AvatarFallback>
                            </Avatar>
                            <Avatar>
                                <AvatarImage src="https://picsum.photos/id/239/40/40" data-ai-hint="user avatar"/>
                                <AvatarFallback>L</AvatarFallback>
                            </Avatar>
                            <Avatar>
                                <AvatarImage src="https://picsum.photos/id/240/40/40" data-ai-hint="user avatar"/>
                                <AvatarFallback>M</AvatarFallback>
                            </Avatar>
                        </div>
                    </div>
                     <Separator className="my-6"/>
                     <div className="space-y-4">
                        <Button className="w-full md:w-auto"><MapPin className="h-4 w-4 mr-2"/> Start Live Group Tracking</Button>
                        <div className="flex items-center justify-between rounded-lg border p-4">
                            <div>
                                <h4 className="font-semibold">'View Only' Mode</h4>
                                <p className="text-sm text-muted-foreground">For parents/guardians to track progress.</p>
                            </div>
                            <Switch />
                        </div>
                         <div>
                            <h3 className="font-semibold mb-2">Group Challenges</h3>
                            <ul className="list-disc list-inside space-y-1 text-sm">
                                <li><span className="font-medium">[In Progress]</span> Eiffel Tower Photo Hunt</li>
                                <li><span className="font-medium">[Completed]</span> Best Croissant Taste Test</li>
                                <li><span className="font-medium">[Not Started]</span> Louvre Scavenger Hunt</li>
                            </ul>
                        </div>
                     </div>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
