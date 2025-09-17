
'use client';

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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/use-auth.tsx"
import { Award, Camera, Shield, Star } from "lucide-react"

const rewards = [
    { icon: Star, name: 'First Trip', color: 'text-yellow-500' },
    { icon: Award, name: 'Parisian Explorer', color: 'text-blue-500' },
    { icon: Shield, name: 'Safety First', color: 'text-green-500' },
    { icon: Camera, name: 'Shutterbug', color: 'text-purple-500' },
    { icon: Award, name: 'Asian Voyager', color: 'text-red-500' },
    { icon: Star, name: 'Frequent Flyer', color: 'text-yellow-500' },
]

export default function ProfilePage() {
    const { user } = useAuth();

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-2 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Your Profile</h1>
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your photo and personal details here.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                    <AvatarImage src={user?.photoURL || "https://picsum.photos/id/237/80/80"} data-ai-hint="user avatar" />
                    <AvatarFallback>{user?.displayName?.[0] || user?.email?.[0]}</AvatarFallback>
                </Avatar>
                <Button variant="outline">Change Photo</Button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" defaultValue={user?.displayName || ''} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" defaultValue={user?.email || ''} readOnly/>
                </div>
            </div>
             <Button>Update Profile</Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Travel Preferences</CardTitle>
            <CardDescription>Help our AI tailor the perfect trips for you.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="travel-style">Travel Style</Label>
              <Input id="travel-style" placeholder="e.g., Backpacking, Luxury, Family, Adventure" />
            </div>
             <div className="space-y-2">
              <Label htmlFor="interests">Interests</Label>
              <Textarea id="interests" placeholder="e.g., Hiking, museums, food tours, photography, beaches" />
            </div>
            <Button>Save Preferences</Button>
          </CardContent>
        </Card>
      </div>

      <div className="md:col-span-1 space-y-6">
        <h2 className="text-2xl font-bold tracking-tight font-headline">Rewards & Badges</h2>
        <Card>
          <CardHeader>
            <CardTitle>Your Collection</CardTitle>
            <CardDescription>Trophies from your adventures across the globe.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            {rewards.map((reward, index) => {
                const Icon = reward.icon;
                return (
                    <div key={index} className="flex flex-col items-center text-center gap-2 p-2 rounded-lg bg-muted/50">
                        <Icon className={`h-10 w-10 ${reward.color}`} />
                        <p className="text-xs font-medium">{reward.name}</p>
                    </div>
                )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
