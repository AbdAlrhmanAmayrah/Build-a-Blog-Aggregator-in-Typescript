
```bash
# Clone the repository
git clone https://github.com/AbdAlrhmanAmayrah/Build-a-Blog-Aggregator-in-Typescript.git
cd Build-a-Blog-Aggregator-in-Typescript

# Install dependencies
npm install
```

### 2. Database Setup

```bash
# Start PostgreSQL service
sudo service postgresql start

# Create the database
sudo -u postgres psql -c "CREATE DATABASE gator;"
```

### 3. Configuration

Create a config file at `~/.gatorconfig.json`:

```json
{
  "db_url": "postgres://postgres:postgres@localhost:5432/gator?sslmode=disable"
}
```

### 4. Run Database Migrations

```bash
npm run generate
npm run migrate
```

### 5. Build and Run

```bash
# Build the project
npm run build

# Run the CLI
npm run start <command> [arguments]
```

## Available Commands

### User Management
- `register <username>` - Create a new user account
- `login <username>` - Log in as a user
- `users` - List all users

### Feed Management
- `addfeed <name> <url>` - Add a new RSS feed and follow it
- `feeds` - List all available feeds
- `follow <url>` - Follow an existing feed
- `following` - List feeds you are following
- `unfollow <url>` - Stop following a feed

### Post Management
- `browse [limit]` - Browse latest posts (default: 2 posts)
- `browse [limit]` - Browse latest posts (default: 2 posts)

## Example Workflow

Here's a typical workflow:

```bash
# 1. Create and log in as a user
npm run start register john
npm run start login john

# 2. Add some RSS feeds
npm run start addfeed "Tech News" "https://techcrunch.com/feed/"
npm run start addfeed "Programming" "https://news.ycombinator.com/rss"

# 3. Browse recent posts
npm run start browse 5

# 4. Start the aggregator (run in background)
npm run start agg 5m
npm run start agg 5m
# 5. Check new posts periodically
npm run start browse
```

## RSS Feed Examples
## RSS Feed Examples
## RSS Feed Examples


Try these feeds to get started:

- TechCrunch: `https://techcrunch.com/feed/`
- Hacker News: `https://news.ycombinator.com/rss`
- Boot.dev Blog: `https://blog.boot.dev/index.xml`
