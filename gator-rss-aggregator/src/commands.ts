import { setUser, readConfig } from "./config.js";
import { createUser, getUserByName, resetUsers, getUsers, getCurrentUser } from "./lib/db/queries/users.js";
import { fetchFeed } from "./lib/rss/fetchFeed.js";
import {
  createFeed,
  printFeed,
  getAllFeedsWithUsers,
  getFeedByUrl,
  createFeedFollow,
  getFeedFollowsForUser,
  deleteFeedFollow,
  markFeedFetched,
  getNextFeedToFetch
} from "./lib/db/queries/feeds.js";
import {
  createPost,
  getPostsForUser,
  printPost,
  parsePublishedDate
} from "./lib/db/queries/posts.js";
import { parseDuration, formatDuration } from "./lib/utils/duration.js";
import { User } from "./lib/db/schema.js";

export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;
export type UserCommandHandler = (cmdName: string, user: User, ...args: string[]) => Promise<void>;
export type CommandsRegistry = Record<string, CommandHandler>;

export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]) => {
    const config = readConfig();
    const currentUserName = config.currentUserName;

    if (!currentUserName) {
      throw new Error("No user logged in. Please login first.");
    }

    const currentUser = await getCurrentUser(currentUserName);

    if (!currentUser) {
      throw new Error(`Current user '${currentUserName}' not found in database`);
    }

    return handler(cmdName, currentUser, ...args);
  };
}

export async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("Login command requires a username");
  }

  const username = args[0];
  const user = await getUserByName(username);

  if (!user) {
    throw new Error(`User '${username}' does not exist`);
  }

  setUser(username);
  console.log(`User set to: ${username}`);
}

export async function handlerRegister(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("Register command requires a username");
  }

  const username = args[0];

  try {
    const user = await createUser(username);
    setUser(username);
    console.log(`User created: ${user.name} (ID: ${user.id})`);
  } catch (error: any) {
    throw error;
  }
}

export async function handlerReset(cmdName: string, ...args: string[]): Promise<void> {
  await resetUsers();
  console.log("Database reset successfully");
}

export async function handlerUsers(cmdName: string, ...args: string[]): Promise<void> {
  const users = await getUsers();
  const config = readConfig();
  const currentUser = config.currentUserName;

  if (users.length === 0) {
    console.log("No users found");
    return;
  }

  const sortedUsers = [...users].sort((a, b) => a.name.localeCompare(b.name));

  for (const user of sortedUsers) {
    if (user.name === currentUser) {
      console.log(`* ${user.name} (current)`);
    } else {
      console.log(`* ${user.name}`);
    }
  }
}

export async function handlerAddFeed(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length < 2) {
    throw new Error("Addfeed command requires both name and URL arguments");
  }

  const name = args[0];
  const url = args[1];

  try {
    const feed = await createFeed(name, url, user.id);
    const feedFollow = await createFeedFollow(user.id, feed.id);

    console.log(`Feed '${feed.name}' created and followed by ${user.name}`);
    printFeed(feed, user.name);
  } catch (error: any) {
    throw error;
  }
}

export async function handlerFeeds(cmdName: string, ...args: string[]): Promise<void> {
  const feedsWithUsers = await getAllFeedsWithUsers();

  if (feedsWithUsers.length === 0) {
    console.log("No feeds found");
    return;
  }

  const sortedFeeds = [...feedsWithUsers].sort((a, b) =>
    a.feedName.localeCompare(b.feedName)
  );

  for (const feed of sortedFeeds) {
    console.log(`${feed.feedName} (${feed.userName})`);
  }
}

export async function handlerFollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("Follow command requires a URL argument");
  }

  const url = args[0];

  const feed = await getFeedByUrl(url);

  if (!feed) {
    throw new Error(`Feed with URL '${url}' not found`);
  }

  try {
    const feedFollow = await createFeedFollow(user.id, feed.id);
    console.log(`${user.name} is now following ${feed.name}`);
  } catch (error: any) {
    throw error;
  }
}

export async function handlerFollowing(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const feedFollows = await getFeedFollowsForUser(user.id);

  if (feedFollows.length === 0) {
    console.log("Not following any feeds");
    return;
  }

  const sortedFeeds = [...feedFollows].sort((a, b) =>
    a.feedName.localeCompare(b.feedName)
  );

  for (const follow of sortedFeeds) {
    console.log(`${follow.feedName}`);
  }
}

