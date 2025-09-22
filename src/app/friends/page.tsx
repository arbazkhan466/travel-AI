
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase/client';
import {
  collection,
  doc,
  getDocs,
  query,
  where,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  getDoc,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Loader2, Search, UserPlus, UserCheck, UserX, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

interface FriendRequest {
  id: string;
  fromId: string;
  fromName: string;
  fromAvatar?: string;
  status: 'pending';
}

export default function FriendsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('friends');
  
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all users for discovery
  useEffect(() => {
    if (!user) return;
    setIsLoadingUsers(true);
    const q = query(collection(db, 'users'), where('__name__', '!=', user.uid));
    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
      const usersData: UserProfile[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        usersData.push({
          uid: doc.id,
          displayName: data.displayName || 'Unnamed User',
          email: data.email,
          photoURL: data.photoURL,
        });
      });

      // Filter out existing friends
      const friendIds = friends.map(f => f.uid);
      const filteredUsers = usersData.filter(u => !friendIds.includes(u.uid));

      setAllUsers(filteredUsers);
      setIsLoadingUsers(false);
    }, (error) => {
        console.error("Error fetching all users:", error);
        setIsLoadingUsers(false);
    });
    return () => unsubscribe();
  }, [user, friends]);

  // Fetch friend requests
  useEffect(() => {
    if (!user) return;
    setIsLoadingRequests(true);
    const requestsRef = collection(db, `users/${user.uid}/friendRequests`);
    const q = query(requestsRef, where('status', '==', 'pending'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsData: FriendRequest[] = [];
      snapshot.forEach(doc => {
        requestsData.push({ id: doc.id, ...doc.data() } as FriendRequest);
      });
      setFriendRequests(requestsData);
      setIsLoadingRequests(false);
    });
    return () => unsubscribe();
  }, [user]);

  // Fetch current friends
  useEffect(() => {
    if (!user) return;
    setIsLoadingFriends(true);
    const friendsRef = collection(db, `users/${user.uid}/friends`);
    const unsubscribe = onSnapshot(friendsRef, async (snapshot) => {
      const friendsData: UserProfile[] = [];
      for (const docSnap of snapshot.docs) {
        const friendId = docSnap.id;
        const userDocRef = doc(db, 'users', friendId);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          friendsData.push({
            uid: userDoc.id,
            displayName: userData.displayName || 'Unnamed User',
            email: userData.email,
            photoURL: userData.photoURL,
          });
        }
      }
      setFriends(friendsData);
      setIsLoadingFriends(false);
    });
    return () => unsubscribe();
  }, [user]);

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
      toast({ title: 'Success', description: `Friend request sent to ${targetUser.displayName}.` });
    } catch (error) {
      console.error('Error sending friend request:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not send friend request.' });
    }
  };

  const handleAcceptRequest = async (request: FriendRequest) => {
    if (!user) return;
    const batch = writeBatch(db);

    // Add to each other's friends list
    const myFriendRef = doc(db, `users/${user.uid}/friends`, request.fromId);
    batch.set(myFriendRef, { since: serverTimestamp() });

    const theirFriendRef = doc(db, `users/${request.fromId}/friends`, user.uid);
    batch.set(theirFriendRef, { since: serverTimestamp() });

    // Delete the request
    const requestRef = doc(db, `users/${user.uid}/friendRequests`, request.fromId);
    batch.delete(requestRef);

    try {
      await batch.commit();
      toast({ title: 'Friend Added!', description: `You are now friends with ${request.fromName}.` });
    } catch (error) {
      console.error('Error accepting friend request:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not accept friend request.' });
    }
  };

  const handleRejectRequest = async (request: FriendRequest) => {
      if (!user) return;
      try {
          const requestRef = doc(db, `users/${user.uid}/friendRequests`, request.fromId);
          await deleteDoc(requestRef);
          toast({ title: 'Request Rejected', description: `You have rejected the friend request from ${request.fromName}.` });
      } catch (error) {
          console.error("Error rejecting request: ", error);
          toast({ variant: 'destructive', title: 'Error', description: 'Could not reject request.' });
      }
  };

  const filteredUsers = allUsers.filter(u => 
      u.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const UserCard = ({ targetUser }: { targetUser: UserProfile }) => {
    const [requestSent, setRequestSent] = useState(false);

    return (
      <Card className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={targetUser.photoURL} />
            <AvatarFallback>{targetUser.displayName[0]}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-bold">{targetUser.displayName}</p>
            <p className="text-sm text-muted-foreground">{targetUser.email}</p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => {
            handleSendRequest(targetUser);
            setRequestSent(true);
          }}
          disabled={requestSent}
        >
          {requestSent ? <><Send className="mr-2 h-4 w-4" />Sent</> : <><UserPlus className="mr-2 h-4 w-4" />Connect</>}
        </Button>
      </Card>
    );
  };
  
  const FriendCard = ({ friend }: { friend: UserProfile }) => (
    <Card className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Avatar className="h-12 w-12">
          <AvatarImage src={friend.photoURL} />
          <AvatarFallback>{friend.displayName[0]}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-bold">{friend.displayName}</p>
          <p className="text-sm text-muted-foreground">{friend.email}</p>
        </div>
      </div>
      <Button variant="outline" size="sm">View Profile</Button>
    </Card>
  );

  const RequestCard = ({ request }: { request: FriendRequest }) => (
    <Card className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Avatar className="h-12 w-12">
          <AvatarImage src={request.fromAvatar} />
          <AvatarFallback>{request.fromName[0]}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-bold">{request.fromName}</p>
          <p className="text-sm text-muted-foreground">Wants to connect with you.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => handleRejectRequest(request)}><UserX className="h-4 w-4" /></Button>
        <Button size="sm" onClick={() => handleAcceptRequest(request)}><UserCheck className="h-4 w-4" /></Button>
      </div>
    </Card>
  );

  const LoadingSkeleton = () => (
    <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
             <div key={i} className="p-4 flex items-center justify-between rounded-lg bg-muted animate-pulse">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-muted-foreground/20"></div>
                    <div>
                        <div className="h-5 w-32 rounded-md bg-muted-foreground/20"></div>
                        <div className="h-4 w-48 rounded-md bg-muted-foreground/20 mt-2"></div>
                    </div>
                </div>
                <div className="h-8 w-24 rounded-md bg-muted-foreground/20"></div>
            </div>
        ))}
    </div>
  )


  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Friends & Connections</h1>
          <p className="text-muted-foreground">Manage your social circle and find new travel buddies.</p>
        </div>
      </div>
      <Tabs defaultValue="friends" className="w-full mt-6" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="friends">My Friends ({friends.length})</TabsTrigger>
          <TabsTrigger value="requests">
            Requests
            {friendRequests.length > 0 && <span className="ml-2 bg-primary text-primary-foreground h-5 w-5 text-xs rounded-full flex items-center justify-center">{friendRequests.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="find">Find People</TabsTrigger>
        </TabsList>
        <TabsContent value="friends" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Your Friends</CardTitle>
              <CardDescription>Your network of fellow travelers.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingFriends ? <LoadingSkeleton /> : friends.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">You haven't added any friends yet.</p>
              ) : (
                friends.map(friend => <FriendCard key={friend.uid} friend={friend} />)
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="requests" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Friend Requests</CardTitle>
              <CardDescription>People who want to connect with you.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingRequests ? <LoadingSkeleton /> : friendRequests.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">You have no pending friend requests.</p>
              ) : (
                friendRequests.map(req => <RequestCard key={req.id} request={req} />)
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="find" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Find New Connections</CardTitle>
              <CardDescription>Search for other travelers in the RoamAI community.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search by name or email..." 
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="space-y-4">
                {isLoadingUsers ? <LoadingSkeleton /> : filteredUsers.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">No users found matching your search.</p>
                ) : (
                    filteredUsers.map(u => <UserCard key={u.uid} targetUser={u} />)
                )}
                </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
