import { Component, computed, signal, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonSearchbar,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  AlertController,
  ModalController,
  ToastController,
  ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { filterOutline, pencil, closeOutline, searchOutline } from 'ionicons/icons';
import { ScannedProduct } from '../../models/product.model';
import { SupabaseService } from '../../services/supabase.service';
import { StorageService } from '../../services/storage.service';
import { NetworkService } from '../../services/network.service';
import { ProductCheckModalComponent } from '../../modals/product-check/product-check.modal';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon,
    IonSearchbar,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    DatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>History</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="toggleSort()" [title]="sortBy() === 'date' ? 'Nach Score sortieren' : 'Nach Datum sortieren'">
            <ion-icon name="filter-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-searchbar
        placeholder="Suchen..."
        search-icon="search-outline"
        [debounce]="200"
        (ionInput)="onSearch($event)"
        class="history-searchbar"
      ></ion-searchbar>

      @if (filteredItems().length === 0) {
        <div class="empty-state">
          <p>Keine Einträge gefunden.</p>
        </div>
      } @else {
        <ion-list lines="full" class="ion-no-padding pi-card-list">
          @for (item of filteredItems(); track item.id ?? item.barcode + item.created_at) {
            <ion-item button (click)="openDetails(item)" class="history-item">
              <ion-label>
                <div class="title-row">
                  <h2 class="product-title">{{ item.product_name }}</h2>
                  @if (item.created_at) {
                    <span class="date-text">{{ item.created_at | date:'dd.MM.yy' }}</span>
                  }
                </div>
                <div class="score-row">
                  <ion-badge [color]="scoreColor(item.rating_level)" class="score-badge">
                    Primal-Index: {{ item.score }}
                  </ion-badge>
                  @if (isValidNutriscore(item.nutriscore_grade)) {
                    <span class="nutri-pill">Nutri {{ item.nutriscore_grade!.toUpperCase() }}</span>
                  }
                </div>
                @if (item.user_note) {
                  <p class="note-text">{{ item.user_note }}</p>
                }
              </ion-label>

              <ion-button fill="clear" color="danger" slot="end" (click)="$event.stopPropagation(); confirmDelete(item)">
                <ion-icon name="close-outline" slot="icon-only" class="action-icon"></ion-icon>
              </ion-button>
            </ion-item>
          }
        </ion-list>
      }
    </ion-content>
  `,
  styles: [
    `
      ion-content {
        overscroll-behavior-y: none;
      }
      ion-content::part(scroll) {
        overscroll-behavior-y: none;
      }
      .history-searchbar {
        --border-radius: var(--pi-radius-pill);
        --box-shadow: var(--pi-shadow-sm);
        padding: 0;
        margin-bottom: 12px;
      }
      ion-list {
        padding: 0;
        margin: 0;
      }
      .history-item {
        --padding-start: 16px;
        --inner-padding-end: 8px;
        --min-height: 58px;
      }
      .history-item:last-child {
        --border-width: 0;
      }
      .history-item ion-label {
        margin: 10px 0;
      }
      .title-row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 8px;
      }
      .product-title {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
      }
      .score-row {
        margin-top: 4px;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .nutri-pill {
        font-size: 0.72rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--ion-color-light, #f4f5f8);
        color: var(--ion-color-primary);
      }
      .score-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 4px 10px;
        border-radius: var(--pi-radius-pill);
        font-size: 0.75rem;
        font-weight: 600;
        line-height: 1;
      }
      .action-icon {
        font-size: 1.35rem;
      }
      .note-text {
        margin-top: 4px;
        font-size: 0.85rem;
        color: var(--ion-color-medium);
      }
      .date-text {
        font-size: 0.72rem;
        color: var(--ion-color-medium);
        white-space: nowrap;
        flex-shrink: 0;
      }
      .empty-state {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 60%;
        color: var(--ion-color-medium);
      }
    `,
  ],
})
export class HistoryPage implements ViewWillEnter {
  private readonly items = signal<ScannedProduct[]>([]);
  readonly searchQuery = signal('');
  readonly sortBy = signal<'date' | 'score'>('date');

  readonly filteredItems = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const list = this.items().filter((item) => {
      if (!query) return true;
      return (
        item.product_name.toLowerCase().includes(query) ||
        (item.user_note ?? '').toLowerCase().includes(query) ||
        item.barcode.includes(query)
      );
    });

    if (this.sortBy() === 'score') {
      return [...list].sort((a, b) => b.score - a.score);
    }
    return [...list].sort((a, b) =>
      (b.created_at ?? '').localeCompare(a.created_at ?? '')
    );
  });

  private readonly supabaseService = inject(SupabaseService);
  private readonly storageService = inject(StorageService);
  private readonly networkService = inject(NetworkService);
  private readonly alertCtrl = inject(AlertController);
  private readonly modalCtrl = inject(ModalController);
  private readonly toastCtrl = inject(ToastController);

  constructor() {
    addIcons({ filterOutline, pencil, closeOutline, searchOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.loadHistory();
  }

  async loadHistory(): Promise<void> {
    if (this.networkService.isOnline() && this.supabaseService.isConfigured) {
      try {
        const remote = await this.supabaseService.getHistory();
        this.items.set(remote);
        await this.storageService.setCachedHistory(remote);
        return;
      } catch {
        // Fallback auf Cache bei Netzwerkfehler
      }
    }

    const cached = await this.storageService.getCachedHistory();
    this.items.set(cached);
  }

  onSearch(event: CustomEvent): void {
    this.searchQuery.set((event.detail.value as string) ?? '');
  }

  async toggleSort(): Promise<void> {
    const next = this.sortBy() === 'date' ? 'score' : 'date';
    this.sortBy.set(next);
    await this.showToast(
      next === 'score' ? 'Sortiert nach: Primal-Index' : 'Sortiert nach: Datum'
    );
  }

  async openDetails(item: ScannedProduct): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: ProductCheckModalComponent,
      componentProps: {
        product: item,
        additivesTags: [],
      },
    });
    await modal.present();
    const { data } = await modal.onDidDismiss<{ saved?: boolean }>();
    if (data?.saved) {
      await this.loadHistory();
    }
  }

  isValidNutriscore(grade?: string | null): boolean {
    return ['a', 'b', 'c', 'd', 'e'].includes(grade?.toLowerCase() ?? '');
  }

  scoreColor(level: ScannedProduct['rating_level']): string {
    if (level === 'good') return 'success';
    if (level === 'medium') return 'warning';
    return 'danger';
  }

  async editNote(item: ScannedProduct): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Notiz bearbeiten',
      inputs: [
        {
          name: 'note',
          type: 'text',
          value: item.user_note ?? '',
          placeholder: 'Eigene Notiz',
        },
      ],
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Speichern',
          handler: async (data: { note: string }) => {
            const previousNote = (item.user_note ?? '').trim();
            const nextNote = (data.note ?? '').trim();
            if (nextNote === previousNote) {
              return;
            }
            if (item.id && this.networkService.isOnline() && this.supabaseService.isConfigured) {
              await this.supabaseService.updateNote(item.id, nextNote);
            }
            const updated = this.items().map((entry) =>
              entry === item ? { ...entry, user_note: nextNote || null } : entry
            );
            this.items.set(updated);
            await this.storageService.setCachedHistory(updated);
            await this.showToast('Notiz aktualisiert.');
          },
        },
      ],
    });
    await alert.present();
  }

  async confirmDelete(item: ScannedProduct): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Eintrag löschen',
      message: `„${item.product_name}“ wirklich entfernen?`,
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Löschen',
          role: 'destructive',
          handler: async () => {
            if (item.id && this.networkService.isOnline() && this.supabaseService.isConfigured) {
              await this.supabaseService.deleteProduct(item.id);
            }
            const updated = this.items().filter((entry) => entry !== item);
            this.items.set(updated);
            await this.storageService.setCachedHistory(updated);
            await this.showToast('Eintrag gelöscht.');
          },
        },
      ],
    });
    await alert.present();
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'bottom',
      positionAnchor: 'main-tab-bar',
    });
    await toast.present();
  }
}