export async function handlerUnfollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("Unfollow command requires a URL argument");
  }

  const url = args[0];

  try {
    const deleted = await deleteFeedFollow(user.id, url);

    if (deleted) {
      console.log(`${user.name} unfollowed feed`);
    } else {
      console.log(`${user.name} was not following this feed`);
    }
  } catch (error: any) {
    throw error;
  }
}

async function scrapeFeeds() {
  try {
    const feed = await getNextFeedToFetch();

    if (!feed) {
      console.log("No feeds to fetch");
      return;
    }

    console.log(`Fetching feed: ${feed.name} (${feed.url})`);

    // وضع علامة أن الفيد تم جلبها
    await markFeedFetched(feed.id);

    // جلب الفيد
    const rssFeed = await fetchFeed(feed.url);

    // عرض المقالات وحفظها في قاعدة البيانات
    const items = Array.isArray(rssFeed.channel.item)
      ? rssFeed.channel.item
      : [rssFeed.channel.item];

    let savedCount = 0;
    
    if (items.length > 0) {
      console.log(`Found ${items.length} posts in feed: ${feed.name}`);
      
      for (const item of items) {
        try {
          // تحويل تاريخ النشر
          const publishedAt = parsePublishedDate(item.pubDate);
          
          // حفظ الـ post في قاعدة البيانات
          const post = await createPost({
            title: item.title || 'No title',
            url: item.link || '',
            description: item.description || '',
            publishedAt: publishedAt,
            feedId: feed.id
          });
          
          savedCount++;
        } catch (error: any) {
          console.error(`Error saving post '${item.title}': ${error.message}`);
        }
      }
      
      console.log(`Saved ${savedCount} new posts from ${feed.name}`);
    } else {
      console.log("No posts found in this feed");
    }

  } catch (error: any) {
    console.error(`Error scraping feed: ${error.message}`);
  }
}

export async function handlerAgg(cmdName: string, ...args: string[]): Promise<void> {
  let timeBetweenRequests = 60000; // 1 دقيقة افتراضياً

  if (args.length > 0) {
    try {
      timeBetweenRequests = parseDuration(args[0]);
    } catch (error: any) {
      console.error(`Error parsing duration: ${error.message}`);
      console.error("Using default: 1m");
    }
  }

  console.log(`Collecting feeds every ${formatDuration(timeBetweenRequests)}`);

  // تشغيل الـ scraper فوراً
  await scrapeFeeds();

  // إعداد interval
  const interval = setInterval(() => {
    scrapeFeeds().catch((error) => {
      console.error(`Error in scheduled scrape: ${error.message}`);
    });
  }, timeBetweenRequests);

  // انتظار SIGINT لإيقاف البرنامج
  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("\nShutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}

export async function handlerBrowse(cmdName: string, user: User, ...args: string[]): Promise<void> {
  let limit = 2; // القيمة الافتراضية

  if (args.length > 0) {
    const limitArg = parseInt(args[0], 10);
    if (!isNaN(limitArg) && limitArg > 0) {
      limit = limitArg;
    } else {
      console.warn(`Invalid limit '${args[0]}', using default: ${limit}`);
    }
  }

  console.log(`Showing ${limit} latest posts from feeds you follow:`);
  console.log("=" .repeat(50));

  const userPosts = await getPostsForUser(user.id, limit);

  if (userPosts.length === 0) {
    console.log("No posts found. Try following some feeds first!");
    return;
  }

  for (const post of userPosts) {
    printPost(post);
  }

  console.log(`Showing ${userPosts.length} of ${limit} requested posts.`);
}

export function registerCommand(
  registry: CommandsRegistry,
  cmdName: string,
  handler: CommandHandler
): void {
  registry[cmdName] = handler;
}

export async function runCommand(
  registry: CommandsRegistry,
  cmdName: string,
  ...args: string[]
): Promise<void> {
  const handler = registry[cmdName];

  if (!handler) {
    throw new Error(`Unknown command: ${cmdName}`);
  }

  await handler(cmdName, ...args);
}
