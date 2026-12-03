// Stored timestamps are "YYYY-MM-DD HH:MM:SS"; fall back to the raw string if they don't parse.
export function formatDate(value: string) {
    const date = new Date(value.replace(' ', 'T'));
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
