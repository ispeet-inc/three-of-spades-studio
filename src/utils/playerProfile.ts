import type { PlayerProfile } from '@/types/multiplayer';

const PROFILE_STORAGE_KEY = 'threeOfSpades_playerProfile';

/**
 * Generate a UUID v4
 * Uses crypto.randomUUID() if available, otherwise falls back to a simple implementation
 */
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // Fallback UUID v4 implementation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Create a new player profile
 */
function createPlayerProfile(name: string): PlayerProfile {
  const now = new Date().toISOString();
  return {
    id: generateUUID(),
    name,
    gamesPlayed: 0,
    gamesWon: 0,
    totalPoints: 0,
    createdAt: now,
    lastSeen: now,
  };
}

/**
 * Load player profile from localStorage
 * @returns PlayerProfile if exists, null otherwise
 */
export function loadPlayerProfile(): PlayerProfile | null {
  try {
    const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!stored) {
      return null;
    }

    const profile = JSON.parse(stored) as PlayerProfile;
    
    // Validate profile structure
    if (
      !profile ||
      typeof profile !== 'object' ||
      !profile.id ||
      !profile.name ||
      typeof profile.gamesPlayed !== 'number' ||
      typeof profile.gamesWon !== 'number' ||
      typeof profile.totalPoints !== 'number'
    ) {
      console.warn('Invalid profile structure in localStorage');
      return null;
    }

    return profile;
  } catch (error) {
    console.warn('Failed to load player profile from localStorage:', error);
    return null;
  }
}

/**
 * Save player profile to localStorage
 */
export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    // Update lastSeen timestamp
    const updatedProfile: PlayerProfile = {
      ...profile,
      lastSeen: new Date().toISOString(),
    };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updatedProfile));
  } catch (error) {
    console.warn('Failed to save player profile to localStorage:', error);
  }
}

/**
 * Update player profile with partial data
 * @param updates Partial profile data to update
 */
export function updatePlayerProfile(updates: Partial<PlayerProfile>): void {
  const currentProfile = loadPlayerProfile();
  if (!currentProfile) {
    console.warn('Cannot update profile: no profile exists');
    return;
  }

  const updatedProfile: PlayerProfile = {
    ...currentProfile,
    ...updates,
    // Ensure id and name are not changed
    id: currentProfile.id,
    name: currentProfile.name,
  };

  savePlayerProfile(updatedProfile);
}

/**
 * Get or create a player profile
 * If a profile exists with the same name, returns it
 * Otherwise creates a new profile
 * @param name Player name
 * @returns PlayerProfile
 */
export function getOrCreatePlayerProfile(name: string): PlayerProfile {
  if (!name || name.trim() === '') {
    throw new Error('Player name is required');
  }

  const existingProfile = loadPlayerProfile();
  
  // If profile exists and name matches, return it
  if (existingProfile && existingProfile.name === name.trim()) {
    // Update lastSeen
    savePlayerProfile(existingProfile);
    return existingProfile;
  }

  // Create new profile
  const newProfile = createPlayerProfile(name.trim());
  savePlayerProfile(newProfile);
  return newProfile;
}

/**
 * Clear player profile from localStorage
 */
export function clearPlayerProfile(): void {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch (error) {
    console.warn('Failed to clear player profile from localStorage:', error);
  }
}
