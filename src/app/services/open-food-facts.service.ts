import { Injectable } from '@angular/core';
import { OpenFoodFactsProduct } from '../models/product.model';

@Injectable({
  providedIn: 'root',
})
export class OpenFoodFactsService {
  private readonly baseUrl = 'https://world.openfoodfacts.org/api/v2/product';

  /**
   * Fetches product data for a given EAN/barcode from Open Food Facts.
   * TODO: Implement full HTTP fetch & error handling in Step 2.
   */
  async getProductByBarcode(barcode: string): Promise<OpenFoodFactsProduct | null> {
    throw new Error(`Not implemented yet for barcode: ${barcode} (${this.baseUrl})`);
  }
}
