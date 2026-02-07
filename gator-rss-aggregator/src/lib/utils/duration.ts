export function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);

  if (!match) {
    throw new Error(`Invalid duration format: ${durationStr}. Expected format: 1s, 1m, 1h, 100ms`);
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case 'ms':
      return value;
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    default:
      throw new Error(`Unknown unit: ${unit}`);
  }
}

export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  } else if (ms < 60000) {
    const seconds = ms / 1000;
    return `${seconds}s`;
  } else if (ms < 3600000) {
    const minutes = ms / 60000;
    const seconds = (ms % 60000) / 1000;
    return seconds > 0 ? `${minutes}m${seconds}s` : `${minutes}m`;
  } else {
    const hours = ms / 3600000;
    const minutes = (ms % 3600000) / 60000;
    const seconds = (ms % 60000) / 1000;
    
    if (seconds > 0) {
      return `${hours}h${minutes}m${seconds}s`;
    } else if (minutes > 0) {
      return `${hours}h${minutes}m`;
    } else {
      return `${hours}h`;
    }
  }
}
