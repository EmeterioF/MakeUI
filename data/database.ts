import { openDatabaseAsync } from 'expo-sqlite';

// Settings and saved screens use the same database file.
export const database = openDatabaseAsync('makeui.db');
