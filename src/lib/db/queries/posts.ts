import { db } from "../index.js";
import { posts, feeds, feedFollows } from "../schema.js";
import { eq, desc, and } from "drizzle-orm";
import { NewPost, Post } from "../schema.js";

export async function createPost(postData: NewPost): Promise<Post> {
  try {
    const [result] = await db.insert(posts).values(postData).returning();
    return result;
  } catch (error: any) {
    if (error.code === '23505') {
      // Post with this URL already exists
      console.log(`Post with URL '${postData.url}' already exists`);
      // Return existing post
      const [existingPost] = await db.select()
        .from(posts)
        .where(eq(posts.url, postData.url))
        .limit(1);
      return existingPost;
    }
    throw error;
  }
}

export async function getPostByUrl(url: string): Promise<Post | null> {
  const [post] = await db.select()
    .from(posts)
    .where(eq(posts.url, url));

  return post || null;
}

export async function getPostsForUser(userId: string, limit: number = 2): Promise<any[]> {
  const result = await db.select({
    postId: posts.id,
    postTitle: posts.title,
    postUrl: posts.url,
    postDescription: posts.description,
    postPublishedAt: posts.publishedAt,
    postCreatedAt: posts.createdAt,
    feedId: feeds.id,
    feedName: feeds.name,
    feedUrl: feeds.url,
  })
  .from(posts)
  .innerJoin(feeds, eq(posts.feedId, feeds.id))
  .innerJoin(feedFollows, eq(feeds.id, feedFollows.feedId))
  .where(eq(feedFollows.userId, userId))
  .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
  .limit(limit);

  return result;
}

export function printPost(post: any): void {
  console.log(`Title: ${post.postTitle}`);
  console.log(`URL: ${post.postUrl}`);
  console.log(`Feed: ${post.feedName}`);
  console.log(`Published: ${post.postPublishedAt || 'Unknown'}`);
  console.log(`Description: ${post.postDescription?.substring(0, 200)}${post.postDescription && post.postDescription.length > 200 ? '...' : ''}`);
  console.log("---");
}

export async function getAllPosts(limit: number = 20): Promise<Post[]> {
  const allPosts = await db.select()
    .from(posts)
    .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
    .limit(limit);
  return allPosts;
}

// إضافة دالة للتحقق مما إذا كان post موجود بالفعل
export async function postExists(url: string): Promise<boolean> {
  const post = await getPostByUrl(url);
  return !!post;
}

// دالة لتحويل تاريخ النشر من RSS إلى timestamp
export function parsePublishedDate(pubDate: string): Date | null {
  if (!pubDate) return null;
  
  try {
    // حاول تحويل التاريخ مباشرة
    const date = new Date(pubDate);
    
    // تحقق إذا كان التاريخ صالحًا
    if (isNaN(date.getTime())) {
      // جرب Date.parse
      const parsed = Date.parse(pubDate);
      if (!isNaN(parsed)) {
        return new Date(parsed);
      }
      
      console.warn(`Could not parse date: ${pubDate}`);
      return null;
    }
    
    return date;
  } catch (error: any) {
    console.warn(`Error parsing date '${pubDate}': ${error.message}`);
    return null;
  }
}
