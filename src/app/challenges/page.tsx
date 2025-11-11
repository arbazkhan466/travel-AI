import Image from "next/image"
import { BarChart, Compass, Lock, Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

const challenges = [
  {
    title: "Culinary Explorer: Italy",
    description: "Taste your way through Italy by trying 10 classic regional dishes.",
    progress: 70,
    reward: "Gourmet Badge",
    type: "Group Quest",
    image: "https://picsum.photos/600/400?random=11",
    aiHint: "italian food",
  },
  {
    title: "Sunrise at Angkor Wat",
    description: "Capture the perfect sunrise photo at the iconic Angkor Wat temple in Cambodia.",
    progress: 100,
    reward: "+250 Points",
    type: "Spot Challenge",
    image: "https://picsum.photos/600/400?random=12",
    aiHint: "angkor wat",
  },
  {
    title: "Hiker's Paradise: Swiss Alps",
    description: "Complete three different hiking trails in the Jungfrau region.",
    progress: 33,
    reward: "Alpinist Badge",
    type: "Group Quest",
    image: "https://picsum.photos/600/400?random=13",
    aiHint: "swiss alps",
  },
  {
    title: "Locked Challenge",
    description: "Reach Level 5 to unlock this legendary quest.",
    progress: 0,
    reward: "???",
    type: "Legendary",
    image: "https://picsum.photos/600/400?grayscale&random=14",
    aiHint: "mysterious door",
    locked: true,
  },
]

export default function ChallengesPage() {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Challenges & Rewards</h1>
          <p className="text-muted-foreground">
            Gamify your travels and earn exclusive rewards.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="font-headline">Your Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Traveler Level</p>
              <p className="text-4xl font-bold">4</p>
              <Progress value={60} className="mt-2" />
              <p className="text-xs text-muted-foreground mt-1">400 XP to Level 5</p>
            </div>
            <div className="flex justify-around text-center">
              <div>
                <p className="font-bold text-lg">12</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
              <div>
                <p className="font-bold text-lg">5</p>
                <p className="text-sm text-muted-foreground">Badges</p>
              </div>
              <div>
                <p className="font-bold text-lg">4,200</p>
                <p className="text-sm text-muted-foreground">Points</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {challenges.filter(c => c.image).map((challenge, index) => (
          <Card key={index} className={`flex flex-col ${challenge.locked ? "opacity-60" : ""}`}>
            <div className="relative h-48 w-full">
              <Image
                src={challenge.image}
                alt={challenge.title}
                layout="fill"
                objectFit="cover"
                className="rounded-t-lg"
                data-ai-hint={challenge.aiHint}
              />
              <Badge variant="secondary" className="absolute top-3 right-3">{challenge.type}</Badge>
              {challenge.locked && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <Lock className="h-12 w-12 text-white" />
                </div>
              )}
            </div>
            <CardHeader>
              <CardTitle className="font-headline">{challenge.title}</CardTitle>
              <CardDescription>{challenge.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <Progress value={challenge.progress} />
              <p className="text-xs text-muted-foreground mt-1">{challenge.progress}% complete</p>
            </CardContent>
            <CardFooter>
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Star className="h-4 w-4" />
                <span>Reward: {challenge.reward}</span>
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>
    </>
  )
}
