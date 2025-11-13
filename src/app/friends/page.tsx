
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase/client';
import {
  collection,
  doc,
  query,
  where,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  getDoc,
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
import { Loader2, UserCheck, UserX, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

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
  const { user, isLoading: isAuthLoading } = useAuth();
  const { toast } = useToast();
  
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);
  
  // Fetch friend requests
  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      setIsLoadingRequests(false);
      setFriendRequests([]);
      return;
    }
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
    }, (error) => {
      const permissionError = new FirestorePermissionError({ path: requestsRef.path, operation: 'list' });
      errorEmitter.emit('permission-error', permissionError);
      setIsLoadingRequests(false);
    });
    return () => unsubscribe();
  }, [user, isAuthLoading]);

  // Fetch current friends
  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      setIsLoadingFriends(false);
      setFriends([]);
      return;
    }
    setIsLoadingFriends(true);
    const friendsRef = collection(db, `users/${user.uid}/friends`);
    const unsubscribe = onSnapshot(friendsRef, async (snapshot) => {
      const friendPromises = snapshot.docs.map(docSnap => {
        const friendId = docSnap.id;
        const userDocRef = doc(db, 'users', friendId);
        return getDoc(userDocRef);
      });

      try {
        const friendDocs = await Promise.all(friendPromises);
        const friendsData: UserProfile[] = friendDocs
          .filter(doc => doc.exists())
          .map(doc => {
            const userData = doc.data();
            return {
              uid: doc.id,
              displayName: userData.displayName || 'Unnamed User',
              email: userData.email,
              photoURL: userData.photoURL,
            };
          });
        setFriends(friendsData);
      } catch (error) {
        console.error("Error fetching friend profiles: ", error);
      } finally {
        setIsLoadingFriends(false);
      }
    }, (error) => {
      const permissionError = new FirestorePermissionError({ path: friendsRef.path, operation: 'list' });
      errorEmitter.emit('permission-error', permissionError);
      setIsLoadingFriends(false);
    });
    return () => unsubscribe();
  }, [user, isAuthLoading]);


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
  
  const FriendCard = ({ friend }: { friend: UserProfile }) => (
    <Card className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Avatar className="h-12 w-12">
          <Link href={`/profile/${friend.uid}`}><AvatarImage src={friend.photoURL} /></Link>
          <AvatarFallback>{friend.displayName[0]}</AvatarFallback>
        </Avatar>
        <div>
          <Link href={`/profile/${friend.uid}`} className="font-bold hover:underline">{friend.displayName}</Link>
          <p className="text-sm text-muted-foreground">Last seen: Paris, France</p>
        </div>
      </div>
      <Button variant="outline" size="sm"><MapPin className="mr-2 h-4 w-4"/> View on Map</Button>
    </Card>
  );

  const RequestCard = ({ request }: { request: FriendRequest }) => (
    <Card className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Avatar className="h-12 w-12">
           <Link href={`/profile/${request.fromId}`}><AvatarImage src={request.fromAvatar} /></Link>
          <AvatarFallback>{request.fromName[0]}</AvatarFallback>
        </Avatar>
        <div>
          <Link href={`/profile/${request.fromId}`} className="font-bold hover:underline">{request.fromName}</Link>
          <p className="text-sm text-muted-foreground">Wants to connect with you.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button size="icon" variant="outline" onClick={() => handleRejectRequest(request)}><UserX className="h-4 w-4" /></Button>
        <Button size="icon" onClick={() => handleAcceptRequest(request)}><UserCheck className="h-4 w-4" /></Button>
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
          <h1 className="text-3xl font-bold tracking-tight font-headline">Friends on your Trip</h1>
          <p className="text-muted-foreground">See the real-time location of friends who have joined your trip.</p>
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-6 mt-6">
        <div className="md:col-span-2">
            <Card className="h-[600px]">
                <CardContent className="p-0 h-full w-full bg-muted rounded-lg flex items-center justify-center">
                    <p className="text-muted-foreground">Map will be displayed here.</p>
                </CardContent>
            </Card>
        </div>
        <div className="md:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Friend Requests</CardTitle>
              <CardDescription>People who want to connect.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingRequests ? <LoadingSkeleton /> : friendRequests.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No pending requests.</p>
              ) : (
                friendRequests.map(req => <RequestCard key={req.id} request={req} />)
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Friends List ({!isLoadingFriends && friends.length})</CardTitle>
              <CardDescription>Your fellow travelers.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingFriends ? <LoadingSkeleton /> : friends.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">You haven't added any friends yet. Go to the Explore page to find people!</p>
              ) : (
                friends.map(friend => <FriendCard key={friend.uid} friend={friend} />)
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
