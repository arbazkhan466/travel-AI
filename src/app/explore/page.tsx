
'use client'

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, MessageSquare, Send, Bookmark, Star, MapPin, Users, Flame, Award, Globe, Search, Plus, Camera, Upload, X, Loader2, UserPlus, Check } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { generatePostCaption } from '@/ai/flows/generate-post-caption';
import { db } from '@/lib/firebase/client';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, setDoc } from "firebase/firestore";
import { useAuth } from '@/hooks/use-auth';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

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

type UserProfile = {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  followers?: number;
  following?: number;
  streak?: number;
};

type Post = {
  id: string;
  user: string;
  avatar: string;
  image: string;
  imageHint: string;
  caption: string;
  likes: number;
  comments: number;
  location: string;
  createdAt: any;
}


export default function ExplorePage() {
    const { user, isLoading: isAuthLoading } = useAuth();
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
    const [isLoadingUsers, setIsLoadingUsers] = useState(true);
    const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
    
    // Create Post State
    const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
    const [postStep, setPostStep] = useState<'select' | 'capture' | 'edit'>('select');
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [caption, setCaption] = useState('');
    const [isGeneratingCaption, setIsGeneratingCaption] = useState(false);
    const [isPosting, setIsPosting] = useState(false);
    const [feedItems, setFeedItems] = useState<Post[]>([]);
    const [isLoadingFeed, setIsLoadingFeed] = useState(true);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        setIsLoadingFeed(true);
        const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"));
        
        const unsubscribe = onSnapshot(postsQuery, (querySnapshot) => {
            const posts: Post[] = [];
            querySnapshot.forEach((doc) => {
                posts.push({ id: doc.id, ...doc.data() } as Post);
            });
            setFeedItems(posts);
            setIsLoadingFeed(false);
        }, (error) => {
            const permissionError = new FirestorePermissionError({
              path: 'posts',
              operation: 'list',
            });
            errorEmitter.emit('permission-error', permissionError);
            setIsLoadingFeed(false);
        });

        return () => unsubscribe();
    }, []);
    
    useEffect(() => {
        if (isAuthLoading) {
            return;
        }
        setIsLoadingUsers(true);

        if (user) {
            // Fetch current user's profile
            const userDocRef = doc(db, 'users', user.uid);
            const unsubUser = onSnapshot(userDocRef, (doc) => {
                if (doc.exists()) {
                    const data = doc.data();
                    setCurrentUserProfile({
                        uid: doc.id,
                        displayName: data.displayName || 'Unnamed User',
                        email: data.email,
                        photoURL: data.photoURL,
                        followers: data.followers || Math.floor(Math.random() * 1000), // mock
                        following: data.following || Math.floor(Math.random() * 500), // mock
                        streak: data.streak || Math.floor(Math.random() * 50), // mock
                    })
                }
            }, (error) => {
                 const permissionError = new FirestorePermissionError({ path: userDocRef.path, operation: 'get' });
                 errorEmitter.emit('permission-error', permissionError);
            });

            // Fetch all other users
            const q = query(collection(db, 'users'));
            const unsubscribeAll = onSnapshot(q, (querySnapshot) => {
                const usersData: UserProfile[] = [];
                querySnapshot.forEach((doc) => {
                    if (doc.id === user.uid) return;
                    const data = doc.data();
                    usersData.push({
                        uid: doc.id,
                        displayName: data.displayName || 'Unnamed User',
                        email: data.email,
                        photoURL: data.photoURL,
                        followers: data.followers || Math.floor(Math.random() * 1000), // mock
                        following: data.following || Math.floor(Math.random() * 500), // mock
                        streak: data.streak || Math.floor(Math.random() * 50), // mock
                    });
                });
                setAllUsers(usersData);
                setIsLoadingUsers(false);
            }, (error) => {
                const permissionError = new FirestorePermissionError({ path: 'users', operation: 'list' });
                errorEmitter.emit('permission-error', permissionError);
                setIsLoadingUsers(false);
            });
            return () => {
                unsubscribeAll();
                unsubUser();
            }
        } else {
            setIsLoadingUsers(false);
        }
    }, [user, isAuthLoading]);


    useEffect(() => {
        if (postStep === 'capture' && isCreatePostOpen) {
            const getCameraPermission = async () => {
              try {
                const stream = await navigator.mediaDevices.getUserMedia({video: true});
                setHasCameraPermission(true);
                if (videoRef.current) {
                  videoRef.current.srcObject = stream;
                }
              } catch (error) {
                console.error('Error accessing camera:', error);
                setHasCameraPermission(false);
                toast({
                  variant: 'destructive',
                  title: 'Camera Access Denied',
                  description: 'Please enable camera permissions in your browser settings to use this app.',
                });
              }
            };
            getCameraPermission();
        } else {
            // Stop camera stream when not in capture step
            if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
                videoRef.current.srcObject = null;
            }
        }
    }, [postStep, isCreatePostOpen, toast]);

    const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
        const term = event.target.value;
        setSearchTerm(term);
        if (term.trim() === '') {
            setFilteredUsers([]);
            return;
        }
        setIsLoadingUsers(true);
        const results = allUsers.filter(u => 
            u.displayName.toLowerCase().includes(term.toLowerCase()) ||
            (u.email && u.email.toLowerCase().includes(term.toLowerCase()))
        );
        setFilteredUsers(results);
        setIsLoadingUsers(false);
    };

    const handleSendRequest = async (targetUser: UserProfile) => {
        if (!user) return;
        try {
          const requestRef = doc(db, `users/${targetUser.uid}/friendRequests`, user.uid);
          await setDoc(requestRef, {
            fromId: user.uid,
            fromName: user.displayName,
            fromAvatar: user.photoURL || '',
            status: 'pending',
            createdAt: serverTimestamp(),
          });
          toast({ title: 'Success', description: `Follow request sent to ${targetUser.displayName}.` });
        } catch (error) {
          console.error('Error sending follow request:', error);
          toast({ variant: 'destructive', title: 'Error', description: 'Could not send follow request.' });
        }
    };

    const handleCaptureImage = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            if (context) {
                context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
                const dataUri = canvas.toDataURL('image/jpeg');
                setCapturedImage(dataUri);
                setPostStep('edit');
            }
        }
    };
    
    const handleGenerateCaption = async () => {
        if (!capturedImage) return;
        setIsGeneratingCaption(true);
        try {
            const result = await generatePostCaption({ photoDataUri: capturedImage });
            if (result.caption) {
                setCaption(result.caption);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: 'Could not generate a caption.' });
            }
        } catch (error) {
            console.error("Error generating caption:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not generate a caption.' });
        } finally {
            setIsGeneratingCaption(false);
        }
    };

    const handleCreatePost = async () => {
        if (!capturedImage || !caption || !user) return;
        setIsPosting(true);
        try {
            const newPost: Omit<Post, 'id' | 'createdAt'> = {
                user: user.displayName || "Anonymous Traveler",
                avatar: user.photoURL || `https://picsum.photos/seed/${user.uid}/40/40`,
                image: capturedImage,
                imageHint: 'travel post', // Could be improved with image analysis
                caption: caption,
                likes: 0,
                comments: 0,
                location: 'Unknown Location', // Could be added from user input or geolocation
            };
            const newPostRef = await addDoc(collection(db, 'posts'), {
                ...newPost,
                createdAt: serverTimestamp()
            }).catch(serverError => {
                const permissionError = new FirestorePermissionError({
                  path: 'posts',
                  operation: 'create',
                  requestResourceData: newPost,
                });
                errorEmitter.emit('permission-error', permissionError);
                throw serverError; // re-throw to stop further execution
            });

            toast({ title: 'Success!', description: 'Your post has been shared.' });
            resetPostCreation();
        } catch (error) {
            // This will catch the re-thrown error from the permission error handler
            // or any other errors during the process. We don't need to double-toast.
            console.error("Error creating post:", error);
        } finally {
            setIsPosting(false);
        }
    }

    const resetPostCreation = () => {
        setIsCreatePostOpen(false);
        setPostStep('select');
        setCapturedImage(null);
        setCaption('');
        setHasCameraPermission(null);
    }
    
    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUri = e.target?.result as string;
                setCapturedImage(dataUri);
                setPostStep('edit');
            };
            reader.readAsDataURL(file);
        }
    };
    
    const UserCard = ({ targetUser }: { targetUser: UserProfile }) => {
        const [requestSent, setRequestSent] = useState(false);
        const [isFriend, setIsFriend] = useState(false);

        useEffect(() => {
            if(!user) return;
            const friendDocRef = doc(db, `users/${user.uid}/friends`, targetUser.uid);
            const unsub = onSnapshot(friendDocRef, (doc) => {
                setIsFriend(doc.exists());
            }, (error) => {
                const permissionError = new FirestorePermissionError({ path: friendDocRef.path, operation: 'get' });
                errorEmitter.emit('permission-error', permissionError);
            });
            return () => unsub();
        }, [targetUser.uid, user]);


        return (
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/10">
            <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                    <Link href={`/profile/${targetUser.uid}`}><AvatarImage src={targetUser.photoURL}/></Link>
                    <AvatarFallback>{targetUser.displayName[0]}</AvatarFallback>
                </Avatar>
                <div>
                     <Link href={`/profile/${targetUser.uid}`} className="font-bold flex items-center gap-1.5 hover:underline">{targetUser.displayName}</Link>
                    <div className="flex items-center gap-3 text-xs text-white/60">
                        <span><Flame className="inline h-3 w-3 text-orange-400" /> {targetUser.streak}</span>
                        <span>{targetUser.followers} followers</span>
                        <span>{targetUser.following} following</span>
                    </div>
                </div>
            </div>
             <Button
                size="sm"
                onClick={() => {
                    handleSendRequest(targetUser);
                    setRequestSent(true);
                }}
                disabled={requestSent || isFriend}
                variant={isFriend ? "secondary" : "outline"}
                className="bg-transparent border-accent text-accent hover:bg-accent hover:text-accent-foreground disabled:bg-accent/50 disabled:border-transparent disabled:text-white"
            >
                {isFriend ? <><Check className="mr-2 h-4 w-4" />Following</> : (requestSent ? <><Check className="mr-2 h-4 w-4" />Sent</> : <><UserPlus className="mr-2 h-4 w-4" />Follow</>)}
            </Button>
        </div>
        );
    };


  return (
    <>
      <div className="text-white min-h-full explore-bg relative">
        <Tabs defaultValue="global" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 bg-transparent border-b border-white/10 rounded-none mb-4">
            <TabsTrigger value="global" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Global Feed</TabsTrigger>
            <TabsTrigger value="nearby" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Nearby</TabsTrigger>
            <TabsTrigger value="challenges" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Challenges</TabsTrigger>
            <TabsTrigger value="trending" className="text-white/70 data-[state=active]:text-white data-[state=active]:bg-white/10">Trending</TabsTrigger>
          </TabsList>

          <TabsContent value="global">
             <div className="max-w-7xl mx-auto px-4">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                    {/* Left Column: Streaks & Profile */}
                    <aside className="hidden lg:block lg:col-span-1 space-y-6 sticky top-20">
                        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Flame className="text-orange-500" /> Travel Streaks</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {(isAuthLoading || !currentUserProfile) ? <div className="flex justify-center"><Loader2 className="animate-spin"/></div> :
                                <div className="flex items-center justify-between p-3 rounded-lg bg-white/10">
                                    <div className="flex items-center gap-3">
                                         <Avatar className="h-10 w-10">
                                             <AvatarImage src={currentUserProfile?.photoURL} />
                                             <AvatarFallback>{currentUserProfile?.displayName?.[0]}</AvatarFallback>
                                         </Avatar>
                                         <div>
                                            <p className="font-bold">Your Stats</p>
                                            <div className="text-xs text-white/60 flex gap-3">
                                                <span>🔥 {currentUserProfile.streak}</span>
                                                <span>{currentUserProfile.followers} followers</span>
                                                <span>{currentUserProfile.following} following</span>
                                            </div>
                                         </div>
                                    </div>
                                    <Link href="/profile">
                                        <Button variant="ghost" size="sm">View</Button>
                                    </Link>
                                </div>
                                }
                                <div>
                                    <h4 className="font-semibold mb-2 text-sm">Friends Leaderboard</h4>
                                    <div className="space-y-2">
                                    {allTravelers.slice(0,3).map(t => (
                                        <div key={t.name} className="flex items-center justify-between text-sm">
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-8 w-8"><AvatarImage src={t.avatar}/><AvatarFallback>{t.name[0]}</AvatarFallback></Avatar>
                                                <span className="w-24 truncate">{t.name}</span>
                                            </div>
                                            <span className="font-bold text-orange-400">🔥 {t.streak}</span>
                                        </div>
                                    ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </aside>
                    
                    {/* Center Column: Search, Stories & Main Feed */}
                    <main className="lg:col-span-2 space-y-6">
                         <div className="mb-6">
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/50" />
                                <Input
                                    type="text"
                                    placeholder="Search places, trips, or people..."
                                    value={searchTerm}
                                    onChange={handleSearch}
                                    className="w-full bg-white/10 border-white/20 rounded-full pl-12 h-12 text-lg focus:ring-accent"
                                />
                                {searchTerm && <Button variant="ghost" size="icon" className="absolute right-4 top-1/2 -translate-y-1/2" onClick={() => {setSearchTerm(''); setFilteredUsers([])}}><X className="h-5 w-5"/></Button>}
                            </div>
                        </div>

                        {searchTerm && (
                            <Card className="mb-6 bg-white/5 border-white/10 backdrop-blur-sm">
                                <CardHeader><CardTitle>Search Results ({!isLoadingUsers && filteredUsers.length})</CardTitle></CardHeader>
                                <CardContent className="grid md:grid-cols-1 gap-4">
                                    {isLoadingUsers ? <div className="flex justify-center"><Loader2 className="animate-spin" /></div> : filteredUsers.length > 0 ? (
                                        filteredUsers.map(u => <UserCard key={u.uid} targetUser={u} />)
                                    ) : (
                                        <p className="text-white/60 col-span-1 text-center">No users found matching '{searchTerm}'.</p>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Travel Stories */}
                        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardContent className="p-4">
                                <div className="flex space-x-4 overflow-x-auto pb-2 -mx-4 px-4">
                                {stories.filter(story => story.avatar).map((story, i) => (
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
                        {isLoadingFeed ? (
                            <div className="flex justify-center items-center py-20">
                                <Loader2 className="h-10 w-10 animate-spin" />
                            </div>
                        ) : feedItems.length === 0 ? (
                            <Card className="bg-white/5 border-white/10 backdrop-blur-sm text-center py-12">
                                <CardHeader><CardTitle>Welcome to the Feed!</CardTitle></CardHeader>
                                <CardContent>
                                    <p className="text-white/70">No posts yet. Be the first to share your adventure!</p>
                                    <Button onClick={() => setIsCreatePostOpen(true)} className="mt-4">Create First Post</Button>
                                </CardContent>
                            </Card>
                        ) : (
                        <div className="space-y-6">
                            {feedItems.filter(item => item.image).map((item) => (
                            <Card key={item.id} className="bg-white/5 border-white/10 backdrop-blur-sm overflow-hidden">
                                <CardContent className="p-0">
                                <div className="flex items-center p-4">
                                    <Avatar>
                                        <AvatarImage src={item.avatar} data-ai-hint="person portrait" />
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
                        )}
                    </main>

                    {/* Right Column: Challenges */}
                    <aside className="hidden lg:block lg:col-span-1 space-y-6 sticky top-20">
                        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Award /> Spot Challenges</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {challenges.filter(c => c.image).slice(0,2).map(c => (
                                    <div key={c.title} className="relative rounded-lg overflow-hidden h-24 group cursor-pointer">
                                        <Image src={c.image} alt={c.title} layout="fill" objectFit="cover" className="opacity-40 group-hover:opacity-60 transition-opacity" data-ai-hint={c.aiHint}/>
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
              <div className="max-w-2xl mx-auto px-4">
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
                                  <Button size="sm" variant="outline" className="bg-transparent border-accent text-accent hover:bg-accent hover:text-accent-foreground">Follow</Button>
                              </div>
                          ))}
                      </CardContent>
                  </Card>
              </div>
          </TabsContent>

          <TabsContent value="challenges">
              <div className="max-w-4xl mx-auto px-4">
                  <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                      <CardHeader>
                          <CardTitle className="flex items-center gap-2"><Award /> Challenges</CardTitle>
                          <CardDescription className="text-white/60">Complete challenges to earn rewards and climb the leaderboard.</CardDescription>
                      </CardHeader>
                      <CardContent className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {challenges.filter(c => c.image).map(c => (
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
              <div className="max-w-2xl mx-auto px-4">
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
        
        <div className="fixed bottom-6 right-6 z-50">
           <Dialog open={isCreatePostOpen} onOpenChange={(isOpen) => { if(!isOpen) resetPostCreation()}}>
              <DialogTrigger asChild>
                  <Button size="lg" className="rounded-full h-16 w-16 bg-primary shadow-lg shadow-primary/50 hover:bg-primary/90 flex items-center justify-center">
                    <Plus className="h-8 w-8" />
                  </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md bg-gray-900 border-white/10 text-white">
                <DialogHeader>
                  <DialogTitle className="text-xl font-headline">Create a New Post</DialogTitle>
                   {postStep === 'select' && <DialogDescription className="text-white/60">Share your travel moments with the community.</DialogDescription>}
                   {postStep === 'capture' && <DialogDescription className="text-white/60">Center your subject in the frame and capture.</DialogDescription>}
                   {postStep === 'edit' && <DialogDescription className="text-white/60">Add a caption and share your post.</DialogDescription>}
                </DialogHeader>

                {postStep === 'select' && (
                    <div className="grid grid-cols-2 gap-4 py-4">
                        <Button variant="outline" className="h-24 flex-col gap-2 bg-white/5 border-white/20 hover:bg-white/10 hover:text-white" onClick={() => setPostStep('capture')}>
                            <Camera className="h-8 w-8" />
                            <span>Use Camera</span>
                        </Button>
                        <Button asChild variant="outline" className="h-24 flex-col gap-2 bg-white/5 border-white/20 hover:bg-white/10 hover:text-white">
                            <label htmlFor="upload-input">
                                <Upload className="h-8 w-8" />
                                <span>Upload</span>
                                <input id="upload-input" type="file" accept="image/*" className="sr-only" onChange={handleFileSelect} />
                            </label>
                        </Button>
                    </div>
                )}

                {postStep === 'capture' && (
                    <div className="py-4 space-y-4">
                        <div className="relative w-full aspect-video bg-black rounded-md overflow-hidden flex items-center justify-center">
                            <video ref={videoRef} className="w-full aspect-video rounded-md" autoPlay muted />
                            <canvas ref={canvasRef} className="hidden" />
                            {hasCameraPermission === false && (
                                <Alert variant="destructive">
                                    <AlertTitle>Camera Access Required</AlertTitle>
                                    <AlertDescription>Please allow camera access to use this feature.</AlertDescription>
                                </Alert>
                            )}
                        </div>
                         <Button onClick={handleCaptureImage} disabled={!hasCameraPermission} className="w-full">
                            <Camera className="mr-2 h-4 w-4" /> Capture Photo
                        </Button>
                         <Button variant="ghost" onClick={() => setPostStep('select')} className="w-full">Back</Button>
                    </div>
                )}

                {postStep === 'edit' && capturedImage && (
                     <div className="py-4 space-y-4">
                        <Image src={capturedImage} width={400} height={500} alt="Captured post" className="rounded-md w-full aspect-[4/5] object-cover" />
                        <div className="relative">
                            <Textarea 
                                placeholder="Write a caption..." 
                                value={caption} 
                                onChange={(e) => setCaption(e.target.value)}
                                className="bg-white/10 border-white/20"
                                rows={3}
                            />
                             <Button 
                                size="sm"
                                onClick={handleGenerateCaption}
                                disabled={isGeneratingCaption}
                                className="absolute bottom-2 right-2 bg-purple-600 hover:bg-purple-700 text-white"
                            >
                                {isGeneratingCaption ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Star className="mr-2 h-4 w-4" />}
                                AI Caption
                            </Button>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setPostStep('select')} className="w-full">Back</Button>
                            <Button onClick={handleCreatePost} disabled={isPosting || !caption} className="w-full bg-primary hover:bg-primary/90">
                                {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4" />}
                                Share Post
                            </Button>
                        </div>
                     </div>
                )}
              </DialogContent>
           </Dialog>
        </div>
      </div>
    </>
  );
}
