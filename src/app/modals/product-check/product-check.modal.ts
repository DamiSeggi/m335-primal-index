import { Component, Input } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  ModalController,
} from '@ionic/angular';
import { ScannedProduct } from '../../models/product.model';

@Component({
  selector: 'app-product-check-modal',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ product?.product_name || 'Produkt-Check' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="dismiss()">✕</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <p>Produkt-Check (ProductCheckModal) – Grundgerüst</p>
    </ion-content>
  `,
})
export class ProductCheckModal {
  @Input() product?: ScannedProduct;

  constructor(private readonly modalCtrl: ModalController) {}

  dismiss(): Promise<boolean> {
    return this.modalCtrl.dismiss();
  }
}
