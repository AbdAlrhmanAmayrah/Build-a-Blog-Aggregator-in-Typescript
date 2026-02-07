import { XMLParser } from "fast-xml-parser";

export type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export type RSSChannel = {
  title: string;
  link: string;
  description: string;
  item: RSSItem[] | RSSItem;
};

export type RSSFeed = {
  channel: RSSChannel;
};

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  // ديناميكي import لـ node-fetch
  const { default: fetch } = await import('node-fetch');
  
  const response = await fetch(feedURL, {
    headers: {
      "User-Agent": "gator"
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.status} ${response.statusText}`);
  }

  const xmlText = await response.text();
  
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_"
  });
  
  const parsed = parser.parse(xmlText);

  // التحقق من الهيكل
  if (!parsed.rss || !parsed.rss.channel) {
    throw new Error("Invalid RSS feed: missing rss or channel element");
  }

  const channel = parsed.rss.channel;

  // استخراج البيانات الوصفية
  const title = channel.title || "";
  const link = channel.link || "";
  const description = channel.description || "";

  // استخراج العناصر
  let items: RSSItem[] = [];
  
  if (channel.item) {
    if (Array.isArray(channel.item)) {
      items = channel.item.map((item: any) => ({
        title: item.title || "",
        link: item.link || "",
        description: item.description || "",
        pubDate: item.pubDate || ""
      }));
    } else {
      // عنصر واحد
      items = [{
        title: channel.item.title || "",
        link: channel.item.link || "",
        description: channel.item.description || "",
        pubDate: channel.item.pubDate || ""
      }];
    }
  }

  // تصفية العناصر التي تفتقد حقولاً مطلوبة
  items = items.filter(item => 
    item.title && item.link && item.description && item.pubDate
  );

  return {
    channel: {
      title,
      link,
      description,
      item: items
    }
  };
}
