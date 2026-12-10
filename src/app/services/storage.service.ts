import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { ScannedProduct } from '../models/product.model';

// StorageService: Local cache for history and dark mode setting.
@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private readonly historyCacheKey = 'primal_index_history_cache';
  private readonly darkModeKey = 'primal_index_dark_mode';

  async getCachedHistory(): Promise<ScannedProduct[]> {
    const { value } = await Preferences.get({ key: this.historyCacheKey });
    return value ? (JSON.parse(value) as ScannedProduct[]) : [];
  }

  async setCachedHistory(items: ScannedProduct[]): Promise<void> {
    await Preferences.set({ key: this.historyCacheKey, value: JSON.stringify(items) });
  }

  async clearHistoryCache(): Promise<void> {
    await Preferences.remove({ key: this.historyCacheKey });
  }

  async getDarkMode(): Promise<boolean> {
    const { value } = await Preferences.get({ key: this.darkModeKey });
    return value === 'true';
  }

  async setDarkMode(enabled: boolean): Promise<void> {
    await Preferences.set({ key: this.darkModeKey, value: String(enabled) });
  }
}
