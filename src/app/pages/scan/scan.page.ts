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
import { barcodeOutline, searchOutline } from 'ionicons/icons';
import { NetworkService } from '../../services/network.service';
import { OpenFoodFactsService } from '../../services/open-food-facts.service';
import { PrimalIndexService } from '../../services/primal-index.service';
import { ProductCheckModalComponent } from '../../modals/product-check/product-check.modal';
import { ScannedProduct } from '../../models/product.model';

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
        <button
          type="button"
          class="scan-box"
          (click)="startCameraScan()"
          [disabled]="isLoading"
        >
          @if (isLoading) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            <ion-icon name="barcode-outline" class="scan-icon"></ion-icon>
            <span class="scan-text">Scan a barcode</span>
          }
        </button>

        <div class="manual-row">
          <ion-input
            [(ngModel)]="manualBarcode"
            placeholder="EAN-Nummer eingeben"
            inputmode="numeric"
            fill="outline"
            class="ean-input"
            (keyup.enter)="lookupBarcode(manualBarcode)"
          >
            <ion-button
              slot="end"
              fill="clear"
              aria-label="EAN suchen"
              (click)="lookupBarcode(manualBarcode)"
              [disabled]="isLoading || !manualBarcode.trim()"
            >
              <ion-icon name="search-outline" slot="icon-only"></ion-icon>
            </ion-button>
          </ion-input>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .status-badge {
        margin-right: 12px;
        font-size: 0.75rem;
      }
      .scan-wrapper {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        height: 100%;
        gap: 24px;
      }
      .scan-box {
        width: 100%;
        max-width: 320px;
        height: 240px;
        border-radius: var(--pi-radius-lg);
        border: 2px dashed var(--ion-color-primary);
        background: var(--ion-card-background, var(--ion-color-light));
        color: var(--ion-text-color);
        box-shadow: var(--pi-shadow-md);
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        gap: 12px;
        cursor: pointer;
        transition: transform 0.15s ease;
      }
      .scan-box:active {
        transform: scale(0.98);
      }
      .scan-icon {
        font-size: 64px;
        color: var(--ion-color-primary);
      }
      .scan-text {
        font-size: 1.05rem;
        font-weight: 600;
      }
      .manual-row {
        width: 100%;
        max-width: 320px;
      }
      .ean-input {
        --border-radius: var(--pi-radius-pill);
        --padding-start: 18px;
        box-shadow: var(--pi-shadow-sm);
        border-radius: var(--pi-radius-pill);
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

  constructor() {
    addIcons({ barcodeOutline, searchOutline });
  }

  async startCameraScan(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      await this.showToast('Kamera-Scan nur auf Android/iOS verfügbar. Bitte EAN unten eingeben.');
      return;
    }

    try {
      const { camera } = await BarcodeScanner.requestPermissions();
      if (camera !== 'granted' && camera !== 'limited') {
        await this.showToast('Kamera-Berechtigung wurde verweigert.');
        return;
      }

      const { barcodes } = await BarcodeScanner.scan();
      const rawValue = barcodes[0]?.rawValue;
      if (rawValue) {
        await this.lookupBarcode(rawValue);
      }
    } catch {
      await this.showToast('Kamera-Scan fehlgeschlagen. Bitte EAN manuell eingeben.');
    }
  }

  async lookupBarcode(barcode: string): Promise<void> {
    const clean = barcode.trim();
    if (!clean) return;

    if (!this.networkService.isOnline()) {
      await this.showToast('Offline: Produktabfrage benötigt eine Internetverbindung.');
      return;
    }

    this.isLoading = true;
    try {
      const offProduct = await this.offService.getProductByBarcode(clean);
      if (!offProduct) {
        await this.showToast('Produkt nicht gefunden.');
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
        product_name: offProduct.product_name || `Produkt (${offProduct.code})`,
        brand: offProduct.brands || null,
        score,
        rating_level: ratingLevel,
        nutriscore_grade: offProduct.nutriscore_grade || null,
        additives_count: additivesCount,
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
      await this.showToast('Fehler beim Abrufen der Produktdaten.');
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
