import { Injectable } from '@angular/core';
import { OpenFoodFactsProduct } from '../models/product.model';

interface OpenFoodFactsResponse {
  status: number;
  product?: OpenFoodFactsProduct;
}

// OpenFoodFactsService: Fetches product data by barcode.
@Injectable({
  providedIn: 'root',
})
export class OpenFoodFactsService {
  private readonly baseUrl = 'https://world.openfoodfacts.org/api/v2/product';

  async getProductByBarcode(barcode: string): Promise<OpenFoodFactsProduct | null> {
    const cleanBarcode = barcode.trim();
    if (!cleanBarcode) {
      return null;
    }

    const response = await fetch(`${this.baseUrl}/${encodeURIComponent(cleanBarcode)}.json`);
    if (!response.ok) {
      throw new Error(`Open Food Facts API error (${response.status})`);
    }

    const data = (await response.json()) as OpenFoodFactsResponse;
    if (data.status !== 1 || !data.product) {
      return null;
    }

    return {
      ...data.product,
      code: data.product.code || cleanBarcode,
    };
  }
}
