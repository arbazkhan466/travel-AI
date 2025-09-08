import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight, Plane } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const suggestions = [
  {
    title: "Kyoto's Autumn Spectacle",
    description: "Experience the vibrant colors of autumn in Japan's ancient capital. A perfect blend of culture and nature.",
    image: "https://picsum.photos/600/400?random=1",
    aiHint: "japan temple",
    tag: "Seasonal",
  },
  {
    title: "Adventure in Patagonia",
    description: "For the thrill-seekers. Hike through breathtaking landscapes and witness stunning glaciers.",
    image: "https://picsum.photos/600/400?random=2",
    aiHint: "patagonia mountains",
    tag: "For You",
  },
  {
    title: "The Heart of Rome",
    description: "Explore ancient ruins, world-class art, and indulge in authentic Italian cuisine. A timeless classic.",
    image: "https://picsum.photos/600/400?random=3",
    aiHint: "rome colosseum",
    tag: "Trending",
  },
]

export default function DashboardPage() {
  return (
    <>
      <div className="flex items-center">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-headline">
            Welcome back, Traveler!
          </h1>
          <p className="text-muted-foreground">
            Here&apos;s your launchpad for your next great adventure.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Link href="/plan">
                <Button>
                    <Plane className="mr-2 h-4 w-4" /> Plan a New Trip
                </Button>
            </Link>
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <section>
          <h2 className="text-xl font-semibold tracking-tight font-headline mb-4">Smart Suggestions</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((trip, index) => (
              <Card key={index} className="overflow-hidden group">
                <div className="relative h-48 w-full">
                  <Image src={trip.image} alt={trip.title} layout="fill" objectFit="cover" data-ai-hint={trip.aiHint} />
                  <Badge variant="default" className="absolute top-3 right-3 bg-accent text-accent-foreground">{trip.tag}</Badge>
                </div>
                <CardHeader>
                  <CardTitle className="font-headline">{trip.title}</CardTitle>
                  <CardDescription>{trip.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" className="w-full">
                    Explore
                    <ArrowUpRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold tracking-tight font-headline mb-4">Recent Activity</h2>
            <Card>
                <CardHeader>
                    <CardTitle>Your Last Trip: Parisian Dreams</CardTitle>
                    <CardDescription>You've completed 8/10 challenges and earned 2 new badges!</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">Ready to see your summary or plan what's next?</p>
                     <div className="flex gap-2">
                        <Link href="/trips/1">
                            <Button variant="secondary">View Trip Summary</Button>
                        </Link>
                        <Link href="/plan">
                            <Button>Plan Again</Button>
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </section>
      </div>
    </>
  )
}
