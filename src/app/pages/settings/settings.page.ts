import { Component, signal, inject } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonToggle,
  IonButton,
  IonBadge,
  ToastController,
  ViewWillEnter,
} from '@ionic/angular';
import { StorageService } from '../../services/storage.service';
import { NetworkService } from '../../services/network.service';

// SettingsPage: Connection status, dark mode and cache management.
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonToggle,
    IonButton,
    IonBadge,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Settings</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <p class="section-label">System &amp; Appearance</p>
      <ion-list lines="full" class="ion-no-padding pi-card-list section-block">
        <!-- Connection status: Network state -->
        <ion-item>
          <ion-label>
            <h2>Connection status</h2>
            <p>
              {{
                networkService.isOnline()
                  ? 'Connected – Live lookup & Supabase active'
                  : 'No internet connection – Offline cache active'
              }}
            </p>
          </ion-label>
          <ion-badge
            slot="end"
            [color]="networkService.isOnline() ? 'success' : 'medium'"
          >
            {{ networkService.isOnline() ? 'Online' : 'Offline' }}
          </ion-badge>
        </ion-item>

        <!-- Dark mode: Appearance toggle -->
        <ion-item lines="none">
          <ion-label>Dark Mode</ion-label>
          <ion-toggle
            slot="end"
            [checked]="darkMode()"
            (ionChange)="toggleDarkMode($event)"
          ></ion-toggle>
        </ion-item>
      </ion-list>

      <p class="section-label">Storage &amp; Data</p>
      <ion-list lines="full" class="ion-no-padding pi-card-list section-block">
        <!-- Cache: Local cache management -->
        <ion-item>
          <ion-label>Entries in cache: {{ cacheCount() }}</ion-label>
          <ion-button slot="end" fill="outline" color="danger" size="small" (click)="clearCache()">
            Clear cache
          </ion-button>
        </ion-item>

        <!-- Data source: Open Food Facts info -->
        <ion-item>
          <ion-label class="ion-text-wrap">
            <h2>Data source: Open Food Facts</h2>
            <p class="source-desc">
              All product, nutrition and additive data comes from the free,
              open food database <strong>Open Food Facts</strong>
              (world.openfoodfacts.org), maintained by a worldwide community.
              The Primal Index is calculated locally from this data.
            </p>
          </ion-label>
        </ion-item>

        <!-- Version: App version -->
        <ion-item lines="none">
          <ion-label>Version</ion-label>
          <ion-label slot="end" class="ion-text-right version-text">v 1.0</ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  `,
  styles: [
    `
      .section-label {
        margin: 4px 4px 8px;
        font-size: 0.75rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--ion-color-medium);
      }
      .section-block {
        margin-bottom: 20px;
      }
      .source-desc {
        margin-top: 6px;
        line-height: 1.4;
      }
      .version-text {
        margin-top: 8px;
        font-size: 0.8rem;
        color: var(--ion-color-medium);
      }
    `,
  ],
})
export class SettingsPage implements ViewWillEnter {
  readonly networkService = inject(NetworkService);
  private readonly storageService = inject(StorageService);
  private readonly toastCtrl = inject(ToastController);

  readonly darkMode = signal(false);
  readonly cacheCount = signal(0);

  async ionViewWillEnter(): Promise<void> {
    this.darkMode.set(await this.storageService.getDarkMode());
    const cached = await this.storageService.getCachedHistory();
    this.cacheCount.set(cached.length);
  }

  async toggleDarkMode(event: CustomEvent): Promise<void> {
    const enabled = Boolean(event.detail.checked);
    this.darkMode.set(enabled);
    document.documentElement.classList.toggle('ion-palette-dark', enabled);
    await this.storageService.setDarkMode(enabled);
  }

  async clearCache(): Promise<void> {
    await this.storageService.clearHistoryCache();
    this.cacheCount.set(0);
    const toast = await this.toastCtrl.create({
      message: 'Cache cleared.',
      duration: 2000,
      position: 'bottom',
    });
    await toast.present();
  }
}
