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
  IonBadge,
  IonSpinner,
  AlertController,
  ModalController,
  ToastController,
  ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { filterOutline, closeOutline, searchOutline } from 'ionicons/icons';
import { ScannedProduct } from '../../models/product.model';
import { SupabaseService } from '../../services/supabase.service';
import { StorageService } from '../../services/storage.service';
import { NetworkService } from '../../services/network.service';
import { ProductCheckModalComponent } from '../../modals/product-check/product-check.modal';

type SortMode = 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';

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
    IonBadge,
    IonSpinner,
    DatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>History</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="openSortOptions()" [title]="'Sortierung: ' + sortLabel()" [attr.aria-label]="'Sortierung: ' + sortLabel()">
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

      @if (isLoading()) {
        <div class="empty-state">
          <ion-spinner name="crescent" color="primary"></ion-spinner>
        </div>
      } @else if (filteredItems().length === 0) {
        <div class="empty-state">
          <p class="empty-title">{{ searchQuery().trim() ? 'Keine Treffer' : 'Noch keine Scans' }}</p>
          <p class="empty-sub">
            {{ searchQuery().trim() ? 'Für diese Suche wurde kein Produkt gefunden.' : 'Scanne ein Produkt, um dein Ernährungs-Tagebuch zu füllen.' }}
          </p>
        </div>
      } @else {
        <div class="history-cards">
          @for (item of filteredItems(); track item.id ?? item.barcode + item.created_at) {
            <div class="history-card" (click)="openDetails(item)">
              <div class="card-main">
                <div class="title-row">
                  <h2 class="product-title">{{ item.product_name }}</h2>
                </div>
                <div class="meta-row">
                  <ion-badge [color]="scoreColor(item.rating_level)" class="score-badge">
                    Score {{ item.score }}
                  </ion-badge>
                  @if (isValidNutriscore(item.nutriscore_grade)) {
                    <span class="nutri-pill" [style.background]="nutriscoreColor(item.nutriscore_grade)">
                      Nutri {{ item.nutriscore_grade!.toUpperCase() }}
                    </span>
                  }
                </div>
                @if (item.user_note) {
                  <p class="note-text">{{ item.user_note }}</p>
                }
              </div>

              <div class="card-actions">
                @if (item.created_at) {
                  <span class="date-text">{{ item.created_at | date:'dd.MM.yy' }}</span>
                }
                <ion-button fill="clear" size="small" color="danger" (click)="$event.stopPropagation(); confirmDelete(item)">
                  <ion-icon name="close-outline" slot="icon-only" class="action-icon"></ion-icon>
                </ion-button>
              </div>
            </div>
          }
        </div>
      }
    </ion-content>
  `,
  styles: [
    `
      ion-content {
        overscroll-behavior-y: none;
      }
      ion-content::part(scroll) {
        display: flex;
        flex-direction: column;
        overscroll-behavior-y: none;
      }
      .history-searchbar {
        --border-radius: var(--pi-radius-pill);
        --background: var(--ion-card-background);
        --box-shadow: none;
        padding: 0;
        margin-bottom: 12px;
      }
      .history-cards {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .history-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        background: var(--ion-card-background);
        border: 1px solid var(--pi-border-subtle, rgba(0, 0, 0, 0.06));
        border-radius: 16px;
        padding: 12px 10px 12px 14px;
        box-shadow: var(--pi-shadow-sm);
        cursor: pointer;
        transform: translateZ(0);
        backface-visibility: hidden;
      }
      .card-main {
        flex: 1;
        min-width: 0;
      }
      .card-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }
      .meta-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 6px;
      }
      .nutri-pill {
        font-size: 0.72rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--ion-color-light, #f4f5f8);
        color: #ffffff !important;
      }
      .empty-title {
        font-size: 1.05rem;
        font-weight: 700;
        margin: 0 0 4px;
        color: var(--ion-text-color);
      }
      .empty-sub {
        font-size: 0.85rem;
        margin: 0;
        color: var(--ion-color-medium);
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
        margin: 10px 0 0;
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
        flex: 1;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        text-align: center;
        color: var(--ion-color-medium);
      }
      .empty-state p {
        margin-left: 0;
        margin-right: 0;
      }
    `,
  ],
})
export class HistoryPage implements ViewWillEnter {
  private readonly items = signal<ScannedProduct[]>([]);
  readonly isLoading = signal(true);
  readonly searchQuery = signal('');
  readonly sortBy = signal<SortMode>('date-desc');
  private readonly sortOptions: { value: SortMode; label: string; toast: string }[] = [
    { value: 'date-desc', label: 'Datum: Neueste zuerst', toast: 'Sortiert nach: Datum (neueste zuerst)' },
    { value: 'date-asc', label: 'Datum: Älteste zuerst', toast: 'Sortiert nach: Datum (älteste zuerst)' },
    { value: 'score-desc', label: 'Primal-Index: Höchste zuerst', toast: 'Sortiert nach: Primal-Index (höchste zuerst)' },
    { value: 'score-asc', label: 'Primal-Index: Niedrigste zuerst', toast: 'Sortiert nach: Primal-Index (niedrigste zuerst)' },
  ];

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

    switch (this.sortBy()) {
      case 'score-desc':
        return [...list].sort((a, b) => b.score - a.score);
      case 'score-asc':
        return [...list].sort((a, b) => a.score - b.score);
      case 'date-asc':
        return [...list].sort((a, b) =>
          (a.created_at ?? '').localeCompare(b.created_at ?? '')
        );
      default:
        return [...list].sort((a, b) =>
          (b.created_at ?? '').localeCompare(a.created_at ?? '')
        );
    }
  });

  private readonly supabaseService = inject(SupabaseService);
  private readonly storageService = inject(StorageService);
  private readonly networkService = inject(NetworkService);
  private readonly alertCtrl = inject(AlertController);
  private readonly modalCtrl = inject(ModalController);
  private readonly toastCtrl = inject(ToastController);

  constructor() {
    addIcons({ filterOutline, closeOutline, searchOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.loadHistory();
  }

  async loadHistory(): Promise<void> {
    this.isLoading.set(true);
    try {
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
    } finally {
      this.isLoading.set(false);
    }
  }

  onSearch(event: CustomEvent): void {
    this.searchQuery.set((event.detail.value as string) ?? '');
  }

  sortLabel(): string {
    return this.sortOptions.find((option) => option.value === this.sortBy())?.label ?? this.sortOptions[0].label;
  }

  async openSortOptions(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Sortierung',
      inputs: this.sortOptions.map((option) => ({
        type: 'radio' as const,
        label: option.label,
        value: option.value,
        checked: option.value === this.sortBy(),
      })),
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'Übernehmen',
          handler: (value: SortMode) => {
            const selected = this.sortOptions.find((option) => option.value === value);
            if (selected) {
              this.sortBy.set(selected.value);
              void this.showToast(selected.toast);
            }
          },
        },
      ],
    });
    await alert.present();
  }

  async openDetails(item: ScannedProduct): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: ProductCheckModalComponent,
      componentProps: {
        product: item,
        additivesTags: item.additives_tags ?? [],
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

  nutriscoreColor(grade?: string | null): string {
    switch (grade?.toLowerCase()) {
      case 'a':
        return '#038141';
      case 'b':
        return '#85bb2f';
      case 'c':
        return '#d9a400';
      case 'd':
        return '#ee8100';
      case 'e':
        return '#e63e11';
      default:
        return '#6b7280';
    }
  }

  scoreColor(level: ScannedProduct['rating_level']): string {
    if (level === 'good') return 'success';
    if (level === 'medium') return 'warning';
    return 'danger';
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
