import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
  IonInput,
  IonSpinner,
  ModalController,
  ToastController,
} from '@ionic/angular';
import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { addIcons } from 'ionicons';
import { barcodeOutline, searchOutline, alertCircleOutline } from 'ionicons/icons';
import { validateEan } from '../../utils/ean-validator';
import { NetworkService } from '../../services/network.service';
import { OpenFoodFactsService } from '../../services/open-food-facts.service';
import { PrimalIndexService } from '../../services/primal-index.service';
import { ProductCheckModalComponent } from '../../modals/product-check/product-check.modal';
import { ScannedProduct } from '../../models/product.model';

// ScanPage: Camera barcode scan and manual EAN lookup.
@Component({
  selector: 'app-scan',
  standalone: true,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonInput,
    IonSpinner,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Primal-Index</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="scan-wrapper">
        <div class="health-hero">
          <span class="health-pill">Nutrition Tracker</span>
          <h1 class="hero-title">Scan food</h1>
          <p class="hero-subtitle">Check processing level, additives &amp; nutrients at a glance.</p>
        </div>

        <button
          type="button"
          class="scan-box"
          (click)="startCameraScan()"
          [disabled]="isLoading"
        >
          @if (isLoading) {
            <ion-spinner name="crescent" color="light"></ion-spinner>
          } @else {
            <div class="scan-icon-ring">
              <ion-icon name="barcode-outline" class="scan-icon"></ion-icon>
            </div>
            <span class="scan-text">Scan barcode</span>
            <span class="scan-subtext">Open camera</span>
          }
        </button>

        <div class="manual-card">
          <p class="manual-label">Or enter EAN code manually</p>
          <ion-input
            [(ngModel)]="manualBarcode"
            placeholder="e.g. 7613034626844"
            inputmode="numeric"
            fill="outline"
            class="ean-input"
            [class.has-error]="!!eanError"
            (ionInput)="clearEanError()"
            (keyup.enter)="lookupBarcode(manualBarcode)"
          >
            <ion-button
              slot="end"
              fill="clear"
              aria-label="Search EAN"
              (click)="lookupBarcode(manualBarcode)"
              [disabled]="isLoading || !manualBarcode.trim()"
            >
              <ion-icon name="search-outline" slot="icon-only"></ion-icon>
            </ion-button>
          </ion-input>
          @if (eanError) {
            <p class="ean-error" role="alert">
              <ion-icon name="alert-circle-outline"></ion-icon>
              <span>{{ eanError }}</span>
            </p>
          }
        </div>

        <div class="legend-strip">
          <div class="legend-item">
            <span class="dot dot-good"></span>
            <span>75–100 Good</span>
          </div>
          <div class="legend-item">
            <span class="dot dot-medium"></span>
            <span>45–74 Medium</span>
          </div>
          <div class="legend-item">
            <span class="dot dot-poor"></span>
            <span>0–44 Avoid</span>
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .scan-wrapper {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        min-height: 100%;
        gap: 20px;
        padding: 8px 4px 16px;
      }
      .health-hero {
        width: 100%;
        max-width: 340px;
        text-align: left;
      }
      .health-pill {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 999px;
        background: var(--pi-surface-muted, #eaf2f0);
        color: var(--ion-color-primary);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        margin-bottom: 8px;
      }
      .hero-title {
        margin: 0;
        font-size: 1.55rem;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: var(--ion-text-color);
      }
      .hero-subtitle {
        margin: 6px 0 0;
        font-size: 0.88rem;
        line-height: 1.4;
        color: var(--ion-color-medium);
      }
      .scan-box {
        width: 100%;
        max-width: 340px;
        height: 196px;
        border-radius: 22px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: #1f6f5b;
        color: #ffffff;
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.1);
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        transition: transform 0.15s ease, opacity 0.15s ease;
      }
      .scan-box:active {
        transform: scale(0.98);
      }
      .scan-icon-ring {
        width: 68px;
        height: 68px;
        border-radius: 20px;
        background: rgba(255, 255, 255, 0.18);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 4px;
      }
      .scan-icon {
        font-size: 38px;
        color: #ffffff;
      }
      .scan-text {
        font-size: 1.1rem;
        font-weight: 700;
      }
      .scan-subtext {
        font-size: 0.8rem;
        opacity: 0.88;
      }
      .manual-card {
        width: 100%;
        max-width: 340px;
        background: var(--ion-card-background);
        border: 1px solid var(--pi-border-subtle, rgba(0, 0, 0, 0.06));
        border-radius: 20px;
        padding: 14px;
        box-shadow: var(--pi-shadow-sm);
      }
      .manual-label {
        margin: 0 0 10px;
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--ion-color-medium);
      }
      .ean-input {
        --border-radius: 14px;
        --padding-start: 14px;
        border-radius: 14px;
      }
      .ean-input.has-error {
        --border-color: var(--ion-color-danger);
        outline: 1px solid var(--ion-color-danger);
        outline-offset: -1px;
      }
      .ean-error {
        display: flex;
        align-items: flex-start;
        gap: 6px;
        margin: 8px 2px 0;
        font-size: 0.82rem;
        line-height: 1.35;
        color: var(--pi-danger-soft-text, var(--ion-color-danger));
      }
      .ean-error ion-icon {
        flex-shrink: 0;
        font-size: 1rem;
        margin-top: 1px;
      }
      .legend-strip {
        width: 100%;
        max-width: 340px;
        display: flex;
        justify-content: space-between;
        padding: 10px 14px;
        border-radius: 14px;
        background: var(--pi-surface-muted, #eaf2f0);
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--ion-text-color);
      }
      .legend-item {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
      }
      .dot-good {
        background: #16a34a;
      }
      .dot-medium {
        background: #d97706;
      }
      .dot-poor {
        background: #dc2626;
      }
    `,
  ],
})
export class ScanPage {
  readonly networkService = inject(NetworkService);
  private readonly offService = inject(OpenFoodFactsService);
  private readonly primalIndexService = inject(PrimalIndexService);
  private readonly modalCtrl = inject(ModalController);
  private readonly toastCtrl = inject(ToastController);

  manualBarcode = '';
  isLoading = false;
  eanError = '';

  constructor() {
    addIcons({ barcodeOutline, searchOutline, alertCircleOutline });
  }

  clearEanError(): void {
    this.eanError = '';
  }

  async startCameraScan(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      await this.showToast('Camera scan is only available on Android/iOS. Please enter the EAN below.');
      return;
    }

    try {
      const { camera } = await BarcodeScanner.requestPermissions();
      if (camera !== 'granted' && camera !== 'limited') {
        await this.showToast('Camera permission was denied.');
        return;
      }

      const { barcodes } = await BarcodeScanner.scan();
      const rawValue = barcodes[0]?.rawValue;
      if (rawValue) {
        await this.lookupBarcode(rawValue);
      }
    } catch {
      await this.showToast('Camera scan failed. Please enter the EAN manually.');
    }
  }

  async lookupBarcode(barcode: string): Promise<void> {
    const validation = validateEan(barcode);
    if (!validation.valid) {
      this.eanError = validation.message;
      await this.showToast(validation.message);
      return;
    }
    this.eanError = '';
    const clean = validation.normalized;

    if (!this.networkService.isOnline()) {
      await this.showToast('Offline: Product lookup requires an internet connection.');
      return;
    }

    this.isLoading = true;
    try {
      const offProduct = await this.offService.getProductByBarcode(clean);
      if (!offProduct) {
        await this.showToast('Product not found.');
        return;
      }

      const additivesCount = offProduct.additives_n ?? offProduct.additives_tags?.length ?? 0;
      const { score, ratingLevel } = this.primalIndexService.calculateScore(
        offProduct.nutriments,
        additivesCount,
        {
          novaGroup: offProduct.nova_group,
          nutriscoreGrade: offProduct.nutriscore_grade,
        }
      );

      const scanned: ScannedProduct = {
        barcode: offProduct.code,
        product_name: offProduct.product_name || `Product (${offProduct.code})`,
        brand: offProduct.brands || null,
        score,
        rating_level: ratingLevel,
        nutriscore_grade: offProduct.nutriscore_grade || null,
        additives_count: additivesCount,
        additives_tags: offProduct.additives_tags ?? [],
        nutrition_json: offProduct.nutriments || null,
      };

      const modal = await this.modalCtrl.create({
        component: ProductCheckModalComponent,
        componentProps: {
          product: scanned,
          additivesTags: offProduct.additives_tags ?? [],
        },
      });
      await modal.present();
    } catch {
      await this.showToast('Error fetching product data.');
    } finally {
      this.isLoading = false;
    }
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2500,
      position: 'bottom',
    });
    await toast.present();
  }
}
