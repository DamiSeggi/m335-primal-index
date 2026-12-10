import { Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonList,
  IonItem,
  IonLabel,
  IonInput,
  ModalController,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline, checkmarkOutline, pencil } from 'ionicons/icons';
import { ScannedProduct } from '../../models/product.model';
import { SupabaseService } from '../../services/supabase.service';
import { StorageService } from '../../services/storage.service';
import { NetworkService } from '../../services/network.service';

@Component({
  selector: 'app-product-check-modal',
  standalone: true,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <div class="title-wrap">
            <span class="product-name">{{ product.product_name }}</span>
            @if (product.brand) {
              <span class="product-brand">{{ product.brand }}</span>
            }
          </div>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="save()" [disabled]="isSaving">
            <ion-icon name="close-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- Tacho-/Gauge-Grafik -->
      <div class="gauge-container">
        <svg viewBox="0 0 200 115" class="gauge-svg" aria-label="Primal-Index Gauge">
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="var(--ion-color-light-shade, #d7d8da)"
            stroke-width="16"
            stroke-linecap="round"
          />
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            [attr.stroke]="gaugeColor"
            stroke-width="16"
            stroke-linecap="round"
            [attr.stroke-dasharray]="dashArray"
          />
          <text x="100" y="82" text-anchor="middle" class="gauge-score">{{ product.score }}</text>
          <text x="100" y="102" text-anchor="middle" class="gauge-label">Primal-Index</text>
        </svg>
      </div>

      @if (hasValidNutriscore) {
        <div class="nutriscore-row">
          <span class="nutriscore-dot" [style.background]="nutriscoreColor"></span>
          <span class="nutriscore-text">Nutri-Score {{ product.nutriscore_grade!.toUpperCase() }}</span>
        </div>
      }

      <!-- Nährwerte -->
      <div class="section-card">
        <p class="section-title">Nährwerte pro 100 g / ml</p>
        <ion-list lines="full" class="ion-no-padding">
          <ion-item>
            <ion-label>Kalorien</ion-label>
            <ion-label slot="end" class="ion-text-right value-text">
              {{ formatValue(product.nutrition_json?.['energy-kcal_100g'], 'kcal') }}
            </ion-label>
          </ion-item>
          <ion-item>
            <ion-label>Zucker</ion-label>
            <ion-label slot="end" class="ion-text-right value-text">
              {{ formatValue(product.nutrition_json?.sugars_100g, 'g') }}
            </ion-label>
          </ion-item>
          <ion-item>
            <ion-label>Gesättigte Fette</ion-label>
            <ion-label slot="end" class="ion-text-right value-text">
              {{ formatValue(product.nutrition_json?.['saturated-fat_100g'], 'g') }}
            </ion-label>
          </ion-item>
          <ion-item lines="none">
            <ion-label>Salz</ion-label>
            <ion-label slot="end" class="ion-text-right value-text">
              {{ formatValue(product.nutrition_json?.salt_100g, 'g') }}
            </ion-label>
          </ion-item>
        </ion-list>
      </div>

      <!-- Zusatzstoffe -->
      <div class="section-card">
        <p class="section-title">Zusatzstoffe ({{ product.additives_count }})</p>
        @if (additivesTags.length > 0) {
          <div class="additives-chips">
            @for (tag of additivesTags; track tag) {
              <span class="additive-chip">{{ formatAdditive(tag) }}</span>
            }
          </div>
        } @else if (product.additives_count > 0) {
          <p class="muted">Zusatzstoffe erkannt – Namen für diesen Eintrag nicht gespeichert</p>
        } @else {
          <p class="muted">Keine Zusatzstoffe erkannt</p>
        }
      </div>

      <!-- Eigene Notiz + Speichern -->
      <div class="note-row">
        <ion-input
          [(ngModel)]="userNote"
          placeholder="Eigene Notiz hinzufügen..."
          fill="outline"
          class="note-input"
          (ionFocus)="isEditingNote = true"
          (ngModelChange)="isEditingNote = true"
          (keyup.enter)="save(false)"
        >
          @if (isEditingNote) {
            <ion-button
              slot="end"
              fill="clear"
              (click)="save(false)"
              [disabled]="isSaving"
              color="primary"
              aria-label="Speichern"
            >
              <ion-icon name="checkmark-outline" slot="icon-only"></ion-icon>
            </ion-button>
          } @else {
            <ion-button
              slot="end"
              fill="clear"
              (click)="isEditingNote = true"
              color="medium"
              aria-label="Notiz bearbeiten"
            >
              <ion-icon name="pencil" slot="icon-only"></ion-icon>
            </ion-button>
          }
        </ion-input>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .title-wrap {
        display: flex;
        flex-direction: column;
        line-height: 1.2;
      }
      .product-name {
        font-size: 1rem;
        font-weight: 600;
      }
      .product-brand {
        font-size: 0.75rem;
        opacity: 0.7;
      }
      .gauge-container {
        display: flex;
        justify-content: center;
        padding: 8px 0 4px;
      }
      .gauge-svg {
        width: 200px;
        height: 115px;
      }
      .gauge-score {
        font-size: 32px;
        font-weight: 700;
        fill: var(--ion-text-color, #111);
      }
      .gauge-label {
        font-size: 12px;
        fill: var(--ion-color-medium, #666);
      }
      .nutriscore-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 10px;
        padding-left: 4px;
      }
      .nutriscore-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .nutriscore-text {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--ion-text-color, #111);
      }
      .section-card {
        background: var(--ion-card-background, var(--ion-item-background, #fff));
        border-radius: var(--pi-radius-md);
        box-shadow: var(--pi-shadow-sm);
        padding: 12px 14px;
        margin-top: 14px;
      }
      .section-card ion-list {
        background: transparent;
        margin: 0;
      }
      .section-card ion-item {
        --background: transparent;
        --padding-start: 0;
        --inner-padding-end: 0;
        --min-height: 40px;
      }
      .section-title {
        font-size: 0.9rem;
        font-weight: 600;
        margin: 0 0 8px;
      }
      .value-text {
        font-weight: 600;
      }
      .additives-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .additive-chip {
        padding: 4px 10px;
        border-radius: var(--pi-radius-pill);
        background: var(--ion-color-light);
        font-size: 0.78rem;
        font-weight: 600;
      }
      .muted {
        color: var(--ion-color-medium);
        font-size: 0.9rem;
        margin: 0;
      }
      .note-row {
        margin-top: 16px;
      }
      .note-input {
        --border-radius: var(--pi-radius-pill);
        --padding-start: 18px;
        border-radius: var(--pi-radius-pill);
        box-shadow: var(--pi-shadow-sm);
      }
    `,
  ],
})
export class ProductCheckModalComponent implements OnInit {
  private readonly modalCtrl = inject(ModalController);
  private readonly supabaseService = inject(SupabaseService);
  private readonly storageService = inject(StorageService);
  private readonly networkService = inject(NetworkService);
  private readonly toastCtrl = inject(ToastController);

  @Input({ required: true }) product!: ScannedProduct;
  @Input() additivesTags: string[] = [];

  userNote = '';
  isSaving = false;
  isEditingNote = false;

  ngOnInit(): void {
    this.userNote = this.product.user_note ?? '';
  }

  constructor() {
    addIcons({ closeOutline, checkmarkOutline, pencil });
  }

  get gaugeColor(): string {
    if (this.product.rating_level === 'good') return '#2dd36f';
    if (this.product.rating_level === 'medium') return '#ffc409';
    return '#eb445a';
  }

  get hasValidNutriscore(): boolean {
    return ['a', 'b', 'c', 'd', 'e'].includes(
      this.product.nutriscore_grade?.toLowerCase() ?? ''
    );
  }

  get nutriscoreColor(): string {
    switch (this.product.nutriscore_grade?.toLowerCase()) {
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

  get dashArray(): string {
    const arcLength = Math.PI * 80; // ~251.33
    const filled = (Math.max(0, Math.min(100, this.product.score)) / 100) * arcLength;
    return `${filled} ${arcLength}`;
  }

  formatValue(val: number | undefined, unit: string): string {
    return val !== undefined && val !== null ? `${val} ${unit}` : 'k. A.';
  }

  formatAdditive(tag: string): string {
    return tag.replace(/^en:/, '').toUpperCase();
  }

  dismiss(saved = false): Promise<boolean> {
    return this.modalCtrl.dismiss({ saved });
  }

  async save(shouldDismiss = true): Promise<void> {
    if (this.isSaving) return;
    this.isSaving = true;

    const cleanNote = this.userNote.trim();
    const previousNote = (this.product.user_note ?? '').trim();

    if (this.product.id && cleanNote === previousNote) {
      this.isSaving = false;
      this.isEditingNote = false;
      if (shouldDismiss) {
        await this.dismiss(false);
      }
      return;
    }

    try {
      const cached = await this.storageService.getCachedHistory();

      if (!this.networkService.isOnline()) {
        // Offline: keine Supabase-Abfrage, sondern nur den lokalen Cache nutzen.
        if (this.product.id) {
          this.product.user_note = cleanNote || null;
          const updatedCache = cached.some((entry) => entry.id === this.product.id)
            ? cached.map((entry) =>
                entry.id === this.product.id
                  ? { ...entry, user_note: cleanNote || null }
                  : entry
              )
            : [this.product, ...cached];
          await this.storageService.setCachedHistory(updatedCache);
        } else {
          this.product = {
            ...this.product,
            user_note: cleanNote || null,
            created_at: new Date().toISOString(),
          };
          await this.storageService.setCachedHistory([this.product, ...cached]);
        }

        this.isEditingNote = false;
        const toast = await this.toastCtrl.create({
          message: 'Offline: Nur lokal im Cache gespeichert.',
          duration: 2500,
          position: 'bottom',
        });
        await toast.present();
        if (shouldDismiss) {
          await this.dismiss(true);
        }
        return;
      }

      if (this.product.id) {
        await this.supabaseService.updateNote(this.product.id, cleanNote);
        this.product.user_note = cleanNote || null;
        const updatedCache = cached.map((entry) =>
          entry.id === this.product.id
            ? { ...entry, user_note: cleanNote || null }
            : entry
        );
        await this.storageService.setCachedHistory(updatedCache);
      } else {
        const toSave: ScannedProduct = {
          ...this.product,
          user_note: cleanNote || null,
          created_at: new Date().toISOString(),
        };
        const saved = await this.supabaseService.saveProduct(toSave);
        this.product = saved ?? toSave;
        await this.storageService.setCachedHistory([this.product, ...cached]);
      }

      this.isEditingNote = false;

      const toast = await this.toastCtrl.create({
        message: this.product.id ? 'Notiz aktualisiert.' : 'Produkt gespeichert.',
        duration: 2000,
        position: 'bottom',
      });
      await toast.present();
      if (shouldDismiss) {
        await this.dismiss(true);
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unbekannter Fehler';
      const toast = await this.toastCtrl.create({
        message: `Fehler beim Speichern: ${msg}`,
        duration: 4000,
        color: 'danger',
      });
      await toast.present();
    } finally {
      this.isSaving = false;
    }
  }
}
