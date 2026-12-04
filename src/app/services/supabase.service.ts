import { Injectable } from '@angular/core';
import { ScannedProduct } from '../models/product.model';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  // TODO: Configure Supabase URL and anon key via environment.ts in Step 2.

  async getHistory(): Promise<ScannedProduct[]> {
    return [];
  }

  async saveProduct(_product: ScannedProduct): Promise<ScannedProduct | null> {
    return null;
  }

  async updateNote(_id: string, _userNote: string): Promise<boolean> {
    return false;
  }

  async deleteProduct(_id: string): Promise<boolean> {
    return false;
  }
}
