import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { ScannedProduct } from '../models/product.model';

// SupabaseService: Persists scanned products in Supabase.
@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  private client: SupabaseClient | null = null;
  private readonly table = 'scanned_products';

  constructor() {
    if (
      environment.supabaseUrl &&
      environment.supabaseAnonKey &&
      !environment.supabaseUrl.includes('YOUR_SUPABASE_URL') &&
      !environment.supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')
    ) {
      this.client = createClient(environment.supabaseUrl, environment.supabaseAnonKey);
    }
  }

  get isConfigured(): boolean {
    return this.client !== null;
  }

  async getHistory(): Promise<ScannedProduct[]> {
    if (!this.client) {
      return [];
    }

    const { data, error } = await this.client
      .from(this.table)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return (data as ScannedProduct[]) ?? [];
  }

  async saveProduct(product: ScannedProduct): Promise<ScannedProduct | null> {
    if (!this.client) {
      return null;
    }

    const { data, error } = await this.client
      .from(this.table)
      .insert({
        barcode: product.barcode,
        product_name: product.product_name,
        brand: product.brand ?? null,
        score: product.score,
        rating_level: product.rating_level,
        nutriscore_grade: product.nutriscore_grade ?? null,
        additives_count: product.additives_count ?? 0,
        additives_tags: product.additives_tags ?? [],
        nutrition_json: product.nutrition_json ?? null,
        user_note: product.user_note ?? null,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data as ScannedProduct;
  }

  async updateNote(id: string, userNote: string): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    const { error } = await this.client
      .from(this.table)
      .update({ user_note: userNote })
      .eq('id', id);

    if (error) {
      throw error;
    }

    return true;
  }

  async deleteProduct(id: string): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    const { error } = await this.client
      .from(this.table)
      .delete()
      .eq('id', id);

    if (error) {
      throw error;
    }

    return true;
  }
}
