import type { PlayerProfile } from '@/types/multiplayer';
import {
  clearPlayerProfile as clearProfileUtil,
  getOrCreatePlayerProfile,
  loadPlayerProfile,
  savePlayerProfile,
  updatePlayerProfile as updateProfileUtil,
} from '@/utils/playerProfile';
import { useCallback, useEffect, useState } from 'react';

/**
 * React hook for managing player profile
 * @returns Profile state and management functions
 */
export function usePlayerProfile() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load profile on mount
  useEffect(() => {
    const loadedProfile = loadPlayerProfile();
    setProfile(loadedProfile);
    setIsLoading(false);
  }, []);

  /**
   * Create a new player profile
   */
  const createProfile = useCallback((name: string) => {
    try {
      const newProfile = getOrCreatePlayerProfile(name);
      setProfile(newProfile);
      return newProfile;
    } catch (error) {
      console.error('Failed to create profile:', error);
      throw error;
    }
  }, []);

  /**
   * Update player profile
   */
  const updateProfile = useCallback((updates: Partial<PlayerProfile>) => {
    try {
      updateProfileUtil(updates);
      const updatedProfile = loadPlayerProfile();
      if (updatedProfile) {
        setProfile(updatedProfile);
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
      throw error;
    }
  }, []);

  /**
   * Save profile (updates lastSeen timestamp)
   */
  const saveProfile = useCallback(() => {
    if (!profile) {
      console.warn('Cannot save: no profile exists');
      return;
    }
    try {
      savePlayerProfile(profile);
    } catch (error) {
      console.error('Failed to save profile:', error);
      throw error;
    }
  }, [profile]);

  /**
   * Clear player profile
   */
  const clearProfile = useCallback(() => {
    try {
      clearProfileUtil();
      setProfile(null);
    } catch (error) {
      console.error('Failed to clear profile:', error);
      throw error;
    }
  }, []);

  /**
   * Reload profile from localStorage
   */
  const reloadProfile = useCallback(() => {
    const loadedProfile = loadPlayerProfile();
    setProfile(loadedProfile);
    return loadedProfile;
  }, []);

  return {
    profile,
    isLoading,
    createProfile,
    updateProfile,
    saveProfile,
    clearProfile,
    reloadProfile,
  };
}
