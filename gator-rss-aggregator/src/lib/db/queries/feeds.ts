import { db } from "../index.js";
import { feeds, users, feedFollows } from "../schema.js";
import { eq, and, sql } from "drizzle-orm";

export type Feed = typeof feeds.$inferSelect;
export type FeedFollow = typeof feedFollows.$inferSelect;

export async function createFeed(name: string, url: string, userId: string): Promise<Feed> {
  try {
    const [result] = await db.insert(feeds).values({
      name,
      url,
      userId
    }).returning();
    return result;
  } catch (error: any) {
    if (error.code === '23505') {
      throw new Error(`Feed with URL '${url}' already exists`);
    }
    throw error;
  }
}

export function printFeed(feed: Feed, userName: string): void {
  console.log(`Feed created:`);
  console.log(`  ID: ${feed.id}`);
  console.log(`  Name: ${feed.name}`);
  console.log(`  URL: ${feed.url}`);
  console.log(`  User: ${userName}`);
  console.log(`  Created: ${feed.createdAt}`);
}

export async function getAllFeedsWithUsers() {
  const result = await db.select({
    feedId: feeds.id,
    feedName: feeds.name,
    feedUrl: feeds.url,
    feedCreatedAt: feeds.createdAt,
    userName: users.name,
    userId: users.id
  })
  .from(feeds)
  .leftJoin(users, eq(feeds.userId, users.id))
  .orderBy(feeds.name);

  return result;
}

export async function getFeedByUrl(url: string): Promise<Feed | null> {
  const [feed] = await db.select()
    .from(feeds)
    .where(eq(feeds.url, url));

  return feed || null;
}

export async function createFeedFollow(userId: string, feedId: string) {
  try {
    const [newFeedFollow] = await db.insert(feedFollows).values({
      userId,
      feedId
    }).returning();

    const [result] = await db.select({
      id: feedFollows.id,
      createdAt: feedFollows.createdAt,
      updatedAt: feedFollows.updatedAt,
      userId: feedFollows.userId,
      feedId: feedFollows.feedId,
      userName: users.name,
      feedName: feeds.name,
      feedUrl: feeds.url
    })
    .from(feedFollows)
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.id, newFeedFollow.id));

    return result;
  } catch (error: any) {
    if (error.code === '23505') {
      throw new Error(`Already following this feed`);
    }
    throw error;
  }
}

export async function getFeedFollowsForUser(userId: string) {
  const result = await db.select({
    id: feedFollows.id,
    createdAt: feedFollows.createdAt,
    updatedAt: feedFollows.updatedAt,
    userId: feedFollows.userId,
    feedId: feedFollows.feedId,
    userName: users.name,
    feedName: feeds.name,
    feedUrl: feeds.url
  })
  .from(feedFollows)
  .innerJoin(users, eq(feedFollows.userId, users.id))
  .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
  .where(eq(feedFollows.userId, userId))
  .orderBy(feeds.name);

  return result;
}

export async function isUserFollowingFeed(userId: string, feedId: string): Promise<boolean> {
  const [follow] = await db.select()
    .from(feedFollows)
    .where(and(
      eq(feedFollows.userId, userId),
      eq(feedFollows.feedId, feedId)
    ));

  return !!follow;
}

export async function deleteFeedFollow(userId: string, feedUrl: string): Promise<boolean> {
  const feed = await getFeedByUrl(feedUrl);

  if (!feed) {
    throw new Error(`Feed with URL '${feedUrl}' not found`);
  }

  const isFollowing = await isUserFollowingFeed(userId, feed.id);

  if (!isFollowing) {
    return false;
  }

  await db.delete(feedFollows)
    .where(and(
      eq(feedFollows.userId, userId),
      eq(feedFollows.feedId, feed.id)
    ));

  return true;
}

// إضافة دوال جديدة للـ aggregation
export async function markFeedFetched(feedId: string): Promise<void> {
  await db.update(feeds)
    .set({
      lastFetchedAt: sql`NOW()`,
      updatedAt: sql`NOW()`
    })
    .where(eq(feeds.id, feedId));
}

export async function getNextFeedToFetch(): Promise<Feed | null> {
  const [feed] = await db.select()
    .from(feeds)
    .orderBy(sql`last_fetched_at NULLS FIRST`)
    .limit(1);

  return feed || null;
}

export async function getAllFeeds(): Promise<Feed[]> {
  const allFeeds = await db.select().from(feeds);
  return allFeeds;
}
